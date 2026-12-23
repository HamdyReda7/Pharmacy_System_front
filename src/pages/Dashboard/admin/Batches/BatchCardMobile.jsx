import { FiAlertTriangle, FiEye } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatBatchDate,
  getBatchStatusMeta,
  getLocalizedProductName,
} from "./batchHelpers";

export default function BatchCardMobile({ batches, onViewDetails, language }) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  return (
    <div className="batches-mobile-list" dir={isRTL ? "rtl" : "ltr"}>
      {batches.map((batch) => {
        const productName = getLocalizedProductName(batch.product, isRTL);
        const statusMeta = getBatchStatusMeta(batch.status, t);
        const isExpired = batch.is_expired === true;
        const isOutOfStock = Number(batch.current_quantity) === 0;

        return (
          <div
            key={batch.id}
            className={`batch-mobile-card ${isExpired ? "expired-card" : ""}`}
          >
            <div className="batch-mobile-header">
              <div>
                <div className="batch-number-cell" dir="ltr">
                  {batch.batch_number || "—"}
                </div>
                <div className="batch-mobile-product">{productName}</div>
              </div>
              <span className={`status-badge ${statusMeta.badgeClass}`}>
                {statusMeta.label}
              </span>
            </div>

            {(isExpired || isOutOfStock) && (
              <div className="batch-mobile-alerts">
                {isExpired && (
                  <span className="batch-alert-badge expired">
                    <FiAlertTriangle size={12} />
                    <span>{t("batchesPage.expiredBadge")}</span>
                  </span>
                )}
                {isOutOfStock && (
                  <span className="batch-alert-badge out-of-stock">
                    {t("batchesPage.outOfStockBadge")}
                  </span>
                )}
              </div>
            )}

            <div className="batch-mobile-grid">
              <div className="batch-mobile-field">
                <span className="label">{t("batchesPage.productionDate")}</span>
                <span className="value">
                  {formatBatchDate(batch.production_date, isRTL)}
                </span>
              </div>
              <div className="batch-mobile-field">
                <span className="label">{t("batchesPage.expiryDate")}</span>
                <span className="value">
                  {formatBatchDate(batch.expiry_date, isRTL)}
                </span>
              </div>
              <div className="batch-mobile-field">
                <span className="label">{t("batchesPage.initialQuantity")}</span>
                <span className="value">{batch.initial_quantity ?? "—"}</span>
              </div>
              <div className="batch-mobile-field">
                <span className="label">{t("batchesPage.currentQuantity")}</span>
                <span className={`value ${isOutOfStock ? "qty-zero" : ""}`}>
                  {batch.current_quantity ?? "—"}
                </span>
              </div>
            </div>

            <div className="batch-mobile-actions">
              <button
                type="button"
                className="batch-details-btn full-width"
                onClick={() => onViewDetails(batch)}
              >
                <FiEye size={15} />
                <span>{t("batchesPage.viewDetails")}</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
