import { useState, useEffect, useRef } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import {
  FiMenu,
  FiX,
  FiHeart,
  FiShoppingCart,
  FiUser,
  FiGlobe,
  FiChevronDown,
  FiLogOut,
} from "react-icons/fi";
import useTranslation from "../../hooks/useTranslation";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { useAuth } from "../../context/AuthContext";
import { usePublicPharmacy } from "../../context/PublicPharmacyContext";
import { usePublicCategories } from "../../context/PublicCategoriesContext";
import NotificationCenter from "../NotificationCenter/NotificationCenter";
import "./Navbar.css";

// Reusable navigation schema to prevent duplication and maximize performance
const NAV_LINKS = [
  { key: "home", path: "/" },
  { key: "Offer", path: "/Offer" },
  { key: "Shop", path: "/shop" },
  { key: "myOrders", path: "/my-orders" }
];

export default function Navbar() {
  const { t, language, toggleLanguage } = useTranslation();
  const { user, isAuthenticated, logout, isLoggingOut } = useAuth();
  const { pharmacyName, logoUrl } = usePublicPharmacy();
  const {
    categories,
    loading: categoriesLoading,
    error: categoriesError,
    refetchCategories,
    getCategoryName,
  } = usePublicCategories();
  const location = useLocation();
  const [failedLogoUrl, setFailedLogoUrl] = useState(null);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileUserMenuOpen, setIsMobileUserMenuOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [isMobileCategoriesOpen, setIsMobileCategoriesOpen] = useState(false);
  const sidebarRef = useRef(null);
  const menuButtonRef = useRef(null);
  const userMenuRef = useRef(null);
  const mobileUserMenuRef = useRef(null);
  const categoriesMenuRef = useRef(null);

  const isCategoryRouteActive = location.pathname.startsWith("/categories/");

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setIsUserMenuOpen(false);
      }
      if (mobileUserMenuRef.current && !mobileUserMenuRef.current.contains(e.target)) {
        setIsMobileUserMenuOpen(false);
      }
      if (categoriesMenuRef.current && !categoriesMenuRef.current.contains(e.target)) {
        setIsCategoriesOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setIsCategoriesOpen(false);
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Hook up react-use-cart to get real-time total items count
  const { totalItems } = useCart();
  const cartCount = totalItems;
  const { wishlistCount } = useWishlist();

  const isRTL = language === "ar";
  const showLogoImage = Boolean(logoUrl && failedLogoUrl !== logoUrl);
  const brandAriaLabel = pharmacyName || t("navbar.home");

  const renderBrandContent = () => (
    <>
      {showLogoImage && (
        <img
          src={logoUrl}
          alt={brandAriaLabel}
          className="navbar-logo-img"
          onError={() => setFailedLogoUrl(logoUrl)}
        />
      )}
      {pharmacyName && (
        <span className="navbar-logo-text">{pharmacyName}</span>
      )}
    </>
  );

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
  const renderNavLinks = (isMobile = false) => {
    const linksBeforeCategories = NAV_LINKS.slice(0, 3); // home, Offer, Shop
    const linksAfterCategories = NAV_LINKS.slice(3); // myOrders

    const renderLink = (link) => (
      <NavLink
        key={link.key}
        to={link.path}
        className={({ isActive }) => `nav-item-link ${isActive ? "active" : ""}`}
        onClick={() => isSidebarOpen && handleCloseSidebar()}
      >
        {t(`navbar.${link.key}`)}
      </NavLink>
    );

    const renderCategoriesControl = () => {
      if (isMobile) {
        return (
          <div key="mobile-categories" className="mobile-categories-accordion">
            <button
              type="button"
              className={`nav-item-link mobile-categories-trigger ${isCategoryRouteActive ? "active" : ""}`}
              onClick={() => setIsMobileCategoriesOpen((prev) => !prev)}
              aria-expanded={isMobileCategoriesOpen}
              aria-controls="mobile-categories-list"
            >
              <span>{t("navbar.categories")}</span>
              <FiChevronDown
                size={18}
                className={`categories-chevron ${isMobileCategoriesOpen ? "is-open" : ""}`}
              />
            </button>

            {isMobileCategoriesOpen && (
              <div id="mobile-categories-list" className="mobile-categories-list">
                {categoriesLoading && (
                  <div className="categories-dropdown-status">
                    {t("categories.loading")}
                  </div>
                )}
                {!categoriesLoading && categoriesError && (
                  <div className="categories-dropdown-status is-error">
                    <span>{t("navbar.categoriesError")}</span>
                    <button
                      type="button"
                      className="categories-dropdown-retry"
                      onClick={() => refetchCategories({ force: true })}
                    >
                      {t("categories.retry")}
                    </button>
                  </div>
                )}
                {!categoriesLoading && !categoriesError && categories.length === 0 && (
                  <div className="categories-dropdown-status">
                    {t("navbar.noCategories")}
                  </div>
                )}
                {!categoriesLoading && !categoriesError && categories.map((cat) => {
                  const displayName = getCategoryName(cat);
                  const target = `/categories/${encodeURIComponent(cat.slug || cat.id)}`;
                  return (
                    <NavLink
                      key={cat.id}
                      to={target}
                      className={({ isActive }) =>
                        `mobile-category-link ${isActive ? "active" : ""}`
                      }
                      onClick={() => {
                        setIsMobileCategoriesOpen(false);
                        handleCloseSidebar();
                      }}
                    >
                      {displayName}
                    </NavLink>
                  );
                })}
              </div>
            )}
          </div>
        );
      }

      return (
        <div
          key="desktop-categories"
          ref={categoriesMenuRef}
          className="nav-categories-dropdown"
        >
          <button
            type="button"
            className={`nav-item-link nav-categories-trigger ${isCategoryRouteActive || isCategoriesOpen ? "active" : ""}`}
            onClick={() => setIsCategoriesOpen((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={isCategoriesOpen}
          >
            <span>{t("navbar.categories")}</span>
            <FiChevronDown
              size={16}
              className={`categories-chevron ${isCategoriesOpen ? "is-open" : ""}`}
            />
          </button>

          {isCategoriesOpen && (
            <div
              className="categories-dropdown-menu"
              role="menu"
              aria-label={t("navbar.categories")}
            >
              {categoriesLoading && (
                <div className="categories-dropdown-status">
                  {t("categories.loading")}
                </div>
              )}
              {!categoriesLoading && categoriesError && (
                <div className="categories-dropdown-status is-error">
                  <span>{t("navbar.categoriesError")}</span>
                  <button
                    type="button"
                    className="categories-dropdown-retry"
                    onClick={() => refetchCategories({ force: true })}
                  >
                    {t("categories.retry")}
                  </button>
                </div>
              )}
              {!categoriesLoading && !categoriesError && categories.length === 0 && (
                <div className="categories-dropdown-status">
                  {t("navbar.noCategories")}
                </div>
              )}
              {!categoriesLoading && !categoriesError && categories.map((cat) => {
                const displayName = getCategoryName(cat);
                const target = `/categories/${encodeURIComponent(cat.slug || cat.id)}`;
                return (
                  <NavLink
                    key={cat.id}
                    to={target}
                    role="menuitem"
                    className={({ isActive }) =>
                      `categories-dropdown-item ${isActive ? "active" : ""}`
                    }
                    onClick={() => setIsCategoriesOpen(false)}
                  >
                    {displayName}
                  </NavLink>
                );
              })}
            </div>
          )}
        </div>
      );
    };

    return (
      <>
        {linksBeforeCategories.map(renderLink)}
        {renderCategoriesControl()}
        {linksAfterCategories.map(renderLink)}
      </>
    );
  };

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

          <Link
            to="/"
            className="navbar-logo"
            aria-label={brandAriaLabel}
            title={pharmacyName || undefined}
            onClick={() => isSidebarOpen && handleCloseSidebar()}
          >
            {renderBrandContent()}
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

          {isAuthenticated && <NotificationCenter />}

          {isAuthenticated ? (
            <div ref={userMenuRef} className="user-menu-wrapper" style={{ position: "relative" }}>
              <button 
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="login-link"
                style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", font: "inherit", padding: 0 }}
                aria-haspopup="true"
                aria-expanded={isUserMenuOpen}
              >
                <FiUser size={20} className="login-icon-mobile" />
                <span className="login-text">{user?.name || t("dashboard.profile")}</span>
              </button>
              {isUserMenuOpen && (
                <div 
                  className="user-dropdown-menu"
                  style={{
                    position: "absolute",
                    top: "100%",
                    right: isRTL ? "auto" : "0",
                    left: isRTL ? "0" : "auto",
                    backgroundColor: "var(--surface)",
                    boxShadow: "var(--shadow-md)",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--border-light)",
                    zIndex: 1000,
                    minWidth: "150px",
                    marginTop: "8px",
                    display: "flex",
                    flexDirection: "column",
                    padding: "6px 0"
                  }}
                >
                  <Link 
                    to="/profile" 
                    className="dropdown-item" 
                    onClick={() => setIsUserMenuOpen(false)}
                    style={{
                      padding: "10px 16px",
                      color: "var(--text-primary)",
                      fontWeight: "600",
                      fontSize: "0.95rem",
                      display: "block",
                      textAlign: isRTL ? "right" : "left",
                      transition: "background-color 0.2s"
                    }}
                    onMouseEnter={(e) => e.target.style.backgroundColor = "var(--background)"}
                    onMouseLeave={(e) => e.target.style.backgroundColor = "transparent"}
                  >
                    {t("dashboard.profile")}
                  </Link>
                  <button 
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      logout();
                    }}
                    disabled={isLoggingOut}
                    className="dropdown-item"
                    style={{
                      width: "100%",
                      border: "none",
                      background: "none",
                      font: "inherit",
                      padding: "10px 16px",
                      color: "var(--danger)",
                      fontWeight: "600",
                      fontSize: "0.95rem",
                      cursor: isLoggingOut ? "not-allowed" : "pointer",
                      opacity: isLoggingOut ? 0.6 : 1,
                      display: "block",
                      textAlign: isRTL ? "right" : "left",
                      transition: "background-color 0.2s"
                    }}
                    onMouseEnter={(e) => !isLoggingOut && (e.target.style.backgroundColor = "var(--background)")}
                    onMouseLeave={(e) => !isLoggingOut && (e.target.style.backgroundColor = "transparent")}
                  >
                    {t("dashboard.logout")}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="login-link">
              <FiUser size={20} className="login-icon-mobile" />
              <span className="login-text">{t("navbar.login")}</span>
            </Link>
          )}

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
          <Link
            to="/"
            className="navbar-logo"
            aria-label={brandAriaLabel}
            title={pharmacyName || undefined}
            onClick={handleCloseSidebar}
          >
            {renderBrandContent()}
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
          {renderNavLinks(true)}
        </nav>

        <div className="sidebar-footer">
          {/* Duplicate clean structure for mobile context inside the drawer */}
          <button className="sidebar-action-row lang-toggle-btn" onClick={toggleLanguage}>
            <FiGlobe size={20} />
            <span>{t("navbar.language")}</span>
          </button>

          {isAuthenticated ? (
            <div ref={mobileUserMenuRef} className="mobile-account-wrapper">
              <button
                type="button"
                onClick={() => setIsMobileUserMenuOpen((prev) => !prev)}
                className={`sidebar-action-row mobile-login mobile-account-trigger ${
                  isMobileUserMenuOpen ? "is-open" : ""
                }`}
                aria-expanded={isMobileUserMenuOpen}
                aria-haspopup="menu"
                aria-controls="mobile-account-dropdown"
              >
                <span className="mobile-account-trigger-main">
                  <span className="mobile-account-avatar-sm" aria-hidden="true">
                    {user?.image && failedAvatarUrl !== user.image ? (
                      <img
                        src={user.image}
                        alt=""
                        onError={() => setFailedAvatarUrl(user.image)}
                      />
                    ) : (
                      <FiUser size={16} />
                    )}
                  </span>
                  <span className="mobile-account-trigger-name">
                    {user?.name || t("dashboard.profile")}
                  </span>
                </span>
                <FiChevronDown
                  size={17}
                  className={`mobile-account-chevron ${
                    isMobileUserMenuOpen ? "is-open" : ""
                  }`}
                />
              </button>

              <div
                id="mobile-account-dropdown"
                className={`mobile-account-collapse ${
                  isMobileUserMenuOpen ? "is-open" : ""
                }`}
                aria-hidden={!isMobileUserMenuOpen}
              >
                <div className="mobile-account-collapse-inner">
                  <div className="user-dropdown-menu-mobile" role="menu">
                    <div className="mobile-account-menu-header">
                      <span className="mobile-account-avatar-lg" aria-hidden="true">
                        {user?.image && failedAvatarUrl !== user.image ? (
                          <img
                            src={user.image}
                            alt=""
                            onError={() => setFailedAvatarUrl(user.image)}
                          />
                        ) : (
                          <FiUser size={20} />
                        )}
                      </span>
                      <div className="mobile-account-user-info">
                        <span className="mobile-account-user-name">
                          {user?.name || t("dashboard.profile")}
                        </span>
                        {user?.email && (
                          <span className="mobile-account-user-email" dir="ltr">
                            {user.email}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mobile-account-divider" aria-hidden="true" />

                    <div className="mobile-account-menu-list">
                      <Link
                        to="/profile"
                        role="menuitem"
                        tabIndex={isMobileUserMenuOpen ? 0 : -1}
                        className="mobile-account-menu-item"
                        onClick={() => {
                          setIsMobileUserMenuOpen(false);
                          handleCloseSidebar();
                        }}
                      >
                        <span className="mobile-account-item-icon" aria-hidden="true">
                          <FiUser size={16} />
                        </span>
                        <span>{t("dashboard.profile")}</span>
                      </Link>

                      <button
                        type="button"
                        role="menuitem"
                        tabIndex={isMobileUserMenuOpen ? 0 : -1}
                        onClick={() => {
                          setIsMobileUserMenuOpen(false);
                          handleCloseSidebar();
                          logout();
                        }}
                        disabled={isLoggingOut}
                        className="mobile-account-menu-item is-danger"
                      >
                        <span className="mobile-account-item-icon is-danger" aria-hidden="true">
                          <FiLogOut size={16} />
                        </span>
                        <span>{t("dashboard.logout")}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <Link to="/login" className="sidebar-action-row mobile-login" onClick={handleCloseSidebar}>
              <FiUser size={20} />
              <span>{t("navbar.login")}</span>
            </Link>
          )}

          {/* <Link to="/order" className="cta-order-btn standalone-cta" onClick={handleCloseSidebar}>
            {t("navbar.orderNow")}
          </Link> */}
        </div>
      </aside>
    </header>
  );
}