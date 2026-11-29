import { useTranslation } from "../i18n/useTranslation";
import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import Header from "./Header";
import Sidebar, { MobileMenu } from "./Sidebar";
import { navigation } from "./navigation";
import { LoadingState } from "./Table";

export default function SharedLayout() {
  const { t, errorText } = useTranslation();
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
    document.title = `${t(title)} | E-Pharmacy`;
  }, [title, t]);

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
        {t("Skip to content")}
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
        <div className="page-intro">
          <p>
            {t(
              {
                "/orders": "Review customer orders and delivery statuses.",
                "/products":
                  "Keep your product catalogue and stock up to date.",
                "/suppliers": "Manage supplier records and deliveries.",
                "/customers": "View and maintain your customer records.",
              }[location.pathname] || "Your pharmacy at a glance.",
            )}
          </p>
        </div>
        {logoutError && (
          <div className="error-banner" role="alert">
            {errorText(logoutError)}
          </div>
        )}
        {refreshError && (
          <div className="error-banner" role="alert">
            <p>{errorText(refreshError)}</p>
            <button
              className="retry-link"
              onClick={() => reload({ background: true })}
            >
              {t("Refresh data")}
            </button>
          </div>
        )}
        {loading ? (
          <LoadingState label={t("Loading pharmacy data…")} />
        ) : error ? (
          <div className="error-state" role="alert">
            <h2>{t("Unable to load your data")}</h2>
            <p>{errorText(error)}</p>
            <button className="button button-primary" onClick={() => reload()}>
              {t("Try again")}
            </button>
          </div>
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  );
}
