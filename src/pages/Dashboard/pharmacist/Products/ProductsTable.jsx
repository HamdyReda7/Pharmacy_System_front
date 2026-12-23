import { useState, useRef } from "react";
import {
  FiCheckCircle,
  FiEdit2,
  FiEye,
  FiMoreVertical,
  FiSlash,
} from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import useTranslation from "../../../../hooks/useTranslation";
import { getProductTotalQuantity } from "./pharmacistInventoryHelpers";

function ProductTableRow({
  product,
  batchesIndex,
  batchesLoaded,
  isRTL,
  t,
  formatDate,
  formatMoney,
  onViewDetails,
  onEdit,
  onToggleStatus,
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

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

      {/* 4. Manufacturer */}
      {/* <td>{product.manufacturer || "—"}</td> */}

      {/* 5. Selling Price */}
      <td className="amount-cell">
        {formatMoney(product.selling_price)}
      </td>

      {/* 6. Discount */}
      {/* <td>
        {discountPct > 0 ? (
          <span className="product-discount-badge">{discountPct}%</span>
        ) : (
          "—"
        )}
      </td> */}

      {/* 7. Final Price */}
      <td className="amount-cell final-price-cell">
        {formatMoney(product.final_price ?? product.selling_price)}
      </td>

      {/* 8. Total Quantity (sum of batch current_quantity) */}
      <td className="qty-cell">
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
      </td>

      {/* 9. Status */}
      <td>
        <span className={`status-badge ${isActive ? "active" : "inactive"}`}>
          {isActive
            ? t("pharmacistProductsPage.active")
            : t("pharmacistProductsPage.inactive")}
        </span>
      </td>

      {/* 10. Created At */}
      <td>{formatDate(product.created_at)}</td>

      {/* 11. Actions (3-dots dropdown: View Details, Edit, Activate/Deactivate) */}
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
            aria-label={t("pharmacistProductsPage.actionsCol")}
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
              <span>{t("pharmacistProductsPage.viewDetails")}</span>
            </button>

            <button
              type="button"
              className="actions-dropdown-item"
              onClick={() => {
                setShowDropdown(false);
                onEdit(product);
              }}
            >
              <FiEdit2 size={15} />
              <span>{t("pharmacistProductsPage.editAction")}</span>
            </button>

            <button
              type="button"
              className={`actions-dropdown-item ${isActive ? "is-danger" : ""}`}
              onClick={() => {
                setShowDropdown(false);
                onToggleStatus(product, triggerRef);
              }}
            >
              {isActive ? <FiSlash size={15} /> : <FiCheckCircle size={15} />}
              <span>
                {isActive
                  ? t("pharmacistProductsPage.deactivateAction")
                  : t("pharmacistProductsPage.activateAction")}
              </span>
            </button>
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function ProductsTable({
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
    <div className="products-table-wrapper">
      <table className="admin-products-table">
        <thead>
          <tr>
            <th>{t("pharmacistProductsPage.productCol")}</th>
            <th>{t("pharmacistProductsPage.barcodeCol")}</th>
            <th>{t("pharmacistProductsPage.categoryCol")}</th>
            {/* <th>{t("pharmacistProductsPage.manufacturer")}</th> */}
            <th>{t("pharmacistProductsPage.sellingPrice")}</th>
            {/* <th>{t("pharmacistProductsPage.discountCol")}</th> */}
            <th>{t("pharmacistProductsPage.finalPrice")}</th>
            <th>{t("pharmacistProductsPage.quantityCol")}</th>
            <th>{t("pharmacistProductsPage.statusCol")}</th>
            <th>{t("pharmacistProductsPage.createdAt")}</th>
            <th>{t("pharmacistProductsPage.actionsCol")}</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <ProductTableRow
              key={product.id}
              product={product}
              batchesIndex={batchesIndex}
              batchesLoaded={batchesLoaded}
              isRTL={isRTL}
              t={t}
              formatDate={formatDate}
              formatMoney={formatMoney}
              onViewDetails={onViewDetails}
              onEdit={onEdit}
              onToggleStatus={onToggleStatus}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
