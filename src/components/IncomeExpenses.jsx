import { useTranslation } from "../i18n/useTranslation";
import { Status } from "./Table";
import { useFormat } from "../utils/format";

export default function IncomeExpenses({ transactions }) {
  const { t } = useTranslation();
  const { formatMoney } = useFormat();
  return (
    <section
      className="table-panel transactions-panel"
      aria-labelledby="transactions-title"
    >
      <h2 id="transactions-title" className="panel-title">
        {t("Income/Expenses")}
      </h2>
      <div className="transactions-content">
        <p className="transactions-date">{t("Latest transactions")}</p>
        <table
          className="transactions-list"
          aria-label={t("Income and expenses")}
        >
          <thead className="sr-only">
            <tr>
              <th scope="col">{t("Type")}</th>
              <th scope="col">{t("Title / Email")}</th>
              <th scope="col">{t("Amount")}</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((transaction) => (
              <tr key={transaction.id}>
                <td>
                  <Status value={transaction.type} />
                </td>
                <td className="transaction-title">
                  {transaction.title}
                  {transaction.email && <small>{transaction.email}</small>}
                </td>
                <td
                  className={`transaction-amount amount-${transaction.type.toLowerCase()}`}
                >
                  {transaction.amount >= 0 ? "+" : "-"}
                  {formatMoney(Math.abs(transaction.amount))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!transactions.length && (
          <div className="empty-state">
            <p>{t("No transactions yet")}</p>
          </div>
        )}
      </div>
    </section>
  );
}
