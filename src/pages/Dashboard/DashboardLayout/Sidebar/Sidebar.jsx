import { NavLink, Link } from "react-router-dom";
import useTranslation from "../../../../hooks/useTranslation";
import { useAuth } from "../../../../context/AuthContext";
import { 
  FiGrid, 
  FiShoppingBag, 
  FiUsers, 
  FiShield,
  FiPackage, 
  FiFolder, 
  FiRss, 
  FiUser,
  FiChevronLeft,
  FiChevronRight,
  FiLogOut
} from "react-icons/fi";
import "./Sidebar.css";

const MENU_ITEMS = [
  { path: "/dashboard", labelKey: "dashboard.dashboard", icon: FiGrid, end: true },
  { path: "/dashboard/orders", labelKey: "dashboard.orders", icon: FiShoppingBag },
  { path: "/dashboard/customers", labelKey: "dashboard.customers", icon: FiUsers },
  { path: "/dashboard/admins", labelKey: "dashboard.admins", icon: FiShield },
  { path: "/dashboard/products", labelKey: "dashboard.products", icon: FiPackage },
  { path: "/dashboard/categories", labelKey: "dashboard.categories", icon: FiFolder },
  { path: "/dashboard/subscriptions", labelKey: "dashboard.subscriptions", icon: FiRss },
  { path: "/dashboard/profile", labelKey: "dashboard.profile", icon: FiUser }
];

export default function Sidebar({ 
  isCollapsed, 
  toggleCollapse, 
  isMobileOpen, 
  closeMobileSidebar 
}) {
  const { t, language } = useTranslation();
  const { user, logout } = useAuth();
  const isRTL = language === "ar";

  return (
    <>
      {/* Mobile Drawer Overlay */}
      <div 
        className={`dashboard-sidebar-overlay ${isMobileOpen ? "is-visible" : ""}`} 
        onClick={closeMobileSidebar}
      />

      {/* Sidebar Navigation Panel */}
      <aside 
        className={`dashboard-sidebar ${isCollapsed ? "is-collapsed" : ""} ${isMobileOpen ? "is-mobile-open" : ""}`}
        aria-label="Dashboard Navigation"
      >
        {/* Sidebar Header (Brand Logo & Collapse Trigger) */}
        <div className="sidebar-header">
          <Link to="/" className="sidebar-brand-logo">
            <span className="logo-brand">Snaabble</span>
            <span className="logo-dot">.</span>
          </Link>
          
          <button 
            type="button" 
            className="sidebar-collapse-btn" 
            onClick={toggleCollapse}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? (
              isRTL ? <FiChevronLeft size={18} /> : <FiChevronRight size={18} />
            ) : (
              isRTL ? <FiChevronRight size={18} /> : <FiChevronLeft size={18} />
            )}
          </button>
        </div>

        {/* Navigation Menu Links */}
        <nav className="sidebar-nav-menu">
          {MENU_ITEMS.filter(item => item.path !== "/dashboard/admins" || user?.role === "manager").map((item) => {
            const Icon = item.icon;
            return (
              <NavLink 
                key={item.path} 
                to={item.path} 
                end={item.end}
                className={({ isActive }) => `sidebar-nav-link ${isActive ? "is-active" : ""}`}
                onClick={closeMobileSidebar}
              >
                <div className="link-icon-wrapper">
                  <Icon size={20} />
                </div>
                <span className="link-label">{t(item.labelKey)}</span>
                
                {/* Tooltip for collapsed states */}
                {isCollapsed && (
                  <div className="sidebar-tooltip">
                    {t(item.labelKey)}
                  </div>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar Footer Block (Logout option) */}
        <div className="sidebar-footer">
          <button 
            type="button"
            onClick={logout} 
            className="sidebar-nav-link logout-link"
            style={{ width: "100%", background: "none", border: "none", textAlign: "inherit", cursor: "pointer", padding: 0 }}
          >
            <div className="link-icon-wrapper">
              <FiLogOut size={20} />
            </div>
            <span className="link-label">{t("dashboard.logout")}</span>
            
            {isCollapsed && (
              <div className="sidebar-tooltip">
                {t("dashboard.logout")}
              </div>
            )}
          </button>
        </div>

      </aside>
    </>
  );
}
