import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import {
  User,
  Session,
  Product,
  Supplier,
  Customer,
  Order,
  Transaction,
  categories,
} from "./models.js";
import { schemas, validate } from "./validation.js";

const fail = (status, message) => Object.assign(new Error(message), { status });
const publicUser = (user) => ({
  uid: String(user._id),
  name: user.name,
  displayName: user.name,
  email: user.email,
  role: user.role,
});
export function createApp({
  jwtSecret,
  origins = ["http://localhost:5173"],
  trustProxy = false,
} = {}) {
  if (!jwtSecret || jwtSecret.length < 32)
    throw new Error("JWT_SECRET must contain at least 32 characters.");
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", trustProxy);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        callback(
          origin && !origins.includes(origin)
            ? fail(403, "Origin is not allowed.")
            : null,
          true,
        );
      },
    }),
  );
  app.use(express.json({ limit: "32kb" }));
  app.use("/api", (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.get("/api/health", (_req, res) =>
    res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({
      status: mongoose.connection.readyState === 1 ? "ok" : "unavailable",
    }),
  );
  app.post(
    "/api/user/login",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 20,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { message: "Too many login attempts. Try again later." },
    }),
    validate(schemas.login),
    async (req, res) => {
      const { email, password } = req.validated;
      const user = await User.findOne({ email: email.toLowerCase() }).select(
        "+passwordHash",
      );
      if (!user || !(await bcrypt.compare(password, user.passwordHash)))
        throw fail(401, "The email or password is incorrect.");
      const session = await Session.create({
        owner: user._id,
        expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000),
      });
      const token = jwt.sign(
        { sid: String(session._id), role: user.role },
        jwtSecret,
        {
          subject: String(user._id),
          expiresIn: "8h",
          algorithm: "HS256",
          issuer: "e-pharmacy",
          audience: "e-pharmacy-web",
        },
      );
      res.json({ token, user: publicUser(user), expiresIn: 28800 });
    },
  );
  app.use("/api", async (req, _res, next) => {
    const match = /^Bearer ([^\s]+)$/.exec(req.headers.authorization || "");
    if (!match) throw fail(401, "Please log in.");
    let payload;
    try {
      payload = jwt.verify(match[1], jwtSecret, {
        algorithms: ["HS256"],
        issuer: "e-pharmacy",
        audience: "e-pharmacy-web",
      });
    } catch {
      throw fail(401, "Your session has expired. Please log in.");
    }
    if (
      !mongoose.isObjectIdOrHexString(payload.sub) ||
      !mongoose.isObjectIdOrHexString(payload.sid)
    )
      throw fail(401, "Invalid session.");
    const session = await Session.findOne({
      _id: payload.sid,
      owner: payload.sub,
      expiresAt: { $gt: new Date() },
    });
    if (!session) throw fail(401, "Your session is no longer active.");
    const user = await User.findById(payload.sub);
    if (!user) throw fail(401, "Account not found.");
    if (user.role !== "admin")
      throw fail(403, "Administrator access required.");
    req.user = user;
    req.owner = user._id;
    req.session = session;
    next();
  });
  app.get("/api/user/user-info", (req, res) =>
    res.json({ user: publicUser(req.user) }),
  );
  app.get("/api/user/logout", async (req, res) => {
    await Session.deleteOne({ _id: req.session._id });
    res.json({ message: "Logged out successfully." });
  });

  function list(Model, sortFields, extra = {}) {
    return async (req, res) => {
      const {
        q = "",
        name = q,
        page = "1",
        limit = "20",
        sortBy = "createdAt",
        order = "desc",
        category,
        status,
      } = req.query;
      if (
        [name, page, limit, sortBy, order, category, status].some(
          (v) => v !== undefined && typeof v !== "string",
        ) ||
        name.length > 120 ||
        !/^\d+$/.test(page) ||
        !/^\d+$/.test(limit) ||
        +page < 1 ||
        +page > 100000 ||
        +limit < 1 ||
        +limit > 100 ||
        !sortFields.includes(sortBy) ||
        !["asc", "desc"].includes(order)
      )
        throw fail(400, "Invalid filter, pagination or sorting parameters.");
      const filter = { owner: req.owner };
      if (name.trim())
        filter.name = {
          $regex: name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
          $options: "i",
        };
      if (category) {
        if (Model !== Product || !categories.includes(category))
          throw fail(400, "Invalid category.");
        filter.category = category;
      }
      if (status) {
        const allowed = Model.schema.path("status")?.enumValues;
        if (!allowed?.includes(status)) throw fail(400, "Invalid status.");
        filter.status = status;
      }
      const [items, total] = await Promise.all([
        Model.find(filter)
          .sort({ [sortBy]: order === "asc" ? 1 : -1, _id: -1 })
          .skip((+page - 1) * +limit)
          .limit(+limit),
        Model.countDocuments(filter),
      ]);
      res.json({
        items,
        total,
        page: +page,
        limit: +limit,
        totalPages: Math.ceil(total / +limit),
        ...extra,
      });
    };
  }
  for (const [path, Model, fields] of [
    ["products", Product, ["name", "price", "stock", "createdAt"]],
    ["suppliers", Supplier, ["name", "amount", "deliveryDate", "createdAt"]],
    ["customers", Customer, ["name", "spent", "registerDate", "createdAt"]],
    ["orders", Order, ["name", "price", "date", "createdAt"]],
  ]) {
    app.get(
      "/api/" + path,
      list(Model, fields, path === "products" ? { categories } : {}),
    );
    if (path === "orders") continue;
    if (path !== "customers")
      app.post("/api/" + path, validate(schemas[path]), async (req, res) =>
        res.status(201).json({
          item: await Model.create({ ...req.validated, owner: req.owner }),
        }),
      );
    app.put(
      "/api/" + path + "/:id",
      validate(schemas[path]),
      async (req, res) => {
        if (!mongoose.isObjectIdOrHexString(req.params.id))
          throw fail(400, "Invalid record ID.");
        const item = await Model.findOneAndUpdate(
          { _id: req.params.id, owner: req.owner },
          { $set: req.validated },
          { returnDocument: "after", runValidators: true },
        );
        if (!item) throw fail(404, "Record not found.");
        res.json({ item });
      },
    );
  }
  app.delete("/api/products/:id", async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id))
      throw fail(400, "Invalid product ID.");
    const item = await Product.findOneAndDelete({
      _id: req.params.id,
      owner: req.owner,
    });
    if (!item) throw fail(404, "Product not found.");
    res.status(204).end();
  });
  app.get("/api/customers/:id", async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id))
      throw fail(400, "Invalid customer ID.");
    const customer = await Customer.findOne({
      _id: req.params.id,
      owner: req.owner,
    });
    if (!customer) throw fail(404, "Customer not found.");
    const [orders, transactions] = await Promise.all([
      Order.find({ owner: req.owner, customerId: customer._id }).sort({
        date: -1,
      }),
      Transaction.find({
        owner: req.owner,
        $or: [{ customerId: customer._id }, { email: customer.email }],
      }).sort({ date: -1 }),
    ]);
    res.json({ customer, orders, transactions });
  });
  app.get("/api/dashboard", async (req, res) => {
    const now = new Date();
    const from = new Date(+now - 30 * 86400000);
    const owner = { owner: req.owner };
    const [
      products,
      suppliers,
      customers,
      recentCustomers,
      transactions,
      newProducts,
      newSuppliers,
      newCustomers,
    ] = await Promise.all([
      Product.countDocuments(owner),
      Supplier.countDocuments(owner),
      Customer.countDocuments(owner),
      Customer.find(owner).sort({ registerDate: -1, createdAt: -1 }).limit(5),
      Transaction.find(owner).sort({ date: -1, createdAt: -1 }),
      Product.countDocuments({
        ...owner,
        createdAt: { $gte: from, $lte: now },
      }),
      Supplier.countDocuments({
        ...owner,
        createdAt: { $gte: from, $lte: now },
      }),
      Customer.countDocuments({
        ...owner,
        registerDate: {
          $gte: from.toISOString().slice(0, 10),
          $lte: now.toISOString().slice(0, 10),
        },
      }),
    ]);
    const recentTransactions = transactions.filter(
      (t) => t.date && t.date >= from && t.date <= now,
    );
    res.json({
      user: publicUser(req.user),
      statistics: { products, suppliers, customers },
      last30Days: {
        from,
        to: now,
        products: newProducts,
        suppliers: newSuppliers,
        customers: newCustomers,
        income: recentTransactions
          .filter((t) => t.type === "Income")
          .reduce((a, t) => a + Math.abs(t.amount), 0),
        expenses: recentTransactions
          .filter((t) => t.type === "Expense")
          .reduce((a, t) => a + Math.abs(t.amount), 0),
      },
      recentCustomers,
      transactions,
    });
  });
  app.use((_req, _res, next) => next(fail(404, "Endpoint not found.")));
  app.use((error, _req, res, _next) => {
    const validation = [
      "ValidationError",
      "CastError",
      "StrictModeError",
    ].includes(error.name);
    const status =
      error.status || (validation ? 400 : error.code === 11000 ? 409 : 500);
    if (status >= 500) console.error("Request failed:", error.name);
    res.status(status).json({
      message:
        status >= 500
          ? "Unable to complete the request. Please try again."
          : error.code === 11000
            ? "Record already exists."
            : error.message,
      ...(validation && Array.isArray(error.errors)
        ? { errors: error.errors }
        : {}),
    });
  });
  return app;
}
