import React from "react";
import OrderRow from "./OrderRow";

export default function OrdersTable({ orders, onViewDetails, onStatusChange, updatingOrders, language, t }) {
  return (
    <div className="desktop-view-wrapper">
      <table className="dashboard-orders-table">
        <thead>
          <tr>
            <th>{t("orders.orderNumber")}</th>
            <th>{language === "ar" ? "العميل" : "Customer"}</th>
            <th>{language === "ar" ? "الهاتف" : "Phone"}</th>
            <th>{t("orders.totalPrice")}</th>
            <th>{t("orders.status")}</th>
            <th>{t("orders.date")}</th>
            <th>{language === "ar" ? "الإجراءات" : "Actions"}</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <OrderRow
              key={order.id}
              order={order}
              onViewDetails={onViewDetails}
              onStatusChange={onStatusChange}
              isUpdating={!!updatingOrders[order.id]}
              language={language}
              t={t}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
