import { useState, useRef } from "react";
import { FiEye, FiCheckCircle, FiMoreVertical } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";

function PurchaseTableRow({
  purchase,
  onViewDetails,
  onConfirmPurchase,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString(isRTL ? "ar-EG" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const formatAmount = (amount) => {
    if (amount === null || amount === undefined || amount === "") return "—";
    const num = Number(amount);
    if (Number.isNaN(num)) return amount;
    return `${num.toFixed(2)} ${t("orders.currency")}`;
  };

  const getStatusLabel = (status) => {
    if (status === "confirmed") return t("purchases.statusConfirmed");
    if (status === "draft") return t("purchases.statusDraft");
    return status || "—";
  };

  const itemsCount = Array.isArray(purchase.items)
    ? purchase.items.length
    : purchase.items_count ?? 0;

  const isDraft = purchase.status === "draft";
  const statusClass = purchase.status === "confirmed" ? "confirmed" : "draft";

  return (
    <tr>
      <td>
        <span className="purchase-number-cell">
          {purchase.purchase_number || `#${purchase.id}`}
        </span>
      </td>
      <td>{purchase.supplier?.name || "—"}</td>
      <td>{formatDate(purchase.purchase_date)}</td>
      <td>
        <span className="items-count-badge">{itemsCount}</span>
      </td>
      <td className="amount-cell">{formatAmount(purchase.total_amount)}</td>
      <td>
        <span className={`purchase-status-badge ${statusClass}`}>
          {getStatusLabel(purchase.status)}
        </span>
      </td>
      <td>
        {purchase.status === "confirmed"
          ? formatDate(purchase.confirmed_at)
          : "—"}
      </td>
      <td>
        <div className="actions-menu-container">
          <button
            type="button"
            className="actions-trigger-btn"
            ref={triggerRef}
            onClick={(e) => {
              e.stopPropagation();
              setShowDropdown((prev) => !prev);
            }}
            aria-label={t("purchases.actions")}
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
              <span>{t("purchases.details")}</span>
            </button>

            {isDraft && (
              <button
                type="button"
                className="actions-dropdown-item confirm-action"
                onClick={() => {
                  setShowDropdown(false);
                  if (onConfirmPurchase) onConfirmPurchase(purchase);
                }}
              >
                <FiCheckCircle size={15} />
                <span>{t("purchases.confirmPurchase")}</span>
              </button>
            )}
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function PurchasesTable({
  purchases,
  onViewDetails,
  onConfirmPurchase,
  language,
}) {
  const { t } = useTranslation();

  return (
    <div className="purchases-table-wrapper">
      <table className="purchases-table">
        <thead>
          <tr>
            <th>{t("purchases.purchaseInvoiceNumber")}</th>
            <th>{t("purchases.supplier")}</th>
            <th>{t("purchases.purchaseDate")}</th>
            <th>{t("purchases.itemsCount")}</th>
            <th>{t("purchases.totalAmount")}</th>
            <th>{t("purchases.invoiceStatus")}</th>
            <th>{t("purchases.confirmationDate")}</th>
            <th>{t("purchases.actions")}</th>
          </tr>
        </thead>
        <tbody>
          {purchases.map((purchase) => (
            <PurchaseTableRow
              key={purchase.id}
              purchase={purchase}
              onViewDetails={onViewDetails}
              onConfirmPurchase={onConfirmPurchase}
              language={language}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
