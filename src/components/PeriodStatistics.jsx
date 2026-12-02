import { useTranslation } from "../i18n/useTranslation";
import { useFormat } from "../utils/format";
export default function PeriodStatistics({ summary }) {
  const { t, locale } = useTranslation();
  const { formatMoney } = useFormat();
  return (
    <section className="period-statistics" aria-labelledby="period-title">
      <h2 id="period-title">{t("Last 30 days")}</h2>
      <dl>
        {[
          ["New products", summary.products],
          ["New suppliers", summary.suppliers],
          ["New customers", summary.customers],
          ["Income", formatMoney(summary.income)],
          ["Expense", formatMoney(summary.expenses)],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{t(label)}</dt>
            <dd>
              {typeof value === "number" ? value.toLocaleString(locale) : value}
            </dd>
          </div>
        ))}
      </dl>
      <p>{t("Undated transactions are excluded.")}</p>
    </section>
  );
}
