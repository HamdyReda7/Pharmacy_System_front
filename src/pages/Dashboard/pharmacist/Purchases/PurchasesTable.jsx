import { useRef, useState } from "react";
import { FiEye, FiMoreVertical, FiPackage } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";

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

function PurchaseTableRow({ purchase, onViewDetails, language }) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const isDraft = String(purchase.status || "").toLowerCase() === "draft";
  const itemsCount = Array.isArray(purchase.items)
    ? purchase.items.length
    : purchase.items_count ?? 0;

  return (
    <tr>
      <td className="purchase-number-cell">
        <span dir="ltr" className="purchase-number-code">
          {purchase.purchase_number || `#${purchase.id}`}
        </span>
      </td>
      <td>{purchase.supplier?.name || "—"}</td>
      <td>{formatDate(purchase.purchase_date, language)}</td>
      <td>
        <span className="items-count-badge">
          <FiPackage size={13} />
          <span>{itemsCount}</span>
        </span>
      </td>
      <td>
        <span
          className={`purchase-status-badge ${
            isDraft ? "draft" : "confirmed"
          }`}
        >
          {isDraft
            ? t("pharmacistPurchasesPage.statusDraft")
            : t("pharmacistPurchasesPage.statusConfirmed")}
        </span>
      </td>
      <td>{formatDate(purchase.created_at, language)}</td>
      <td>
        <div className="actions-menu-container">
          <button
            ref={triggerRef}
            type="button"
            className={`actions-trigger-btn ${showDropdown ? "active" : ""}`}
            onClick={() => setShowDropdown((prev) => !prev)}
            aria-label={t("pharmacistPurchasesPage.actionsCol")}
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
                if (onViewDetails) onViewDetails(purchase);
              }}
            >
              <FiEye size={15} />
              <span>{t("pharmacistPurchasesPage.viewDetails")}</span>
            </button>
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function PurchasesTable({ purchases, onViewDetails, language }) {
  const { t } = useTranslation();

  return (
    <div className="purchases-table-wrapper">
      <table className="purchases-table">
        <thead>
          <tr>
            <th>{t("pharmacistPurchasesPage.purchaseNumberCol")}</th>
            <th>{t("pharmacistPurchasesPage.supplierCol")}</th>
            <th>{t("pharmacistPurchasesPage.purchaseDateCol")}</th>
            <th>{t("pharmacistPurchasesPage.itemsCountCol")}</th>
            <th>{t("pharmacistPurchasesPage.statusCol")}</th>
            <th>{t("pharmacistPurchasesPage.createdAtCol")}</th>
            <th>{t("pharmacistPurchasesPage.actionsCol")}</th>
          </tr>
        </thead>
        <tbody>
          {purchases.map((purchase) => (
            <PurchaseTableRow
              key={purchase.id}
              purchase={purchase}
              onViewDetails={onViewDetails}
              language={language}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
