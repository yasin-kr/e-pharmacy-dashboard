import { useTranslation } from "../i18n/useTranslation";
import { NavLink, useLocation } from "react-router-dom";
import Icon from "./Icon";
import { navigation } from "./navigation";

export default function SidebarMenu({ onNavigate }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  return (
    <nav aria-label={t("Main navigation")} className="navigation">
      {navigation.map(({ path, label, icon }) => (
        <NavLink
          key={path}
          to={path}
          aria-label={t(label)}
          title={t(label)}
          aria-current={
            path === "/dashboard" && pathname === "/home" ? "page" : undefined
          }
          onClick={onNavigate}
          className={({ isActive }) =>
            `nav-link${isActive || (path === "/dashboard" && pathname === "/home") ? " active" : ""}`
          }
        >
          <Icon name={icon} />
          <span className="nav-tooltip">{t(label)}</span>
        </NavLink>
      ))}
    </nav>
  );
}
