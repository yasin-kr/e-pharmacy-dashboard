import "dotenv/config";
import assert from "node:assert/strict";
const base = "https://e-pharmacy-api-na5j.onrender.com/api";
async function call(path, options = {}) {
  return fetch(base + path, { ...options, signal: AbortSignal.timeout(55000) });
}
const health = await call("/health");
assert.equal(health.status, 200);
console.log("API health:", await health.json());
assert.equal((await call("/products")).status, 401);
const login = await call("/user/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  }),
});
assert.equal(
  login.status,
  200,
  "Existing .env credentials must authenticate against the deployed API",
);
const { token } = await login.json();
const headers = { Authorization: "Bearer " + token };
try {
  for (const path of [
    "/user/user-info",
    "/dashboard",
    "/products",
    "/orders",
    "/suppliers",
    "/customers",
  ])
    assert.equal((await call(path, { headers })).status, 200, path);
} finally {
  assert.equal((await call("/user/logout", { headers })).status, 200);
}
assert.equal((await call("/products", { headers })).status, 401);
console.log(
  "Live API login, six protected resources, logout and token invalidation passed.",
);
