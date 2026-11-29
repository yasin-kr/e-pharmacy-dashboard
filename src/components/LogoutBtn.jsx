import { useTranslation } from "../i18n/useTranslation";
import Icon from "./Icon";

export default function LogoutBtn({ className = "", onLogout, loggingOut }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className={`logout-button ${className}`}
      aria-label={t("Log out")}
      title={t("Log out")}
      disabled={loggingOut}
      aria-busy={loggingOut}
      onClick={onLogout}
    >
      <Icon name="logout" />
    </button>
  );
}
