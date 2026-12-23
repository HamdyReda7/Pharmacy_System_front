import { FiEye } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatSalesReturnDate,
  getSalesReturnStatusMeta,
} from "./salesReturnHelpers";

export default function SalesReturnCardMobile({
  returns,
  onViewDetails,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  return (
    <div className="returns-mobile-list" dir={isRTL ? "rtl" : "ltr"}>
      {returns.map((item) => {
        const statusMeta = getSalesReturnStatusMeta(item.status, t);

        return (
          <div key={item.id} className="return-mobile-card">
            <div className="return-mobile-header">
              <div>
                <div className="return-number-cell" dir="ltr">
                  {item.return_number || "—"}
                </div>
                <div className="return-mobile-cashier">
                  {item.cashier?.name || "—"}
                </div>
              </div>
              <span className={`return-status-badge ${statusMeta.badgeClass}`}>
                {statusMeta.label}
              </span>
            </div>

            <div className="return-mobile-grid">
              <div className="return-mobile-field">
                <span className="label">{t("salesReturnsPage.itemsCount")}</span>
                <span className="value">{item.items_count ?? 0}</span>
              </div>
              <div className="return-mobile-field">
                <span className="label">
                  {t("salesReturnsPage.totalReturnedQty")}
                </span>
                <span className="value">
                  {item.total_returned_quantity ?? 0}
                </span>
              </div>
              <div className="return-mobile-field return-mobile-field-full">
                <span className="label">{t("salesReturnsPage.createdAt")}</span>
                <span className="value">
                  {formatSalesReturnDate(item.created_at, isRTL, true)}
                </span>
              </div>
              {item.notes && (
                <div className="return-mobile-field return-mobile-field-full">
                  <span className="label">{t("salesReturnsPage.notes")}</span>
                  <span className="value">{item.notes}</span>
                </div>
              )}
            </div>

            <div className="return-mobile-actions">
              <button
                type="button"
                className="return-details-btn full-width"
                onClick={() => onViewDetails(item)}
              >
                <FiEye size={15} />
                <span>{t("salesReturnsPage.viewDetails")}</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
