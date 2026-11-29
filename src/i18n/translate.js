import en from "./locales/en";
import tr from "./locales/tr";
export function translate(language, key, params = {}) {
  if (key && typeof key === "object")
    return translate(
      language,
      key.key,
      Object.fromEntries(
        Object.entries(key.params || {}).map(([name, value]) => [
          name,
          name === "label" ? translate(language, value) : value,
        ]),
      ),
    );
  const message = (language === "tr" ? tr[key] : en[key]) ?? en[key] ?? key;
  return String(message).replace(/\{(\w+)\}/g, (_, name) =>
    String(params[name] ?? "{" + name + "}"),
  );
}
export function errorKey(error) {
  const message = typeof error === "string" ? error : error?.message;
  if (
    /invalid.*(email|password)|incorrect.*(email|password)|(email|password).*incorrect/i.test(
      message || "",
    )
  )
    return "Invalid email or password.";
  if (
    [
      "The service is temporarily unavailable. Please try again shortly.",
      "Unable to connect to the pharmacy service. Please try again later.",
    ].includes(message)
  )
    return message;
  return "Something went wrong. Please try again.";
}
