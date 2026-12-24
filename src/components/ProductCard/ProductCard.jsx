import { FiEye, FiShoppingBag, FiStar, FiHeart as FiHeartOutline } from "react-icons/fi";
import useTranslation from "../../hooks/useTranslation";
import { PRODUCT_FALLBACK_IMAGE } from "../../services/productService";
import { getProductStockInfo } from "../../utils/productStock";

export default function ProductCard({
  product,
  language,
  isWishlisted,
  isWishlistPending = false,
  onToggleWishlist,
  onQuickView,
  onAddToCart
}) {
  const { t } = useTranslation();
  const hasDiscount = Boolean(product.has_discount);
  const { inStock, isOutOfStock } = getProductStockInfo(product);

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

  const getLocalized = (field) => {
    if (!field) return "";
    if (typeof field === "object") {
      return field[language] || field.en || field.ar || "";
    }
    return String(field);
  };

  const getCategory = (prod) => {
    if (prod?.category?.name) {
      return getLocalized(prod.category.name);
    }
    return getLocalized(prod?.category);
  };

  const brandText = getLocalized(product?.brand || product?.manufacturer);
  const categoryText = getCategory(product);
  const productName = getLocalized(product?.name);
  const shortDesc = getLocalized(product?.short_description);
  const finalPrice = product?.final_price ?? product?.price ?? 0;
  const oldPrice = product?.selling_price ?? product?.old_price;
  const currencyLabel = language === "ar" ? "ج.م" : "EGP";

  const handleImageError = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = PRODUCT_FALLBACK_IMAGE;
  };

  return (
    <article className={`product-card ${isOutOfStock ? "is-out-of-stock" : ""}`}>
      {/* Card Badges */}
      <div className="card-header-actions">
        <div className="badge-container">
          {hasDiscount && (
            <span className="badge offer-badge">
              {language === "ar" ? "عرض" : "Offer"}
            </span>
          )}
          {hasDiscount && product.discount_percentage > 0 && (
            <span className="badge discount-badge">
              {product.discount_percentage}% {language === "ar" ? "خصم" : "OFF"}
            </span>
          )}
        </div>
        <button
          type="button"
          className={`wishlist-toggle-btn ${isWishlisted ? "active" : ""}`}
          onClick={(e) => onToggleWishlist(product.id, e)}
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
          <FiHeartOutline className="heart-icon" fill={isWishlisted ? "var(--danger)" : "transparent"} />
        </button>
      </div>

      {/* Image Zoom */}
      <div className="card-image-wrapper" onClick={(e) => onQuickView(product, e)}>
        <img
          src={product.thumbnail || PRODUCT_FALLBACK_IMAGE}
          alt={productName}
          className="product-thumbnail"
          loading="lazy"
          onError={handleImageError}
        />
        {isOutOfStock && (
          <span className="out-of-stock-image-badge" role="status">
            {t("productStock.outOfStock")}
          </span>
        )}
        <div className="card-quick-overlay">
          <button className="quick-view-hover-btn" onClick={(e) => onQuickView(product, e)}>
            <FiEye />
            <span>{language === "ar" ? "نظرة سريعة" : "Quick View"}</span>
          </button>
        </div>
      </div>

      {/* Card Content */}
      <div className="card-body">
        {(brandText || categoryText) && (
          <div className="card-meta">
            {brandText && <span className="card-brand">{brandText}</span>}
            {brandText && categoryText && <span className="card-meta-dot">•</span>}
            {categoryText && <span className="card-category">{categoryText}</span>}
          </div>
        )}

        <h3 className="card-title" onClick={(e) => onQuickView(product, e)}>
          {productName}
        </h3>

        {shortDesc && (
          <p className="card-short-desc">{shortDesc}</p>
        )}

        {/* Rating Row (only when backend provides rating) */}
        {product.rating !== null && product.rating !== undefined && product.rating > 0 && (
          <div className="card-rating-row">
            <div className="stars-wrapper">
              {renderStars(product.rating)}
            </div>
            {product.reviews_count !== null && product.reviews_count !== undefined && (
              <span className="reviews-count">({product.reviews_count})</span>
            )}
          </div>
        )}

        {/* Stock & Price */}
        <div className="card-footer-details">
          <div className="price-box">
            <span className="new-price">
              {finalPrice} {currencyLabel}
            </span>
            {hasDiscount && oldPrice !== null && oldPrice !== undefined && (
              <span className="old-price">
                {oldPrice} {currencyLabel}
              </span>
            )}
          </div>
          <div className="stock-box">
            {inStock ? (
              <span className="stock-status in-stock">
                {t("productStock.inStock")}
              </span>
            ) : (
              <span className="stock-status out-of-stock">
                {t("productStock.outOfStock")}
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="card-actions-wrapper">
          <button
            className="btn-add-to-cart primary-action-btn"
            onClick={(e) => onAddToCart(product, e)}
            disabled={!inStock}
          >
            <FiShoppingBag />
            <span>
              {!inStock
                ? t("productStock.outOfStock")
                : language === "ar"
                ? "أضف إلى السلة"
                : "Add to Cart"}
            </span>
          </button>
          <button
            className="btn-view-details secondary-action-btn"
            onClick={(e) => onQuickView(product, e)}
          >
            <span>{language === "ar" ? "عرض التفاصيل" : "View Details"}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
