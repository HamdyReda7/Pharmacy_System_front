import { useRef, useState } from "react";
import { FiAlertTriangle, FiEye, FiMoreVertical } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatBatchDate,
  getBatchStatusMeta,
  getLocalizedProductName,
} from "../../admin/Batches/batchHelpers";

function BatchTableRow({ batch, isRTL, t, onViewDetails }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const productName = getLocalizedProductName(batch.product, isRTL);
  const statusMeta = getBatchStatusMeta(batch.status, t);
  const isExpired = batch.is_expired === true;
  const isOutOfStock = Number(batch.current_quantity) === 0;

  return (
    <tr className={isExpired ? "batch-row-expired" : ""}>
      {/* 1. Product Name */}
      <td>
        <span className="batch-product-name">{productName}</span>
      </td>

      {/* 2. Barcode */}
      <td>
        <span className="batches-barcode-cell" dir="ltr">
          {batch.product?.barcode || "—"}
        </span>
      </td>

      {/* 3. Batch Number */}
      <td>
        <span className="batch-number-cell" dir="ltr">
          {batch.batch_number || "—"}
        </span>
      </td>

      {/* 4. Production Date */}
      <td className="nowrap-cell">
        {formatBatchDate(batch.production_date, isRTL)}
      </td>

      {/* 5. Expiry Date */}
      <td className="nowrap-cell">
        {formatBatchDate(batch.expiry_date, isRTL)}
      </td>

      {/* 6. Initial Quantity */}
      <td className="qty-cell">{batch.initial_quantity ?? "—"}</td>

      {/* 7. Current Quantity */}
      <td className="qty-cell">
        <div className="batch-qty-cell">
          <span className={isOutOfStock ? "qty-zero" : "qty-positive"}>
            {batch.current_quantity ?? "—"}
          </span>
          {isOutOfStock && (
            <span className="batch-alert-badge out-of-stock">
              {t("pharmacistBatchesPage.outOfStockBadge")}
            </span>
          )}
        </div>
      </td>

      {/* 8. Batch Status */}
      <td>
        <span className={`status-badge ${statusMeta.badgeClass}`}>
          {statusMeta.label}
        </span>
      </td>

      {/* 9. Validity (is_expired from API) */}
      <td>
        <span className={`batch-alert-badge ${isExpired ? "expired" : "valid"}`}>
          {isExpired && <FiAlertTriangle size={12} />}
          <span>
            {isExpired
              ? t("pharmacistBatchesPage.expiredBadge")
              : t("pharmacistBatchesPage.validBadge")}
          </span>
        </span>
      </td>

      {/* 10. Created At */}
      <td className="nowrap-cell">
        {formatBatchDate(batch.created_at, isRTL)}
      </td>

      {/* 11. Actions (View Details only - read-only) */}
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
            aria-label={t("pharmacistBatchesPage.actionsCol")}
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
                onViewDetails(batch);
              }}
            >
              <FiEye size={15} />
              <span>{t("pharmacistBatchesPage.viewDetails")}</span>
            </button>
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function BatchesTable({
  batches,
  onViewDetails,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  return (
    <div className="batches-table-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <table className="admin-batches-table" dir={isRTL ? "rtl" : "ltr"}>
        <thead>
          <tr>
            <th>{t("pharmacistBatchesPage.productCol")}</th>
            <th>{t("pharmacistBatchesPage.barcodeCol")}</th>
            <th>{t("pharmacistBatchesPage.batchNumberCol")}</th>
            <th>{t("pharmacistBatchesPage.productionDateCol")}</th>
            <th>{t("pharmacistBatchesPage.expiryDateCol")}</th>
            <th>{t("pharmacistBatchesPage.initialQuantityCol")}</th>
            <th>{t("pharmacistBatchesPage.currentQuantityCol")}</th>
            <th>{t("pharmacistBatchesPage.statusCol")}</th>
            <th>{t("pharmacistBatchesPage.validityCol")}</th>
            <th>{t("pharmacistBatchesPage.createdAtCol")}</th>
            <th>{t("pharmacistBatchesPage.actionsCol")}</th>
          </tr>
        </thead>
        <tbody>
          {batches.map((batch) => (
            <BatchTableRow
              key={batch.id}
              batch={batch}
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
