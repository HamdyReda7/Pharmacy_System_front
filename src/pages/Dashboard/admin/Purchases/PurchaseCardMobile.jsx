import { useState, useRef } from "react";
import { FiEye, FiCheckCircle, FiMoreVertical } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";

function PurchaseMobileCardItem({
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
    <div className="purchase-mobile-card">
      <div className="purchase-mobile-header">
        <div className="purchase-mobile-title">
          <span className="purchase-number-cell">
            {purchase.purchase_number || `#${purchase.id}`}
          </span>
          <span className="purchase-mobile-supplier">
            {purchase.supplier?.name || "—"}
          </span>
        </div>

        <div className="purchase-mobile-header-end">
          <span className={`purchase-status-badge ${statusClass}`}>
            {getStatusLabel(purchase.status)}
          </span>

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
        </div>
      </div>

      <div className="purchase-mobile-body">
        <div className="purchase-mobile-row">
          <span className="label">{t("purchases.purchaseDate")}</span>
          <span className="value">{formatDate(purchase.purchase_date)}</span>
        </div>
        <div className="purchase-mobile-row">
          <span className="label">{t("purchases.itemsCount")}</span>
          <span className="value">
            <span className="items-count-badge">{itemsCount}</span>
          </span>
        </div>
        <div className="purchase-mobile-row">
          <span className="label">{t("purchases.totalAmount")}</span>
          <span className="value amount-cell">
            {formatAmount(purchase.total_amount)}
          </span>
        </div>
        <div className="purchase-mobile-row">
          <span className="label">{t("purchases.confirmationDate")}</span>
          <span className="value">
            {purchase.status === "confirmed"
              ? formatDate(purchase.confirmed_at)
              : "—"}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function PurchaseCardMobile({
  purchases,
  onViewDetails,
  onConfirmPurchase,
  language,
}) {
  return (
    <div className="purchases-mobile-view">
      {purchases.map((purchase) => (
        <PurchaseMobileCardItem
          key={purchase.id}
          purchase={purchase}
          onViewDetails={onViewDetails}
          onConfirmPurchase={onConfirmPurchase}
          language={language}
        />
      ))}
    </div>
  );
}
