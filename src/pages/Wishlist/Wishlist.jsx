import { useMemo, useState, useCallback, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import useTranslation from "../../hooks/useTranslation";
import { useAuth } from "../../context/AuthContext";
import { useWishlist } from "../../context/WishlistContext";
import { useCart } from "../../context/CartContext";
import ProductCard from "../../components/ProductCard/ProductCard";
import QuickViewModal from "../../components/QuickViewModal/QuickViewModal";
import {
  FiHeart,
  FiCheckCircle,
  FiAlertCircle,
  FiLogIn,
} from "react-icons/fi";

// Reuse exact Shop styling for cards, skeletons, empty/error states, and toasts
import "../Shop/Shop.css";
import "./Wishlist.css";

export default function Wishlist() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const {
    wishlistItems,
    isLoading,
    error,
    isFavorite,
    isPending,
    toggleWishlist,
    refreshFavorites,
  } = useWishlist();

  const isRTL = useMemo(() => {
    return language === "ar" || document.documentElement.dir === "rtl";
  }, [language]);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartToast, setCartToast] = useState(null);
  const [toastType, setToastType] = useState("success");
  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message, type = "success") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setCartToast(message);
    setToastType(type);
    toastTimerRef.current = setTimeout(() => {
      setCartToast(null);
    }, 3000);
  }, []);

  const handleToggleWishlist = useCallback(
    async (productId, e) => {
      e.stopPropagation();
      const product =
        wishlistItems.find((p) => String(p.id) === String(productId)) ||
        selectedProduct;
      if (!product) return;

      const result = await toggleWishlist(product);
      if (result?.reason === "unauthenticated") {
        navigate("/login", {
          state: { toastError: t("favorites.loginRequired") },
        });
        return;
      }
      if (result?.ok) {
        showToast(
          result.message,
          result.action === "removed" ? "info" : "success"
        );
        if (
          result.action === "removed" &&
          selectedProduct &&
          String(selectedProduct.id) === String(productId)
        ) {
          setSelectedProduct(null);
        }
      } else if (result?.reason === "error") {
        showToast(result.message || t("favorites.actionError"), "error");
      }
    },
    [wishlistItems, selectedProduct, toggleWishlist, navigate, t, showToast]
  );

  const handleAddToCart = useCallback(
    (product, e, qty = 1) => {
      e?.stopPropagation?.();
      const res = addItem(product, qty);
      if (res && res.ok === false) {
        if (res.reason === "out_of_stock") {
          showToast(t("productStock.unavailableMessage"), "error");
        } else if (res.reason === "max_stock") {
          showToast(t("productStock.maxInCartMessage"), "error");
        } else {
          showToast(t("productStock.exceedsAvailableToast"), "error");
        }
        return;
      }
      showToast(t("favorites.addedToCart"), "success");
    },
    [addItem, t, showToast]
  );

  const openQuickView = (product, e) => {
    e.stopPropagation();
    const isViewDetailsClick =
      e.target.closest(".btn-view-details") ||
      e.target.closest(".card-title") ||
      (e.target.closest(".card-image-wrapper") &&
        !e.target.closest(".quick-view-hover-btn"));

    if (isViewDetailsClick) {
      navigate(`/product/${product.id}`);
    } else {
      setSelectedProduct(product);
    }
  };

  const closeQuickView = () => {
    setSelectedProduct(null);
  };

  const resultsLabel =
    wishlistItems.length === 1
      ? t("favorites.showingResultsSingular")
      : t("favorites.showingResults").replace(
          "{count}",
          String(wishlistItems.length)
        );

  return (
    <div className="shop-page-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <Navbar />

      {/* 1. HERO SECTION */}
      <section className="shop-hero-section">
        <div className="shop-hero-container">
          <div className="shop-hero-content">
            <span className="shop-hero-badge">
              <FiHeart className="badge-icon" />
              {t("favorites.badge")}
            </span>
            <h1 className="shop-hero-title">{t("favorites.heroTitle")}</h1>
            <p className="shop-hero-description">
              {t("favorites.heroSubtitle")}
            </p>

            {/* Breadcrumb */}
            <div className="shop-hero-breadcrumb">
              <Link to="/" className="breadcrumb-link">
                {t("favorites.home")}
              </Link>
              <span className="breadcrumb-separator">/</span>
              <span className="breadcrumb-active">{t("favorites.badge")}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FAVORITES CONTENT */}
      <div className="shop-main-content">
        <div className="shop-container">
          {!isAuthenticated ? (
            <div
              className="shop-empty-state-card"
              style={{ paddingBlock: "80px" }}
            >
              <div
                className="empty-icon-wrapper"
                style={{
                  background: "var(--light-purple)",
                  color: "var(--brand-purple)",
                }}
              >
                <FiLogIn size={44} />
              </div>
              <h3 className="empty-title">{t("favorites.guestTitle")}</h3>
              <p className="empty-description">
                {t("favorites.guestSubtitle")}
              </p>
              <Link
                to="/login"
                state={{ toastError: t("favorites.loginRequired") }}
                className="empty-clear-btn"
              >
                {t("favorites.goToLogin")}
              </Link>
            </div>
          ) : isLoading ? (
            <div className="products-grid" aria-busy="true" aria-live="polite">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="product-card skeleton">
                  <div
                    className="card-image-wrapper skeleton-pulse"
                    style={{ height: "220px" }}
                  />
                  <div className="card-body">
                    <div
                      className="skeleton-line skeleton-pulse"
                      style={{ width: "35%", height: "14px" }}
                    />
                    <div
                      className="skeleton-line skeleton-pulse"
                      style={{ width: "80%", height: "20px", marginTop: "10px" }}
                    />
                    <div
                      className="skeleton-line skeleton-pulse"
                      style={{ width: "95%", height: "12px", marginTop: "8px" }}
                    />
                    <div
                      className="skeleton-line skeleton-pulse"
                      style={{ width: "40%", height: "22px", marginTop: "15px" }}
                    />
                    <div
                      className="skeleton-buttons"
                      style={{ marginTop: "20px", height: "40px" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="shop-error-state-card">
              <FiAlertCircle className="error-icon" />
              <h3 className="error-title">{t("favorites.errorTitle")}</h3>
              <p className="error-description">{error}</p>
              <button
                type="button"
                className="error-retry-btn"
                onClick={refreshFavorites}
              >
                {t("favorites.retry")}
              </button>
            </div>
          ) : wishlistItems.length === 0 ? (
            <div
              className="shop-empty-state-card"
              style={{ paddingBlock: "80px" }}
            >
              <div
                className="empty-icon-wrapper"
                style={{
                  background: "rgba(239, 68, 68, 0.06)",
                  color: "var(--danger)",
                }}
              >
                <FiHeart size={48} />
              </div>
              <h3 className="empty-title">{t("favorites.emptyTitle")}</h3>
              <p className="empty-description">
                {t("favorites.emptySubtitle")}
              </p>
              <Link to="/shop" className="empty-clear-btn">
                {t("favorites.continueShopping")}
              </Link>
            </div>
          ) : (
            <>
              <div className="wishlist-toolbar-row">
                <span className="wishlist-results-counter">{resultsLabel}</span>
              </div>

              <div className="products-grid" style={{ marginTop: "24px" }}>
                {wishlistItems.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    language={language}
                    isWishlisted={isFavorite(product.id)}
                    isWishlistPending={isPending(product.id)}
                    onToggleWishlist={handleToggleWishlist}
                    onQuickView={openQuickView}
                    onAddToCart={handleAddToCart}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Toast feedback */}
      {cartToast && (
        <div className={`toast-notification ${toastType} animate-toast-slide`}>
          <div className="toast-content">
            {toastType === "error" ? (
              <FiAlertCircle className="toast-icon" />
            ) : (
              <FiCheckCircle className="toast-icon" />
            )}
            <span>{cartToast}</span>
          </div>
        </div>
      )}

      {/* Quick View Modal */}
      {selectedProduct && (
        <QuickViewModal
          product={selectedProduct}
          language={language}
          wishlist={wishlistItems.map((item) => item.id)}
          isWishlistPending={isPending(selectedProduct.id)}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onClose={closeQuickView}
        />
      )}

      <Footer />
    </div>
  );
}
