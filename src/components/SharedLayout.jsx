import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import Header from "./Header";
import Sidebar, { MobileMenu } from "./Sidebar";
import { navigation } from "./navigation";
import { LoadingState } from "./Table";

export default function SharedLayout() {
  const { logout } = useAuth();
  const { loading, error, refreshError, reload } = useData();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const location = useLocation();
  const navigate = useNavigate();
  const title =
    navigation.find((item) => item.path === location.pathname)?.label ||
    "Dashboard";

  useEffect(() => {
    document.title = `${title} | E-Pharmacy`;
  }, [title]);

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError("");
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (failure) {
      setLogoutError(
        failure?.message || "Unable to log out. Please try again.",
      );
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Header
        menuOpen={menuOpen}
        onOpenMenu={() => setMenuOpen(true)}
        onLogout={handleLogout}
        loggingOut={loggingOut}
      />
      <Sidebar />
      {menuOpen && (
        <MobileMenu
          onClose={closeMenu}
          onLogout={handleLogout}
          loggingOut={loggingOut}
        />
      )}
      <main
        id="main-content"
        className={`main-content ${["/home", "/dashboard"].includes(location.pathname) ? "dashboard-main" : ""}`}
      >
        {logoutError && (
          <div className="error-banner" role="alert">
            {logoutError}
          </div>
        )}
        {refreshError && (
          <div className="error-banner" role="alert">
            <p>{refreshError}</p>
            <button
              className="retry-link"
              onClick={() => reload({ background: true })}
            >
              Refresh data
            </button>
          </div>
        )}
        {loading ? (
          <LoadingState label="Loading pharmacy data…" />
        ) : error ? (
          <div className="error-state" role="alert">
            <h2>Unable to load your data</h2>
            <p>{error}</p>
            <button className="button button-primary" onClick={() => reload()}>
              Try again
            </button>
          </div>
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  );
}
