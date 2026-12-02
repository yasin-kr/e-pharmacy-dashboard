import "dotenv/config";
import { readFile } from "node:fs/promises";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { pathToFileURL } from "node:url";
import {
  User,
  Product,
  Supplier,
  Customer,
  Order,
  Transaction,
  categories,
} from "./models.js";
const read = async (name) =>
  JSON.parse(
    await readFile(new URL("../E-Pharmacy/" + name, import.meta.url), "utf8"),
  );
const money = (value) => Number(String(value).replace(/[^\d.+-]/g, ""));
const date = (value) => {
  const parsed = new Date(value);
  if (Number.isNaN(+parsed)) throw new Error("Invalid import date: " + value);
  return parsed.toISOString().slice(0, 10);
};
export async function seed({ email, password, name = "Clayton Santos" }) {
  if (!email || !password || password.length < 12 || password.length > 128)
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (12–128 characters).");
  let user = await User.findOne({ email: email.toLowerCase() });
  if (!user)
    user = await User.create({
      email: email.toLowerCase(),
      name,
      passwordHash: await bcrypt.hash(password, 12),
    });
  const counts = {};
  async function insert(Model, filename, convert) {
    const rows = await read(filename);
    let inserted = 0;
    for (const [i, row] of rows.entries()) {
      const sourceKey = filename + ":" + i;
      if (await Model.exists({ owner: user._id, sourceKey })) continue;
      // Unknown source dates must not be counted as new activity on import day.
      const data = {
        owner: user._id,
        sourceKey,
        createdAt: new Date(0),
        ...convert(row, i),
      };
      await Model.create(data);
      inserted++;
    }
    counts[Model.modelName] = inserted;
  }
  await insert(Product, "products.json", (r) => ({
    name: r.name,
    supplier: r.suppliers,
    stock: Number(r.stock),
    price: money(r.price),
    category: categories.includes(r.category) ? r.category : "Medicine",
    ...(!categories.includes(r.category) ? { sourceCategory: r.category } : {}),
    photo: r.photo,
  }));
  await insert(Supplier, "suppliers.json", (r) => ({
    name: r.name,
    address: r.address,
    company: r.suppliers,
    deliveryDate: date(r.date),
    amount: money(r.amount),
    status: r.status,
  }));
  await insert(Customer, "customers.json", (r, i) => ({
    name: r.name,
    email: r.email,
    address: r.address,
    phone: r.phone,
    registerDate: date(r.register_date),
    spent: money(r.spent),
    photo: r.photo || r.image,
    avatar: i % 5,
    ...(r.country ? { country: r.country } : {}),
    createdAt: new Date(date(r.register_date)),
  }));
  const customers = await Customer.find({ owner: user._id });
  await insert(Order, "orders.json", (r) => {
    const matches = customers.filter((c) => c.name === r.name);
    return {
      name: r.name,
      address: r.address,
      products: Number(r.products),
      date: date(r.order_date),
      price: money(r.price),
      status: r.status,
      photo: r.photo,
      ...(matches.length === 1 ? { customerId: matches[0]._id } : {}),
      createdAt: new Date(date(r.order_date)),
    };
  });
  await insert(Transaction, "Income-Expenses.json", (r) => ({
    title: r.name,
    amount: money(r.amount),
    type: r.type,
    ...(r.email ? { email: r.email } : {}),
    ...(r.email && customers.filter((c) => c.email === r.email).length === 1
      ? { customerId: customers.find((c) => c.email === r.email)._id }
      : {}),
    ...(r.date ? { date: new Date(date(r.date)) } : {}),
  }));
  return counts;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log(
      await seed({
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
        name: process.env.ADMIN_NAME || "Clayton Santos",
      }),
    );
  } finally {
    await mongoose.disconnect();
  }
}
