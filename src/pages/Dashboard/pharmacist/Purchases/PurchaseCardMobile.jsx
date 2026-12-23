import { FiEye, FiPackage } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";

const formatDate = (dateStr, language) => {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleDateString(
      language === "ar" ? "ar-EG" : "en-US",
      {
        year: "numeric",
        month: "short",
        day: "numeric",
      }
    );
  } catch {
    return "—";
  }
};

export default function PurchaseCardMobile({
  purchases,
  onViewDetails,
  language,
}) {
  const { t } = useTranslation();

  return (
    <div className="purchases-mobile-view">
      {purchases.map((purchase) => {
        const isDraft =
          String(purchase.status || "").toLowerCase() === "draft";
        const itemsCount = Array.isArray(purchase.items)
          ? purchase.items.length
          : purchase.items_count ?? 0;

        return (
          <div key={purchase.id} className="purchase-mobile-card">
            <div className="purchase-mobile-header">
              <div>
                <div className="purchase-mobile-title ltr-cell" dir="ltr">
                  {purchase.purchase_number || `#${purchase.id}`}
                </div>
                <div className="purchase-mobile-supplier">
                  {purchase.supplier?.name || "—"}
                </div>
              </div>
              <div className="purchase-mobile-header-end">
                <span
                  className={`purchase-status-badge ${
                    isDraft ? "draft" : "confirmed"
                  }`}
                >
                  {isDraft
                    ? t("pharmacistPurchasesPage.statusDraft")
                    : t("pharmacistPurchasesPage.statusConfirmed")}
                </span>
              </div>
            </div>

            <div className="purchase-mobile-body">
              <div className="purchase-mobile-row">
                <span className="label">
                  {t("pharmacistPurchasesPage.purchaseDateCol")}
                </span>
                <span className="value">
                  {formatDate(purchase.purchase_date, language)}
                </span>
              </div>

              <div className="purchase-mobile-row">
                <span className="label">
                  {t("pharmacistPurchasesPage.itemsCountCol")}
                </span>
                <span className="value">
                  <span className="items-count-badge">
                    <FiPackage size={13} />
                    <span>{itemsCount}</span>
                  </span>
                </span>
              </div>

              <div className="purchase-mobile-row">
                <span className="label">
                  {t("pharmacistPurchasesPage.createdAtCol")}
                </span>
                <span className="value">
                  {formatDate(purchase.created_at, language)}
                </span>
              </div>
            </div>

            <div className="purchase-mobile-actions">
              <button
                type="button"
                className="mobile-action-btn"
                onClick={() => onViewDetails(purchase)}
              >
                <FiEye size={15} />
                <span>{t("pharmacistPurchasesPage.viewDetails")}</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
