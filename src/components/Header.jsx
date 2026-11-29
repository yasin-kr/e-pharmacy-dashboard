import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";
import Logo from "./Logo";
import LogoutBtn from "./LogoutBtn";

export default function Header({ menuOpen, onOpenMenu, onLogout, loggingOut }) {
  const { user, isDemo } = useAuth();
  return (
    <header className="header">
      <button
        type="button"
        className="icon-button menu-toggle"
        aria-label="Open menu"
        aria-expanded={menuOpen}
        onClick={onOpenMenu}
      >
        <Icon name="menu" />
      </button>
      <Logo />
      <div className="header-titles">
        <h1>Medicine Store</h1>
        <div className="breadcrumbs">
          <Link to="/dashboard">Dashboard</Link>
          <span aria-hidden="true">/</span>
          <span className="header-email" title={user?.email}>
            {user?.email}
          </span>
        </div>
      </div>
      {isDemo && (
        <span
          className="demo-indicator"
          title="Changes are saved in this browser"
        >
          Demo
        </span>
      )}
      <LogoutBtn
        className="header-logout"
        onLogout={onLogout}
        loggingOut={loggingOut}
      />
    </header>
  );
}
