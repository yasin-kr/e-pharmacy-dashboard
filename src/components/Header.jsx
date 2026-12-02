import { useTranslation } from "../i18n/useTranslation";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { navigation } from "./navigation";
import Icon from "./Icon";
import LogoutBtn from "./LogoutBtn";
import LanguageSwitcher from "./LanguageSwitcher";
export default function Header({ menuOpen, onOpenMenu, onLogout, loggingOut }) {
  const { user, isDemo } = useAuth();
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const title =
    navigation.find((item) => item.path === pathname)?.label || "Dashboard";
  return (
    <header className="header">
      <button
        type="button"
        className="icon-button menu-toggle"
        aria-label={t("Open menu")}
        aria-expanded={menuOpen}
        onClick={onOpenMenu}
      >
        <Icon name="menu" />
      </button>
      <div className="header-titles">
        <Link className="workspace-label" to="/dashboard">
          E-Pharmacy / {t("Dashboard")}
        </Link>
        <h1>{t(title)}</h1>
        <span className="mobile-header-email" title={user?.email}>
          {user?.email}
        </span>
      </div>
      <div className="header-account">
        <span className="header-email" title={user?.email}>
          {user?.email}
        </span>
        {isDemo && <span className="demo-indicator">{t("Demo")}</span>}
      </div>
      <LanguageSwitcher />
      <LogoutBtn
        className="header-logout"
        onLogout={onLogout}
        loggingOut={loggingOut}
      />
    </header>
  );
}
