import { useTranslation } from "../i18n/useTranslation";
export function formatMoney(value, locale = "en-US") {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

export function formatDate(value, short = false, locale = "en-US") {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale, {
    month: short ? "short" : "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function useFormat() {
  const { locale } = useTranslation();
  return {
    formatMoney: (value) => formatMoney(value, locale),
    formatDate: (value, short) => formatDate(value, short, locale),
  };
}
