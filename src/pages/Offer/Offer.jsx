import { useEffect, useState, useCallback, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import useTranslation from "../../hooks/useTranslation";
import ProductCard from "../../components/ProductCard/ProductCard";
import QuickViewModal from "../../components/QuickViewModal/QuickViewModal";
import MobileViewToggle from "../../components/MobileViewToggle/MobileViewToggle";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { productService } from "../../services/productService";

// Import Shop styles to reuse exact same grid, card, skeletons, and modal stylings
import "../Shop/Shop.css";
import "./Offer.css";

import {
  FiCheckCircle,
  FiAlertCircle,
  FiTag,
  FiInfo,
  FiTrendingUp
} from "react-icons/fi";

const localTranslations = {
  en: {
    heroBadge: "Limited-Time Deals",
    heroTitle: "Special Offers",
    heroSubtitle: "Genuine medicine, vitamins & care essentials — discounted prices, checked and refilled every day.",
    home: "Home",
    offersLabel: "Offers",
    allOffers: "All Special Offers",
    showingResults: "Showing {count} offers",
    outOfStock: "Out of Stock",
    inStock: "In Stock",
    addToCart: "Add to Cart",
    unavailable: "Unavailable",
    quickView: "Quick View",
    off: "OFF",
    noOffersTitle: "No offers available right now",
    noOffersDesc: "Check back soon — new deals are added regularly.",
    errorTitle: "Couldn't load offers",
    errorDesc: "Something went wrong while fetching the latest deals.",
    retryBtn: "Try Again",
    loading: "Loading offers...",
    addedToCart: "Product added to cart successfully",
    addedToWishlist: "Added to wishlist!",
    removedFromWishlist: "Removed from wishlist!",
    prev: "Previous",
    next: "Next",
    currency: "EGP"
  },
  ar: {
    heroBadge: "صفقات لفترة محدودة",
    heroTitle: "عروض خاصة",
    heroSubtitle: "أدوية وفيتامينات ومستلزمات رعاية أصلية - بأسعار مخفضة، يتم فحصها وتحديثها كل يوم.",
    home: "الرئيسية",
    offersLabel: "العروض",
    allOffers: "جميع العروض الخاصة",
    showingResults: "عرض {count} عرض خاص",
    outOfStock: "نفذت الكمية",
    inStock: "متوفر",
    addToCart: "أضف إلى السلة",
    unavailable: "غير متوفر",
    quickView: "نظرة سريعة",
    off: "خصم",
    noOffersTitle: "لا توجد عروض متاحة حالياً",
    noOffersDesc: "يرجى التحقق لاحقاً - يتم إضافة صفقات جديدة بانتظام.",
    errorTitle: "تعذر تحميل العروض",
    errorDesc: "حدث خطأ ما أثناء جلب أحدث الصفقات.",
    retryBtn: "حاول مرة أخرى",
    loading: "جاري تحميل العروض...",
    addedToCart: "تمت إضافة المنتج إلى السلة بنجاح",
    addedToWishlist: "تمت الإضافة للمفضلة!",
    removedFromWishlist: "تمت الإزالة من المفضلة!",
    prev: "السابق",
    next: "التالي",
    currency: "ج.م"
  }
};

const Offer = () => {
  const navigate = useNavigate();
  const { language, t: globalT } = useTranslation();
  const { addItem } = useCart();
  const { wishlistItems, isFavorite, isPending, toggleWishlist } = useWishlist();
  
  const isRTL = useMemo(() => {
    return language === "ar" || document.documentElement.dir === "rtl";
  }, [language]);

  const [status, setStatus] = useState("loading"); // loading | success | empty | error
  const [offers, setOffers] = useState([]);
  
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartToast, setCartToast] = useState(null); 
  const [toastType, setToastType] = useState("success"); 
  const [retryToken, setRetryToken] = useState(0);
  const [mobileViewMode, setMobileViewMode] = useState("grid"); // "grid" (2 cols default) | "single" (1 col)

  const t = useCallback((key, params = {}) => {
    let text = localTranslations[language]?.[key] || localTranslations["en"][key] || key;
    Object.keys(params).forEach(pKey => {
      text = text.replace(`{${pKey}}`, params[pKey]);
    });
    return text;
  }, [language]);

  // Load products dynamically using productService.getOffers()
  useEffect(() => {
    let ignore = false;

    const loadOffers = async () => {
      setStatus("loading");
      try {
        const offerProducts = await productService.getOffers({ force: retryToken > 0 });

        if (ignore) return;

        setOffers(offerProducts);
        setStatus(offerProducts.length > 0 ? "success" : "empty");
      } catch (err) {
        if (!ignore) {
          console.error("Failed to load offers:", err);
          setStatus("error");
        }
      }
    };

    loadOffers();
    return () => {
      ignore = true;
    };
  }, [retryToken]);

  const handleRetry = useCallback(() => setRetryToken((t) => t + 1), []);

  const showToast = useCallback((message, type = "success") => {
    setCartToast(message);
    setToastType(type);
    setTimeout(() => {
      setCartToast(null);
    }, 3000);
  }, []);

  const handleToggleWishlist = useCallback(async (id, e) => {
    e.stopPropagation();
    const product = offers.find(p => String(p.id) === String(id)) || selectedProduct;
    if (!product) return;
    const result = await toggleWishlist(product);
    if (result?.reason === "unauthenticated") {
      navigate("/login", { state: { toastError: globalT("favorites.loginRequired") } });
      return;
    }
    if (result?.ok) {
      showToast(result.message, result.action === "removed" ? "info" : "success");
    } else if (result?.reason === "error") {
      showToast(result.message || globalT("favorites.actionError"), "error");
    }
  }, [offers, selectedProduct, toggleWishlist, navigate, globalT, showToast]);

  const handleQuickView = useCallback((product, e) => {
    e.stopPropagation();
    
    // Check if the click target or its parent matches the "View Details" button, the card title, 
    // or the card image wrapper (excluding the hover quick-view button)
    const isViewDetailsClick = e.target.closest(".btn-view-details") || 
                               e.target.closest(".card-title") ||
                               (e.target.closest(".card-image-wrapper") && !e.target.closest(".quick-view-hover-btn"));
    
    if (isViewDetailsClick) {
      navigate(`/product/${product.id}`);
    } else {
      setSelectedProduct(product);
    }
  }, [navigate]);

  const handleAddToCart = useCallback((product, e, qty = 1) => {
    e?.stopPropagation?.();
    const res = addItem(product, qty);
    if (res && res.ok === false) {
      if (res.reason === "out_of_stock") {
        showToast(globalT("productStock.unavailableMessage"), "error");
      } else if (res.reason === "max_stock") {
        showToast(globalT("productStock.maxInCartMessage"), "error");
      } else {
        showToast(globalT("productStock.exceedsAvailableToast"), "error");
      }
      return;
    }
    showToast(t("addedToCart"), "success");
  }, [t, addItem, showToast, globalT]);

  return (
    <div className="shop-page-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <Navbar />

      <main className="offer-page">
        {/* Hero */}
        <section className="offer-hero">
          <div className="offer-hero__pattern" aria-hidden="true" />
          <div className="offer-hero__inner">
            <span className="offer-hero__badge">
              <FiTrendingUp size={14} />
              <span>{t("heroBadge")}</span>
            </span>
            <h1 className="offer-hero__title">
              <span className="offer-hero__title-text">{t("heroTitle")}</span>
            </h1>
            <p className="offer-hero__subtitle">{t("heroSubtitle")}</p>

            {/* Breadcrumb */}
            <nav
              className="shop-hero-breadcrumb offer-hero-breadcrumb"
              aria-label="Breadcrumb"
            >
              <Link to="/" className="breadcrumb-link">
                {t("home")}
              </Link>
              <span className="breadcrumb-separator">/</span>
              <span className="breadcrumb-active" aria-current="page">
                {t("offersLabel")}
              </span>
            </nav>
          </div>
        </section>

        {/* Products */}
        <section className="offer-products">
          <div className="offer-products__inner">
            {status === "loading" && (
              <div className="products-grid" aria-busy="true" aria-live="polite">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="product-card skeleton">
                    <div className="card-image-wrapper skeleton-pulse" style={{ height: "220px" }}></div>
                    <div className="card-body">
                      <div className="skeleton-line skeleton-pulse" style={{ width: "35%", height: "14px" }}></div>
                      <div className="skeleton-line skeleton-pulse" style={{ width: "80%", height: "20px", marginTop: "10px" }}></div>
                      <div className="skeleton-line skeleton-pulse" style={{ width: "95%", height: "12px", marginTop: "8px" }}></div>
                      <div className="skeleton-line skeleton-pulse" style={{ width: "50%", height: "15px", marginTop: "12px" }}></div>
                      <div className="skeleton-line skeleton-pulse" style={{ width: "40%", height: "22px", marginTop: "15px" }}></div>
                      <div className="skeleton-buttons" style={{ marginTop: "20px", height: "40px" }}></div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {status === "success" && (
              <>
                <div className="offer-products__head">
                  <div className="offer-products__head-info">
                    <h2>{t("allOffers")}</h2>
                    <span className="offer-products__count">
                      {t("showingResults", { count: offers.length })}
                    </span>
                  </div>
                  <MobileViewToggle
                    value={mobileViewMode}
                    onChange={setMobileViewMode}
                    language={language}
                  />
                </div>
                
                {/* Products Grid displays all discounted products returned by API */}
                <div
                  className={`products-grid ${
                    mobileViewMode === "single" ? "mobile-single-col" : "mobile-grid-col"
                  }`}
                >
                  {offers.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      language={language}
                      isWishlisted={isFavorite(product.id)}
                      isWishlistPending={isPending(product.id)}
                      onToggleWishlist={handleToggleWishlist}
                      onQuickView={handleQuickView}
                      onAddToCart={handleAddToCart}
                    />
                  ))}
                </div>
              </>
            )}

            {status === "empty" && (
              <div className="shop-empty-state-card" style={{ marginTop: "40px" }}>
                <div className="empty-icon-wrapper">
                  <FiTag size={48} />
                </div>
                <h3 className="empty-title">{t("noOffersTitle")}</h3>
                <p className="empty-description">{t("noOffersDesc")}</p>
              </div>
            )}

            {status === "error" && (
              <div className="shop-error-state-card" style={{ marginTop: "40px" }}>
                <div className="empty-icon-wrapper" style={{ background: "rgba(220, 38, 38, 0.05)", color: "var(--danger)" }}>
                  <FiInfo size={48} />
                </div>
                <h3 className="empty-title">{t("errorTitle")}</h3>
                <p className="empty-description">{t("errorDesc")}</p>
                <button type="button" className="empty-clear-btn" style={{ background: "var(--danger)" }} onClick={handleRetry}>
                  {t("retryBtn")}
                </button>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Cart Toast Feedback */}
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
          wishlist={wishlistItems.map(item => item.id)}
          isWishlistPending={isPending(selectedProduct.id)}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onClose={() => setSelectedProduct(null)}
        />
      )}

      <Footer />
    </div>
  );
};

export default Offer;