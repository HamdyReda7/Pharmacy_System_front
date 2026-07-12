import { useState, useEffect, useRef } from "react";
import { NavLink, Link } from "react-router-dom";
import {
  FiMenu,
  FiX,
  FiHeart,
  FiShoppingCart,
  FiUser,
  FiGlobe,
} from "react-icons/fi";
import useTranslation from "../../hooks/useTranslation";
import { useCart } from "react-use-cart";
import { useWishlist } from "../../context/WishlistContext";
import "./Navbar.css";

// Reusable navigation schema to prevent duplication and maximize performance
const NAV_LINKS = [
  { key: "home", path: "/" },
  { key: "Offer", path: "/Offer" },
  { key: "Shop", path: "/shop" },
  { key: "brands", path: "/brands" }
];

export default function Navbar() {
  const { t, language, toggleLanguage } = useTranslation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const sidebarRef = useRef(null);
  const menuButtonRef = useRef(null);

  // Hook up react-use-cart to get real-time total items count
  const { totalItems } = useCart();
  const cartCount = totalItems;
  const { wishlistCount } = useWishlist();

  const isRTL = language === "ar";

  // Toggle Sidebar Handlers
  const handleOpenSidebar = () => {
    setIsSidebarOpen(true);
  };

  const handleCloseSidebar = () => {
    setIsSidebarOpen(false);
    // Return focus to the trigger button for core accessibility compliance
    menuButtonRef.current?.focus();
  };

  // Handle accessibility keyboard interactions (Escape key) and body scroll lock
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isSidebarOpen) {
        handleCloseSidebar();
      }
    };

    if (isSidebarOpen) {
      document.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isSidebarOpen]);

  // Clean toggle handler to close sidebar and update language
  const handleLanguageToggle = () => {
    toggleLanguage();
    setIsSidebarOpen(false);
  };

  // Shared Link Renderer to keep JSX clean and unified
  const renderNavLinks = () => (
    NAV_LINKS.map((link) => (
      <NavLink
        key={link.key}
        to={link.path}
        className={({ isActive }) => `nav-item-link ${isActive ? "active" : ""}`}
        onClick={() => isSidebarOpen && handleCloseSidebar()}
      >
        {t(`navbar.${link.key}`)}
      </NavLink>
    ))
  );

  return (
    <header className="navbar-header" dir={isRTL ? "rtl" : "ltr"}>
      <div className="navbar-container">

        {/* Left Section: Brand Logo & Mobile Menu Toggle */}
        <div className="navbar-left">
          <button
            ref={menuButtonRef}
            className="mobile-menu-toggle"
            onClick={handleOpenSidebar}
            aria-expanded={isSidebarOpen}
            aria-controls="sidebar-navigation"
            aria-label="Open navigation menu"
          >
            <FiMenu size={24} />
          </button>

          <Link to="/" className="navbar-logo" onClick={() => isSidebarOpen && handleCloseSidebar()}>
            PharmaCare
          </Link>
        </div>

        {/* Center Section: Desktop Main Navigation */}
        <nav className="navbar-desktop-nav" aria-label="Main Navigation">
          {renderNavLinks()}
        </nav>

        {/* Right Section: Action Utilities */}
        <div className="navbar-actions">
          <Link to="/wishlist" className="action-icon-btn cart-btn-wrapper" aria-label="Wishlist">
            <FiHeart size={22} />
            {wishlistCount > 0 && <span className="cart-badge">{wishlistCount}</span>}
          </Link>

          <Link to="/cart" className="action-icon-btn cart-btn-wrapper" aria-label="Cart">
            <FiShoppingCart size={22} />
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </Link>

          <button
            className="lang-toggle-btn"
            onClick={handleLanguageToggle}
            aria-label={`Switch language to ${isRTL ? 'English' : 'العربية'}`}
          >
            <FiGlobe size={20} />
            <span className="lang-text">{t("navbar.language")}</span>
          </button>

          <Link to="/login" className="login-link">
            <FiUser size={20} className="login-icon-mobile" />
            <span className="login-text">{t("navbar.login")}</span>
          </Link>

          {/* <Link to="/order" className="cta-order-btn">
            {t("navbar.orderNow")}
          </Link> */}
        </div>
      </div>

      {/* Responsive Drawer Sidebar Layout */}
      <div
        className={`sidebar-overlay ${isSidebarOpen ? "is-visible" : ""}`}
        onClick={handleCloseSidebar}
      />

      <aside
        id="sidebar-navigation"
        ref={sidebarRef}
        className={`sidebar-drawer ${isSidebarOpen ? "is-open" : ""} ${isRTL ? "slide-right" : "slide-left"}`}
        aria-hidden={!isSidebarOpen}
      >
        <div className="sidebar-header">
          <Link to="/" className="navbar-logo" onClick={handleCloseSidebar}>
            PharmaCare
          </Link>
          <button
            className="sidebar-close-btn"
            onClick={handleCloseSidebar}
            aria-label="Close navigation menu"
          >
            <FiX size={24} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Mobile Navigation">
          {renderNavLinks()}
        </nav>

        <div className="sidebar-footer">
          {/* Duplicate clean structure for mobile context inside the drawer */}
          <button className="sidebar-action-row lang-toggle-btn" onClick={toggleLanguage}>
            <FiGlobe size={20} />
            <span>{t("navbar.language")}</span>
          </button>

          <Link to="/login" className="sidebar-action-row mobile-login" onClick={handleCloseSidebar}>
            <FiUser size={20} />
            <span>{t("navbar.login")}</span>
          </Link>

          {/* <Link to="/order" className="cta-order-btn standalone-cta" onClick={handleCloseSidebar}>
            {t("navbar.orderNow")}
          </Link> */}
        </div>
      </aside>
    </header>
  );
}