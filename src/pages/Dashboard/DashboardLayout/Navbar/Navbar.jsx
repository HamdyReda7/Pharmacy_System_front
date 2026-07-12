import useTranslation from "../../../../hooks/useTranslation";
import { useLocation } from "react-router-dom";
import { 
  FiMenu, 
  FiGlobe, 
  FiUser 
} from "react-icons/fi";
import "./Navbar.css";

export default function Navbar({ toggleMobileSidebar }) {
  const { t, toggleLanguage } = useTranslation();
  const location = useLocation();

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === "/dashboard") return t("dashboard.dashboard");
    if (path.startsWith("/dashboard/orders")) return t("dashboard.orders");
    if (path.startsWith("/dashboard/customers")) return t("dashboard.customers");
    if (path.startsWith("/dashboard/products")) return t("dashboard.products");
    if (path.startsWith("/dashboard/categories")) return t("dashboard.categories");
    if (path.startsWith("/dashboard/subscriptions")) return t("dashboard.subscriptions");
    if (path.startsWith("/dashboard/profile")) return t("dashboard.profile");
    return t("dashboard.dashboard");
  };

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

      {/* Right Section: Action Controls */}
      <div className="navbar-right">
        
        {/* Language Switch */}
        <button 
          type="button" 
          className="navbar-action-btn" 
          onClick={toggleLanguage}
          aria-label="Toggle language"
        >
          <FiGlobe size={20} />
        </button>

        {/* Profile avatar dropdown placeholder (UI only) */}
        <div className="navbar-user-profile" aria-haspopup="menu" aria-label="User profile settings">
          <div className="profile-avatar">
            <FiUser size={18} />
          </div>
          <span className="profile-username">Admin</span>
        </div>

      </div>

    </header>
  );
}
