import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import useTranslation from "../../hooks/useTranslation";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { usePublicPharmacy } from "../../context/PublicPharmacyContext";
import { productService, PRODUCT_FALLBACK_IMAGE } from "../../services/productService";
import { getProductStockInfo } from "../../utils/productStock";
import "./Card.css";
import {
  FiTrash2,
  FiMinus,
  FiPlus,
  FiShoppingBag,
  FiArrowLeft,
  FiCheckCircle,
  FiRefreshCw,
  FiAlertCircle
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
    off: "OFF",
    checkingStock: "Checking product availability...",
    stockCheckError: "Unable to verify latest stock availability.",
    stockOutOfStockItem: "This product is currently out of stock. Please remove it to proceed.",
    stockInsufficientItem: "The requested quantity exceeds available stock. Please reduce the quantity.",
    stockSummaryWarning: "Some items in your cart are unavailable or exceed available stock. Please update or remove them before checking out.",
    stockCheckoutBlockedToast: "Please resolve stock availability issues before proceeding to checkout.",
    stockMaxToast: "The requested quantity exceeds available stock."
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
    off: "خصم",
    checkingStock: "جاري التحقق من توفر المنتجات...",
    stockCheckError: "تعذر التحقق من أحدث كميات المخزون.",
    stockOutOfStockItem: "هذا المنتج نفذت كميته حاليًا. يرجى حذفه لإتمام الطلب.",
    stockInsufficientItem: "الكمية المطلوبة أكبر من الكمية المتاحة حاليًا. يرجى تقليل الكمية.",
    stockSummaryWarning: "بعض المنتجات في السلة غير متوفرة أو تتجاوز الكمية المتاحة. يرجى تعديلها أو حذفها قبل متابعة الدفع.",
    stockCheckoutBlockedToast: "يرجى معالجة مشكلة توفر المنتجات قبل متابعة عملية الدفع.",
    stockMaxToast: "الكمية المطلوبة تتجاوز الكمية المتاحة في المخزون."
  }
};

export default function Card() {
  const { language, t: globalT } = useTranslation();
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
    stockIssues,
    hasStockIssues,
    updateItemQuantity,
    removeItem,
    emptyCart,
    syncItemsWithProducts
  } = useCart();

  const [stockChecking, setStockChecking] = useState(false);
  const [stockCheckError, setStockCheckError] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const stockCheckInFlightRef = useRef(false);

  const showToast = useCallback((message, type = "error") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const verifyCartStock = useCallback(
    async ({ silent = false } = {}) => {
      if (stockCheckInFlightRef.current) return;
      stockCheckInFlightRef.current = true;
      if (!silent) setStockChecking(true);
      setStockCheckError(false);
      try {
        const freshProducts = await productService.getProducts({ force: true });
        syncItemsWithProducts(freshProducts);
      } catch (err) {
        console.error("Failed to verify cart stock:", err);
        setStockCheckError(true);
      } finally {
        stockCheckInFlightRef.current = false;
        if (!silent) setStockChecking(false);
      }
    },
    [syncItemsWithProducts]
  );

  // Refresh stock availability whenever the Cart page opens with items
  useEffect(() => {
    if (isEmpty) return;
    let active = true;
    stockCheckInFlightRef.current = true;
    productService
      .getProducts({ force: true })
      .then((freshProducts) => {
        if (!active) return;
        syncItemsWithProducts(freshProducts);
        setStockCheckError(false);
      })
      .catch((err) => {
        if (!active) return;
        console.error("Failed to verify cart stock:", err);
        setStockCheckError(true);
      })
      .finally(() => {
        stockCheckInFlightRef.current = false;
        if (active) setStockChecking(false);
      });
    return () => {
      active = false;
    };
  }, [isEmpty, syncItemsWithProducts]);

  const handleQuantityChange = (item, nextQty) => {
    const res = updateItemQuantity(item.id, nextQty);
    if (res && res.ok === false) {
      if (res.reason === "out_of_stock") {
        showToast(t("stockOutOfStockItem"), "error");
      } else {
        showToast(t("stockMaxToast", { available: res.available ?? 0 }), "error");
      }
      return;
    }
    // Re-check latest backend availability when customer edits cart quantity
    if (nextQty > 0) {
      verifyCartStock({ silent: true });
    }
  };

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
    if (hasStockIssues) {
      showToast(t("stockCheckoutBlockedToast"), "error");
      return;
    }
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
                  {stockChecking && (
                    <div className="cart-stock-sync-bar" role="status">
                      <FiRefreshCw className="cart-spin-icon" size={14} />
                      <span>{t("checkingStock")}</span>
                    </div>
                  )}

                  {stockCheckError && !stockChecking && (
                    <div className="cart-stock-sync-bar is-error" role="alert">
                      <FiAlertCircle size={15} />
                      <span>{t("stockCheckError")}</span>
                      <button
                        type="button"
                        className="shipping-retry-btn"
                        onClick={() => verifyCartStock()}
                      >
                        <FiRefreshCw size={12} />
                        <span>{t("retry")}</span>
                      </button>
                    </div>
                  )}

                  {items.map((item) => {
                    const hasDiscount = Boolean(item.has_discount ?? (item.discount_percentage > 0));
                    const issue = stockIssues[String(item.id)] || null;
                    const isItemOutOfStock = issue?.type === "out_of_stock";
                    const isItemInsufficient = issue?.type === "insufficient";
                    const stockInfo = getProductStockInfo({
                      available_quantity: item.available_quantity,
                      stock_quantity: item.stock_quantity,
                      stock: item.stock,
                      in_stock: item.in_stock,
                      is_active: item.is_active,
                      status: item.status
                    });
                    const disableIncrease =
                      isItemOutOfStock ||
                      (stockInfo.hasStockCount && item.quantity >= stockInfo.stock);
                    
                    return (
                      <article
                        key={item.id}
                        className={`cart-item-card ${
                          isItemOutOfStock
                            ? "is-out-of-stock"
                            : isItemInsufficient
                            ? "has-stock-warning"
                            : ""
                        }`}
                      >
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
                          {isItemOutOfStock && (
                            <span className="cart-item-out-of-stock-badge" role="status">
                              {globalT("productStock.outOfStock")}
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

                          {/* Stock availability warnings */}
                          {isItemOutOfStock && (
                            <div className="cart-item-stock-alert is-danger" role="alert">
                              <FiAlertCircle size={15} />
                              <span>{t("stockOutOfStockItem")}</span>
                            </div>
                          )}

                          {isItemInsufficient && (
                            <div className="cart-item-stock-alert is-warning" role="alert">
                              <FiAlertCircle size={15} />
                              <span>{t("stockInsufficientItem")}</span>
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
                              onClick={() => handleQuantityChange(item, item.quantity - 1)}
                              aria-label="Decrease Quantity"
                            >
                              <FiMinus size={14} />
                            </button>
                            <span className="quantity-display-value">{item.quantity}</span>
                            <button
                              className="quantity-control-btn"
                              onClick={() => handleQuantityChange(item, item.quantity + 1)}
                              disabled={disableIncrease}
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
                  {hasStockIssues && (
                    <div className="cart-summary-stock-alert" role="alert">
                      <FiAlertCircle size={18} />
                      <span>{t("stockSummaryWarning")}</span>
                    </div>
                  )}

                  <div className="summary-action-buttons-box">
                    <button
                      type="button"
                      onClick={handleProceedToCheckout}
                      disabled={hasStockIssues}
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

      {toast && (
        <div className={`cart-toast-notification ${toast.type}`} role="alert">
          <div className="cart-toast-content">
            {toast.type === "error" ? (
              <FiAlertCircle size={18} />
            ) : (
              <FiCheckCircle size={18} />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}