import assert from "node:assert/strict";
import { test, after } from "node:test";
import { createServer } from "vite";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Render real components without executing effects or touching any API/database.
const vite = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
});
after(async () => {
  await vite.close();
});
const load = (path) => vite.ssrLoadModule("/src/" + path);
const { LanguageContext, LanguageProvider } = await load(
  "i18n/LanguageContext.jsx",
);
const { useTranslation } = await load("i18n/useTranslation.js");
const { translate, errorKey } = await load("i18n/translate.js");
const { MemoryRouter } = await import("react-router-dom");
const { AuthProvider } = await load("context/AuthContext.jsx");
const { DataProvider } = await load("context/DataContext.jsx");
const h = React.createElement;
function render(component, props = {}, language = "tr", route = "/products") {
  const value = {
    language,
    locale: language === "tr" ? "tr-TR" : "en-US",
    t: (key, params) => translate(language, key, params),
    errorText: (error) => translate(language, errorKey(error)),
    setLanguage: () => {},
  };
  return renderToStaticMarkup(
    h(
      LanguageContext.Provider,
      { value },
      h(
        MemoryRouter,
        { initialEntries: [route] },
        h(AuthProvider, null, h(DataProvider, null, h(component, props))),
      ),
    ),
  );
}
test("all locale keys match and Turkish characters remain intact", async () => {
  const en = (await load("i18n/locales/en.js")).default;
  const tr = (await load("i18n/locales/tr.js")).default;
  assert.deepEqual(Object.keys(en).sort(), Object.keys(tr).sort());
  assert.equal(translate("tr", "All products"), "Tüm Ürünler");
  assert.equal(
    translate("tr", "Edit {name}", { name: "Çağrı" }),
    "Çağrı kaydını düzenle",
  );
  assert.equal(
    translate("tr", { key: "{label} is required", params: { label: "Stock" } }),
    "Stok gereklidir",
  );
  assert.equal(
    translate("en", { key: "{label} is required", params: { label: "Stock" } }),
    "Stock is required",
  );
});
test("language initialization handles absent, invalid and unavailable storage", () => {
  function Probe() {
    return h("span", null, useTranslation().language);
  }
  for (const [stored, expected] of [
    [null, "en"],
    ["invalid", "en"],
    ["tr", "tr"],
    ["en", "en"],
  ]) {
    globalThis.localStorage = { getItem: () => stored };
    assert.equal(
      renderToStaticMarkup(h(LanguageProvider, null, h(Probe))),
      `<span>${expected}</span>`,
    );
  }
  globalThis.localStorage = {
    getItem: () => {
      throw new Error("denied");
    },
  };
  assert.equal(
    renderToStaticMarkup(h(LanguageProvider, null, h(Probe))),
    "<span>en</span>",
  );
  delete globalThis.localStorage;
});
test("unknown backend errors never expose technical details", () => {
  assert.equal(
    errorKey(new Error("mongodb://secret@host/database")),
    "Something went wrong. Please try again.",
  );
  assert.equal(
    errorKey("The email or password is incorrect."),
    "Invalid email or password.",
  );
});
test("all list pages and dashboard render in both languages", async () => {
  for (const page of [
    "DashboardPage",
    "AllOrdersPage",
    "AllProductsPage",
    "AllSuppliersPage",
    "CustomersDataPage",
  ]) {
    const Component = (await load("pages/" + page + ".jsx")).default;
    for (const lang of ["en", "tr"]) {
      const html = render(Component, {}, lang);
      assert.ok(html.includes("<table"));
      assert.ok(!html.includes("[object Object]"));
    }
  }
});
test("product and supplier option labels translate without changing API enums", async () => {
  const { ProductForm, SupplierForm, CustomerForm } = await load(
    "components/RecordForms.jsx",
  );
  for (const lang of ["en", "tr"]) {
    const html = render(
      ProductForm,
      { onSubmit: async () => {}, onClose: () => {} },
      lang,
    );
    assert.match(html, /<option value="Medicine"/);
    assert.match(html, /<option value="Skin Care"/);
    if (lang === "tr") assert.match(html, />İlaç<\/option>/);
    const supplier = render(
      SupplierForm,
      { onSubmit: async () => {}, onClose: () => {} },
      lang,
    );
    assert.match(supplier, /<option value="Active"/);
    assert.match(supplier, /<option value="Deactive"/);
    if (lang === "tr") assert.match(supplier, />Pasif<\/option>/);
    assert.ok(
      render(
        CustomerForm,
        { onSubmit: async () => {}, onClose: () => {} },
        lang,
      )
        .toLowerCase()
        .includes('autocomplete="email"'),
    );
  }
});
test("pagination, statuses, initials and login have translated accessible names", async () => {
  const { Pagination, Status, Person, EmptyRow } = await load(
    "components/Table.jsx",
  );
  const pages = render(Pagination, {
    table: { page: 2, pageCount: 4, setPage: () => {} },
  });
  assert.match(pages, /aria-label="Sayfa 2"/);
  assert.match(pages, /aria-current="page"/);
  assert.match(pages, /<span>2<\/span>/);
  assert.match(render(Status, { value: "Shipped" }), /Gönderildi/);
  assert.match(render(Person, { person: { name: "Çağrı Öztürk" } }), /ÇÖ/);
  assert.match(render(EmptyRow, { columns: 6, query: "Derya" }), /Derya/);
  const LoginForm = (await load("components/LoginForm.jsx")).default;
  const login = render(LoginForm);
  assert.match(login, /Şifrenizi girin/);
  assert.match(login, /aria-label="Şifreyi göster"/);
});
test("header uses current route and number/date formatting follows locale", async () => {
  const Header = (await load("components/Header.jsx")).default;
  assert.match(render(Header, {}, "tr", "/orders"), /<h1>Tüm Siparişler<\/h1>/);
  const { formatMoney, formatDate } = await load("utils/format.js");
  assert.equal(formatMoney(1234.5, "tr-TR"), "1.234,50");
  assert.equal(formatMoney(1234.5, "en-US"), "1,234.50");
  assert.match(formatDate("2026-11-30", false, "tr-TR"), /Kasım/);
});

test("last-30-day summary excludes undated, old and future financial records", async () => {
  const { last30Days } = await load("utils/statistics.js");
  const now = Date.UTC(2026, 11, 2);
  const summary = last30Days(
    {
      products: [{ createdAt: now }],
      suppliers: [{ createdAt: 0 }],
      customers: [{ registerDate: "2026-11-25" }],
      transactions: [
        { type: "Income", amount: 10, date: "2026-11-25" },
        { type: "Expense", amount: -3, date: "2026-11-25" },
        { type: "Income", amount: 100 },
        { type: "Income", amount: 100, date: "2020-01-01" },
        { type: "Income", amount: 100, date: "2099-01-01" },
      ],
    },
    now,
  );
  assert.deepEqual(summary, {
    products: 1,
    suppliers: 0,
    customers: 1,
    income: 10,
    expenses: 3,
  });
});

test("semantic badges and primary button text meet AA contrast", () => {
  function luminance(hex) {
    const rgb = hex
      .match(/[a-f0-9]{2}/gi)
      .map((channel) => parseInt(channel, 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }
  for (const [text, background] of [
    ["047857", "e7f8ee"],
    ["b91c1c", "fff1f2"],
    ["6d28d9", "f3edff"],
    ["92400e", "fff7e6"],
    ["1d4ed8", "eff6ff"],
    ["475569", "f1f5f9"],
    ["ffffff", "047857"],
    ["ffffff", "064e3b"],
  ]) {
    const values = [luminance(text), luminance(background)].sort(
      (a, b) => b - a,
    );
    assert.ok(
      (values[0] + 0.05) / (values[1] + 0.05) >= 4.5,
      `${text} on ${background}`,
    );
  }
});
