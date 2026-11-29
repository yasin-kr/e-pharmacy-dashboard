import Icon from "./Icon";

export default function LogoutBtn({ className = "", onLogout, loggingOut }) {
  return (
    <button
      type="button"
      className={`logout-button ${className}`}
      aria-label="Log out"
      title="Log out"
      disabled={loggingOut}
      aria-busy={loggingOut}
      onClick={onLogout}
    >
      <Icon name="logout" />
    </button>
  );
}
