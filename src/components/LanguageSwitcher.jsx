import { useTranslation } from "../i18n/useTranslation";
export default function LanguageSwitcher() {
  const { language, setLanguage } = useTranslation();
  return (
    <div
      className="language-switcher"
      role="group"
      aria-label={language === "tr" ? "Dil seçimi" : "Language selection"}
    >
      {["en", "tr"].map((code) => (
        <button
          type="button"
          key={code}
          className={language === code ? "active" : ""}
          lang={code}
          aria-label={code === "en" ? "English" : "Türkçe"}
          aria-pressed={language === code}
          onClick={() => setLanguage(code)}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
