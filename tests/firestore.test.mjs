import { readFile } from "node:fs/promises";
import { test, before, after } from "node:test";
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from "@firebase/rules-unit-testing";
import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
  deleteField,
} from "firebase/firestore";
let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-e-pharmacy",
    firestore: {
      rules: await readFile("firestore.rules", "utf8"),
      host: "127.0.0.1",
      port: 8080,
    },
  });
});
after(async () => {
  await env?.cleanup();
});
const valid = () => ({
  name: "Medicine",
  category: "Medicine",
  stock: 3,
  supplier: "Supplier",
  price: 10,
  createdAt: serverTimestamp(),
});
test("private collections reject guests, other owners and non-admin accounts", async () => {
  for (const context of [
    env.unauthenticatedContext(),
    env.authenticatedContext("other", { admin: true }),
    env.authenticatedContext("owner"),
  ]) {
    const db = context.firestore();
    for (const name of [
      "products",
      "suppliers",
      "customers",
      "orders",
      "transactions",
    ])
      await assertFails(getDocs(collection(db, "users/owner/" + name)));
    await assertFails(
      setDoc(doc(db, "users/owner/products/forbidden"), valid()),
    );
    await assertFails(setDoc(doc(db, "users/owner"), { admin: true }));
  }
});
test("product writes enforce validation, immutable dates and strict fields", async () => {
  const db = env.authenticatedContext("owner", { admin: true }).firestore();
  const ref = doc(db, "users/owner/products/medicine");
  await assertSucceeds(setDoc(ref, valid()));
  await assertSucceeds(getDocs(collection(db, "users/owner/products")));
  await assertSucceeds(updateDoc(ref, { stock: 5 }));
  for (const change of [
    { stock: -1 },
    { stock: 1.5 },
    { name: "x".repeat(121) },
    { name: 3 },
    { name: deleteField() },
    { category: "Invalid" },
    { owner: "other" },
    { createdAt: Timestamp.fromMillis(0) },
    { price: 1e20 },
    { extra: true },
  ])
    await assertFails(updateDoc(ref, change));
  await assertFails(
    setDoc(doc(db, "users/owner/products/old"), {
      ...valid(),
      createdAt: Timestamp.fromMillis(0),
    }),
  );
  await assertSucceeds(deleteDoc(ref));
});
test("supplier CRUD matches UI and rejects invalid dates and status", async () => {
  const db = env.authenticatedContext("owner", { admin: true }).firestore();
  const ref = doc(db, "users/owner/suppliers/supplier");
  await assertSucceeds(
    setDoc(ref, {
      name: "Supplier",
      address: "Address",
      company: "Company",
      deliveryDate: Timestamp.now(),
      amount: 10,
      status: "Active",
      createdAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(updateDoc(ref, { status: "Deactive" }));
  await assertFails(updateDoc(ref, { deliveryDate: "2026-02-30" }));
  await assertFails(updateDoc(ref, { status: "Admin" }));
  await assertFails(deleteDoc(ref));
});
test("customers cannot alter balances; orders and transactions are read-only", async () => {
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "users/owner/customers/customer"), {
      name: "Customer",
      email: "customer@example.com",
      address: "Address",
      phone: "+905551234567",
      registerDate: Timestamp.now(),
      spent: 10,
      createdAt: Timestamp.now(),
    });
  });
  const db = env.authenticatedContext("owner", { admin: true }).firestore();
  const ref = doc(db, "users/owner/customers/customer");
  await assertSucceeds(updateDoc(ref, { name: "Updated" }));
  await assertFails(updateDoc(ref, { spent: 0 }));
  await assertFails(updateDoc(ref, { email: "invalid" }));
  for (const name of ["orders", "transactions"]) {
    await assertSucceeds(getDocs(collection(db, "users/owner/" + name)));
    await assertFails(
      setDoc(doc(db, "users/owner/" + name + "/fake"), { amount: 10 }),
    );
  }
});
