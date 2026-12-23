import { FiEye } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { getPaymentStatusMeta } from "../OfflineInvoices/invoiceHelpers";
import {
  formatDeliveryOrderDate,
  formatDeliveryOrderMoney,
  getDeliveryOrderStatusMeta,
} from "./deliveryOrderHelpers";

export default function StoreOrderCardMobile({
  orders,
  onViewDetails,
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
        const customerName = order.recipient_name || order.customer?.name || "—";
        const customerPhone =
          order.primary_phone ||
          order.recipient_phone ||
          order.customer?.phone ||
          "—";
        const itemsCount = Array.isArray(order.items)
          ? order.items.length
          : order.items_count ?? 0;

        return (
          <div key={order.id} className="delivery-mobile-card">
            <div className="delivery-mobile-header">
              <div>
                <div className="delivery-order-number-cell" dir="ltr">
                  {order.order_number || "—"}
                </div>
                <div className="delivery-mobile-customer">{customerName}</div>
              </div>
              <div className="store-mobile-badges">
                <span className={`delivery-status-badge ${statusMeta.badgeClass}`}>
                  {statusMeta.label}
                </span>
                <span className={`payment-status-badge ${paymentMeta.badgeClass}`}>
                  {paymentMeta.label}
                </span>
              </div>
            </div>

            <div className="delivery-mobile-grid">
              <div className="delivery-mobile-field">
                <span className="label">
                  {t("deliveryOrdersPage.customerPhone")}
                </span>
                <span className="value ltr-inline" dir="ltr">
                  {customerPhone}
                </span>
              </div>
              <div className="delivery-mobile-field">
                <span className="label">
                  {t("deliveryOrdersPage.governorate")}
                </span>
                <span className="value">{order.governorate || "—"}</span>
              </div>
              <div className="delivery-mobile-field">
                <span className="label">
                  {t("deliveryOrdersPage.itemsCount")}
                </span>
                <span className="value">{itemsCount}</span>
              </div>
              <div className="delivery-mobile-field">
                <span className="label">
                  {t("deliveryOrdersPage.totalAmount")}
                </span>
                <span className="value total-amount-cell">
                  {formatDeliveryOrderMoney(order.total_amount, currency)}
                </span>
              </div>
              <div className="delivery-mobile-field delivery-mobile-field-full">
                <span className="label">
                  {t("deliveryOrdersPage.createdAt")}
                </span>
                <span className="value">
                  {formatDeliveryOrderDate(order.created_at, isRTL, true)}
                </span>
              </div>
            </div>

            <div className="delivery-mobile-actions">
              <button
                type="button"
                className="delivery-details-btn full-width"
                onClick={() => onViewDetails(order)}
              >
                <FiEye size={15} />
                <span>{t("deliveryOrdersPage.viewDetails")}</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
