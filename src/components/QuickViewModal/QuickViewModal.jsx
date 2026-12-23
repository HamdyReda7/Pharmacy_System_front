import { useState, useEffect, useRef } from "react";
import { useCart } from "../../context/CartContext";
import {
  FiX,
  FiShoppingBag,
  FiStar,
  FiHeart as FiHeartOutline,
  FiBookOpen,
  FiShare2,
  FiPlus,
  FiMinus,
  FiChevronDown,
  FiActivity
} from "react-icons/fi";
import "./QuickViewModal.css";
import { PRODUCT_FALLBACK_IMAGE } from "../../services/productService";
import { resolveProductDescription } from "../../utils/productDescription";

export default function QuickViewModal({
  product,
  language,
  wishlist,
  isWishlistPending = false,
  onToggleWishlist,
  onAddToCart,
  onClose
}) {
  const { addItem } = useCart();
  const [activeProduct, setActiveProduct] = useState(product);
  const [modalActiveImageIdx, setModalActiveImageIdx] = useState(0);
  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [shareCopied, setShareCopied] = useState(false);

  const [openAccordions, setOpenAccordions] = useState({
    overview: true,
    usage: false
  });

  const isWishlisted = wishlist.some((id) => String(id) === String(activeProduct.id));
  const isRtl = language === "ar";

  // Keep local active product updated if the prop changes
  useEffect(() => {
    setActiveProduct(product);
    setModalActiveImageIdx(0);
    setQuantity(1);
    setIsZoomed(false);
  }, [product]);

  // Prevent background scrolling
  useEffect(() => {
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalStyle;
    };
  }, []);

  // Keyboard accessibility and Focus Trap
  const modalRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }

      if (e.key === "Tab" && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length === 0) return;
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            lastElement.focus();
            e.preventDefault();
          }
        } else {
          if (document.activeElement === lastElement) {
            firstElement.focus();
            e.preventDefault();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    
    // Auto focus the close button on mount
    const closeBtn = modalRef.current?.querySelector(".modal-close-btn");
    if (closeBtn) closeBtn.focus();

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  // Image Hover Zoom State and Logic
  const [zoomOrigin, setZoomOrigin] = useState("center");
  const [isZoomed, setIsZoomed] = useState(false);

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

  // Touch swiping on Main Image
  const [galleryTouchStartX, setGalleryTouchStartX] = useState(null);

  const handleGalleryTouchStart = (e) => {
    setGalleryTouchStartX(e.touches[0].clientX);
  };

  const handleGalleryTouchEnd = (e) => {
    if (galleryTouchStartX === null) return;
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

  // Toggle Accordion Panels
  const toggleAccordion = (key) => {
    setOpenAccordions((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  // Share Functionality (Copies URL to Clipboard)
  const handleShare = () => {
    const shareUrl = window.location.href;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    });
  };

  // Add to Cart Coordination with Quantities
  const handleAddToCartClick = (e) => {
    if (activeProduct.in_stock === false || activeProduct.stock === 0) return;

    // Incremental addition of items (quantity - 1) directly using react-use-cart
    if (quantity > 1) {
      addItem(activeProduct, quantity - 1);
    }

    // Call page-specific handler for final unit addition & success toast trigger
    onAddToCart(activeProduct, e);
  };

  // Local Translations Helper
  const t = (key) => {
    const translations = {
      en: {
        usage: "How to Use",
        sizes: "Available Sizes",
        prescriptionRequired: "Prescription Required",
        prescriptionNotRequired: "Over-the-Counter",
        currency: "EGP",
        inStock: "In Stock",
        outOfStock: "Out of Stock",
        addToCart: "Add to Cart",
        off: "OFF",
        overview: "Product Overview",
        reviews: "reviews",
        quantity: "Quantity",
        wishlist: "Wishlist",
        share: "Share",
        linkCopied: "Link Copied!",
        noUsage: "Follow standard directions or doctor instructions."
      },
      ar: {
        usage: "طريقة الاستخدام",
        sizes: "الأحجام المتوفرة",
        prescriptionRequired: "يتطلب وصفة طبية",
        prescriptionNotRequired: "بدون وصفة طبية",
        currency: "ج.م",
        inStock: "متوفر",
        outOfStock: "نفذت الكمية",
        addToCart: "أضف إلى السلة",
        off: "خصم",
        overview: "نظرة عامة على المنتج",
        reviews: "تقييمات",
        quantity: "الكمية",
        wishlist: "المفضلة",
        share: "مشاركة",
        linkCopied: "تم نسخ الرابط!",
        noUsage: "اتبع الإرشادات الطبية أو الطريقة المدونة على العبوة."
      }
    };
    return translations[language]?.[key] || translations["en"][key] || key;
  };

  const getBrand = (prod, lang) => {
    if (typeof prod?.brand === "object") {
      return prod.brand[lang] ?? prod.brand.en ?? "";
    }
    return prod?.brand ?? "";
  };

  const getCategory = (prod, lang) => {
    if (prod?.category?.name) {
      return prod.category.name[lang] ?? prod.category.name.en ?? "";
    }
    if (typeof prod?.category === "object") {
      return prod.category[lang] ?? prod.category.en ?? "";
    }
    return prod?.category ?? "";
  };

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalf = rating % 1 >= 0.4;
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

  const displayImages = activeProduct.images?.length ? activeProduct.images : [activeProduct.thumbnail || PRODUCT_FALLBACK_IMAGE];
  const activeImage = displayImages[modalActiveImageIdx] || activeProduct.thumbnail || PRODUCT_FALLBACK_IMAGE;
  const hasDiscount = Boolean(activeProduct.has_discount);
  const hasStockCount = activeProduct.stock !== null && activeProduct.stock !== undefined;
  const inStock = activeProduct.in_stock ?? (hasStockCount ? activeProduct.stock > 0 : true);
  const { text: productDescription, dir: descriptionDir } = resolveProductDescription(activeProduct, language);

  const handleImageError = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = PRODUCT_FALLBACK_IMAGE;
  };

  return (
    <div
      className="quickview-modal-overlay"
      onClick={onClose}
      dir={isRtl ? "rtl" : "ltr"}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="quickview-modal-card"
        onClick={(e) => e.stopPropagation()}
        ref={modalRef}
      >
        {/* Mobile Drag Sheet Handle */}
        <div className="mobile-drag-handle"></div>

        <button
          className="modal-close-btn"
          onClick={onClose}
          aria-label="Close modal"
        >
          <FiX size={20} />
        </button>

        <div className="modal-grid-container">
          {/* 1. Gallery Pane */}
          <div className="modal-gallery-area">
            <div
              className="modal-main-image-box"
              onMouseMove={handleMouseMove}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
              onTouchStart={handleGalleryTouchStart}
              onTouchEnd={handleGalleryTouchEnd}
            >
              <img
                key={modalActiveImageIdx}
                src={activeImage}
                alt={activeProduct.name?.[language] || activeProduct.name?.en || activeProduct.name?.ar || ""}
                className="modal-main-image"
                style={{
                  transformOrigin: zoomOrigin,
                  transform: isZoomed ? "scale(1.8)" : "scale(1)",
                }}
                loading="lazy"
                onError={handleImageError}
              />
              {hasDiscount && activeProduct.discount_percentage > 0 && (
                <span className="modal-discount-badge">
                  {activeProduct.discount_percentage}% {t("off")}
                </span>
              )}
            </div>

            {/* Thumbnails Row */}
            {displayImages.length > 1 && (
              <div className="modal-thumbnails-gallery">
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

          {/* 2. Primary Information Pane */}
          <div className="modal-info-area">
            <div className="modal-meta-row">
              {getBrand(activeProduct, language) && (
                <span className="brand-badge">{getBrand(activeProduct, language)}</span>
              )}
              {getCategory(activeProduct, language) && (
                <span className="category-text">{getCategory(activeProduct, language)}</span>
              )}
            </div>

            <h2 className="modal-product-title">
              {activeProduct.name?.[language] || activeProduct.name?.en || activeProduct.name?.ar || ""}
            </h2>

            <div className="modal-rating-row">
              {activeProduct.rating !== null && activeProduct.rating !== undefined && activeProduct.rating > 0 && (
                <>
                  <div className="stars-wrapper">
                    {renderStars(activeProduct.rating)}
                  </div>
                  {activeProduct.reviews_count !== null && activeProduct.reviews_count !== undefined && (
                    <span className="reviews-text">
                      {activeProduct.rating} ({activeProduct.reviews_count} {t("reviews")})
                    </span>
                  )}
                  <span className="meta-separator">•</span>
                </>
              )}
              <span
                className={`prescription-badge ${
                  activeProduct.specifications?.Prescription === "Required" ? "required" : "free"
                }`}
              >
                {activeProduct.specifications?.Prescription === "Required"
                  ? t("prescriptionRequired")
                  : t("prescriptionNotRequired")}
              </span>
            </div>

            {/* Pricing Box */}
            <div className="modal-pricing-box">
              <div className="prices">
                <span className="current-price">
                  {activeProduct.final_price ?? activeProduct.price} {t("currency")}
                </span>
                {hasDiscount && (activeProduct.selling_price ?? activeProduct.old_price) !== null && (
                  <span className="old-price">
                    {activeProduct.selling_price ?? activeProduct.old_price} {t("currency")}
                  </span>
                )}
              </div>

              <span className={`stock-indicator ${inStock ? "in-stock" : "out-of-stock"}`}>
                {inStock
                  ? hasStockCount
                    ? `${t("inStock")} (${activeProduct.stock})`
                    : t("inStock")
                  : t("outOfStock")}
              </span>
            </div>

            {/* Sizes Selection Row */}
            {activeProduct.sizes && activeProduct.sizes.length > 0 && (
              <div className="modal-sizes-selection-row">
                <span className="sizes-title">{t("sizes")}:</span>
                <div className="sizes-container">
                  {activeProduct.sizes.map((size, idx) => (
                    <button
                      key={size}
                      className={`size-badge-btn ${idx === selectedSizeIdx ? "active" : ""}`}
                      onClick={() => setSelectedSizeIdx(idx)}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity Selector & Share Row */}
            <div className="modal-controls-row">
              <span className="qty-label">{t("quantity")}</span>
              <div className="quantity-selector">
                <button
                  className="qty-btn"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || !inStock}
                  aria-label="Decrease quantity"
                >
                  <FiMinus />
                </button>
                <span className="qty-input">{quantity}</span>
                <button
                  className="qty-btn"
                  onClick={() => setQuantity((q) => q + 1)}
                  disabled={!inStock || (hasStockCount && quantity >= activeProduct.stock)}
                  aria-label="Increase quantity"
                >
                  <FiPlus />
                </button>
              </div>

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

            {/* Call To Action Buttons */}
            <div className="modal-action-row">
              <button
                className="modal-add-to-cart-btn"
                onClick={handleAddToCartClick}
                disabled={!inStock}
              >
                <FiShoppingBag size={20} />
                <span>{t("addToCart")}</span>
              </button>

              <button
                type="button"
                className={`modal-wishlist-btn ${isWishlisted ? "active" : ""}`}
                onClick={(e) => onToggleWishlist(activeProduct.id, e)}
                disabled={isWishlistPending}
                aria-busy={isWishlistPending}
                aria-label={
                  isWishlisted
                    ? language === "ar"
                      ? "إزالة من المفضلة"
                      : "Remove from Favorites"
                    : language === "ar"
                    ? "إضافة إلى المفضلة"
                    : "Add to Favorites"
                }
                title={
                  isWishlisted
                    ? language === "ar"
                      ? "إزالة من المفضلة"
                      : "Remove from Favorites"
                    : language === "ar"
                    ? "إضافة إلى المفضلة"
                    : "Add to Favorites"
                }
              >
                <FiHeartOutline
                  className="heart-icon"
                  size={20}
                  fill={isWishlisted ? "var(--danger)" : "transparent"}
                />
              </button>
            </div>
          </div>

          {/* 3. Accordions Content Area */}
          <div className="modal-accordions-area">
            <div className="accordions-list">
              {/* Accordion 1: Overview (only rendered when actual product description exists) */}
              {productDescription && (
                <div className={`accordion-item ${openAccordions.overview ? "open" : ""}`}>
                  <button
                    className="accordion-header"
                    onClick={() => toggleAccordion("overview")}
                    aria-expanded={openAccordions.overview}
                  >
                    <span className="accordion-header-title">
                      <FiBookOpen />
                      {t("overview")}
                    </span>
                    <FiChevronDown className="accordion-chevron" />
                  </button>
                  <div className="accordion-content">
                    <div
                      className={`accordion-card ${descriptionDir === "rtl" ? "is-rtl" : "is-ltr"}`}
                      dir={descriptionDir}
                    >
                      <p
                        className={`accordion-card-text product-description-text ${
                          descriptionDir === "rtl" ? "is-rtl" : "is-ltr"
                        }`}
                        dir={descriptionDir}
                      >
                        {productDescription}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Accordion 2: Usage */}
              <div className={`accordion-item ${openAccordions.usage ? "open" : ""}`}>
                <button
                  className="accordion-header"
                  onClick={() => toggleAccordion("usage")}
                  aria-expanded={openAccordions.usage}
                >
                  <span className="accordion-header-title">
                    <FiActivity />
                    {t("usage")}
                  </span>
                  <FiChevronDown className="accordion-chevron" />
                </button>
                <div className="accordion-content">
                  <div
                    className={`accordion-card ${isRtl ? "is-rtl" : "is-ltr"}`}
                    dir={isRtl ? "rtl" : "ltr"}
                  >
                    <p
                      className={`accordion-card-text usage-text ${isRtl ? "is-rtl" : "is-ltr"}`}
                      dir={isRtl ? "rtl" : "ltr"}
                    >
                      {activeProduct.usage?.[language] || activeProduct.usage?.en || t("noUsage")}
                    </p>
                  </div>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
