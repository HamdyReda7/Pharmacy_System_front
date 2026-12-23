import { useState, useRef, useEffect } from "react";
import useTranslation from "../../../../hooks/useTranslation";
import { useAuth } from "../../../../context/AuthContext";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FiMenu,
  FiGlobe,
  FiUser,
  FiChevronDown,
  FiLogOut,
} from "react-icons/fi";
import NotificationCenter from "../../../../components/NotificationCenter/NotificationCenter";
import "./Navbar.css";

export default function Navbar({ toggleMobileSidebar }) {
  const { t, language, toggleLanguage } = useTranslation();
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isRTL = language === "ar";

  const [menuOpen, setMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.image]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === "/dashboard") return t("dashboard.dashboard");
    if (path.startsWith("/dashboard/delivery-orders"))
      return t("dashboard.deliveryOrders");
    if (path.startsWith("/dashboard/prescriptions"))
      return t("dashboard.prescriptions");
    if (path.startsWith("/dashboard/sales-returns"))
      return t("dashboard.salesReturns");
    if (path.startsWith("/dashboard/offline-invoices"))
      return t("dashboard.offlineInvoices");
    if (path.startsWith("/dashboard/customers"))
      return t("dashboard.customers");
    if (path.startsWith("/dashboard/suppliers"))
      return t("dashboard.suppliers");
    if (path.startsWith("/dashboard/purchases"))
      return t("dashboard.purchases");
    if (path.startsWith("/dashboard/employees"))
      return t("dashboard.employees");
    if (path.startsWith("/dashboard/salaries")) return t("dashboard.salaries");
    if (path.startsWith("/dashboard/products")) return t("dashboard.products");
    if (path.startsWith("/dashboard/batches")) return t("dashboard.batches");
    if (path.startsWith("/dashboard/categories"))
      return t("dashboard.categories");
    if (path.startsWith("/dashboard/notifications"))
      return t("notificationsPage.title");
    if (path.startsWith("/dashboard/profile")) return t("dashboard.profile");
    if (path.startsWith("/dashboard/settings")) return t("dashboard.settings");
    return t("dashboard.dashboard");
  };

  const handleGoProfile = () => {
    setMenuOpen(false);
    navigate("/dashboard/profile");
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate("/login");
  };

  const roleSubtitle = t("adminProfilePage.systemAdmin");

  return (
    <header className="dashboard-navbar" aria-label="Dashboard Top Navigation">
      {/* Left Section: Menu trigger and Page Title */}
      <div className="navbar-left">
        <button
          type="button"
          className="mobile-sidebar-toggle"
          onClick={toggleMobileSidebar}
          aria-label="Open navigation menu"
        >
          <FiMenu size={22} />
        </button>

        <h2 className="navbar-page-title">{getPageTitle()}</h2>
      </div>

      {/* Right Section: Language Pill & Admin Dropdown */}
      <div className="navbar-right">
        {/* Improved Language Toggle Pill */}
        <button
          type="button"
          className="navbar-lang-pill"
          onClick={toggleLanguage}
          aria-label="Toggle language"
          title={isRTL ? "Switch to English" : "التبديل إلى العربية"}
        >
          <FiGlobe size={16} />
          <span className="lang-pill-text">
            {isRTL ? "EN" : "العربية"}
          </span>
        </button>

        {/* Notifications Bell & Popover */}
        <NotificationCenter showViewAll />

        {/* Admin Profile Dropdown */}
        <div className="navbar-profile-dropdown-wrapper" ref={dropdownRef}>
          <button
            type="button"
            className={`navbar-user-profile ${menuOpen ? "is-open" : ""}`}
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="User profile settings"
          >
            <div className="profile-avatar">
              {user?.image && !avatarError ? (
                <img
                  src={user.image}
                  alt={user.name || "Admin"}
                  className="profile-avatar-img"
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <FiUser size={18} />
              )}
            </div>

            <div className="profile-text-group">
              <span className="profile-username">
                {user?.name || "Admin"}
              </span>
              <span className="profile-role-subtitle">{roleSubtitle}</span>
            </div>

            <FiChevronDown
              size={15}
              className={`profile-chevron ${menuOpen ? "rotated" : ""}`}
            />
          </button>

          {menuOpen && (
            <div className="navbar-profile-menu" role="menu">
              <button
                type="button"
                className="navbar-profile-menu-item"
                role="menuitem"
                onClick={handleGoProfile}
              >
                <FiUser size={15} />
                <span>{t("dashboard.profile")}</span>
              </button>

              <div className="navbar-profile-menu-divider" />

              <button
                type="button"
                className="navbar-profile-menu-item danger"
                role="menuitem"
                onClick={handleLogout}
              >
                <FiLogOut size={15} />
                <span>{t("dashboard.logout")}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
