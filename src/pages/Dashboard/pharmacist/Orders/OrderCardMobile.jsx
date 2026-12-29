import { FiEdit, FiEye } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { getPaymentStatusMeta } from "../../admin/OfflineInvoices/invoiceHelpers";
import {
  formatDeliveryOrderDate,
  formatDeliveryOrderMoney,
  getDeliveryOrderStatusMeta,
  getPaymentMethodLabel,
} from "../../admin/DeliveryOrders/deliveryOrderHelpers";
import { canUpdateOrderStatus } from "./orderStatusHelpers";

export default function OrderCardMobile({
  orders,
  onViewDetails,
  onUpdateStatus,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const currency = t("orders.currency");

  return (
    <div className="delivery-mobile-list" dir={isRTL ? "rtl" : "ltr"}>
      {orders.map((order) => {
        const statusMeta = getDeliveryOrderStatusMeta(order.status, t);
        const paymentMeta = getPaymentStatusMeta(order.payment_status, t);
        const allowStatusUpdate = canUpdateOrderStatus(order);

        return (
          <div key={order.id} className="delivery-mobile-card">
            <div className="delivery-mobile-header">
              <div>
                <div className="delivery-order-number-cell" dir="ltr">
                  {order.order_number || `#${order.id}`}
                </div>
                <div className="delivery-mobile-customer">
                  {order.customer?.name || "—"}
                </div>
              </div>
              <div className="store-mobile-badges">
                <span className={`delivery-status-badge ${statusMeta.badgeClass}`}>
                  {statusMeta.label}
                </span>
                <span
                  className={`payment-status-badge ${paymentMeta.badgeClass}`}
                >
                  {paymentMeta.label}
                </span>
              </div>
            </div>

            <div className="delivery-mobile-grid">
              <div className="delivery-mobile-field">
                <span className="label">
                  {t("pharmacistOrdersPage.customerPhoneCol")}
                </span>
                <span className="value ltr-inline" dir="ltr">
                  {order.customer?.phone || "—"}
                </span>
              </div>

              <div className="delivery-mobile-field">
                <span className="label">
                  {t("pharmacistOrdersPage.recipientCol")}
                </span>
                <span className="value">{order.recipient_name || "—"}</span>
              </div>

              <div className="delivery-mobile-field">
                <span className="label">
                  {t("pharmacistOrdersPage.governorateCol")}
                </span>
                <span className="value">{order.governorate || "—"}</span>
              </div>

              <div className="delivery-mobile-field">
                <span className="label">
                  {t("pharmacistOrdersPage.paymentMethodCol")}
                </span>
                <span className="value">
                  {getPaymentMethodLabel(order.payment_method, t)}
                </span>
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
                  {t("pharmacistOrdersPage.createdAtCol")}
                </span>
                <span className="value">
                  {formatDeliveryOrderDate(order.created_at, isRTL, true)}
                </span>
              </div>
            </div>

            <div className="order-mobile-actions-row">
              <button
                type="button"
                className="order-mobile-action-btn"
                onClick={() => onViewDetails(order)}
              >
                <FiEye size={14} />
                <span>{t("pharmacistOrdersPage.viewDetails")}</span>
              </button>

              {allowStatusUpdate && (
                <button
                  type="button"
                  className="order-mobile-action-btn"
                  onClick={() => onUpdateStatus(order)}
                >
                  <FiEdit size={14} />
                  <span>{t("pharmacistOrdersPage.updateStatus")}</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
