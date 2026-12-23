import { useState, useRef, useEffect } from "react";
import { NavLink, Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  FiActivity,
  FiBell,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiClipboard,
  FiFileText,
  FiFolder,
  FiGlobe,
  FiGrid,
  FiLayers,
  FiLogOut,
  FiMenu,
  FiPackage,
  FiRepeat,
  FiShoppingBag,
  FiTruck,
  FiUser,
} from "react-icons/fi";
import useTranslation from "../../../hooks/useTranslation";
import { useAuth } from "../../../context/AuthContext";
import {
  pharmacistPharmacyService,
  resetPharmacistPharmacyCache,
} from "../../../services/pharmacistPharmacyService";
import { getLocalizedPharmacyName } from "../../../utils/pharmacyName";
import { getTranslatedRoleLabel } from "../../../utils/roleRedirect";
import NotificationCenter from "../../../components/NotificationCenter/NotificationCenter";
import "../DashboardLayout/DashboardLayout.css";
import "../DashboardLayout/Sidebar/Sidebar.css";
import "../DashboardLayout/Navbar/Navbar.css";
import "./PharmacistLayout.css";

const PHARMACIST_MENU = [
  { path: "/pharmacist-dashboard", labelKey: "pharmacistDashboard.overview", icon: FiGrid, end: true },
  { path: "/pharmacist-dashboard/products", labelKey: "pharmacistDashboard.products", icon: FiPackage },
  { path: "/pharmacist-dashboard/categories", labelKey: "dashboard.categories", icon: FiFolder },
  { path: "/pharmacist-dashboard/purchases", labelKey: "pharmacistDashboard.purchases", icon: FiFileText },
  { path: "/pharmacist-dashboard/suppliers", labelKey: "pharmacistDashboard.suppliers", icon: FiTruck },
  { path: "/pharmacist-dashboard/batches", labelKey: "pharmacistDashboard.batches", icon: FiLayers },
  { path: "/pharmacist-dashboard/stock-movements", labelKey: "pharmacistDashboard.stockMovements", icon: FiRepeat },
  { path: "/pharmacist-dashboard/orders", labelKey: "pharmacistDashboard.orders", icon: FiShoppingBag },
  { path: "/pharmacist-dashboard/prescriptions", labelKey: "pharmacistDashboard.prescriptions", icon: FiClipboard },
  { path: "/pharmacist-dashboard/notifications", labelKey: "pharmacistDashboard.notifications", icon: FiBell },
  { path: "/pharmacist-dashboard/profile", labelKey: "pharmacistDashboard.profile", icon: FiUser },
];

export default function PharmacistLayout() {
  const { t, language, toggleLanguage } = useTranslation();
  const { user, token, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isRTL = language === "ar";

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);
  const [pharmacyInfo, setPharmacyInfo] = useState(null);
  const [loadingPharmacy, setLoadingPharmacy] = useState(Boolean(token));
  const [failedLogoUrl, setFailedLogoUrl] = useState(null);
  const dropdownRef = useRef(null);
  const avatarError = Boolean(user?.image && failedAvatarUrl === user.image);

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(async () => {
      if (!token) {
        if (!ignore) {
          setPharmacyInfo(null);
          setLoadingPharmacy(false);
        }
        return;
      }

      setLoadingPharmacy((prev) => prev || false);
      try {
        const data = await pharmacistPharmacyService.getPharmacy(
          token,
          language
        );
        if (!ignore && data) {
          setPharmacyInfo(data);
        }
      } catch (err) {
        console.error("Error fetching pharmacist pharmacy details:", err);
      } finally {
        if (!ignore) {
          setLoadingPharmacy(false);
        }
      }
    });
    return () => {
      ignore = true;
    };
  }, [token, language]);

  const pharmacyName = getLocalizedPharmacyName(pharmacyInfo, language);
  const logoUrl = pharmacyInfo?.logoPath || null;
  const logoError = Boolean(logoUrl && failedLogoUrl === logoUrl);
  const brandDisplayName =
    pharmacyName || t("pharmacistDashboard.pharmacyBrandFallback");

  const rawRole =
    user?.role ||
    (Array.isArray(user?.roles)
      ? user.roles[0]?.name || user.roles[0]
      : "");
  const roleLabel = rawRole
    ? getTranslatedRoleLabel(rawRole, t)
    : t("pharmacistDashboard.roleLabel");

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const getPageTitle = () => {
    const path = location.pathname;
    if (path.startsWith("/pharmacist-dashboard/products")) {
      return t("pharmacistDashboard.products");
    }
    if (path.startsWith("/pharmacist-dashboard/categories")) {
      return t("dashboard.categories");
    }
    if (path.startsWith("/pharmacist-dashboard/purchases")) {
      return t("pharmacistDashboard.purchases");
    }
    if (path.startsWith("/pharmacist-dashboard/suppliers")) {
      return t("pharmacistDashboard.suppliers");
    }
    if (path.startsWith("/pharmacist-dashboard/batches")) {
      return t("pharmacistDashboard.batches");
    }
    if (path.startsWith("/pharmacist-dashboard/stock-movements")) {
      return t("pharmacistDashboard.stockMovements");
    }
    if (path.startsWith("/pharmacist-dashboard/orders")) {
      return t("pharmacistDashboard.orders");
    }
    if (path.startsWith("/pharmacist-dashboard/prescriptions")) {
      return t("pharmacistDashboard.prescriptions");
    }
    if (path.startsWith("/pharmacist-dashboard/notifications")) {
      return t("pharmacistDashboard.notifications");
    }
    if (path.startsWith("/pharmacist-dashboard/profile")) {
      return t("pharmacistDashboard.profile");
    }
    return t("pharmacistDashboard.overview");
  };

  const handleGoProfile = () => {
    setMenuOpen(false);
    navigate("/pharmacist-dashboard/profile");
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    resetPharmacistPharmacyCache();
    await logout();
    navigate("/login");
  };

  return (
    <div
      className={`dashboard-layout-wrapper pharmacist-dashboard-wrapper ${isSidebarCollapsed ? "is-collapsed" : ""}`}
      dir={isRTL ? "rtl" : "ltr"}
    >
      {/* Mobile Drawer Overlay */}
      <div
        className={`dashboard-sidebar-overlay ${isMobileSidebarOpen ? "is-visible" : ""}`}
        onClick={() => setIsMobileSidebarOpen(false)}
      />

      {/* Sidebar Navigation Panel */}
      <aside
        className={`dashboard-sidebar ${isSidebarCollapsed ? "is-collapsed" : ""} ${isMobileSidebarOpen ? "is-mobile-open" : ""}`}
        aria-label="Pharmacist Dashboard Navigation"
      >
        <div className="sidebar-header">
          <Link
            to="/pharmacist-dashboard"
            className="sidebar-brand-logo"
            title={brandDisplayName}
          >
            {loadingPharmacy && !pharmacyInfo ? (
              <>
                <span
                  className="sidebar-brand-skeleton-avatar skeleton-pulse"
                  aria-hidden="true"
                />
                <span
                  className="sidebar-brand-skeleton-text skeleton-pulse"
                  aria-hidden="true"
                />
              </>
            ) : (
              <>
                {logoUrl && !logoError ? (
                  <img
                    src={logoUrl}
                    alt={brandDisplayName}
                    className="sidebar-brand-img"
                    onError={() => setFailedLogoUrl(logoUrl)}
                  />
                ) : (
                  <span
                    className="sidebar-brand-logo-placeholder"
                    aria-hidden="true"
                  >
                    <FiActivity size={18} />
                  </span>
                )}
                <span className="logo-brand sidebar-brand-name">
                  {brandDisplayName}
                </span>
              </>
            )}
          </Link>

          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={() => setIsSidebarCollapsed((prev) => !prev)}
            aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isSidebarCollapsed ? (
              isRTL ? <FiChevronLeft size={18} /> : <FiChevronRight size={18} />
            ) : (
              isRTL ? <FiChevronRight size={18} /> : <FiChevronLeft size={18} />
            )}
          </button>
        </div>

        <nav className="sidebar-nav-menu">
          {PHARMACIST_MENU.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) => `sidebar-nav-link ${isActive ? "is-active" : ""}`}
                onClick={() => setIsMobileSidebarOpen(false)}
              >
                <div className="link-icon-wrapper">
                  <Icon size={20} />
                </div>
                <span className="link-label">{t(item.labelKey)}</span>

                {isSidebarCollapsed && (
                  <div className="sidebar-tooltip">{t(item.labelKey)}</div>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <Link
            to="/"
            className="sidebar-nav-link"
            onClick={() => setIsMobileSidebarOpen(false)}
          >
            <div className="link-icon-wrapper">
              <FiShoppingBag size={20} />
            </div>
            <span className="link-label">{t("dashboard.goToStore")}</span>

            {isSidebarCollapsed && (
              <div className="sidebar-tooltip">{t("dashboard.goToStore")}</div>
            )}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="sidebar-nav-link logout-link"
            style={{ width: "100%", background: "none", border: "none", textAlign: "inherit", cursor: "pointer", padding: 0 }}
          >
            <div className="link-icon-wrapper">
              <FiLogOut size={20} />
            </div>
            <span className="link-label">{t("dashboard.logout")}</span>

            {isSidebarCollapsed && (
              <div className="sidebar-tooltip">{t("dashboard.logout")}</div>
            )}
          </button>
        </div>
      </aside>

      {/* Main Dashboard Section */}
      <div className="dashboard-main-content">
        <header className="dashboard-navbar" aria-label="Pharmacist Top Navigation">
          <div className="navbar-left">
            <button
              type="button"
              className="mobile-sidebar-toggle"
              onClick={() => setIsMobileSidebarOpen((prev) => !prev)}
              aria-label="Open navigation menu"
            >
              <FiMenu size={22} />
            </button>

            <h2 className="navbar-page-title">{getPageTitle()}</h2>
          </div>

          <div className="navbar-right">
            <button
              type="button"
              className="navbar-lang-pill"
              onClick={toggleLanguage}
              aria-label="Toggle language"
              title={isRTL ? "Switch to English" : "التبديل إلى العربية"}
            >
              <FiGlobe size={16} />
              <span className="lang-pill-text">{isRTL ? "EN" : "العربية"}</span>
            </button>

            <NotificationCenter />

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
                      alt={user?.name || "Pharmacist"}
                      className="profile-avatar-img"
                      onError={() => setFailedAvatarUrl(user?.image || null)}
                    />
                  ) : (
                    <FiUser size={18} />
                  )}
                </div>
                <div className="profile-text-group">
                  <span className="profile-username">
                    {user?.name || roleLabel}
                  </span>
                  <span className="profile-role-subtitle">{roleLabel}</span>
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
                    className="navbar-profile-menu-item is-danger"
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

        <main className="dashboard-content-canvas">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
