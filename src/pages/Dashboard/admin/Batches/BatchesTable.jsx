import { useState, useRef } from "react";
import { FiAlertTriangle, FiEye, FiMoreVertical } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatBatchDate,
  getBatchStatusMeta,
  getLocalizedProductName,
} from "./batchHelpers";

function BatchTableRow({ batch, isRTL, t, onViewDetails }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const productName = getLocalizedProductName(batch.product, isRTL);
  const statusMeta = getBatchStatusMeta(batch.status, t);
  const isExpired = batch.is_expired === true;
  const isOutOfStock = Number(batch.current_quantity) === 0;

  return (
    <tr className={isExpired ? "batch-row-expired" : ""}>
      {/* 1. Batch Number */}
      <td>
        <span className="batch-number-cell" dir="ltr">
          {batch.batch_number || "—"}
        </span>
      </td>

      {/* 2. Product (Active Language Only) */}
      <td>
        <span className="batch-product-name">{productName}</span>
      </td>

      {/* 3. Production Date */}
      <td className="nowrap-cell">
        {formatBatchDate(batch.production_date, isRTL)}
      </td>

      {/* 4. Expiry Date + Expired Alert from API is_expired */}
      <td className="nowrap-cell">
        <div className="batch-expiry-cell">
          <span>{formatBatchDate(batch.expiry_date, isRTL)}</span>
          {isExpired && (
            <span className="batch-alert-badge expired">
              <FiAlertTriangle size={12} />
              <span>{t("batchesPage.expiredBadge")}</span>
            </span>
          )}
        </div>
      </td>

      {/* 5. Initial Quantity */}
      <td className="qty-cell">{batch.initial_quantity ?? "—"}</td>

      {/* 6. Current Quantity + Out of stock badge */}
      <td className="qty-cell">
        <div className="batch-qty-cell">
          <span className={isOutOfStock ? "qty-zero" : "qty-positive"}>
            {batch.current_quantity ?? "—"}
          </span>
          {isOutOfStock && (
            <span className="batch-alert-badge out-of-stock">
              {t("batchesPage.outOfStockBadge")}
            </span>
          )}
        </div>
      </td>

      {/* 7. Status */}
      <td>
        <span className={`status-badge ${statusMeta.badgeClass}`}>
          {statusMeta.label}
        </span>
      </td>

      {/* 8. Actions (3-dots dropdown with View Details only) */}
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
            aria-label={t("batchesPage.actions")}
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
              <span>{t("batchesPage.viewDetails")}</span>
            </button>
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function BatchesTable({ batches, onViewDetails, language }) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  return (
    <div className="batches-table-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <table className="admin-batches-table" dir={isRTL ? "rtl" : "ltr"}>
        <thead>
          <tr>
            <th>{t("batchesPage.batchNumber")}</th>
            <th>{t("batchesPage.product")}</th>
            <th>{t("batchesPage.productionDate")}</th>
            <th>{t("batchesPage.expiryDate")}</th>
            <th>{t("batchesPage.initialQuantity")}</th>
            <th>{t("batchesPage.currentQuantity")}</th>
            <th>{t("batchesPage.status")}</th>
            <th>{t("batchesPage.actions")}</th>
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
