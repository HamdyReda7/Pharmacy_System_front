import { FiAlertTriangle, FiEye } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatBatchDate,
  getBatchStatusMeta,
  getLocalizedProductName,
} from "../../admin/Batches/batchHelpers";

export default function BatchCardMobile({
  batches,
  onViewDetails,
  language,
}) {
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
            className={`batch-mobile-card ${isExpired ? "expired" : ""}`}
          >
            <div className="batch-mobile-header">
              <div>
                <div className="batch-mobile-product">{productName}</div>
                <div className="batch-number-cell" dir="ltr">
                  {batch.batch_number || "—"}
                </div>
              </div>
              <span className={`status-badge ${statusMeta.badgeClass}`}>
                {statusMeta.label}
              </span>
            </div>

            <div className="batch-mobile-grid">
              <div className="batch-mobile-field">
                <span className="label">
                  {t("pharmacistBatchesPage.barcodeCol")}
                </span>
                <span className="value batches-barcode-cell" dir="ltr">
                  {batch.product?.barcode || "—"}
                </span>
              </div>

              <div className="batch-mobile-field">
                <span className="label">
                  {t("pharmacistBatchesPage.validityCol")}
                </span>
                <span
                  className={`batch-alert-badge ${
                    isExpired ? "expired" : "valid"
                  }`}
                >
                  {isExpired && <FiAlertTriangle size={12} />}
                  <span>
                    {isExpired
                      ? t("pharmacistBatchesPage.expiredBadge")
                      : t("pharmacistBatchesPage.validBadge")}
                  </span>
                </span>
              </div>

              <div className="batch-mobile-field">
                <span className="label">
                  {t("pharmacistBatchesPage.productionDateCol")}
                </span>
                <span className="value">
                  {formatBatchDate(batch.production_date, isRTL)}
                </span>
              </div>

              <div className="batch-mobile-field">
                <span className="label">
                  {t("pharmacistBatchesPage.expiryDateCol")}
                </span>
                <span className="value">
                  {formatBatchDate(batch.expiry_date, isRTL)}
                </span>
              </div>

              <div className="batch-mobile-field">
                <span className="label">
                  {t("pharmacistBatchesPage.initialQuantityCol")}
                </span>
                <span className="value">{batch.initial_quantity ?? "—"}</span>
              </div>

              <div className="batch-mobile-field">
                <span className="label">
                  {t("pharmacistBatchesPage.currentQuantityCol")}
                </span>
                <span className={`value ${isOutOfStock ? "qty-zero" : "qty-positive"}`}>
                  {batch.current_quantity ?? "—"}
                </span>
              </div>

              <div className="batch-mobile-field batch-mobile-field-full">
                <span className="label">
                  {t("pharmacistBatchesPage.createdAtCol")}
                </span>
                <span className="value">
                  {formatBatchDate(batch.created_at, isRTL)}
                </span>
              </div>
            </div>

            <div className="batch-mobile-actions-row">
              <button
                type="button"
                className="batch-mobile-action-btn"
                onClick={() => onViewDetails(batch)}
              >
                <FiEye size={14} />
                <span>{t("pharmacistBatchesPage.viewDetails")}</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
