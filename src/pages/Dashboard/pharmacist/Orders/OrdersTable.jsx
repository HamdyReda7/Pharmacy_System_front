import { useRef, useState } from "react";
import { FiEdit, FiEye, FiMoreVertical } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import useTranslation from "../../../../hooks/useTranslation";
import { getPaymentStatusMeta } from "../../admin/OfflineInvoices/invoiceHelpers";
import {
  formatDeliveryOrderDate,
  formatDeliveryOrderMoney,
  getDeliveryOrderStatusMeta,
  getPaymentMethodLabel,
} from "../../admin/DeliveryOrders/deliveryOrderHelpers";
import { canUpdateOrderStatus } from "./orderStatusHelpers";

function OrderRow({ order, isRTL, t, onViewDetails, onUpdateStatus }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const currency = t("orders.currency");
  const statusMeta = getDeliveryOrderStatusMeta(order.status, t);
  const paymentMeta = getPaymentStatusMeta(order.payment_status, t);
  const allowStatusUpdate = canUpdateOrderStatus(order);

  return (
    <tr>
      {/* 1. Order Number */}
      <td>
        <span className="delivery-order-number-cell" dir="ltr">
          {order.order_number || `#${order.id}`}
        </span>
      </td>

      {/* 2. Customer Name */}
      <td>
        <span className="delivery-customer-name">
          {order.customer?.name || "—"}
        </span>
      </td>

      {/* 3. Customer Phone */}
      <td className="nowrap-cell">
        <span className="ltr-inline" dir="ltr">
          {order.customer?.phone || "—"}
        </span>
      </td>

      {/* 4. Recipient Name */}
      <td>{order.recipient_name || "—"}</td>

      {/* 5. Governorate */}
      <td>{order.governorate || "—"}</td>

      {/* 6. Total Amount */}
      <td className="amount-cell total-amount-cell">
        {formatDeliveryOrderMoney(order.total_amount, currency)}
      </td>

      {/* 7. Payment Method */}
      <td className="nowrap-cell">
        {getPaymentMethodLabel(order.payment_method, t)}
      </td>

      {/* 8. Payment Status */}
      <td>
        <span className={`payment-status-badge ${paymentMeta.badgeClass}`}>
          {paymentMeta.label}
        </span>
      </td>

      {/* 9. Order Status */}
      <td>
        <span className={`delivery-status-badge ${statusMeta.badgeClass}`}>
          {statusMeta.label}
        </span>
      </td>

      {/* 10. Created At */}
      <td className="nowrap-cell">
        {formatDeliveryOrderDate(order.created_at, isRTL, true)}
      </td>

      {/* 11. Actions */}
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
            aria-label={t("pharmacistOrdersPage.actionsCol")}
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
                onViewDetails(order);
              }}
            >
              <FiEye size={15} />
              <span>{t("pharmacistOrdersPage.viewDetails")}</span>
            </button>

            {allowStatusUpdate && (
              <button
                type="button"
                className="actions-dropdown-item"
                onClick={() => {
                  setShowDropdown(false);
                  onUpdateStatus(order);
                }}
              >
                <FiEdit size={15} />
                <span>{t("pharmacistOrdersPage.updateStatus")}</span>
              </button>
            )}
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function OrdersTable({
  orders,
  onViewDetails,
  onUpdateStatus,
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
            <th>{t("pharmacistOrdersPage.orderNumberCol")}</th>
            <th>{t("pharmacistOrdersPage.customerCol")}</th>
            <th>{t("pharmacistOrdersPage.customerPhoneCol")}</th>
            <th>{t("pharmacistOrdersPage.recipientCol")}</th>
            <th>{t("pharmacistOrdersPage.governorateCol")}</th>
            <th>{t("pharmacistOrdersPage.totalAmountCol")}</th>
            <th>{t("pharmacistOrdersPage.paymentMethodCol")}</th>
            <th>{t("pharmacistOrdersPage.paymentStatusCol")}</th>
            <th>{t("pharmacistOrdersPage.orderStatusCol")}</th>
            <th>{t("pharmacistOrdersPage.createdAtCol")}</th>
            <th>{t("pharmacistOrdersPage.actionsCol")}</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <OrderRow
              key={order.id}
              order={order}
              isRTL={isRTL}
              t={t}
              onViewDetails={onViewDetails}
              onUpdateStatus={onUpdateStatus}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
