import { useEffect } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Icon from "../components/Icon";
import LoginForm from "../components/LoginForm";
import { LoadingState } from "../components/Table";

export default function LoginPage() {
  const { user, loading } = useAuth();
  useEffect(() => {
    document.title = "Log in | E-Pharmacy";
  }, []);
  if (loading) return <LoadingState label="Restoring your session..." />;
  if (user) return <Navigate to="/home" replace />;
  return (
    <main className="login-page">
      <Link to="/" className="login-brand" aria-label="E-Pharmacy home">
        <Icon name="logo" />
        <span>E-Pharmacy</span>
      </Link>
      <div className="login-content">
        <div className="login-intro">
          <img
            className="login-pill"
            src="/images/pill.png"
            width="184"
            height="177"
            alt=""
            fetchPriority="high"
          />
          <h1>
            Your medication,
            <br />
            delivered Say goodbye
            <br />
            to all <span>your healthcare</span>
            <br />
            worries with us
          </h1>
        </div>
        <LoginForm />
      </div>
      <div className="login-decoration" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </main>
  );
}
