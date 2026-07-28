import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useCart } from "react-use-cart";
import { useWishlist } from "../../context/WishlistContext";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import useTranslation from "../../hooks/useTranslation";
import { productService } from "../../services/productService";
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
  FiShare2
} from "react-icons/fi";
import "./ProductDetails.css";

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { language } = useTranslation();
  const { addItem } = useCart();
  const { isFavorite, toggleWishlist } = useWishlist();

  const [activeProduct, setActiveProduct] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [modalActiveImageIdx, setModalActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [shareCopied, setShareCopied] = useState(false);

  const [zoomOrigin, setZoomOrigin] = useState("center");
  const [isZoomed, setIsZoomed] = useState(false);
  const [galleryTouchStartX, setGalleryTouchStartX] = useState(null);

  const isRtl = language === "ar";
  const isWishlisted = activeProduct ? isFavorite(activeProduct.id) : false;

  useEffect(() => {
    let ignore = false;
    const fetchDetails = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const productData = await productService.getProductById(id);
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
  }, [id]);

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
    if (!activeProduct || activeProduct.stock === 0) return;
    if (quantity > 1) {
      addItem(activeProduct, quantity - 1);
    }
    addItem(activeProduct);
  };

  const t = (key) => {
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
        addToCart: "Add to Cart",
        currency: "EGP",
        off: "OFF",
        description: "Description",
        productInfo: "Product Information",
        loading: "Loading product details...",
        errorTitle: "Product Not Found",
        backToShop: "Back to Shop",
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
        outOfStock: "غير متوفر",
        addToCart: "أضف إلى السلة",
        currency: "ج.م",
        off: "خصم",
        description: "الوصف",
        productInfo: "معلومات المنتج",
        loading: "جاري تحميل تفاصيل المنتج...",
        errorTitle: "لم يتم العثور على المنتج",
        backToShop: "العودة للمتجر",
        reviews: "تقييمات",
        wishlist: "المفضلة",
        share: "مشاركة",
        linkCopied: "تم نسخ الرابط!"
      }
    };
    return translations[language]?.[key] || translations["en"][key] || key;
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

  const displayImages = activeProduct?.images || (activeProduct ? [activeProduct.thumbnail] : []);
  const activeImage = activeProduct ? (displayImages[modalActiveImageIdx] || activeProduct.thumbnail) : "";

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
            <button className="back-btn" onClick={() => navigate("/shop")}>
              {t("backToShop")}
            </button>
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
                    alt={activeProduct.name[language] || activeProduct.name.en}
                    className="product-main-image"
                    style={{
                      transformOrigin: zoomOrigin,
                      transform: isZoomed ? "scale(1.8)" : "scale(1)",
                    }}
                    loading="lazy"
                  />
                  {activeProduct.discount_percentage > 0 && (
                    <span className="product-discount-badge">
                      {activeProduct.discount_percentage}% {t("off")}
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
                        <img src={imgUrl} alt={`Thumbnail view ${idx + 1}`} loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Information */}
              <div className="product-info-section">
                <div className="product-meta-row">
                  <span className="category-text">
                    {getCategory(activeProduct, language)}
                  </span>
                </div>

                <h1 className="product-title-text">
                  {activeProduct.name[language] || activeProduct.name.en}
                </h1>

                {/* Star Rating (UI decoration only) */}
                <div className="product-rating-row">
                  <div className="stars-wrapper">
                    {renderStars(5)}
                  </div>
                  <span className="reviews-text">
                    5.0 (10 {t("reviews")})
                  </span>
                </div>

                {/* Price Display */}
                <div className="product-pricing-box">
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
                </div>

                {/* Badges Box: Availability & Status */}
                <div className="product-badges-row">
                  <span className={`badge-pill ${activeProduct.stock > 0 ? "in-stock" : "out-of-stock"}`}>
                    {activeProduct.stock > 0 ? t("inStock") : t("outOfStock")}
                  </span>
                  
                  <span className={`badge-pill ${activeProduct.status ? "status-active" : "status-inactive"}`}>
                    {activeProduct.status ? t("available") : t("unavailable")}
                  </span>
                </div>

                {/* Quantity Controls Row */}
                <div className="product-controls-row">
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

                  <button
                    className="product-add-to-cart-btn"
                    onClick={handleAddToCartClick}
                    disabled={activeProduct.stock === 0}
                  >
                    <FiShoppingBag size={20} />
                    <span>{t("addToCart")}</span>
                  </button>

                  <button
                    className={`product-wishlist-btn ${isWishlisted ? "active" : ""}`}
                    onClick={() => toggleWishlist(activeProduct)}
                    aria-label={t("wishlist")}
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
                <div className="details-card-block">
                  <h3 className="details-card-title">{t("description")}</h3>
                  <div className="details-card-content">
                    <p>{activeProduct.description?.[language] || activeProduct.description?.en || ""}</p>
                  </div>
                </div>

                {/* Product Information Card */}
                <div className="details-card-block info-card">
                  <h3 className="details-card-title">{t("productInfo")}</h3>
                  <div className="details-card-content">
                    <div className="info-grid">
                      <div className="info-grid-row">
                        <span className="info-label">{t("category")}</span>
                        <span className="info-value">{getCategory(activeProduct, language)}</span>
                      </div>
                      <div className="info-grid-row">
                        <span className="info-label">{t("status")}</span>
                        <span className={`info-value status ${activeProduct.status ? "active" : "inactive"}`}>
                          {activeProduct.status ? t("available") : t("unavailable")}
                        </span>
                      </div>
                      <div className="info-grid-row">
                        <span className="info-label">{t("quantity")}</span>
                        <span className="info-value">{activeProduct.stock}</span>
                      </div>
                      {activeProduct.created_at && (
                        <div className="info-grid-row">
                          <span className="info-label">{t("createdDate")}</span>
                          <span className="info-value">{activeProduct.created_at}</span>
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

      <Footer />
    </div>
  );
}
