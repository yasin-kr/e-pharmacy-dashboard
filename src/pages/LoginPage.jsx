import { useEffect } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "../i18n/useTranslation";
import Icon from "../components/Icon";
import LanguageSwitcher from "../components/LanguageSwitcher";
import LoginForm from "../components/LoginForm";
import { LoadingState } from "../components/Table";
export default function LoginPage() {
  const { user, loading } = useAuth();
  const { t } = useTranslation();
  useEffect(() => {
    document.title = t("Log in") + " | E-Pharmacy";
  }, [t]);
  if (loading) return <LoadingState label={t("Restoring your session…")} />;
  if (user) return <Navigate to="/home" replace />;
  return (
    <main className="login-page">
      <svg
        className="login-waves"
        viewBox="0 0 1440 1000"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="login-wave" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#d1fae5" />
            <stop offset="1" stopColor="#059669" stopOpacity=".3" />
          </linearGradient>
        </defs>
        <path
          d="M-100 800C280 440 650 1140 1000 680S1540 500 1580 1100H-100Z"
          fill="url(#login-wave)"
        />
        <path
          d="M-100 870C300 500 690 1170 1030 750S1480 550 1560 1010"
          fill="none"
          stroke="white"
          strokeOpacity=".7"
          strokeWidth="2"
        />
        <path
          d="M800-100C950 300 1100 40 1500 400V-100Z"
          fill="white"
          opacity=".35"
        />
      </svg>
      <div className="login-topbar">
        <Link to="/" className="login-brand" aria-label={t("E-Pharmacy home")}>
          <Icon name="logo" />
          <span>E-Pharmacy</span>
        </Link>
        <LanguageSwitcher />
      </div>
      <div className="login-content">
        <div className="login-intro">
          <p className="login-eyebrow">E-PHARMACY / {t("WORKSPACE")}</p>
          <h1>
            {t("Your pharmacy,")}
            <br />
            <span>{t("in focus.")}</span>
          </h1>
          <svg
            className="hero-underline"
            viewBox="0 0 360 18"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="login-underline">
                <stop stopColor="#22c55e" />
                <stop offset="1" stopColor="#064e3b" />
              </linearGradient>
            </defs>
            <path
              d="M3 12Q160-5 356 10"
              stroke="url(#login-underline)"
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
          <p className="login-description">
            {t(
              "Manage products, suppliers and customer records in one workspace.",
            )}
          </p>
          <div className="login-artwork" aria-hidden="true">
            <div className="artwork-orbit" />
            <img
              className="login-pill"
              src="/images/pill.svg"
              width="184"
              height="177"
              alt=""
            />
            <span className="medical-capsule" />
            <Icon name="logo" className="medical-cross" />
          </div>
        </div>
        <section className="login-panel" aria-labelledby="login-panel-title">
          <div className="login-logo-box">
            <Icon name="logo" />
          </div>
          <h2 id="login-panel-title">{t("Welcome back")}</h2>
          <p className="login-panel-description">
            {t("Log in to manage your pharmacy.")}
          </p>
          <LoginForm />
        </section>
      </div>
    </main>
  );
}
