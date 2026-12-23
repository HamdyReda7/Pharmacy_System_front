import { FiCheckCircle, FiEdit2, FiEye, FiSlash } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { getProductTotalQuantity } from "./pharmacistInventoryHelpers";

export default function ProductCardMobile({
  products,
  batchesIndex = null,
  batchesLoaded = true,
  onViewDetails,
  onEdit,
  onToggleStatus,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    try {
      return new Date(dateStr).toLocaleDateString(isRTL ? "ar-EG" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const formatMoney = (val) => {
    if (val === null || val === undefined || val === "") return "—";
    const num = Number(val);
    if (Number.isNaN(num)) return val;
    return `${num.toFixed(2)} ${t("orders.currency")}`;
  };

  return (
    <div className="products-mobile-list">
      {products.map((product) => {
        const displayName = isRTL
          ? product.name_ar || product.name_en || product.name || "—"
          : product.name_en || product.name_ar || product.name || "—";

        const initials = (displayName !== "—" ? displayName : "PR")
          .trim()
          .slice(0, 2)
          .toUpperCase();

        const primaryImgUrl =
          product.primary_image?.image_url ||
          (Array.isArray(product.images)
            ? product.images.find((img) => img.is_primary)?.image_url ||
              product.images[0]?.image_url
            : null);

        const categoryName = product.category
          ? isRTL
            ? product.category.name_ar ||
              product.category.name ||
              product.category.name_en ||
              "—"
            : product.category.name_en ||
              product.category.name ||
              product.category.name_ar ||
              "—"
          : "—";

        const discountPct = Number(product.discount_percentage) || 0;
        const isActive =
          product.status === "active" || product.is_active === true;

        return (
          <div key={product.id} className="product-mobile-card">
            <div className="product-mobile-header">
              <div className="product-cell">
                {primaryImgUrl ? (
                  <img
                    src={primaryImgUrl}
                    alt={displayName}
                    className="product-thumb-img"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <div className="product-thumb-placeholder">{initials}</div>
                )}
                <div className="product-mobile-title-col">
                  <span className="product-name-cell">{displayName}</span>
                  <span className="product-mobile-cat">{categoryName}</span>
                </div>
              </div>

              <span
                className={`status-badge ${isActive ? "active" : "inactive"}`}
              >
                {isActive
                  ? t("pharmacistProductsPage.active")
                  : t("pharmacistProductsPage.inactive")}
              </span>
            </div>

            <div className="product-mobile-body">
              <div className="product-mobile-row">
                <span className="label">
                  {t("pharmacistProductsPage.barcodeCol")}
                </span>
                <span className="value ltr-cell mono-cell">
                  {product.barcode || "—"}
                </span>
              </div>
              <div className="product-mobile-row">
                <span className="label">{t("pharmacistProductsPage.sku")}</span>
                <span className="value ltr-cell mono-cell">
                  {product.sku || "—"}
                </span>
              </div>
              <div className="product-mobile-row">
                <span className="label">
                  {t("pharmacistProductsPage.manufacturer")}
                </span>
                <span className="value">{product.manufacturer || "—"}</span>
              </div>
              <div className="product-mobile-row">
                <span className="label">
                  {t("pharmacistProductsPage.sellingPrice")}
                </span>
                <span className="value amount-cell">
                  {formatMoney(product.selling_price)}
                </span>
              </div>
              <div className="product-mobile-row">
                <span className="label">
                  {t("pharmacistProductsPage.discountCol")}
                </span>
                <span className="value">
                  {discountPct > 0 ? (
                    <span className="product-discount-badge">
                      {discountPct}%
                    </span>
                  ) : (
                    "—"
                  )}
                </span>
              </div>
              <div className="product-mobile-row">
                <span className="label">
                  {t("pharmacistProductsPage.finalPrice")}
                </span>
                <span className="value amount-cell final-price-cell">
                  {formatMoney(product.final_price ?? product.selling_price)}
                </span>
              </div>
              <div className="product-mobile-row">
                <span className="label">
                  {t("pharmacistProductsPage.totalQuantity")}
                </span>
                {(() => {
                  const totalQty = getProductTotalQuantity({
                    product,
                    batchesIndex,
                    batchesLoaded,
                  });
                  return (
                    <span
                      className={`product-qty-badge ${
                        totalQty === 0 ? "zero" : "in-stock"
                      }`}
                    >
                      {totalQty}
                    </span>
                  );
                })()}
              </div>
              <div className="product-mobile-row">
                <span className="label">
                  {t("pharmacistProductsPage.minStockLevel")}
                </span>
                <span className="product-qty-badge in-stock">
                  {product.min_stock_level !== null &&
                  product.min_stock_level !== undefined
                    ? Number(product.min_stock_level)
                    : 0}
                </span>
              </div>
              <div className="product-mobile-row">
                <span className="label">
                  {t("pharmacistProductsPage.createdAt")}
                </span>
                <span className="value">{formatDate(product.created_at)}</span>
              </div>
            </div>

            <div className="product-mobile-actions pharmacist-mobile-actions-grid">
              <button
                type="button"
                className="product-details-btn full-width"
                onClick={() => onViewDetails(product)}
              >
                <FiEye size={15} />
                <span>{t("pharmacistProductsPage.viewDetails")}</span>
              </button>
              <div className="pharmacist-mobile-actions-split">
                <button
                  type="button"
                  className="product-details-btn full-width"
                  onClick={() => onEdit(product)}
                >
                  <FiEdit2 size={15} />
                  <span>{t("pharmacistProductsPage.editAction")}</span>
                </button>
                <button
                  type="button"
                  className="product-details-btn full-width"
                  style={
                    isActive
                      ? { color: "#dc2626", borderColor: "rgba(239, 68, 68, 0.35)" }
                      : { color: "#15803d", borderColor: "rgba(34, 197, 94, 0.35)" }
                  }
                  onClick={() => onToggleStatus(product)}
                >
                  {isActive ? <FiSlash size={15} /> : <FiCheckCircle size={15} />}
                  <span>
                    {isActive
                      ? t("pharmacistProductsPage.deactivateAction")
                      : t("pharmacistProductsPage.activateAction")}
                  </span>
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
