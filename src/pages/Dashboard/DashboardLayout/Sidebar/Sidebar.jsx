import { NavLink, Link } from "react-router-dom";
import useTranslation from "../../../../hooks/useTranslation";
import { useAuth } from "../../../../context/AuthContext";
import { useSettings } from "../../../../context/SettingsContext";
import { getLocalizedPharmacyName } from "../../../../utils/pharmacyName";
import { 
  FiGrid, 
  FiSend,
  FiClipboard,
  FiRotateCcw,
  FiCreditCard,
  FiUsers, 
  FiTruck,
  FiUserCheck,
  FiDollarSign,
  FiPackage, 
  FiLayers,
  FiFolder, 
  FiUser,
  FiSettings,
  FiShoppingBag,
  FiFileText,
  FiBell,
  FiChevronLeft,
  FiChevronRight,
  FiLogOut
} from "react-icons/fi";
import "./Sidebar.css";

const MENU_ITEMS = [
  { path: "/dashboard", labelKey: "dashboard.dashboard", icon: FiGrid, end: true },
  { path: "/dashboard/delivery-orders", labelKey: "dashboard.deliveryOrders", icon: FiSend },
  { path: "/dashboard/prescriptions", labelKey: "dashboard.prescriptions", icon: FiClipboard },
  { path: "/dashboard/sales-returns", labelKey: "dashboard.salesReturns", icon: FiRotateCcw },
  { path: "/dashboard/offline-invoices", labelKey: "dashboard.offlineInvoices", icon: FiCreditCard },
  { path: "/dashboard/customers", labelKey: "dashboard.customers", icon: FiUsers },
  { path: "/dashboard/suppliers", labelKey: "dashboard.suppliers", icon: FiTruck },
  { path: "/dashboard/purchases", labelKey: "dashboard.purchases", icon: FiFileText },
  { path: "/dashboard/employees", labelKey: "dashboard.employees", icon: FiUserCheck },
  { path: "/dashboard/salaries", labelKey: "dashboard.salaries", icon: FiDollarSign },
  { path: "/dashboard/products", labelKey: "dashboard.products", icon: FiPackage },
  { path: "/dashboard/batches", labelKey: "dashboard.batches", icon: FiLayers },
  { path: "/dashboard/categories", labelKey: "dashboard.categories", icon: FiFolder },
  { path: "/dashboard/notifications", labelKey: "dashboard.notificationsMenu", icon: FiBell },
  { path: "/dashboard/profile", labelKey: "dashboard.profile", icon: FiUser },
  { path: "/dashboard/settings", labelKey: "dashboard.settings", icon: FiSettings },
];

export default function Sidebar({ 
  isCollapsed, 
  toggleCollapse, 
  isMobileOpen, 
  closeMobileSidebar 
}) {
  const { t, language } = useTranslation();
  const { logout } = useAuth();
  const { settings } = useSettings();
  const isRTL = language === "ar";

  const pharmacyName = getLocalizedPharmacyName(settings, language);
  const logoUrl = settings?.logo_url;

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
          <Link to="/" className="sidebar-brand-logo" title={pharmacyName}>
            {logoUrl && (
              <img
                src={logoUrl}
                className="sidebar-brand-img"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            )}
            {pharmacyName}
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
          {MENU_ITEMS.map((item) => {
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

        {/* Sidebar Footer Block (Go to Store & Logout) */}
        <div className="sidebar-footer">
          <Link
            to="/"
            className="sidebar-nav-link"
            onClick={closeMobileSidebar}
          >
            <div className="link-icon-wrapper">
              <FiShoppingBag size={20} />
            </div>
            <span className="link-label">{t("dashboard.goToStore")}</span>

            {isCollapsed && (
              <div className="sidebar-tooltip">
                {t("dashboard.goToStore")}
              </div>
            )}
          </Link>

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
