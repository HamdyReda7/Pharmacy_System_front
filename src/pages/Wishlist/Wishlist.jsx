import React, { useMemo, useState, useCallback } from "react";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import useTranslation from "../../hooks/useTranslation";
import { useWishlist } from "../../context/WishlistContext";
import { useCart } from "react-use-cart";
import ProductCard from "../../components/ProductCard/ProductCard";
import QuickViewModal from "../../components/QuickViewModal/QuickViewModal";
import { Link } from "react-router-dom";
import {
  FiHeart,
  FiTrash2,
  FiCheckCircle,
  FiTrendingUp,
  FiArrowLeft
} from "react-icons/fi";

// Import Shop styles to guarantee absolute styling alignment
import "../Shop/Shop.css";
import "./Wishlist.css";

const localTranslations = {
  en: {
    heroTitle: "My Wishlist",
    heroSubtitle: "Your personal selection of favorite medicines, health products and wellness essentials.",
    emptyTitle: "Your wishlist is empty",
    emptySubtitle: "Explore our pharmacy shop and save items to purchase them later.",
    continueShopping: "Continue Shopping",
    clearAll: "Clear Wishlist",
    showingResults: "Showing {count} favorites",
    showingResultsSingular: "Showing {count} favorite",
    addedToCart: "Added to cart successfully!",
    addedToWishlist: "Added to wishlist!",
    removedFromWishlist: "Removed from wishlist!",
    clearedWishlist: "Cleared all items from your wishlist!",
    home: "Home",
    wishlist: "Wishlist"
  },
  ar: {
    heroTitle: "قائمة المفضلة",
    heroSubtitle: "مجموعتك الشخصية من الأدوية المفضلة والمنتجات الصحية ومستلزمات العناية.",
    emptyTitle: "قائمة المفضلة فارغة",
    emptySubtitle: "تصفح متجر الصيدلية الخاص بنا واحفظ المنتجات لشرائها لاحقاً.",
    continueShopping: "الاستمرار في التسوق",
    clearAll: "مسح قائمة المفضلة",
    showingResults: "عرض {count} منتج",
    showingResultsSingular: "عرض {count} منتج",
    addedToCart: "تمت إضافة المنتج إلى السلة!",
    addedToWishlist: "تمت الإضافة للمفضلة!",
    removedFromWishlist: "تمت الإزالة من المفضلة!",
    clearedWishlist: "تم مسح جميع المنتجات من المفضلة!",
    home: "الرئيسية",
    wishlist: "المفضلة"
  }
};

export default function Wishlist() {
  const { language } = useTranslation();
  const { addItem } = useCart();
  const { wishlistItems, isFavorite, toggleWishlist, clearWishlist } = useWishlist();

  const isRTL = useMemo(() => {
    return language === "ar" || document.documentElement.dir === "rtl";
  }, [language]);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartToast, setCartToast] = useState(null);
  const [toastType, setToastType] = useState("success");

  const t = useCallback((key, params = {}) => {
    let text = localTranslations[language]?.[key] || localTranslations["en"][key] || key;
    Object.keys(params).forEach(pKey => {
      text = text.replace(`{${pKey}}`, params[pKey]);
    });
    return text;
  }, [language]);

  const showToast = (message, type = "success") => {
    setCartToast(message);
    setToastType(type);
    setTimeout(() => {
      setCartToast(null);
    }, 3000);
  };

  const handleToggleWishlist = useCallback((productId, e) => {
    e.stopPropagation();
    const product = wishlistItems.find(p => p.id === productId);
    if (!product) return;
    const isFav = isFavorite(productId);
    toggleWishlist(product);
    showToast(t(isFav ? "removedFromWishlist" : "addedToWishlist"), isFav ? "info" : "success");
  }, [wishlistItems, isFavorite, toggleWishlist, t]);

  const handleAddToCart = useCallback((product, e) => {
    e.stopPropagation();
    if (product.stock === 0) return;
    addItem(product);
    showToast(`${t("addedToCart")} - ${product.name[language] || product.name.en}`, "success");
  }, [addItem, t, language]);

  const handleClearWishlist = () => {
    clearWishlist();
    showToast(t("clearedWishlist"), "info");
  };

  const openQuickView = (product, e) => {
    e.stopPropagation();
    setSelectedProduct(product);
  };

  const closeQuickView = () => {
    setSelectedProduct(null);
  };

  return (
    <div className="shop-page-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <Navbar />

      {/* 1. HERO SECTION */}
      <section className="shop-hero-section">
        <div className="shop-hero-container">
          <div className="shop-hero-content">
            <span className="shop-hero-badge">
              <FiHeart className="badge-icon" />
              {t("wishlist")}
            </span>
            <h1 className="shop-hero-title">{t("heroTitle")}</h1>
            <p className="shop-hero-description">{t("heroSubtitle")}</p>

            {/* Breadcrumb */}
            <div className="shop-hero-breadcrumb">
              <Link to="/shop" className="breadcrumb-link">{t("home")}</Link>
              <span className="breadcrumb-separator">/</span>
              <span className="breadcrumb-active">{t("wishlist")}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. WISHLIST CONTENT */}
      <div className="shop-main-content">
        <div className="shop-container">
          {wishlistItems.length === 0 ? (
            /* Premium Empty State */
            <div className="shop-empty-state-card" style={{ paddingBlock: "80px" }}>
              <div className="empty-icon-wrapper" style={{ background: "rgba(239, 68, 68, 0.06)", color: "var(--danger)" }}>
                <FiHeart size={48} />
              </div>
              <h3 className="empty-title">{t("emptyTitle")}</h3>
              <p className="empty-description">{t("emptySubtitle")}</p>
              <Link to="/shop" className="empty-clear-btn">
                {t("continueShopping")}
              </Link>
            </div>
          ) : (
            /* Active Wishlist items */
            <>
              {/* Header Action toolbar */}
              <div className="wishlist-toolbar-row">
                <span className="wishlist-results-counter">
                  {t(wishlistItems.length === 1 ? "showingResultsSingular" : "showingResults", { count: wishlistItems.length })}
                </span>
                
                <button className="wishlist-clear-all-btn" onClick={handleClearWishlist}>
                  <FiTrash2 />
                  <span>{t("clearAll")}</span>
                </button>
              </div>

              {/* Product Grid */}
              <div className="products-grid" style={{ marginTop: "24px" }}>
                {wishlistItems.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    language={language}
                    isWishlisted={isFavorite(product.id)}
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
            <FiCheckCircle className="toast-icon" />
            <span>{cartToast}</span>
          </div>
        </div>
      )}

      {/* Quick View Modal */}
      {selectedProduct && (
        <QuickViewModal
          product={selectedProduct}
          language={language}
          wishlist={wishlistItems.map(item => item.id)}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onClose={closeQuickView}
        />
      )}

      <Footer />
    </div>
  );
}
