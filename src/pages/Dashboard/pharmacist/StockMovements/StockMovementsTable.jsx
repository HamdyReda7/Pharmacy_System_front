import { useRef, useState } from "react";
import {
  FiArrowDownLeft,
  FiArrowUpRight,
  FiEye,
  FiMoreVertical,
} from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatBatchDate,
  getLocalizedProductName,
  getMovementTypeMeta,
} from "../../admin/Batches/batchHelpers";

function formatReference(referenceType, referenceId) {
  if (!referenceType && !referenceId) return "—";
  const typeText = referenceType ? String(referenceType).replace(/_/g, " ") : "";
  if (typeText && referenceId !== null && referenceId !== undefined) {
    return `${typeText} #${referenceId}`;
  }
  return typeText || `#${referenceId}`;
}

function StockMovementRow({ movement, isRTL, t, onViewDetails }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const product = movement.product || movement.batch?.product;
  const productName = getLocalizedProductName(product, isRTL);
  const batchNumber =
    movement.batch_number || movement.batch?.batch_number || "—";
  const typeMeta = getMovementTypeMeta(movement.movement_type, t);
  const qtyChange = Number(movement.quantity_change);
  const isPositive = !Number.isNaN(qtyChange) && qtyChange > 0;
  const isNegative = !Number.isNaN(qtyChange) && qtyChange < 0;

  return (
    <tr>
      {/* 1. Product Name */}
      <td>
        <span className="batch-product-name">{productName}</span>
      </td>

      {/* 2. Barcode */}
      <td>
        <span className="batches-barcode-cell" dir="ltr">
          {product?.barcode || "—"}
        </span>
      </td>

      {/* 3. Batch Number */}
      <td>
        <span className="batch-number-cell" dir="ltr">
          {batchNumber}
        </span>
      </td>

      {/* 4. Movement Type */}
      <td>
        <span className={`movement-type-badge ${typeMeta.badgeClass}`}>
          {typeMeta.label}
        </span>
      </td>

      {/* 5. Quantity Change */}
      <td>
        <div className="movement-qty-change">
          <span
            className={`qty-change-pill ${
              isPositive ? "positive" : isNegative ? "negative" : "neutral"
            }`}
            dir="ltr"
          >
            {isPositive ? (
              <FiArrowDownLeft size={13} />
            ) : isNegative ? (
              <FiArrowUpRight size={13} />
            ) : null}
            <span>
              {movement.quantity_change !== null &&
              movement.quantity_change !== undefined
                ? movement.quantity_change
                : "—"}
            </span>
          </span>
        </div>
      </td>

      {/* 6. Quantity Before */}
      <td className="qty-cell">{movement.quantity_before ?? "—"}</td>

      {/* 7. Quantity After */}
      <td className="qty-cell">{movement.quantity_after ?? "—"}</td>

      {/* 8. Reference */}
      {/* <td>
        <span className="movement-ref-cell" dir="ltr">
          {formatReference(movement.reference_type, movement.reference_id)}
        </span>
      </td> */}

      {/* 9. Notes */}
      {/* <td className="movement-notes-cell">{movement.notes || "—"}</td> */}

      {/* 10. Movement Date */}
      <td className="nowrap-cell">
        {formatBatchDate(movement.created_at, isRTL, true)}
      </td>

      {/* 11. Actions */}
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
            aria-label={t("pharmacistStockMovementsPage.actionsCol")}
            aria-expanded={showDropdown}
            aria-haspopup="menu"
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
                onViewDetails(movement);
              }}
            >
              <FiEye size={15} />
              <span>{t("pharmacistStockMovementsPage.viewDetails")}</span>
            </button>
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function StockMovementsTable({
  movements,
  onViewDetails,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  return (
    <div className="batches-table-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <table
        className="admin-batches-table admin-movements-table"
        dir={isRTL ? "rtl" : "ltr"}
      >
        <thead>
          <tr>
            <th>{t("pharmacistStockMovementsPage.productCol")}</th>
            <th>{t("pharmacistStockMovementsPage.barcodeCol")}</th>
            <th>{t("pharmacistStockMovementsPage.batchNumberCol")}</th>
            <th>{t("pharmacistStockMovementsPage.movementTypeCol")}</th>
            <th>{t("pharmacistStockMovementsPage.quantityChangeCol")}</th>
            <th>{t("pharmacistStockMovementsPage.quantityBeforeCol")}</th>
            <th>{t("pharmacistStockMovementsPage.quantityAfterCol")}</th>
            {/* <th>{t("pharmacistStockMovementsPage.referenceCol")}</th> */}
            {/* <th>{t("pharmacistStockMovementsPage.notesCol")}</th> */}
            <th>{t("pharmacistStockMovementsPage.createdAtCol")}</th>
            <th>{t("pharmacistStockMovementsPage.actionsCol")}</th>
          </tr>
        </thead>
        <tbody>
          {movements.map((movement) => (
            <StockMovementRow
              key={movement.id}
              movement={movement}
              isRTL={isRTL}
              t={t}
              onViewDetails={onViewDetails}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
