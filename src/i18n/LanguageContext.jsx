import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { translate, errorKey } from "./translate";
export const LanguageContext = createContext(null);
export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      return localStorage.getItem("e-pharmacy-language") === "tr" ? "tr" : "en";
    } catch {
      return "en";
    }
  });
  const setLanguage = useCallback((value) => {
    if (!["en", "tr"].includes(value)) return;
    setLanguageState(value);
    try {
      localStorage.setItem("e-pharmacy-language", value);
    } catch {
      /* Storage is optional. */
    }
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const value = useMemo(
    () => ({
      language,
      setLanguage,
      locale: language === "tr" ? "tr-TR" : "en-US",
      t: (key, params) => translate(language, key, params),
      errorText: (error) => translate(language, errorKey(error)),
    }),
    [language, setLanguage],
  );
  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}
