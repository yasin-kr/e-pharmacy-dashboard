import "dotenv/config";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
const url = process.env.LIVE_URL || "https://e-pharmacy-yasin-kr.web.app";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
try {
  await page.goto(url + "/products");
  await page.waitForURL("**/login");
  await page
    .getByLabel("Email address", { exact: true })
    .fill(process.env.ADMIN_EMAIL);
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Log In Now" }).click();
  await page.waitForURL("**/home");
  await page.getByRole("heading", { name: "Recent Customers" }).waitFor();
  const name = "Verification " + Date.now();
  await page.goto(url + "/products");
  await page.getByRole("button", { name: "Add a new product" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Product Info", { exact: true }).fill(name);
  await dialog.getByLabel("Category", { exact: true }).selectOption("Medicine");
  await dialog.getByLabel("Stock", { exact: true }).fill("1");
  await dialog.getByLabel("Suppliers", { exact: true }).fill("Verification");
  await dialog.getByLabel("Price", { exact: true }).fill("1");
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  await page.reload();
  await page.getByText(name, { exact: true }).waitFor();
  await page.getByRole("button", { name: "Edit " + name, exact: true }).click();
  await dialog.getByLabel("Stock", { exact: true }).fill("2");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  await page
    .getByRole("button", { name: "Delete " + name, exact: true })
    .click();
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  for (const width of [320, 375, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const route of [
      "dashboard",
      "orders",
      "products",
      "suppliers",
      "customers",
    ]) {
      await page.goto(url + "/" + route);
      await page.locator("table").first().waitFor();
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
    }
  }
  await page.locator("tbody .person-button").first().click();
  await dialog.getByRole("heading", { name: "Order history" }).waitFor();
  await dialog.getByRole("heading", { name: "Income/Expenses" }).waitFor();
  await dialog.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("button", { name: "Log out", exact: true }).click();
  await page.waitForURL("**/login");
  await page.goto(url + "/dashboard");
  await page.waitForURL("**/login");
  assert.deepEqual(errors, []);
  console.log(
    "Live Firebase login, private routes, product CRUD, persistence, customer detail, 20 responsive page checks and logout passed; no console errors.",
  );
} finally {
  await browser.close();
}
