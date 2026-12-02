import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createApp } from "./app.js";
import { seed } from "./seed.js";
import { User, Product, Customer, Order, Transaction } from "./models.js";
const secret = "integration-test-secret-with-more-than-32-characters";
let mongo, app, token, otherToken, admin;
const product = {
  name: "Test medicine",
  category: "Medicine",
  supplier: "Test supplier",
  stock: 12,
  price: 15.25,
};
const auth = () => ({ Authorization: "Bearer " + token });
before(
  async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    app = createApp({ jwtSecret: secret });
    await seed({ email: "vendor@gmail.com", password: "Integration123!" });
    admin = await User.findOne({ email: "vendor@gmail.com" });
    await User.create({
      name: "Other admin",
      email: "other@example.com",
      passwordHash: await bcrypt.hash("Integration123!", 10),
    });
    token = (
      await request(app)
        .post("/api/user/login")
        .send({ email: "vendor@gmail.com", password: "Integration123!" })
        .expect(200)
    ).body.token;
    otherToken = (
      await request(app)
        .post("/api/user/login")
        .send({ email: "other@example.com", password: "Integration123!" })
        .expect(200)
    ).body.token;
  },
  { timeout: 600000 },
);
after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});
test("source import is complete and repeatable without duplicates", async () => {
  assert.equal(await Product.countDocuments({ owner: admin._id }), 60);
  assert.equal(await Customer.countDocuments({ owner: admin._id }), 88);
  const counts = await seed({
    email: "vendor@gmail.com",
    password: "Integration123!",
  });
  assert.ok(Object.values(counts).every((n) => n === 0));
  assert.ok(
    await Product.exists({ sourceCategory: "Heart", category: "Medicine" }),
  );
});
test("login validation and protected resources", async () => {
  await request(app)
    .post("/api/user/login")
    .send({ email: "bad", password: "x" })
    .expect(400);
  await request(app)
    .post("/api/user/login")
    .send({ email: "vendor@gmail.com", password: "Incorrect!" })
    .expect(401);
  for (const path of [
    "/api/products",
    "/api/orders",
    "/api/suppliers",
    "/api/customers",
    "/api/dashboard",
    "/api/user/user-info",
  ])
    await request(app).get(path).expect(401);
  await request(app)
    .get("/api/products")
    .set("Authorization", "Bearer invalid")
    .expect(401);
  const expired = jwt.sign(
    { sid: new mongoose.Types.ObjectId().toString() },
    secret,
    {
      subject: admin.id,
      expiresIn: -1,
      issuer: "e-pharmacy",
      audience: "e-pharmacy-web",
    },
  );
  await request(app)
    .get("/api/products")
    .set("Authorization", "Bearer " + expired)
    .expect(401);
  const info = await request(app)
    .get("/api/user/user-info")
    .set(auth())
    .expect(200);
  assert.equal(info.body.user.name, "Clayton Santos");
  assert.equal(info.body.user.passwordHash, undefined);
});
test("products CRUD, filtering, sorting, pagination and validation", async () => {
  const created = (
    await request(app)
      .post("/api/products")
      .set(auth())
      .send(product)
      .expect(201)
  ).body.item;
  const first = (
    await request(app).get("/api/products?limit=5").set(auth()).expect(200)
  ).body;
  assert.equal(first.items[0].id, created.id);
  assert.equal(first.items.length, 5);
  assert.equal(first.categories.length, 9);
  const filtered = (
    await request(app)
      .get("/api/products?q=TEST%20MEDICINE")
      .set(auth())
      .expect(200)
  ).body;
  assert.equal(filtered.total, 1);
  const sorted = (
    await request(app)
      .get("/api/products?sortBy=price&order=asc&limit=100")
      .set(auth())
      .expect(200)
  ).body.items;
  assert.ok(sorted.every((p, i) => i === 0 || p.price >= sorted[i - 1].price));
  for (const body of [
    { ...product, stock: -1 },
    { ...product, stock: 1.5 },
    { ...product, category: "Heart" },
    { ...product, owner: admin.id },
    { ...product, price: "abc" },
  ])
    await request(app).post("/api/products").set(auth()).send(body).expect(400);
  await request(app).get("/api/products?limit=1000").set(auth()).expect(400);
  await request(app).get("/api/products?q=%5B").set(auth()).expect(200);
  await request(app)
    .put("/api/products/" + created.id)
    .set(auth())
    .send({ ...product, name: "Updated medicine" })
    .expect(200);
  await request(app)
    .put("/api/products/not-an-id")
    .set(auth())
    .send(product)
    .expect(400);
  await request(app)
    .delete("/api/products/" + created.id)
    .set(auth())
    .expect(204);
  await request(app)
    .delete("/api/products/" + created.id)
    .set(auth())
    .expect(404);
});
test("another administrator cannot read, modify or delete owned records", async () => {
  const record = await Product.findOne({ owner: admin._id });
  const headers = { Authorization: "Bearer " + otherToken };
  assert.equal(
    (await request(app).get("/api/products").set(headers).expect(200)).body
      .total,
    0,
  );
  await request(app)
    .put("/api/products/" + record.id)
    .set(headers)
    .send(product)
    .expect(404);
  await request(app)
    .delete("/api/products/" + record.id)
    .set(headers)
    .expect(404);
  const customer = await Customer.findOne({ owner: admin._id });
  await request(app)
    .get("/api/customers/" + customer.id)
    .set(headers)
    .expect(404);
});
test("supplier create/update and customer update/detail history", async () => {
  const values = {
    name: "Test supplier",
    address: "Test address",
    company: "Test company",
    deliveryDate: "2026-11-29",
    amount: 123.45,
    status: "Active",
  };
  await request(app)
    .post("/api/suppliers")
    .set(auth())
    .send({ ...values, deliveryDate: "2026-02-30" })
    .expect(400);
  const created = (
    await request(app)
      .post("/api/suppliers")
      .set(auth())
      .send(values)
      .expect(201)
  ).body.item;
  await request(app)
    .put("/api/suppliers/" + created.id)
    .set(auth())
    .send({ ...values, status: "Deactive" })
    .expect(200);
  assert.equal(
    (
      await request(app)
        .get("/api/suppliers?q=Test%20supplier")
        .set(auth())
        .expect(200)
    ).body.total,
    1,
  );
  const c = await Customer.findOne({ owner: admin._id });
  await Order.create({
    owner: admin._id,
    customerId: c._id,
    name: c.name,
    address: c.address,
    products: 2,
    date: "2026-11-29",
    price: 25,
    status: "Completed",
  });
  await request(app)
    .put("/api/customers/" + c.id)
    .set(auth())
    .send({
      name: "Updated customer",
      email: c.email,
      address: c.address,
      phone: c.phone,
      registerDate: c.registerDate,
    })
    .expect(200);
  const detail = (
    await request(app)
      .get("/api/customers/" + c.id)
      .set(auth())
      .expect(200)
  ).body;
  assert.equal(detail.customer.name, "Updated customer");
  assert.equal(detail.orders.length, 1);
  assert.equal(
    (
      await request(app).get("/api/orders?name=Taras").set(auth()).expect(200)
    ).body.items.every((o) => o.name.includes("Taras")),
    true,
  );
});
test("customer history never attributes transactions by a shared email", async () => {
  const customer = await Customer.findOne({ owner: admin._id });
  const otherCustomer = await Customer.create({
    owner: admin._id,
    name: customer.name,
    email: customer.email,
    address: customer.address,
    phone: customer.phone,
    registerDate: customer.registerDate,
    spent: 0,
  });
  const linked = await Transaction.create({
    owner: admin._id,
    customerId: customer._id,
    title: "Linked payment",
    email: customer.email,
    type: "Income",
    amount: 5,
  });
  const unlinked = await Transaction.create({
    owner: admin._id,
    title: "Ambiguous payment",
    email: customer.email,
    type: "Income",
    amount: 9,
  });
  const first = (
    await request(app)
      .get("/api/customers/" + customer.id)
      .set(auth())
      .expect(200)
  ).body;
  const second = (
    await request(app)
      .get("/api/customers/" + otherCustomer.id)
      .set(auth())
      .expect(200)
  ).body;
  assert.ok(first.transactions.some((item) => item.id === linked.id));
  assert.ok(!first.transactions.some((item) => item.id === unlinked.id));
  assert.equal(second.transactions.length, 0);
  await Customer.deleteOne({ _id: otherCustomer._id });
});

test("dashboard includes totals and only dated last-30-day transactions", async () => {
  await Transaction.create({
    owner: admin._id,
    title: "Recent income",
    amount: 10,
    type: "Income",
    date: new Date(),
  });
  await Transaction.create({
    owner: admin._id,
    title: "Old expense",
    amount: -99,
    type: "Expense",
    date: new Date("2020-01-01"),
  });
  const result = (
    await request(app).get("/api/dashboard").set(auth()).expect(200)
  ).body;
  assert.equal(result.statistics.products, 60);
  assert.equal(result.recentCustomers.length, 5);
  assert.equal(result.last30Days.income, 10);
  assert.equal(result.last30Days.expenses, 0);
});
test("CORS, malformed JSON, health and missing endpoints", async () => {
  await request(app).get("/api/health").expect(200);
  await request(app)
    .get("/api/products")
    .set("Origin", "https://untrusted.example")
    .set(auth())
    .expect(403);
  await request(app)
    .post("/api/user/login")
    .set("Content-Type", "application/json")
    .send("{")
    .expect(400);
  await request(app).get("/api/missing").set(auth()).expect(404);
});
test("logout invalidates the token on the server", async () => {
  await request(app).get("/api/user/logout").set(auth()).expect(200);
  await request(app).get("/api/user/user-info").set(auth()).expect(401);
});
