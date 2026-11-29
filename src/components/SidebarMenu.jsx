import { NavLink, useLocation } from "react-router-dom";
import Icon from "./Icon";
import { navigation } from "./navigation";

export default function SidebarMenu({ onNavigate }) {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Main navigation" className="navigation">
      {navigation.map(({ path, label, icon }) => (
        <NavLink
          key={path}
          to={path}
          aria-label={label}
          title={label}
          aria-current={
            path === "/dashboard" && pathname === "/home" ? "page" : undefined
          }
          onClick={onNavigate}
          className={({ isActive }) =>
            `nav-link${isActive || (path === "/dashboard" && pathname === "/home") ? " active" : ""}`
          }
        >
          <Icon name={icon} />
          <span className="nav-tooltip">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
