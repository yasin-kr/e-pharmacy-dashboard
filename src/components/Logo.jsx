import { useTranslation } from "../i18n/useTranslation";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";

export default function Logo() {
  const { t } = useTranslation();
  const { user } = useAuth();
  return (
    <Link
      className="header-logo"
      to={user ? "/home" : "/login"}
      aria-label={t("E-Pharmacy home")}
    >
      <Icon name="logo" />
      <span>E-Pharmacy</span>
    </Link>
  );
}
