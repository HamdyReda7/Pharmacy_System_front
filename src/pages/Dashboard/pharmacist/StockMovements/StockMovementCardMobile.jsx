import { FiArrowDownLeft, FiArrowUpRight, FiEye } from "react-icons/fi";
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

export default function StockMovementCardMobile({
  movements,
  onViewDetails,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  return (
    <div className="batches-mobile-list" dir={isRTL ? "rtl" : "ltr"}>
      {movements.map((movement) => {
        const product = movement.product || movement.batch?.product;
        const productName = getLocalizedProductName(product, isRTL);
        const batchNumber =
          movement.batch_number || movement.batch?.batch_number || "—";
        const typeMeta = getMovementTypeMeta(movement.movement_type, t);
        const qtyChange = Number(movement.quantity_change);
        const isPositive = !Number.isNaN(qtyChange) && qtyChange > 0;
        const isNegative = !Number.isNaN(qtyChange) && qtyChange < 0;

        return (
          <div key={movement.id} className="batch-mobile-card">
            <div className="batch-mobile-header">
              <div>
                <div className="batch-mobile-product">{productName}</div>
                <div className="batch-number-cell" dir="ltr">
                  {batchNumber}
                </div>
              </div>
              <span className={`movement-type-badge ${typeMeta.badgeClass}`}>
                {typeMeta.label}
              </span>
            </div>

            <div className="batch-mobile-grid">
              <div className="batch-mobile-field">
                <span className="label">
                  {t("pharmacistStockMovementsPage.barcodeCol")}
                </span>
                <span className="value batches-barcode-cell" dir="ltr">
                  {product?.barcode || "—"}
                </span>
              </div>

              <div className="batch-mobile-field">
                <span className="label">
                  {t("pharmacistStockMovementsPage.quantityChangeCol")}
                </span>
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
              </div>

              <div className="batch-mobile-field">
                <span className="label">
                  {t("pharmacistStockMovementsPage.quantityBeforeCol")}
                </span>
                <span className="value">{movement.quantity_before ?? "—"}</span>
              </div>

              <div className="batch-mobile-field">
                <span className="label">
                  {t("pharmacistStockMovementsPage.quantityAfterCol")}
                </span>
                <span className="value">{movement.quantity_after ?? "—"}</span>
              </div>

              <div className="batch-mobile-field">
                <span className="label">
                  {t("pharmacistStockMovementsPage.referenceCol")}
                </span>
                <span className="value movement-ref-cell" dir="ltr">
                  {formatReference(
                    movement.reference_type,
                    movement.reference_id
                  )}
                </span>
              </div>

              <div className="batch-mobile-field">
                <span className="label">
                  {t("pharmacistStockMovementsPage.createdAtCol")}
                </span>
                <span className="value">
                  {formatBatchDate(movement.created_at, isRTL, true)}
                </span>
              </div>

              <div className="batch-mobile-field batch-mobile-field-full">
                <span className="label">
                  {t("pharmacistStockMovementsPage.notesCol")}
                </span>
                <span className="value">{movement.notes || "—"}</span>
              </div>
            </div>

            <div className="stock-movement-mobile-actions">
              <button
                type="button"
                className="stock-movement-mobile-action-btn"
                onClick={() => onViewDetails(movement)}
              >
                <FiEye size={14} />
                <span>{t("pharmacistStockMovementsPage.viewDetails")}</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
