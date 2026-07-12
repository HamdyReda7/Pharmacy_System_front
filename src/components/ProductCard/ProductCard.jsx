import React from "react";
import { FiEye, FiShoppingBag, FiStar, FiHeart as FiHeartOutline } from "react-icons/fi";

export default function ProductCard({
  product,
  language,
  isWishlisted,
  onToggleWishlist,
  onQuickView,
  onAddToCart
}) {
  const hasDiscount = product.discount_percentage > 0;
  const inStock = product.stock > 0;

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

  const getBrand = (product, lang) => {
    if (typeof product?.brand === "object") {
      return product.brand[lang] ?? product.brand.en ?? "";
    }
    return product?.brand ?? "";
  };

  const getCategory = (product, lang) => {
    if (product?.category?.name) {
      return product.category.name[lang] ?? product.category.name.en ?? "";
    }
    if (typeof product?.category === "object") {
      return product.category[lang] ?? product.category.en ?? "";
    }
    return product?.category ?? "";
  };

  return (
    <article className="product-card">
      {/* Card Badges */}
      <div className="card-header-actions">
        <div className="badge-container">
          {product.is_offer && (
            <span className="badge offer-badge">
              {language === "ar" ? "عروض" : "Offers"}
            </span>
          )}
          {hasDiscount && (
            <span className="badge discount-badge">
              {product.discount_percentage}% {language === "ar" ? "خصم" : "OFF"}
            </span>
          )}
        </div>
        <button
          className={`wishlist-toggle-btn ${isWishlisted ? "active" : ""}`}
          onClick={(e) => onToggleWishlist(product.id, e)}
          aria-label="Add to Wishlist"
        >
          <FiHeartOutline className="heart-icon" fill={isWishlisted ? "var(--danger)" : "transparent"} />
        </button>
      </div>

      {/* Image Zoom */}
      <div className="card-image-wrapper" onClick={(e) => onQuickView(product, e)}>
        <img
          src={product.thumbnail}
          alt={product.name[language] || product.name.en}
          className="product-thumbnail"
          loading="lazy"
        />
        <div className="card-quick-overlay">
          <button className="quick-view-hover-btn" onClick={(e) => onQuickView(product, e)}>
            <FiEye />
            <span>{language === "ar" ? "نظرة سريعة" : "Quick View"}</span>
          </button>
        </div>
      </div>

      {/* Card Content */}
      <div className="card-body">
        <div className="card-meta">
          <span className="card-brand">{getBrand(product, language)}</span>
          <span className="card-meta-dot">•</span>
          <span className="card-category">
            {getCategory(product, language)}
          </span>
        </div>

        <h3 className="card-title" onClick={(e) => onQuickView(product, e)}>
          {product.name[language] || product.name.en}
        </h3>

        <p className="card-short-desc">
          {product.short_description[language] || product.short_description.en}
        </p>

        {/* Rating Row */}
        <div className="card-rating-row">
          <div className="stars-wrapper">
            {renderStars(product.rating)}
          </div>
          <span className="reviews-count">({product.reviews_count})</span>
        </div>

        {/* Stock & Price */}
        <div className="card-footer-details">
          <div className="price-box">
            <span className="new-price">
              {product.price} {language === "ar" ? "ج.م" : "EGP"}
            </span>
            {hasDiscount && product.old_price && (
              <span className="old-price">
                {product.old_price} {language === "ar" ? "ج.م" : "EGP"}
              </span>
            )}
          </div>
          <div className="stock-box">
            {inStock ? (
              <span className="stock-status in-stock">
                {language === "ar" ? "متوفر" : "In Stock"} ({product.stock})
              </span>
            ) : (
              <span className="stock-status out-of-stock">
                {language === "ar" ? "نفذت الكمية" : "Out of Stock"}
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
            <span>{language === "ar" ? "أضف إلى السلة" : "Add to Cart"}</span>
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
