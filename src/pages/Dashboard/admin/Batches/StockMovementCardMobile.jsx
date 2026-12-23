import { FiArrowDownLeft, FiArrowUpRight } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatBatchDate,
  getLocalizedProductName,
  getMovementTypeMeta,
} from "./batchHelpers";

export default function StockMovementCardMobile({ movements, language }) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  return (
    <div className="batches-mobile-list" dir={isRTL ? "rtl" : "ltr"}>
      {movements.map((movement) => {
        const productName = getLocalizedProductName(
          movement.product || movement.batch?.product,
          isRTL
        );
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
                <span className="label">{t("batchesPage.quantityChange")}</span>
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
                      {isPositive
                        ? `+${movement.quantity_change}`
                        : movement.quantity_change ?? "—"}
                    </span>
                  </span>
                  {(isPositive || isNegative) && (
                    <span
                      className={`qty-direction-hint ${
                        isPositive ? "positive" : "negative"
                      }`}
                    >
                      {isPositive
                        ? t("batchesPage.stockIn")
                        : t("batchesPage.stockOut")}
                    </span>
                  )}
                </div>
              </div>
              <div className="batch-mobile-field">
                <span className="label">{t("batchesPage.movementDate")}</span>
                <span className="value">
                  {formatBatchDate(movement.created_at, isRTL, true)}
                </span>
              </div>
              <div className="batch-mobile-field">
                <span className="label">{t("batchesPage.quantityBefore")}</span>
                <span className="value">{movement.quantity_before ?? "—"}</span>
              </div>
              <div className="batch-mobile-field">
                <span className="label">{t("batchesPage.quantityAfter")}</span>
                <span className="value">{movement.quantity_after ?? "—"}</span>
              </div>
              <div className="batch-mobile-field batch-mobile-field-full">
                <span className="label">{t("batchesPage.notes")}</span>
                <span className="value">{movement.notes || "—"}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
