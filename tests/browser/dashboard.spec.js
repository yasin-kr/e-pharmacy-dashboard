import { test, expect } from "@playwright/test";
import { HtmlValidate } from "html-validate";
const validator = new HtmlValidate({
  extends: ["html-validate:standard"],
  rules: {
    "svg-focusable": "off",
    "no-inline-style": "off",
    "prefer-native-element": "off",
  },
});
async function login(page) {
  await page.goto("/products");
  await expect(page).toHaveURL(/\/login$/);
  await page
    .getByLabel("Email address", { exact: true })
    .fill("vendor@gmail.com");
  await page.getByLabel("Password", { exact: true }).fill("Integration123!");
  await page.getByRole("button", { name: "Log In Now" }).click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(
    page.getByRole("heading", { name: "Recent Customers" }),
  ).toBeVisible();
}
test("API-backed CRUD, filtering, customer detail, reload and logout", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await login(page);
  await page.goto("/products");
  await page.getByRole("button", { name: "Add a new product" }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Product Info", { exact: true })
    .fill("Browser test medicine");
  await dialog.getByLabel("Category", { exact: true }).selectOption("Medicine");
  await dialog.getByLabel("Stock", { exact: true }).fill("8");
  await dialog
    .getByLabel("Suppliers", { exact: true })
    .fill("Browser supplier");
  await dialog.getByLabel("Price", { exact: true }).fill("12.50");
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(
    page.getByText("Browser test medicine", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Edit Browser test medicine", exact: true })
    .click();
  await dialog
    .getByLabel("Product Info", { exact: true })
    .fill("Browser updated medicine");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.getByPlaceholder("Product Name").fill("Browser updated");
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page
    .getByRole("button", {
      name: "Delete Browser updated medicine",
      exact: true,
    })
    .click();
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(/No results for/)).toBeVisible();
  await page.goto("/suppliers");
  await page.getByRole("button", { name: "Add a new supplier" }).click();
  for (const [label, value] of [
    ["Suppliers Info", "Browser supplier"],
    ["Address", "Test address"],
    ["Company", "Test company"],
    ["Delivery date", "2026-12-02"],
    ["Amount", "100"],
  ])
    await dialog.getByLabel(label, { exact: true }).fill(value);
  await dialog.getByLabel("Status", { exact: true }).selectOption("Active");
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await expect(dialog).toBeHidden();
  await page
    .getByRole("button", { name: "Edit Browser supplier", exact: true })
    .click();
  await dialog.getByLabel("Company", { exact: true }).fill("Updated company");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(
    page.getByText("Updated company", { exact: true }),
  ).toBeVisible();
  await page.goto("/customers");
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page).toHaveURL(/page=2/);
  await page.locator("tbody .person-button").first().click();
  await expect(
    dialog.getByRole("heading", { name: "Order history" }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("heading", { name: "Income/Expenses" }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("button", { name: "Log out", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/customers");
  await expect(page).toHaveURL(/\/login$/);
  expect(errors).toEqual([]);
});
for (const width of [320, 375, 768, 1440])
  test(`responsive, semantic HTML and console at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await login(page);
    for (const route of [
      "/dashboard",
      "/orders",
      "/products",
      "/suppliers",
      "/customers",
    ]) {
      await page.goto(route);
      await expect(page.locator("table").first()).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const report = await validator.validateString(await page.content());
      expect(
        report.results.flatMap((r) =>
          r.messages
            .filter((m) => m.severity === 2)
            .map((m) => `${m.ruleId}: ${m.message}`),
        ),
      ).toEqual([]);
      await page.screenshot({
        path: `test-results/${width}-${route.slice(1)}.png`,
        fullPage: true,
      });
    }
    if (width < 1100) {
      await page.getByRole("button", { name: "Open menu" }).click();
      await page
        .getByRole("dialog")
        .getByRole("link", { name: "All products", exact: true })
        .click();
      await expect(page).toHaveURL(/\/products$/);
    }
    await page.goto("/products");
    await page.getByRole("button", { name: "Add a new product" }).click();
    const modal = page.getByRole("dialog");
    const bounds = await modal.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
    await modal.getByRole("button", { name: "Cancel", exact: true }).click();
    expect(errors).toEqual([]);
  });
