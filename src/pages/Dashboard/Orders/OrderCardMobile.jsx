import React from "react";
import { FiActivity } from "react-icons/fi";

export default function OrderCardMobile({ order, onViewDetails, onStatusChange, isUpdating, language, t }) {
  const currencySymbol = language === "ar" ? "ج.م" : "EGP";

  return (
    <div className="mobile-order-card">
      <div className="mobile-card-row">
        <span className="mobile-card-label">{t("orders.orderNumber")}</span>
        <span className="mobile-card-value">{order.orderNumber}</span>
      </div>
      <div className="mobile-card-row">
        <span className="mobile-card-label">{language === "ar" ? "العميل" : "Customer"}</span>
        <span className="mobile-card-value">{order.customerName}</span>
      </div>
      <div className="mobile-card-row">
        <span className="mobile-card-label">{language === "ar" ? "الهاتف" : "Phone"}</span>
        <span className="mobile-card-value">{order.customerPhone}</span>
      </div>
      <div className="mobile-card-row">
        <span className="mobile-card-label">{t("orders.totalPrice")}</span>
        <span className="mobile-card-value price">
          {order.totalPrice.toFixed(2)} {currencySymbol}
        </span>
      </div>
      <div className="mobile-card-row">
        <span className="mobile-card-label">{t("orders.date")}</span>
        <span className="mobile-card-value">{order.createdAt}</span>
      </div>
      <div className="mobile-card-actions">
        <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", flexGrow: 1 }}>
          <select
            className={`order-status-select order-status-badge ${order.status.toLowerCase()}`}
            value={order.status}
            onChange={(e) => onStatusChange(order.id, e.target.value)}
            disabled={isUpdating}
            style={{ flexGrow: 1, width: "100%" }}
          >
            <option value="pending">{t("orders.statusPending")}</option>
            <option value="processing">{t("orders.statusProcessing")}</option>
            <option value="completed">{t("orders.statusCompleted")}</option>
            <option value="cancelled">{t("orders.statusCancelled")}</option>
          </select>
          {isUpdating && <FiActivity className="animate-spin" style={{ color: "var(--primary)", flexShrink: 0 }} />}
        </div>
        <button
          className="action-view-btn"
          onClick={() => onViewDetails(order)}
        >
          {t("orders.viewDetails")}
        </button>
      </div>
    </div>
  );
}
