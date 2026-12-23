import { useRef, useState } from "react";
import { FiEdit, FiEye, FiMoreVertical, FiXCircle } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatDeliveryOrderDate,
  formatDeliveryOrderMoney,
  getDeliveryOrderStatusMeta,
} from "../../admin/DeliveryOrders/deliveryOrderHelpers";
import {
  canCancelDeliveryOrder,
  canEditDeliveryOrder,
} from "./deliveryOrderFormHelpers";

function DeliveryOrderRow({
  order,
  isRTL,
  t,
  onViewDetails,
  onEditOrder,
  onCancelOrder,
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const currency = t("orders.currency");
  const statusMeta = getDeliveryOrderStatusMeta(order.status, t);
  const customerName = order.customer_name || order.customer?.name || "—";
  const customerPhone = order.customer_phone || order.customer?.phone || "—";
  const deliveryAddress = order.delivery_address || "—";
  const itemsCount = Array.isArray(order.items)
    ? order.items.length
    : order.items_count ?? 0;

  const canEdit = canEditDeliveryOrder(order);
  const canCancel = canCancelDeliveryOrder(order);

  return (
    <tr>
      {/* 1. Delivery Order Number */}
      <td>
        <span className="delivery-order-number-cell" dir="ltr">
          {order.order_number || `#${order.id}`}
        </span>
      </td>

      {/* 2. Customer Name */}
      <td>
        <span className="delivery-customer-name">{customerName}</span>
      </td>

      {/* 3. Customer Phone */}
      <td className="nowrap-cell">
        <span className="ltr-inline" dir="ltr">
          {customerPhone}
        </span>
      </td>

      {/* 4. Delivery Address */}
      <td className="delivery-address-cell">{deliveryAddress}</td>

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

      {/* 8. Invoice ID (if issued) */}
      {/* <td className="nowrap-cell">
        {order.invoice_id !== null &&
        order.invoice_id !== undefined &&
        order.invoice_id !== "" ? (
          <span className="delivery-invoice-chip" dir="ltr">
            #{order.invoice_id}
          </span>
        ) : (
          "—"
        )}
      </td> */}

      {/* 9. Created At */}
      <td className="nowrap-cell">
        {formatDeliveryOrderDate(order.created_at, isRTL, true)}
      </td>

      {/* 10. Actions */}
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

            {canEdit && (
              <button
                type="button"
                className="actions-dropdown-item"
                onClick={() => {
                  setShowDropdown(false);
                  onEditOrder(order);
                }}
              >
                <FiEdit size={15} />
                <span>{t("pharmacistOrdersPage.editOrder")}</span>
              </button>
            )}

            {canCancel && (
              <button
                type="button"
                className="actions-dropdown-item danger"
                onClick={() => {
                  setShowDropdown(false);
                  onCancelOrder(order);
                }}
              >
                <FiXCircle size={15} />
                <span>{t("pharmacistOrdersPage.cancelOrder")}</span>
              </button>
            )}
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function DeliveryOrdersTable({
  orders,
  onViewDetails,
  onEditOrder,
  onCancelOrder,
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
            <th>{t("pharmacistOrdersPage.deliveryNumberCol")}</th>
            <th>{t("pharmacistOrdersPage.customerCol")}</th>
            <th>{t("pharmacistOrdersPage.customerPhoneCol")}</th>
            <th>{t("pharmacistOrdersPage.deliveryAddressCol")}</th>
            <th>{t("pharmacistOrdersPage.itemsCountCol")}</th>
            <th>{t("pharmacistOrdersPage.totalAmountCol")}</th>
            <th>{t("pharmacistOrdersPage.orderStatusCol")}</th>
            {/* <th>{t("pharmacistOrdersPage.invoiceNumberCol")}</th> */}
            <th>{t("pharmacistOrdersPage.createdAtCol")}</th>
            <th>{t("pharmacistOrdersPage.actionsCol")}</th>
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
              onEditOrder={onEditOrder}
              onCancelOrder={onCancelOrder}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
