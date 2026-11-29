import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";

export default function Logo() {
  const { user } = useAuth();
  return (
    <Link
      className="header-logo"
      to={user ? "/home" : "/login"}
      aria-label="E-Pharmacy home"
    >
      <Icon name="logo" />
    </Link>
  );
}
