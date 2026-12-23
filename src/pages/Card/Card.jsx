import { useMemo } from "react";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import useTranslation from "../../hooks/useTranslation";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { usePublicPharmacy } from "../../context/PublicPharmacyContext";
import { PRODUCT_FALLBACK_IMAGE } from "../../services/productService";
import "./Card.css";
import {
  FiTrash2,
  FiMinus,
  FiPlus,
  FiShoppingBag,
  FiArrowLeft,
  FiCheckCircle,
  FiRefreshCw
} from "react-icons/fi";

const localTranslations = {
  en: {
    heroTitle: "Shopping Cart",
    heroSubtitle: "Review your pharmacy items, adjust quantities, and proceed to checkout.",
    emptyTitle: "Your cart is empty",
    emptySubtitle: "Browse our wide range of pharmaceutical products and wellness essentials.",
    continueShopping: "Continue Shopping",
    itemsCount: "{count} items",
    itemsCountSingular: "{count} item",
    clearCart: "Clear Cart",
    brand: "Brand",
    category: "Category",
    size: "Size",
    subtotal: "Subtotal",
    orderSummary: "Order Summary",
    totalProducts: "Total Products",
    totalQuantity: "Total Quantity",
    discountSavings: "Discount Savings",
    shipping: "Shipping",
    grandTotal: "Grand Total",
    checkoutBtn: "Proceed to Checkout",
    free: "Free",
    shippingLoading: "Loading...",
    shippingError: "Unable to load shipping fee",
    retry: "Retry",
    guestCheckoutToast: "Please log in first to place your order.",
    currency: "EGP",
    outOfStock: "Out of Stock",
    inStock: "In Stock",
    off: "OFF"
  },
  ar: {
    heroTitle: "سلة التسوق",
    heroSubtitle: "راجع منتجاتك الصيدلانية، واضبط الكميات، وتابع الدفع.",
    emptyTitle: "سلة التسوق فارغة",
    emptySubtitle: "تصفح مجموعتنا الواسعة من المنتجات الطبية ومستلزمات الصحة.",
    continueShopping: "الاستمرار في التسوق",
    itemsCount: "{count} منتجات",
    itemsCountSingular: "{count} منتج واحد",
    clearCart: "مسح السلة",
    brand: "العلامة التجارية",
    category: "الفئة",
    size: "الحجم",
    subtotal: "المجموع الفرعي",
    orderSummary: "ملخص الطلب",
    totalProducts: "إجمالي المنتجات",
    totalQuantity: "إجمالي الكمية",
    discountSavings: "مجموع الخصومات",
    shipping: "الشحن",
    grandTotal: "المجموع الكلي",
    checkoutBtn: "متابعة عملية الدفع",
    free: "مجاني",
    shippingLoading: "جاري التحميل...",
    shippingError: "تعذر تحميل رسوم الشحن",
    retry: "إعادة المحاولة",
    guestCheckoutToast: "يجب تسجيل الدخول أولًا لإتمام الطلب.",
    currency: "ج.م",
    outOfStock: "نفذت الكمية",
    inStock: "متوفر",
    off: "خصم"
  }
};

export default function Card() {
  const { language } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated, token } = useAuth();
  const {
    shippingFee,
    loading: pharmacyLoading,
    error: pharmacyError,
    refetchSettings
  } = usePublicPharmacy();

  const isRTL = useMemo(() => {
    return language === "ar" || document.documentElement.dir === "rtl";
  }, [language]);

  const t = (key, params = {}) => {
    let text = localTranslations[language]?.[key] || localTranslations["en"][key] || key;
    Object.keys(params).forEach(pKey => {
      text = text.replace(`{${pKey}}`, params[pKey]);
    });
    return text;
  };

  // Reusable price formatter supporting locale-aware formats
  const formatPrice = (price) => {
    if (price === null || price === undefined || Number.isNaN(Number(price))) {
      return "0";
    }
    const locale = language === "ar" ? "ar-EG" : "en-US";
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(price);
  };

  // Reusable translation helper for strings or bilingual object structures
  const getTranslated = (field) => {
    if (!field) return "";
    if (typeof field === "object") {
      return field[language] ?? field.en ?? field.ar ?? "";
    }
    return String(field);
  };

  // React Use Cart Hooks
  const {
    items,
    isEmpty,
    cartTotal,
    totalItems,
    totalUniqueItems,
    updateItemQuantity,
    removeItem,
    emptyCart
  } = useCart();

  // Dynamic Savings Calculation (Old Price - Price) * quantity
  const totalSavings = useMemo(() => {
    return items.reduce((sum, item) => {
      if (item.old_price && item.old_price > item.price) {
        return sum + (item.old_price - item.price) * item.quantity;
      }
      return sum;
    }, 0);
  }, [items]);

  // Shipping fee loaded dynamically from Public Pharmacy Settings API
  const hasShippingFee =
    !pharmacyLoading &&
    !pharmacyError &&
    typeof shippingFee === "number" &&
    Number.isFinite(shippingFee) &&
    shippingFee >= 0;

  const grandTotal = useMemo(() => {
    if (!hasShippingFee) return null;
    return Number((cartTotal + shippingFee).toFixed(2));
  }, [cartTotal, shippingFee, hasShippingFee]);

  const handleProceedToCheckout = () => {
    if (!isAuthenticated || !token) {
      navigate("/login", {
        state: {
          toastError: t("guestCheckoutToast"),
          from: "/checkout"
        }
      });
      return;
    }
    navigate("/checkout");
  };

  return (
    <div className="shop-page-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <Navbar />

      {/* Cart Hero */}
      <section className="shop-hero-section">
        <div className="shop-hero-container">
          <div className="shop-hero-content">
            <span className="shop-hero-badge">
              <FiShoppingBag className="badge-icon" />
              {t("heroTitle")}
            </span>
            <h1 className="shop-hero-title">{t("heroTitle")}</h1>
            <p className="shop-hero-description">{t("heroSubtitle")}</p>
          </div>
        </div>
      </section>

      {/* Cart Page Main Content */}
      <div className="shop-main-content">
        <div className="shop-container">
          {isEmpty ? (
            /* Premium Empty State */
            <div className="shop-empty-state-card" style={{ paddingBlock: "80px" }}>
              <div className="empty-icon-wrapper" style={{ background: "rgba(15, 118, 110, 0.06)", color: "var(--primary)" }}>
                <FiShoppingBag size={48} />
              </div>
              <h3 className="empty-title">{t("emptyTitle")}</h3>
              <p className="empty-description">{t("emptySubtitle")}</p>
              <Link to="/shop" className="empty-clear-btn">
                {t("continueShopping")}
              </Link>
            </div>
          ) : (
            /* Active Cart Layout */
            <div className="cart-layout-grid">
              
              {/* Left Column: Cart Items List */}
              <div className="cart-items-column">
                <div className="cart-header-actions-row">
                  <span className="cart-items-count">
                    {t(totalUniqueItems === 1 ? "itemsCountSingular" : "itemsCount", { count: totalUniqueItems })}
                  </span>
                  <button className="cart-clear-all-btn" onClick={emptyCart}>
                    <FiTrash2 />
                    <span>{t("clearCart")}</span>
                  </button>
                </div>

                <div className="cart-items-list-container">
                  {items.map((item) => {
                    const hasDiscount = Boolean(item.has_discount ?? (item.discount_percentage > 0));
                    
                    return (
                      <article key={item.id} className="cart-item-card">
                        {/* Item Media */}
                        <div className="cart-item-image-wrapper">
                          <img
                            src={item.thumbnail || PRODUCT_FALLBACK_IMAGE}
                            alt={getTranslated(item.name)}
                            className="cart-item-image"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = PRODUCT_FALLBACK_IMAGE;
                            }}
                          />
                          {hasDiscount && item.discount_percentage > 0 && (
                            <span className="cart-item-discount-badge">
                              {item.discount_percentage}% {t("off")}
                            </span>
                          )}
                        </div>

                        {/* Item Details */}
                        <div className="cart-item-details-pane">
                          {(item.brand || item.category) && (
                            <div className="cart-item-meta">
                              {item.brand && <span className="cart-item-brand">{item.brand}</span>}
                              {item.brand && item.category && <span className="cart-item-meta-dot">•</span>}
                              {item.category && (
                                <span className="cart-item-category">
                                  {getTranslated(item.category?.name || item.category)}
                                </span>
                              )}
                            </div>
                          )}

                          <h3 className="cart-item-name">
                            {getTranslated(item.name)}
                          </h3>

                          {/* Selected Size indicator */}
                          {item.sizes && item.sizes.length > 0 && (
                            <div className="cart-item-size-badge">
                              <strong>{t("size")}:</strong> {item.sizes[0]}
                            </div>
                          )}

                          {/* Subtotal of Item */}
                          <div className="cart-item-subtotal-display">
                            <span>{t("subtotal")}: </span>
                            <strong>
                              {formatPrice(item.price * item.quantity)} {t("currency")}
                            </strong>
                          </div>
                        </div>

                        {/* Item Quantity Controls */}
                        <div className="cart-item-quantity-wrapper">
                          <div className="quantity-controls-box">
                            <button
                              className="quantity-control-btn"
                              onClick={() => updateItemQuantity(item.id, item.quantity - 1)}
                              aria-label="Decrease Quantity"
                            >
                              <FiMinus size={14} />
                            </button>
                            <span className="quantity-display-value">{item.quantity}</span>
                            <button
                              className="quantity-control-btn"
                              onClick={() => updateItemQuantity(item.id, item.quantity + 1)}
                              aria-label="Increase Quantity"
                            >
                              <FiPlus size={14} />
                            </button>
                          </div>

                          {/* Price details */}
                          <div className="cart-item-pricing-box">
                            <span className="cart-item-price-each">
                              {formatPrice(item.price)} {t("currency")}
                            </span>
                            {item.old_price && (
                              <span className="cart-item-old-price-each">
                                {formatPrice(item.old_price)} {t("currency")}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Remove Action */}
                        <button
                          className="cart-item-remove-btn"
                          onClick={() => removeItem(item.id)}
                          aria-label="Remove Item"
                        >
                          <FiTrash2 size={18} />
                        </button>
                      </article>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Sticky Order Summary Card */}
              <div className="cart-summary-column">
                <div className="cart-summary-sticky-card">
                  <h3 className="summary-title">{t("orderSummary")}</h3>

                  <div className="summary-lines-container">
                    <div className="summary-line">
                      <span className="summary-line-label">{t("totalProducts")}</span>
                      <span className="summary-line-val">{totalUniqueItems}</span>
                    </div>

                    <div className="summary-line">
                      <span className="summary-line-label">{t("totalQuantity")}</span>
                      <span className="summary-line-val">{totalItems}</span>
                    </div>

                    <div className="summary-line">
                      <span className="summary-line-label">{t("subtotal")}</span>
                      <span className="summary-line-val">
                        {formatPrice(cartTotal)} {t("currency")}
                      </span>
                    </div>

                    {totalSavings > 0 && (
                      <div className="summary-line savings">
                        <span className="summary-line-label">{t("discountSavings")}</span>
                        <span className="summary-line-val discount-green">
                          -{formatPrice(totalSavings)} {t("currency")}
                        </span>
                      </div>
                    )}

                    <div className="summary-line">
                      <span className="summary-line-label">{t("shipping")}</span>
                      <span className="summary-line-val">
                        {pharmacyLoading ? (
                          <span className="shipping-status-text">{t("shippingLoading")}</span>
                        ) : !hasShippingFee ? (
                          <span className="shipping-error-inline">
                            <span>{t("shippingError")}</span>
                            <button
                              type="button"
                              className="shipping-retry-btn"
                              onClick={() => refetchSettings({ force: true })}
                            >
                              <FiRefreshCw size={12} />
                              <span>{t("retry")}</span>
                            </button>
                          </span>
                        ) : shippingFee === 0 ? (
                          <span className="shipping-free-badge">{t("free")}</span>
                        ) : (
                          `${formatPrice(shippingFee)} ${t("currency")}`
                        )}
                      </span>
                    </div>

                    <div className="summary-line grand-total-line">
                      <span className="summary-line-label">{t("grandTotal")}</span>
                      <span className="summary-line-val grand-total-price">
                        {pharmacyLoading ? (
                          <span className="shipping-status-text">{t("shippingLoading")}</span>
                        ) : grandTotal === null ? (
                          "—"
                        ) : (
                          `${formatPrice(grandTotal)} ${t("currency")}`
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Summary CTA Buttons */}
                  <div className="summary-action-buttons-box">
                    <button
                      type="button"
                      onClick={handleProceedToCheckout}
                      className="summary-checkout-btn primary-action-btn text-center"
                    >
                      <FiCheckCircle />
                      <span>{t("checkoutBtn")}</span>
                    </button>
                    
                    <Link to="/shop" className="summary-continue-shopping-btn secondary-action-btn">
                      <FiArrowLeft />
                      <span>{t("continueShopping")}</span>
                    </Link>
                  </div>
                </div>
              </div>

            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}