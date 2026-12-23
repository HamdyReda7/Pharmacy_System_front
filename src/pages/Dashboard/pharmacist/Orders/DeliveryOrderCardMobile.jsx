import { FiEdit, FiEye, FiXCircle } from "react-icons/fi";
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

export default function DeliveryOrderCardMobile({
  orders,
  onViewDetails,
  onEditOrder,
  onCancelOrder,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const currency = t("orders.currency");

  return (
    <div className="delivery-mobile-list" dir={isRTL ? "rtl" : "ltr"}>
      {orders.map((order) => {
        const statusMeta = getDeliveryOrderStatusMeta(order.status, t);
        const customerName = order.customer_name || order.customer?.name || "—";
        const customerPhone =
          order.customer_phone || order.customer?.phone || "—";
        const deliveryAddress = order.delivery_address || "—";
        const itemsCount = Array.isArray(order.items)
          ? order.items.length
          : order.items_count ?? 0;

        const canEdit = canEditDeliveryOrder(order);
        const canCancel = canCancelDeliveryOrder(order);
        const actionRowClass =
          canEdit && canCancel
            ? "order-mobile-actions-row delivery-mobile-actions-triple"
            : !canEdit && !canCancel
            ? "order-mobile-actions-row delivery-mobile-actions-single"
            : "order-mobile-actions-row";

        return (
          <div key={order.id} className="delivery-mobile-card">
            <div className="delivery-mobile-header">
              <div>
                <div className="delivery-order-number-cell" dir="ltr">
                  {order.order_number || `#${order.id}`}
                </div>
                <div className="delivery-mobile-customer">{customerName}</div>
              </div>
              <span className={`delivery-status-badge ${statusMeta.badgeClass}`}>
                {statusMeta.label}
              </span>
            </div>

            <div className="delivery-mobile-grid">
              <div className="delivery-mobile-field">
                <span className="label">
                  {t("pharmacistOrdersPage.customerPhoneCol")}
                </span>
                <span className="value ltr-inline" dir="ltr">
                  {customerPhone}
                </span>
              </div>

              <div className="delivery-mobile-field">
                <span className="label">
                  {t("pharmacistOrdersPage.itemsCountCol")}
                </span>
                <span className="value">{itemsCount}</span>
              </div>

              <div className="delivery-mobile-field">
                <span className="label">
                  {t("pharmacistOrdersPage.totalAmountCol")}
                </span>
                <span className="value total-amount-cell">
                  {formatDeliveryOrderMoney(order.total_amount, currency)}
                </span>
              </div>

              <div className="delivery-mobile-field">
                <span className="label">
                  {t("pharmacistOrdersPage.invoiceNumberCol")}
                </span>
                <span className="value" dir="ltr">
                  {order.invoice_id !== null &&
                  order.invoice_id !== undefined &&
                  order.invoice_id !== ""
                    ? `#${order.invoice_id}`
                    : "—"}
                </span>
              </div>

              <div className="delivery-mobile-field delivery-mobile-field-full">
                <span className="label">
                  {t("pharmacistOrdersPage.deliveryAddressCol")}
                </span>
                <span className="value">{deliveryAddress}</span>
              </div>

              <div className="delivery-mobile-field delivery-mobile-field-full">
                <span className="label">
                  {t("pharmacistOrdersPage.createdAtCol")}
                </span>
                <span className="value">
                  {formatDeliveryOrderDate(order.created_at, isRTL, true)}
                </span>
              </div>
            </div>

            <div className={actionRowClass}>
              <button
                type="button"
                className="order-mobile-action-btn"
                onClick={() => onViewDetails(order)}
              >
                <FiEye size={14} />
                <span>{t("pharmacistOrdersPage.viewDetails")}</span>
              </button>

              {canEdit && (
                <button
                  type="button"
                  className="order-mobile-action-btn"
                  onClick={() => onEditOrder(order)}
                >
                  <FiEdit size={14} />
                  <span>{t("pharmacistOrdersPage.editOrder")}</span>
                </button>
              )}

              {canCancel && (
                <button
                  type="button"
                  className="order-mobile-action-btn danger"
                  onClick={() => onCancelOrder(order)}
                >
                  <FiXCircle size={14} />
                  <span>{t("pharmacistOrdersPage.cancelOrder")}</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
