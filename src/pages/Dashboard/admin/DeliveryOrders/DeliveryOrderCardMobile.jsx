import { FiEye } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatDeliveryOrderDate,
  formatDeliveryOrderMoney,
  getDeliveryOrderStatusMeta,
} from "./deliveryOrderHelpers";

export default function DeliveryOrderCardMobile({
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
        const customerName = order.customer_name || order.customer?.name || "—";
        const customerPhone =
          order.customer_phone || order.customer?.phone || "—";
        const pharmacistName = order.pharmacist?.name || "—";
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
              <span className={`delivery-status-badge ${statusMeta.badgeClass}`}>
                {statusMeta.label}
              </span>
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
                  {t("deliveryOrdersPage.pharmacist")}
                </span>
                <span className="value">{pharmacistName}</span>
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
