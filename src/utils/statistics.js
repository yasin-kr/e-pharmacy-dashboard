export function last30Days(data, now = Date.now()) {
  const from = now - 30 * 86400000;
  const time = (value) =>
    value?.toMillis?.() ??
    (typeof value === "number" ? value : Date.parse(value));
  const recent = (value) => {
    const date = time(value);
    return date >= from && date <= now;
  };
  const transactions = data.transactions.filter((item) => recent(item.date));
  return {
    products: data.products.filter((item) => recent(item.createdAt)).length,
    suppliers: data.suppliers.filter((item) => recent(item.createdAt)).length,
    customers: data.customers.filter((item) => recent(item.registerDate))
      .length,
    income: transactions
      .filter((item) => item.type === "Income")
      .reduce((sum, item) => sum + Math.abs(item.amount), 0),
    expenses: transactions
      .filter((item) => item.type === "Expense")
      .reduce((sum, item) => sum + Math.abs(item.amount), 0),
  };
}
