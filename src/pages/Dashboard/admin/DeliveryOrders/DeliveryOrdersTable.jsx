import { useState, useRef } from "react";
import { FiEye, FiMoreVertical } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatDeliveryOrderDate,
  formatDeliveryOrderMoney,
  getDeliveryOrderStatusMeta,
} from "./deliveryOrderHelpers";

function DeliveryOrderRow({ order, isRTL, t, onViewDetails }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const currency = t("orders.currency");
  const statusMeta = getDeliveryOrderStatusMeta(order.status, t);
  const customerName = order.customer_name || order.customer?.name || "—";
  const customerPhone = order.customer_phone || order.customer?.phone || "—";
  const pharmacistName = order.pharmacist?.name || "—";
  const itemsCount = Array.isArray(order.items)
    ? order.items.length
    : order.items_count ?? 0;

  return (
    <tr>
      {/* 1. Order Number */}
      <td>
        <span className="delivery-order-number-cell" dir="ltr">
          {order.order_number || "—"}
        </span>
      </td>

      {/* 2. Customer */}
      <td>
        <span className="delivery-customer-name">{customerName}</span>
      </td>

      {/* 3. Phone */}
      <td className="nowrap-cell">
        <span className="ltr-inline" dir="ltr">
          {customerPhone}
        </span>
      </td>

      {/* 4. Pharmacist */}
      {/* <td>
        <span className="delivery-pharmacist-name">{pharmacistName}</span>
      </td> */}

      {/* 5. Items Count */}
      <td className="qty-cell">
        <span className="items-count-badge">{itemsCount}</span>
      </td>

      {/* 6. Total Amount */}
      <td className="amount-cell total-amount-cell">
        {formatDeliveryOrderMoney(order.total_amount, currency)}
      </td>

      {/* 7. Order Status */}
      <td>
        <span className={`delivery-status-badge ${statusMeta.badgeClass}`}>
          {statusMeta.label}
        </span>
      </td>

      {/* 8. Created At */}
      <td className="nowrap-cell">
        {formatDeliveryOrderDate(order.created_at, isRTL, true)}
      </td>

      {/* 9. Actions (3-dots dropdown with Details only) */}
      <td>
        <div className="actions-menu-container">
          <button
            ref={triggerRef}
            type="button"
            className="actions-trigger-btn"
            onClick={(e) => {
              e.stopPropagation();
              setShowDropdown((prev) => !prev);
            }}
            aria-label={t("deliveryOrdersPage.actions")}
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
                onViewDetails(order);
              }}
            >
              <FiEye size={15} />
              <span>{t("deliveryOrdersPage.viewDetails")}</span>
            </button>
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function DeliveryOrdersTable({
  orders,
  onViewDetails,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  return (
    <div className="delivery-table-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <table
        className="admin-delivery-orders-table"
        dir={isRTL ? "rtl" : "ltr"}
      >
        <thead>
          <tr>
            <th>{t("deliveryOrdersPage.orderNumber")}</th>
            <th>{t("deliveryOrdersPage.customer")}</th>
            <th>{t("deliveryOrdersPage.customerPhone")}</th>
            {/* <th>{t("deliveryOrdersPage.pharmacist")}</th> */}
            <th>{t("deliveryOrdersPage.itemsCount")}</th>
            <th>{t("deliveryOrdersPage.totalAmount")}</th>
            <th>{t("deliveryOrdersPage.orderStatus")}</th>
            <th>{t("deliveryOrdersPage.createdAt")}</th>
            <th>{t("deliveryOrdersPage.actions")}</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <DeliveryOrderRow
              key={order.id}
              order={order}
              isRTL={isRTL}
              t={t}
              onViewDetails={onViewDetails}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
