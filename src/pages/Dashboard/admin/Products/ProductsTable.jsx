import { useState, useRef } from "react";
import { FiEye, FiMoreVertical } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import useTranslation from "../../../../hooks/useTranslation";

function ProductTableRow({
  product,
  isRTL,
  t,
  formatDate,
  formatMoney,
  onViewDetails,
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const displayName = isRTL
    ? product.name_ar || product.name_en || "—"
    : product.name_en || product.name_ar || "—";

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

  const isActive = product.status === "active" || product.is_active === true;

  return (
    <tr>
      {/* 1. Product (Image/Avatar + Single Language Name) */}
      <td>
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
          <span className="product-name-cell">{displayName}</span>
        </div>
      </td>

      {/* 2. Barcode */}
      <td className="barcode-cell mono-cell">
        <span className="barcode-value" dir="ltr">
          {product.barcode || "—"}
        </span>
      </td>

      {/* 3. Category */}
      <td>{categoryName}</td>

      {/* 4. Price (final_price) */}
      <td className="amount-cell final-price-cell">
        {formatMoney(product.final_price)}
      </td>

      {/* 5. Quantity (SUM of current_quantity across batches) */}
      <td className="qty-cell">
        <span
          className={`product-qty-badge ${
            (Number(product.total_quantity) || 0) === 0 ? "zero" : "in-stock"
          }`}
        >
          {product.total_quantity !== null && product.total_quantity !== undefined
            ? Number(product.total_quantity)
            : 0}
        </span>
      </td>

      {/* 6. Status */}
      <td>
        <span className={`status-badge ${isActive ? "active" : "inactive"}`}>
          {isActive ? t("productsPage.active") : t("productsPage.inactive")}
        </span>
      </td>

      {/* 6. Created At */}
      <td>{formatDate(product.created_at)}</td>

      {/* 7. Actions (3-dots dropdown with View Details only) */}
      <td>
        <div className="actions-menu-container">
          <button
            ref={triggerRef}
            type="button"
            className="actions-trigger-btn"
            onClick={(e) => {
              e.stopPropagation();
              setShowDropdown((prev) => !prev);
            }}
            aria-label={t("productsPage.actions")}
          >
            <FiMoreVertical size={17} />
          </button>

          <FloatingDropdown
            triggerRef={triggerRef}
            isOpen={showDropdown}
            onClose={() => setShowDropdown(false)}
            dir={isRTL ? "rtl" : "ltr"}
          >
            <button
              type="button"
              className="actions-dropdown-item"
              onClick={() => {
                setShowDropdown(false);
                onViewDetails(product);
              }}
            >
              <FiEye size={15} />
              <span>{t("productsPage.viewDetails")}</span>
            </button>
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function ProductsTable({ products, onViewDetails, language }) {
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
    <div className="products-table-wrapper">
      <table className="admin-products-table">
        <thead>
          <tr>
            <th>{t("productsPage.product")}</th>
            <th>{t("productsPage.barcode")}</th>
            <th>{t("productsPage.category")}</th>
            <th>{t("productsPage.price")}</th>
            <th>{t("productsPage.quantity")}</th>
            <th>{t("productsPage.status")}</th>
            <th>{t("productsPage.createdAt")}</th>
            <th>{t("productsPage.actions")}</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <ProductTableRow
              key={product.id}
              product={product}
              isRTL={isRTL}
              t={t}
              formatDate={formatDate}
              formatMoney={formatMoney}
              onViewDetails={onViewDetails}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
