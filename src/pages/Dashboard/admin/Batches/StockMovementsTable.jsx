import { FiArrowDownLeft, FiArrowUpRight } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatBatchDate,
  getLocalizedProductName,
  getMovementTypeMeta,
} from "./batchHelpers";

export default function StockMovementsTable({ movements, language }) {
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
            <th>{t("batchesPage.product")}</th>
            <th>{t("batchesPage.batchNumber")}</th>
            <th>{t("batchesPage.movementType")}</th>
            <th>{t("batchesPage.quantityChange")}</th>
            <th>{t("batchesPage.quantityBefore")}</th>
            <th>{t("batchesPage.quantityAfter")}</th>
            <th>{t("batchesPage.notes")}</th>
            <th>{t("batchesPage.movementDate")}</th>
          </tr>
        </thead>
        <tbody>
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
              <tr key={movement.id}>
                {/* 1. Product */}
                <td>
                  <span className="batch-product-name">{productName}</span>
                </td>

                {/* 2. Batch Number */}
                <td>
                  <span className="batch-number-cell" dir="ltr">
                    {batchNumber}
                  </span>
                </td>

                {/* 3. Movement Type */}
                <td>
                  <span className={`movement-type-badge ${typeMeta.badgeClass}`}>
                    {typeMeta.label}
                  </span>
                </td>

                {/* 4. Quantity Change */}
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
                </td>

                {/* 5. Quantity Before */}
                <td className="qty-cell">{movement.quantity_before ?? "—"}</td>

                {/* 6. Quantity After */}
                <td className="qty-cell">{movement.quantity_after ?? "—"}</td>

                {/* 7. Notes */}
                <td className="movement-notes-cell">
                  {movement.notes || "—"}
                </td>

                {/* 8. Created At */}
                <td className="nowrap-cell">
                  {formatBatchDate(movement.created_at, isRTL, true)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
