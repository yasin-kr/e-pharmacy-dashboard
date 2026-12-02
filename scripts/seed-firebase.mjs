import "dotenv/config";
import { readFile } from "node:fs/promises";
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { categories } from "../src/data/seed.js";
import { Firestore } from "@google-cloud/firestore";
import { OAuth2Client } from "google-auth-library";

const projectId =
  process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID;
if (!projectId) throw new Error("FIREBASE_PROJECT_ID is required.");
if (!process.env.ADMIN_EMAIL || (process.env.ADMIN_PASSWORD || "").length < 12)
  throw new Error(
    "Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters).",
  );
const emulated = Boolean(
  process.env.FIRESTORE_EMULATOR_HOST &&
  process.env.FIREBASE_AUTH_EMULATOR_HOST,
);
if (emulated && !projectId.startsWith("demo-"))
  throw new Error("Use a demo- project ID for emulator imports.");
let credential;
if (!emulated && process.env.FIREBASE_USE_CLI_LOGIN === "true") {
  const { getProjectDefaultAccount, getAccessToken } =
    await import("firebase-tools/lib/auth.js");
  const account = getProjectDefaultAccount(process.cwd());
  if (!account) throw new Error("Log in with the Firebase CLI first.");
  credential = {
    getAccessToken: async () => {
      const token = await getAccessToken(account.tokens.refresh_token, [
        "https://www.googleapis.com/auth/cloud-platform",
        "https://www.googleapis.com/auth/firebase",
      ]);
      return {
        access_token: token.access_token,
        expires_in: token.expires_in || 3600,
      };
    },
  };
} else if (!emulated) credential = applicationDefault();
initializeApp({ projectId, ...(credential ? { credential } : {}) });
const auth = getAuth();
let user;
try {
  user = await auth.getUserByEmail(process.env.ADMIN_EMAIL);
} catch (error) {
  if (error.code !== "auth/user-not-found") throw error;
  user = await auth.createUser({
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
    displayName: process.env.ADMIN_NAME || "Clayton Santos",
  });
}
await auth.setCustomUserClaims(user.uid, { ...user.customClaims, admin: true });
let db;
if (!emulated && process.env.FIREBASE_USE_CLI_LOGIN === "true") {
  const authClient = new OAuth2Client();
  authClient.refreshHandler = async () => {
    const token = await credential.getAccessToken();
    return {
      access_token: token.access_token,
      expiry_date: Date.now() + token.expires_in * 1000,
    };
  };
  db = new Firestore({ projectId, authClient });
} else db = getFirestore();
const root = db.collection("users").doc(user.uid);
const read = async (name) =>
  JSON.parse(
    await readFile(
      new URL("../E-Pharmacy/" + name + ".json", import.meta.url),
      "utf8",
    ),
  );
const amount = (value) => Number(String(value).replace(/[^\d.+-]/g, ""));
const date = (value) => Timestamp.fromDate(new Date(value));
const epoch = Timestamp.fromMillis(0);
const customers = (await read("customers")).map((r, i) => ({
  id: "customer-" + i,
  name: r.name,
  email: r.email,
  address: r.address,
  phone: r.phone,
  registerDate: date(r.register_date),
  spent: amount(r.spent),
  createdAt: date(r.register_date),
  ...(r.country ? { country: r.country } : {}),
}));
const uniqueCustomer = (predicate) => {
  const matches = customers.filter(predicate);
  return matches.length === 1 ? { customerId: matches[0].id } : {};
};
const data = {
  customers,
  products: (await read("products")).map((r, i) => ({
    id: "product-" + i,
    name: r.name,
    category: categories.includes(r.category) ? r.category : "Medicine",
    supplier: r.suppliers,
    stock: Number(r.stock),
    price: amount(r.price),
    createdAt: epoch,
  })),
  suppliers: (await read("suppliers")).map((r, i) => ({
    id: "supplier-" + i,
    name: r.name,
    address: r.address,
    company: r.suppliers,
    deliveryDate: date(r.date),
    amount: amount(r.amount),
    status: r.status,
    createdAt: epoch,
  })),
  orders: (await read("orders")).map((r, i) => ({
    id: "order-" + i,
    name: r.name,
    address: r.address,
    products: r.products,
    date: date(r.order_date),
    price: amount(r.price),
    status: r.status,
    createdAt: date(r.order_date),
    ...uniqueCustomer((c) => c.name === r.name),
  })),
  transactions: (await read("Income-Expenses")).map((r, i) => ({
    id: "transaction-" + i,
    title: r.name,
    amount: amount(r.amount),
    type: r.type,
    createdAt: epoch,
    ...(r.email
      ? { email: r.email, ...uniqueCustomer((c) => c.email === r.email) }
      : {}),
    ...(r.date ? { date: date(r.date) } : {}),
  })),
};
for (const [collection, rows] of Object.entries(data)) {
  let inserted = 0;
  for (const { id, ...record } of rows) {
    try {
      await root.collection(collection).doc(id).create(record);
      inserted++;
    } catch (error) {
      if (error.code !== 6) throw error;
    }
  }
  console.log(`${collection}: ${inserted} imported`);
}
console.log("Firebase administrator and private collections are ready.");
