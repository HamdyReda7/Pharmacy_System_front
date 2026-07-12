import React, { useState, useEffect, useRef } from "react";
import { useCart } from "react-use-cart";
import {
  FiX,
  FiCheckCircle,
  FiInfo,
  FiShoppingBag,
  FiStar,
  FiHeart as FiHeartOutline,
  FiAlertTriangle,
  FiThermometer,
  FiList,
  FiBookOpen,
  FiArchive,
  FiShare2,
  FiPlus,
  FiMinus,
  FiLayers,
  FiTrendingUp,
  FiChevronDown,
  FiActivity
} from "react-icons/fi";
import "./QuickViewModal.css";

export default function QuickViewModal({
  product,
  language,
  wishlist,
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
    benefits: false,
    usage: false,
    ingredients: false,
    warnings: false,
    storage: false,
    specifications: false,
    seo: false,
    related: false
  });

  const isWishlisted = wishlist.includes(activeProduct.id);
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
    if (activeProduct.stock === 0) return;

    // Incremental addition of items (quantity - 1) directly using react-use-cart
    if (quantity > 1) {
      addItem(activeProduct, quantity - 1);
    }

    // Call page-specific handler for final unit addition & success toast trigger
    onAddToCart(activeProduct, e);
  };

  // Related product click handler
  const handleRelatedClick = (relatedProd) => {
    setActiveProduct(relatedProd);
    setModalActiveImageIdx(0);
    setQuantity(1);
    setIsZoomed(false);
    
    // Smooth scroll modal back to top when switching products
    if (modalRef.current) {
      modalRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Local Translations Helper
  const t = (key) => {
    const translations = {
      en: {
        brand: "Brand",
        category: "Category",
        country: "Origin",
        usage: "How to Use",
        warnings: "Warnings & Precautions",
        storage: "Storage Instructions",
        benefits: "Benefits & Features",
        sizes: "Available Sizes",
        activeIngredients: "Active Ingredients",
        prescriptionRequired: "Prescription Required",
        prescriptionNotRequired: "Over-the-Counter",
        specifications: "Specifications",
        currency: "EGP",
        inStock: "In Stock",
        outOfStock: "Out of Stock",
        addToCart: "Add to Cart",
        off: "OFF",
        overview: "Product Overview",
        ingredients: "Active Ingredients",
        seoDescription: "SEO Description & Details",
        relatedProducts: "Related Products",
        sku: "SKU",
        form: "Form",
        reviews: "reviews",
        prescription: "Prescription Status",
        quantity: "Quantity",
        wishlist: "Wishlist",
        share: "Share",
        linkCopied: "Link Copied!",
        noWarnings: "No specific warnings. Consult a doctor if you have specific medical conditions.",
        noStorage: "Store in a dry place below 25°C. Keep out of reach of children.",
        noUsage: "Follow standard directions or doctor instructions.",
        noBenefits: "Premium quality pharmaceutical formulation.",
        noIngredients: "Standard pharmaceutical components.",
        seoText: "Buy {product} online at the best price. {brand} pharmacy products are highly effective. Category: {category}. Sku: {sku}. Form: {form}. Made in {country}."
      },
      ar: {
        brand: "العلامة التجارية",
        category: "الفئة",
        country: "بلد المنشأ",
        usage: "طريقة الاستخدام",
        warnings: "التحذيرات والاحتياطات",
        storage: "تعليمات التخزين",
        benefits: "الفوائد والمميزات",
        sizes: "الأحجام المتوفرة",
        activeIngredients: "المواد الفعالة",
        prescriptionRequired: "يتطلب وصفة طبية",
        prescriptionNotRequired: "بدون وصفة طبية",
        specifications: "المواصفات",
        currency: "ج.م",
        inStock: "متوفر",
        outOfStock: "نفذت الكمية",
        addToCart: "أضف إلى السلة",
        off: "خصم",
        overview: "نظرة عامة على المنتج",
        ingredients: "المواد الفعالة والتركيب",
        seoDescription: "تفاصيل ووصف السيو",
        relatedProducts: "منتجات ذات صلة",
        sku: "رمز المنتج (SKU)",
        form: "الشكل الدوائي",
        reviews: "تقييمات",
        prescription: "حالة الوصفة الطبية",
        quantity: "الكمية",
        wishlist: "المفضلة",
        share: "مشاركة",
        linkCopied: "تم نسخ الرابط!",
        noWarnings: "لا توجد تحذيرات خاصة. استشر الطبيب إذا كان لديك حالة صحية خاصة.",
        noStorage: "يُحفظ في مكان جاف أقل من 25 درجة مئوية. يُحفظ بعيداً عن متناول الأطفال.",
        noUsage: "اتبع الإرشادات الطبية أو الطريقة المدونة على العبوة.",
        noBenefits: "تركيبة دوائية ممتازة عالية الجودة.",
        noIngredients: "المكونات الدوائية القياسية للمنتج.",
        seoText: "اشترِ {product} عبر الإنترنت بأفضل سعر. منتجات صيدلية {brand} عالية الفعالية. الفئة: {category}. الرمز: {sku}. الشكل الدوائي: {form}. صنع في {country}."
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

  // Generate related products
  const getRelatedProducts = (prod) => {
    const brandStr = getBrand(prod, "en");
    const brandAr = getBrand(prod, "ar");
    const categoryStr = getCategory(prod, "en");
    const categoryAr = getCategory(prod, "ar");
    
    return [
      {
        id: `${prod.id}-rel1`,
        name: {
          en: `${brandStr} Advanced Care Formula`,
          ar: `${brandAr} تركيبة العناية المتقدمة`
        },
        brand: prod.brand,
        category: prod.category,
        price: Math.round(prod.price * 0.85),
        old_price: prod.price,
        discount_percentage: 15,
        rating: 4.7,
        reviews_count: 32,
        stock: 15,
        thumbnail: prod.thumbnail,
        images: prod.images || [prod.thumbnail],
        description: {
          en: `High-efficacy daily formula matching standard ${categoryStr} guidelines. Engineered for maximum absorption and safety.`,
          ar: `تركيبة يومية عالية الفعالية تطابق معايير ${categoryAr}. مصممة لأقصى درجات الامتصاص والأمان.`
        },
        country: prod.country || "UK",
        sku: `${prod.sku || "PROD"}-REL1`,
        usage: {
          en: `Take one capsule daily with food, or as directed by a healthcare professional.`,
          ar: `تناول كبسولة واحدة يوميًا مع الطعام، أو حسب إرشادات الطبيب.`
        },
        storage: {
          en: `Store in a cool dry place. Keep container tightly closed.`,
          ar: `يحفظ في مكان بارد وجاف. حافظ على إغلاق العبوة بإحكام.`
        },
        benefits: {
          en: ["Improves overall health", "Fast absorption rate", "Clinically tested"],
          ar: ["يحسن الصحة العامة", "معدل امتصاص سريع", "مختبر سريرياً"]
        },
        warnings: {
          en: `Keep out of reach of children. Consult a physician before use if pregnant or nursing.`,
          ar: `يُحفظ بعيدًا عن متناول الأطفال. استشر الطبيب قبل الاستخدام في حالة الحمل أو الرضاعة.`
        },
        specifications: {
          Prescription: "Not Required",
          Form: prod.specifications?.Form || "Capsules",
          "Active Ingredient": prod.specifications?.["Active Ingredient"] || "Multivitamins"
        }
      },
      {
        id: `${prod.id}-rel2`,
        name: {
          en: `${brandStr} Professional Strength`,
          ar: `${brandAr} القوة المهنية`
        },
        brand: prod.brand,
        category: prod.category,
        price: Math.round(prod.price * 1.2),
        rating: 4.9,
        reviews_count: 15,
        stock: 5,
        thumbnail: prod.thumbnail,
        images: prod.images || [prod.thumbnail],
        description: {
          en: `Professional strength dosage recommended for therapeutic administration. Formulated under strict pharmaceutical standards.`,
          ar: `جرعة علاجية احترافية يوصى بها للاستخدام العلاجي. تم تركيبها وفقاً لمعايير الصيدلة الصارمة.`
        },
        country: prod.country || "UK",
        sku: `${prod.sku || "PROD"}-REL2`,
        usage: {
          en: `To be taken under medical supervision. Avoid doubling doses.`,
          ar: `يؤخذ تحت إشراف طبي. تجنب مضاعفة الجرعات.`
        },
        storage: {
          en: `Store between 15°C and 25°C away from direct moisture.`,
          ar: `يحفظ في درجة حرارة بين 15 و 25 درجة مئوية بعيداً عن الرطوبة المباشرة.`
        },
        benefits: {
          en: ["Maximum potency", "Recommended by doctors", "Quality guaranteed"],
          ar: ["أقصى قدر من الفعالية", "موصى به من قبل الأطباء", "جودة مضمونة"]
        },
        warnings: {
          en: `Do not exceed the recommended dose. Report any side effects immediately.`,
          ar: `لا تتجاوز الجرعة الموصى بها. أبلغ عن أي أعراض جانبية فوراً.`
        },
        specifications: {
          Prescription: "Required",
          Form: prod.specifications?.Form || "Tablets",
          "Active Ingredient": prod.specifications?.["Active Ingredient"] || "Active Formula"
        }
      }
    ];
  };

  // SEO Description Text Generator
  const getSeoText = () => {
    const textTemplate = t("seoText");
    const nameStr = activeProduct.name[language] || activeProduct.name.en;
    const brandStr = getBrand(activeProduct, language);
    const catStr = getCategory(activeProduct, language);
    const skuStr = activeProduct.sku || "N/A";
    const formStr = activeProduct.specifications?.Form || "N/A";
    const countryStr = activeProduct.country || (language === "ar" ? "المملكة المتحدة" : "UK");

    return textTemplate
      .replace("{product}", nameStr)
      .replace("{brand}", brandStr)
      .replace("{category}", catStr)
      .replace("{sku}", skuStr)
      .replace("{form}", formStr)
      .replace("{country}", countryStr);
  };

  const displayImages = activeProduct.images || [activeProduct.thumbnail];
  const activeImage = displayImages[modalActiveImageIdx] || activeProduct.thumbnail;
  const relatedProducts = getRelatedProducts(activeProduct);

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
                alt={activeProduct.name[language] || activeProduct.name.en}
                className="modal-main-image"
                style={{
                  transformOrigin: zoomOrigin,
                  transform: isZoomed ? "scale(1.8)" : "scale(1)",
                }}
                loading="lazy"
              />
              {activeProduct.discount_percentage > 0 && (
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
                    <img src={imgUrl} alt={`Thumbnail view ${idx + 1}`} loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 2. Primary Information Pane */}
          <div className="modal-info-area">
            <div className="modal-meta-row">
              <span className="brand-badge">{getBrand(activeProduct, language)}</span>
              <span className="category-text">{getCategory(activeProduct, language)}</span>
            </div>

            <h2 className="modal-product-title">
              {activeProduct.name[language] || activeProduct.name.en}
            </h2>

            <div className="modal-rating-row">
              <div className="stars-wrapper">
                {renderStars(activeProduct.rating)}
              </div>
              <span className="reviews-text">
                {activeProduct.rating} ({activeProduct.reviews_count} {t("reviews")})
              </span>
              <span className="meta-separator">•</span>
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
                  {activeProduct.price} {t("currency")}
                </span>
                {activeProduct.old_price && (
                  <span className="old-price">
                    {activeProduct.old_price} {t("currency")}
                  </span>
                )}
              </div>

              <span className={`stock-indicator ${activeProduct.stock > 0 ? "in-stock" : "out-of-stock"}`}>
                {activeProduct.stock > 0
                  ? `${t("inStock")} (${activeProduct.stock})`
                  : t("outOfStock")}
              </span>
            </div>

            {/* Short Description */}
            <div className="short-description-box">
              <p>
                {activeProduct.description?.[language] || activeProduct.description?.en || ""}
              </p>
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
                  disabled={quantity <= 1 || activeProduct.stock === 0}
                  aria-label="Decrease quantity"
                >
                  <FiMinus />
                </button>
                <span className="qty-input">{quantity}</span>
                <button
                  className="qty-btn"
                  onClick={() => setQuantity((q) => q + 1)}
                  disabled={quantity >= activeProduct.stock || activeProduct.stock === 0}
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
                disabled={activeProduct.stock === 0}
              >
                <FiShoppingBag size={20} />
                <span>{t("addToCart")}</span>
              </button>

              <button
                className={`modal-wishlist-btn ${isWishlisted ? "active" : ""}`}
                onClick={(e) => onToggleWishlist(activeProduct.id, e)}
                aria-label={t("wishlist")}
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
              {/* Accordion 1: Overview */}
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
                  <div className="accordion-card">
                    <p className="accordion-card-text">
                      {activeProduct.description?.[language] || activeProduct.description?.en || ""}
                    </p>
                  </div>
                </div>
              </div>

              {/* Accordion 2: Benefits */}
              <div className={`accordion-item ${openAccordions.benefits ? "open" : ""}`}>
                <button
                  className="accordion-header"
                  onClick={() => toggleAccordion("benefits")}
                  aria-expanded={openAccordions.benefits}
                >
                  <span className="accordion-header-title">
                    <FiCheckCircle />
                    {t("benefits")}
                  </span>
                  <FiChevronDown className="accordion-chevron" />
                </button>
                <div className="accordion-content">
                  <div className="benefits-grid">
                    {activeProduct.benefits?.[language] && activeProduct.benefits[language].length > 0 ? (
                      activeProduct.benefits[language].map((benefit, idx) => (
                        <div key={idx} className="benefit-card-bullet">
                          <FiCheckCircle className="benefit-check-icon" />
                          <span className="benefit-text">{benefit}</span>
                        </div>
                      ))
                    ) : activeProduct.benefits?.en && activeProduct.benefits.en.length > 0 ? (
                      activeProduct.benefits.en.map((benefit, idx) => (
                        <div key={idx} className="benefit-card-bullet">
                          <FiCheckCircle className="benefit-check-icon" />
                          <span className="benefit-text">{benefit}</span>
                        </div>
                      ))
                    ) : (
                      <div className="accordion-card">
                        <p className="accordion-card-text">{t("noBenefits")}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Accordion 3: Usage */}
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
                  <div className="accordion-card">
                    <p className="accordion-card-text">
                      {activeProduct.usage?.[language] || activeProduct.usage?.en || t("noUsage")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Accordion 4: Ingredients */}
              <div className={`accordion-item ${openAccordions.ingredients ? "open" : ""}`}>
                <button
                  className="accordion-header"
                  onClick={() => toggleAccordion("ingredients")}
                  aria-expanded={openAccordions.ingredients}
                >
                  <span className="accordion-header-title">
                    <FiLayers />
                    {t("ingredients")}
                  </span>
                  <FiChevronDown className="accordion-chevron" />
                </button>
                <div className="accordion-content">
                  <div className="accordion-card">
                    <p className="accordion-card-text">
                      <strong>{t("activeIngredients")}:</strong>{" "}
                      {activeProduct.specifications?.["Active Ingredient"] || t("noIngredients")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Accordion 5: Warnings */}
              <div className={`accordion-item ${openAccordions.warnings ? "open" : ""}`}>
                <button
                  className="accordion-header"
                  onClick={() => toggleAccordion("warnings")}
                  aria-expanded={openAccordions.warnings}
                >
                  <span className="accordion-header-title">
                    <FiAlertTriangle />
                    {t("warnings")}
                  </span>
                  <FiChevronDown className="accordion-chevron" />
                </button>
                <div className="accordion-content">
                  <div className="safety-warning-card">
                    <FiAlertTriangle className="warning-icon" size={24} />
                    <p className="accordion-card-text" style={{ color: "var(--danger)" }}>
                      {activeProduct.warnings?.[language] || activeProduct.warnings?.en || t("noWarnings")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Accordion 6: Storage */}
              <div className={`accordion-item ${openAccordions.storage ? "open" : ""}`}>
                <button
                  className="accordion-header"
                  onClick={() => toggleAccordion("storage")}
                  aria-expanded={openAccordions.storage}
                >
                  <span className="accordion-header-title">
                    <FiThermometer />
                    {t("storage")}
                  </span>
                  <FiChevronDown className="accordion-chevron" />
                </button>
                <div className="accordion-content">
                  <div className="storage-info-card">
                    <FiThermometer className="storage-icon" size={24} />
                    <p className="accordion-card-text">
                      {activeProduct.storage?.[language] || activeProduct.storage?.en || t("noStorage")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Accordion 7: Specifications */}
              <div className={`accordion-item ${openAccordions.specifications ? "open" : ""}`}>
                <button
                  className="accordion-header"
                  onClick={() => toggleAccordion("specifications")}
                  aria-expanded={openAccordions.specifications}
                >
                  <span className="accordion-header-title">
                    <FiList />
                    {t("specifications")}
                  </span>
                  <FiChevronDown className="accordion-chevron" />
                </button>
                <div className="accordion-content">
                  <div className="specifications-table-grid">
                    <div className="spec-table-row">
                      <span className="spec-label">{t("brand")}</span>
                      <span className="spec-value">{getBrand(activeProduct, language)}</span>
                    </div>
                    <div className="spec-table-row">
                      <span className="spec-label">{t("category")}</span>
                      <span className="spec-value">{getCategory(activeProduct, language)}</span>
                    </div>
                    <div className="spec-table-row">
                      <span className="spec-label">{t("country")}</span>
                      <span className="spec-value">{activeProduct.country || "UK"}</span>
                    </div>
                    <div className="spec-table-row">
                      <span className="spec-label">{t("prescription")}</span>
                      <span className="spec-value">
                        {activeProduct.specifications?.Prescription === "Required"
                          ? t("prescriptionRequired")
                          : t("prescriptionNotRequired")}
                      </span>
                    </div>
                    {activeProduct.specifications?.Form && (
                      <div className="spec-table-row">
                        <span className="spec-label">{t("form")}</span>
                        <span className="spec-value">{activeProduct.specifications.Form}</span>
                      </div>
                    )}
                    {activeProduct.sku && (
                      <div className="spec-table-row">
                        <span className="spec-label">{t("sku")}</span>
                        <span className="spec-value">{activeProduct.sku}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Accordion 8: SEO Description */}
              <div className={`accordion-item ${openAccordions.seo ? "open" : ""}`}>
                <button
                  className="accordion-header"
                  onClick={() => toggleAccordion("seo")}
                  aria-expanded={openAccordions.seo}
                >
                  <span className="accordion-header-title">
                    <FiTrendingUp />
                    {t("seoDescription")}
                  </span>
                  <FiChevronDown className="accordion-chevron" />
                </button>
                <div className="accordion-content">
                  <div className="accordion-card">
                    <p className="accordion-card-text" style={{ fontStyle: "italic" }}>
                      {getSeoText()}
                    </p>
                  </div>
                </div>
              </div>

              {/* Accordion 9: Related Products */}
              <div className={`accordion-item ${openAccordions.related ? "open" : ""}`}>
                <button
                  className="accordion-header"
                  onClick={() => toggleAccordion("related")}
                  aria-expanded={openAccordions.related}
                >
                  <span className="accordion-header-title">
                    <FiShoppingBag />
                    {t("relatedProducts")}
                  </span>
                  <FiChevronDown className="accordion-chevron" />
                </button>
                <div className="accordion-content">
                  <div className="related-products-grid">
                    {relatedProducts.map((relProd) => (
                      <div
                        key={relProd.id}
                        className="related-product-card"
                        onClick={() => handleRelatedClick(relProd)}
                      >
                        <img
                          src={relProd.thumbnail}
                          alt={relProd.name[language] || relProd.name.en}
                          className="related-product-thumb"
                          loading="lazy"
                        />
                        <span className="related-product-brand">
                          {getBrand(relProd, language)}
                        </span>
                        <h4 className="related-product-title">
                          {relProd.name[language] || relProd.name.en}
                        </h4>
                        <div className="related-product-price">
                          {relProd.price} {t("currency")}
                        </div>
                      </div>
                    ))}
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
