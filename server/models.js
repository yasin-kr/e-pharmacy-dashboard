import mongoose from "mongoose";
export const categories = [
  "Medicine",
  "Head",
  "Hand",
  "Dental Care",
  "Skin Care",
  "Eye Care",
  "Vitamins & Supplements",
  "Orthopedic Products",
  "Baby Care",
];
const text = (max = 240) => ({
  type: String,
  required: true,
  trim: true,
  maxlength: max,
});
const money = {
  type: Number,
  required: true,
  min: 0,
  max: Number.MAX_SAFE_INTEGER,
};
const options = {
  timestamps: true,
  strict: "throw",
  toJSON: {
    transform(_doc, ret) {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.__v;
      delete ret.owner;
      delete ret.passwordHash;
      return ret;
    },
  },
};
const owner = {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  required: true,
  index: true,
};
export const User = mongoose.model(
  "User",
  new mongoose.Schema(
    {
      name: text(120),
      email: { ...text(254), unique: true, lowercase: true },
      passwordHash: { type: String, required: true, select: false },
      role: { type: String, enum: ["admin"], default: "admin" },
    },
    options,
  ),
);
export const Session = mongoose.model(
  "Session",
  new mongoose.Schema(
    { owner, expiresAt: { type: Date, required: true, expires: 0 } },
    options,
  ),
);
function model(name, fields) {
  const schema = new mongoose.Schema(
    { owner, sourceKey: String, ...fields },
    options,
  );
  schema.index({ owner: 1, createdAt: -1 });
  schema.index(
    { owner: 1, sourceKey: 1 },
    {
      unique: true,
      partialFilterExpression: { sourceKey: { $type: "string" } },
    },
  );
  return mongoose.model(name, schema);
}
export const Product = model("Product", {
  name: text(120),
  category: { type: String, enum: categories, required: true },
  sourceCategory: String,
  supplier: text(120),
  stock: { ...money, validate: Number.isInteger },
  price: money,
  photo: String,
});
export const Supplier = model("Supplier", {
  name: text(120),
  address: text(),
  company: text(120),
  deliveryDate: { type: String, required: true },
  amount: money,
  status: { type: String, enum: ["Active", "Deactive"], required: true },
});
export const Customer = model("Customer", {
  name: text(120),
  email: text(254),
  address: text(),
  phone: text(30),
  registerDate: { type: String, required: true },
  spent: money,
  country: String,
  photo: String,
  avatar: Number,
});
export const Order = model("Order", {
  name: text(120),
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer" },
  address: text(),
  products: mongoose.Schema.Types.Mixed,
  date: String,
  price: money,
  status: {
    type: String,
    enum: [
      "Completed",
      "Confirmed",
      "Pending",
      "Cancelled",
      "Processing",
      "Shipped",
      "Delivered",
    ],
    required: true,
  },
  photo: String,
});
export const Transaction = model("Transaction", {
  title: text(),
  email: String,
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer" },
  amount: { type: Number, required: true },
  type: { type: String, enum: ["Income", "Expense", "Error"], required: true },
  date: Date,
});
