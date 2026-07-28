import React from "react";
import { FiActivity } from "react-icons/fi";

export default function OrderRow({ order, onViewDetails, onStatusChange, isUpdating, language, t }) {
  const currencySymbol = language === "ar" ? "ج.م" : "EGP";

  return (
    <tr className="dashboard-order-row">
      <td className="order-num-col">{order.orderNumber}</td>
      <td>{order.customerName}</td>
      <td>{order.customerPhone}</td>
      <td className="order-total-col">
        {order.totalPrice.toFixed(2)} {currencySymbol}
      </td>
      <td>
        <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
          <select
            className={`order-status-select order-status-badge ${order.status.toLowerCase()}`}
            value={order.status}
            onChange={(e) => onStatusChange(order.id, e.target.value)}
            disabled={isUpdating}
          >
            <option value="pending">{t("orders.statusPending")}</option>
            <option value="processing">{t("orders.statusProcessing")}</option>
            <option value="completed">{t("orders.statusCompleted")}</option>
            <option value="cancelled">{t("orders.statusCancelled")}</option>
          </select>
          {isUpdating && <FiActivity className="animate-spin" style={{ color: "var(--primary)" }} />}
        </div>
      </td>
      <td>{order.createdAt}</td>
      <td>
        <button
          className="action-view-btn"
          onClick={() => onViewDetails(order)}
        >
          {t("orders.viewDetails")}
        </button>
      </td>
    </tr>
  );
}
