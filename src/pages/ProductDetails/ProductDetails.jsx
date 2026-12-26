import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import useTranslation from "../../hooks/useTranslation";
import { productService, PRODUCT_FALLBACK_IMAGE } from "../../services/productService";
import { resolveProductDescription } from "../../utils/productDescription";
import { getProductStockInfo } from "../../utils/productStock";
import {
  FiArrowLeft,
  FiArrowRight,
  FiShoppingBag,
  FiStar,
  FiHeart as FiHeartOutline,
  FiPlus,
  FiMinus,
  FiActivity,
  FiAlertCircle,
  FiCheckCircle,
  FiShare2
} from "react-icons/fi";
import "../Shop/Shop.css";
import "./ProductDetails.css";

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { language, t: globalT } = useTranslation();
  const { addItem, getItemQuantity } = useCart();
  const { isFavorite, isPending, toggleWishlist } = useWishlist();

  const [activeProduct, setActiveProduct] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryToken, setRetryToken] = useState(0);

  const [modalActiveImageIdx, setModalActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [shareCopied, setShareCopied] = useState(false);

  const [zoomOrigin, setZoomOrigin] = useState("center");
  const [isZoomed, setIsZoomed] = useState(false);
  const [galleryTouchStartX, setGalleryTouchStartX] = useState(null);
  const [toast, setToast] = useState(null);

  const isRtl = language === "ar";
  const isWishlisted = activeProduct ? isFavorite(activeProduct.id) : false;
  const isWishPending = activeProduct ? isPending(activeProduct.id) : false;

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleToggleWishlist = async () => {
    if (!activeProduct) return;
    const result = await toggleWishlist(activeProduct);
    if (result?.reason === "unauthenticated") {
      navigate("/login", { state: { toastError: globalT("favorites.loginRequired") } });
      return;
    }
    if (result?.ok) {
      showToast(result.message, result.action === "removed" ? "info" : "success");
    } else if (result?.reason === "error") {
      showToast(result.message || globalT("favorites.actionError"), "error");
    }
  };

  useEffect(() => {
    let ignore = false;
    const fetchDetails = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const productData = await productService.getProductById(id, { force: retryToken > 0 });
        if (!ignore) {
          setActiveProduct(productData);
          setModalActiveImageIdx(0);
          setQuantity(1);
        }
      } catch (err) {
        if (!ignore) {
          console.error("Error loading product details:", err);
          setError(err.message || "Product not found");
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    };

    fetchDetails();
    return () => {
      ignore = true;
    };
  }, [id, retryToken]);

  const handleMouseMove = (e) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomOrigin(`${x}% ${y}%`);
  };

  const handleMouseEnter = () => setIsZoomed(true);
  const handleMouseLeave = () => {
    setIsZoomed(false);
    setZoomOrigin("center");
  };

  const handleGalleryTouchStart = (e) => {
    setGalleryTouchStartX(e.touches[0].clientX);
  };

  const handleGalleryTouchEnd = (e) => {
    if (galleryTouchStartX === null || !activeProduct) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diffX = galleryTouchStartX - touchEndX;

    if (Math.abs(diffX) > 50) {
      const imagesCount = activeProduct.images?.length || 1;
      if (imagesCount > 1) {
        if (diffX > 0) {
          if (isRtl) {
            setModalActiveImageIdx((prev) => (prev > 0 ? prev - 1 : imagesCount - 1));
          } else {
            setModalActiveImageIdx((prev) => (prev < imagesCount - 1 ? prev + 1 : 0));
          }
        } else {
          if (isRtl) {
            setModalActiveImageIdx((prev) => (prev < imagesCount - 1 ? prev + 1 : 0));
          } else {
            setModalActiveImageIdx((prev) => (prev > 0 ? prev - 1 : imagesCount - 1));
          }
        }
      }
    }
    setGalleryTouchStartX(null);
  };

  const handleShare = () => {
    const shareUrl = window.location.href;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    });
  };

  const handleAddToCartClick = () => {
    if (!activeProduct) return;
    const info = getProductStockInfo(activeProduct);
    if (info.isOutOfStock) {
      showToast(globalT("productStock.unavailableMessage"), "error");
      return;
    }
    const alreadyInCart = getItemQuantity(activeProduct.id);
    const remaining = info.hasStockCount ? Math.max(0, info.stock - alreadyInCart) : Infinity;
    if (info.hasStockCount && remaining <= 0) {
      showToast(globalT("productStock.maxInCartMessage"), "error");
      return;
    }
    const qtyToAdd = info.hasStockCount ? Math.min(quantity, remaining) : quantity;
    const res = addItem(activeProduct, qtyToAdd);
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
    if (info.hasStockCount) {
      const nextRemaining = Math.max(0, remaining - qtyToAdd);
      setQuantity(Math.max(1, Math.min(quantity, nextRemaining || 1)));
    }
    showToast(globalT("categoryPage.addedToCart"), "success");
  };

  const t = (key, params = {}) => {
    const translations = {
      en: {
        back: "Back",
        category: "Category",
        status: "Status",
        quantity: "Quantity Available",
        createdDate: "Created Date",
        available: "Available",
        unavailable: "Unavailable",
        inStock: "In Stock",
        outOfStock: "Out of Stock",
        unavailableMessage: "This product is currently unavailable.",
        maxInCartMessage: "You already have the maximum available quantity ({count}) in your cart.",
        maxStockToast: "Only {count} unit(s) available in stock.",
        availableRemaining: "Available to add: {count}",
        addToCart: "Add to Cart",
        currency: "EGP",
        off: "OFF",
        description: "Description",
        productInfo: "Product Information",
        loading: "Loading product details...",
        errorTitle: "Product Not Found",
        retryBtn: "Retry",
        backToShop: "Back to Shop",
        manufacturer: "Manufacturer",
        dosageForm: "Dosage Form",
        strength: "Strength",
        barcode: "Barcode",
        reviews: "reviews",
        wishlist: "Wishlist",
        share: "Share",
        linkCopied: "Link Copied!"
      },
      ar: {
        back: "رجوع",
        category: "الفئة",
        status: "الحالة",
        quantity: "الكمية المتاحة",
        createdDate: "تاريخ الإنشاء",
        available: "متوفر",
        unavailable: "غير متوفر",
        inStock: "في المخزن",
        outOfStock: "نفذت الكمية",
        unavailableMessage: "هذا المنتج غير متوفر حاليًا.",
        maxInCartMessage: "لديك بالفعل أقصى كمية متاحة ({count}) في السلة.",
        maxStockToast: "الكمية المتاحة في المخزون {count} فقط.",
        availableRemaining: "المتاح إضافته: {count}",
        addToCart: "أضف إلى السلة",
        currency: "ج.م",
        off: "خصم",
        description: "الوصف",
        productInfo: "معلومات المنتج",
        loading: "جاري تحميل تفاصيل المنتج...",
        errorTitle: "لم يتم العثور على المنتج",
        retryBtn: "إعادة المحاولة",
        backToShop: "العودة للمتجر",
        manufacturer: "الشركة المصنعة",
        dosageForm: "الشكل الدوائي",
        strength: "التركيز",
        barcode: "الباركود",
        reviews: "تقييمات",
        wishlist: "المفضلة",
        share: "مشاركة",
        linkCopied: "تم نسخ الرابط!"
      }
    };
    let text = translations[language]?.[key] || translations["en"][key] || key;
    Object.keys(params).forEach((pKey) => {
      text = text.replace(`{${pKey}}`, params[pKey]);
    });
    return text;
  };

  const getCategory = (prod, lang) => {
    if (prod?.category?.name) {
      return prod.category.name[lang] || prod.category.name.en || prod.category.name.ar || "";
    }
    if (typeof prod?.category === "object") {
      return prod.category[lang] || prod.category.en || prod.category.ar || "";
    }
    return prod?.category ?? "";
  };

  const handleImageError = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = PRODUCT_FALLBACK_IMAGE;
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating || 5);
    const hasHalf = (rating || 5) % 1 >= 0.4;
    for (let i = 1; i <= 5; i++) {
      if (i <= fullStars) {
        stars.push(<FiStar key={i} className="star-icon filled" fill="var(--warning)" color="var(--warning)" />);
      } else if (i === fullStars + 1 && hasHalf) {
        stars.push(
          <div key={i} className="star-half-wrapper">
            <FiStar className="star-icon empty" color="var(--text-light)" />
            <div className="star-half-overlay">
              <FiStar className="star-icon filled" fill="var(--warning)" color="var(--warning)" />
            </div>
          </div>
        );
      } else {
        stars.push(<FiStar key={i} className="star-icon empty" color="var(--text-light)" />);
      }
    }
    return stars;
  };

  const displayImages = activeProduct?.images?.length ? activeProduct.images : activeProduct ? [activeProduct.thumbnail || PRODUCT_FALLBACK_IMAGE] : [];
  const activeImage = activeProduct ? (displayImages[modalActiveImageIdx] || activeProduct.thumbnail || PRODUCT_FALLBACK_IMAGE) : "";
  const hasDiscount = Boolean(activeProduct?.has_discount);
  const stockInfo = activeProduct
    ? getProductStockInfo(activeProduct)
    : { hasStockCount: false, stock: null, inStock: false, isOutOfStock: true };
  const hasStockCount = stockInfo.hasStockCount;
  const inStock = stockInfo.inStock;
  const isOutOfStock = stockInfo.isOutOfStock;
  const inCartQty = activeProduct ? getItemQuantity(activeProduct.id) : 0;
  const remainingStock = hasStockCount ? Math.max(0, stockInfo.stock - inCartQty) : Infinity;
  const isMaxInCart = inStock && hasStockCount && remainingStock <= 0;
  const maxSelectableQty = hasStockCount ? Math.max(1, remainingStock) : Infinity;
  const effectiveQty = Math.min(quantity, maxSelectableQty);
  const productName = activeProduct?.name?.[language] || activeProduct?.name?.en || activeProduct?.name?.ar || "";
  const { text: productDescription, dir: descriptionDir } = resolveProductDescription(activeProduct, language);

  return (
    <div className="product-details-page" dir={isRtl ? "rtl" : "ltr"}>
      <Navbar />

      <main className="product-details-main">
        {isLoading && (
          <div className="product-details-loading-card">
            <FiActivity size={48} className="animate-spin loading-icon" />
            <p>{t("loading")}</p>
          </div>
        )}

        {error && (
          <div className="product-details-error-card">
            <FiAlertCircle size={48} className="error-icon" />
            <h2>{t("errorTitle")}</h2>
            <p>{error}</p>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
              <button className="back-btn" onClick={() => setRetryToken((prev) => prev + 1)}>
                {t("retryBtn")}
              </button>
              <button className="back-btn" onClick={() => navigate("/shop")}>
                {t("backToShop")}
              </button>
            </div>
          </div>
        )}

        {!isLoading && !error && activeProduct && (
          <div className="product-details-container">
            {/* Back Button */}
            <div className="product-details-back-bar">
              <button className="back-link-btn" onClick={() => navigate(-1)}>
                {isRtl ? <FiArrowRight className="back-icon" /> : <FiArrowLeft className="back-icon" />}
                <span>{t("back")}</span>
              </button>
            </div>

            <div className="product-details-grid">
              {/* Left Column: Gallery */}
              <div className="product-gallery-section">
                <div
                  className="product-main-image-box"
                  onMouseMove={handleMouseMove}
                  onMouseEnter={handleMouseEnter}
                  onMouseLeave={handleMouseLeave}
                  onTouchStart={handleGalleryTouchStart}
                  onTouchEnd={handleGalleryTouchEnd}
                >
                  <img
                    key={modalActiveImageIdx}
                    src={activeImage}
                    alt={productName}
                    className="product-main-image"
                    style={{
                      transformOrigin: zoomOrigin,
                      transform: isZoomed ? "scale(1.8)" : "scale(1)",
                    }}
                    loading="lazy"
                    onError={handleImageError}
                  />
                  {hasDiscount && activeProduct.discount_percentage > 0 && (
                    <span className="product-discount-badge">
                      {activeProduct.discount_percentage}% {t("off")}
                    </span>
                  )}
                  {isOutOfStock && (
                    <span className="out-of-stock-image-badge" role="status">
                      {globalT("productStock.outOfStock")}
                    </span>
                  )}
                </div>

                {/* Thumbnails Row */}
                {displayImages.length > 1 && (
                  <div className="product-thumbnails-gallery">
                    {displayImages.map((imgUrl, idx) => (
                      <button
                        key={idx}
                        className={`thumbnail-btn ${idx === modalActiveImageIdx ? "active" : ""}`}
                        onClick={() => setModalActiveImageIdx(idx)}
                        aria-label={`View image ${idx + 1}`}
                      >
                        <img src={imgUrl} alt={`Thumbnail view ${idx + 1}`} loading="lazy" onError={handleImageError} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Information */}
              <div className="product-info-section">
                <div className="product-summary-card">
                  <div className="product-meta-row">
                    {getCategory(activeProduct, language) && (
                      <span className="category-text">
                        {getCategory(activeProduct, language)}
                      </span>
                    )}
                    <span className={`badge-pill ${inStock ? "in-stock" : "out-of-stock"}`}>
                      <span className="badge-dot" aria-hidden="true" />
                      {inStock ? globalT("productStock.inStock") : globalT("productStock.outOfStock")}
                    </span>
                  </div>

                  <h1 className="product-title-text">
                    {productName}
                  </h1>

                  {/* Star Rating (only when API provides rating) */}
                  {activeProduct.rating !== null && activeProduct.rating !== undefined && activeProduct.rating > 0 && (
                    <div className="product-rating-row">
                      <div className="stars-wrapper">
                        {renderStars(activeProduct.rating)}
                      </div>
                      {activeProduct.reviews_count !== null && activeProduct.reviews_count !== undefined && (
                        <span className="reviews-text">
                          {activeProduct.rating} ({activeProduct.reviews_count} {t("reviews")})
                        </span>
                      )}
                    </div>
                  )}

                  {/* Price Display */}
                  <div className="product-pricing-box">
                    <div className="prices">
                      <div className="current-price-group">
                        <span className="current-price">
                          {activeProduct.final_price ?? activeProduct.price}
                        </span>
                        <span className="current-currency">{t("currency")}</span>
                      </div>
                      {hasDiscount && (activeProduct.selling_price ?? activeProduct.old_price) !== null && (
                        <div className="old-price-group">
                          <span className="old-price">
                            {activeProduct.selling_price ?? activeProduct.old_price} {t("currency")}
                          </span>
                          {activeProduct.discount_percentage > 0 && (
                            <span className="price-discount-pill">
                              -{activeProduct.discount_percentage}%
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Stock availability alert message */}
                {isOutOfStock && (
                  <div className="product-stock-alert" role="alert">
                    <FiAlertCircle size={18} />
                    <span>{globalT("productStock.unavailableMessage")}</span>
                  </div>
                )}

                {isMaxInCart && (
                  <div className="product-stock-alert is-warning" role="alert">
                    <FiAlertCircle size={18} />
                    <span>{globalT("productStock.maxInCartMessage")}</span>
                  </div>
                )}

                {/* Quantity Controls Row */}
                <div className="product-controls-row">
                  <div className="quantity-selector">
                    <button
                      className="qty-btn"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={effectiveQty <= 1 || !inStock || isMaxInCart}
                      aria-label="Decrease quantity"
                    >
                      <FiMinus />
                    </button>
                    <span className="qty-input">{isOutOfStock ? 0 : effectiveQty}</span>
                    <button
                      className="qty-btn"
                      onClick={() =>
                        setQuantity((q) =>
                          hasStockCount ? Math.min(remainingStock, q + 1) : q + 1
                        )
                      }
                      disabled={!inStock || isMaxInCart || (hasStockCount && effectiveQty >= remainingStock)}
                      aria-label="Increase quantity"
                    >
                      <FiPlus />
                    </button>
                  </div>

                  <button
                    className="product-add-to-cart-btn"
                    onClick={handleAddToCartClick}
                    disabled={!inStock || isMaxInCart}
                  >
                    <FiShoppingBag size={20} />
                    <span>{isOutOfStock ? globalT("productStock.outOfStock") : t("addToCart")}</span>
                  </button>

                  <button
                    type="button"
                    className={`product-wishlist-btn ${isWishlisted ? "active" : ""}`}
                    onClick={handleToggleWishlist}
                    disabled={isWishPending}
                    aria-busy={isWishPending}
                    aria-label={
                      isWishlisted
                        ? globalT("favorites.removeFromFavorites")
                        : globalT("favorites.addToFavorites")
                    }
                    title={
                      isWishlisted
                        ? globalT("favorites.removeFromFavorites")
                        : globalT("favorites.addToFavorites")
                    }
                  >
                    <FiHeartOutline
                      className="heart-icon"
                      size={20}
                      fill={isWishlisted ? "var(--danger)" : "transparent"}
                    />
                  </button>

                  <div className="share-btn-wrapper">
                    <button
                      className="share-btn"
                      onClick={handleShare}
                      aria-label={t("share")}
                    >
                      <FiShare2 />
                    </button>
                    {shareCopied && <span className="share-tooltip">{t("linkCopied")}</span>}
                  </div>
                </div>

                {/* Description Card */}
                {productDescription && (
                  <div className="details-card-block">
                    <h3 className="details-card-title">{t("description")}</h3>
                    <div className="details-card-content">
                      <p
                        className={`product-description-text ${
                          descriptionDir === "rtl" ? "is-rtl" : "is-ltr"
                        }`}
                        dir={descriptionDir}
                      >
                        {productDescription}
                      </p>
                    </div>
                  </div>
                )}

                {/* Product Information Card */}
                <div className="details-card-block info-card">
                  <h3 className="details-card-title">{t("productInfo")}</h3>
                  <div className="details-card-content">
                    <div className="info-grid">
                      {getCategory(activeProduct, language) && (
                        <div className="info-grid-row">
                          <span className="info-label">{t("category")}</span>
                          <span className="info-value">{getCategory(activeProduct, language)}</span>
                        </div>
                      )}
                      {activeProduct.manufacturer && (
                        <div className="info-grid-row">
                          <span className="info-label">{t("manufacturer")}</span>
                          <span className="info-value">{activeProduct.manufacturer}</span>
                        </div>
                      )}
                      {activeProduct.dosage_form && (
                        <div className="info-grid-row">
                          <span className="info-label">{t("dosageForm")}</span>
                          <span className="info-value">{activeProduct.dosage_form}</span>
                        </div>
                      )}
                      {activeProduct.strength && (
                        <div className="info-grid-row">
                          <span className="info-label">{t("strength")}</span>
                          <span className="info-value">{activeProduct.strength}</span>
                        </div>
                      )}
                      {activeProduct.barcode && (
                        <div className="info-grid-row">
                          <span className="info-label">{t("barcode")}</span>
                          <span className="info-value" dir="ltr">{activeProduct.barcode}</span>
                        </div>
                      )}
                      <div className="info-grid-row">
                        <span className="info-label">{t("status")}</span>
                        <span className={`info-value status ${inStock ? "active" : "inactive"}`}>
                          {inStock ? globalT("productStock.inStock") : globalT("productStock.outOfStock")}
                        </span>
                      </div>
                      {activeProduct.created_at && (
                        <div className="info-grid-row">
                          {/* <span className="info-label">{t("createdDate")}</span> */}
                          {/* <span className="info-value">{activeProduct.created_at}</span> */}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}
      </main>

      {toast && (
        <div className={`toast-notification ${toast.type} animate-toast-slide`}>
          <div className="toast-content">
            {toast.type === "error" ? (
              <FiAlertCircle className="toast-icon" />
            ) : (
              <FiCheckCircle className="toast-icon" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
