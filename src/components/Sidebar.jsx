import Logo from "./Logo";
import { useTranslation } from "../i18n/useTranslation";
import { useEffect, useRef } from "react";
import Icon from "./Icon";
import SidebarMenu from "./SidebarMenu";
import LogoutBtn from "./LogoutBtn";

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <Logo />
      <SidebarMenu />
    </aside>
  );
}

export function MobileMenu({ onClose, onLogout, loggingOut }) {
  const { t } = useTranslation();
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = "hidden";
    const media = window.matchMedia("(min-width: 1100px)");
    const closeOnDesktop = (event) => {
      if (event.matches) onClose();
    };
    media.addEventListener("change", closeOnDesktop);
    return () => {
      element.close();
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
      media.removeEventListener("change", closeOnDesktop);
    };
  }, [onClose]);
  return (
    <dialog
      ref={dialog}
      className="menu-drawer"
      aria-label={t("Navigation menu")}
      onCancel={onClose}
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          event.clientX > event.currentTarget.getBoundingClientRect().right
        )
          onClose();
      }}
    >
      <button
        type="button"
        className="icon-button drawer-close"
        aria-label={t("Close menu")}
        onClick={onClose}
      >
        <Icon name="close" />
      </button>
      <Logo />
      <SidebarMenu onNavigate={onClose} />
      <LogoutBtn
        className="drawer-logout"
        onLogout={onLogout}
        loggingOut={loggingOut}
      />
    </dialog>
  );
}
