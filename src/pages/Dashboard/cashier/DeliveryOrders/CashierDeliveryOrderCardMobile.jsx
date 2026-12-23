import { FiCreditCard, FiEye, FiFilePlus } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatDeliveryOrderDate,
  formatDeliveryOrderMoney,
  getDeliveryOrderStatusMeta,
} from "../../admin/DeliveryOrders/deliveryOrderHelpers";
import { canIssueDeliveryOrderInvoice } from "../Invoices/cashierInvoiceHelpers";

export default function CashierDeliveryOrderCardMobile({
  orders,
  onViewDetails,
  onIssueInvoice,
  onViewIssuedInvoice,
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

        const canIssue = canIssueDeliveryOrderInvoice(order);
        const linkedInvoiceId = order.invoice_id ?? order.invoice?.id ?? null;
        const hasLinkedInvoice =
          linkedInvoiceId !== null &&
          linkedInvoiceId !== undefined &&
          linkedInvoiceId !== "";
        const linkedInvoiceLabel =
          order.invoice?.invoice_number ||
          (hasLinkedInvoice ? `#${linkedInvoiceId}` : null);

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
                  {t("cashierDeliveryOrdersPage.customerPhoneCol")}
                </span>
                <span className="value ltr-inline" dir="ltr">
                  {customerPhone}
                </span>
              </div>

              <div className="delivery-mobile-field">
                <span className="label">
                  {t("cashierDeliveryOrdersPage.itemsCountCol")}
                </span>
                <span className="value">
                  <span className="items-count-badge">{itemsCount}</span>
                </span>
              </div>

              <div className="delivery-mobile-field">
                <span className="label">
                  {t("cashierDeliveryOrdersPage.totalAmountCol")}
                </span>
                <span className="value total-amount-cell">
                  {formatDeliveryOrderMoney(order.total_amount, currency)}
                </span>
              </div>

              <div className="delivery-mobile-field">
                <span className="label">
                  {t("cashierDeliveryOrdersPage.createdAtCol")}
                </span>
                <span className="value">
                  {formatDeliveryOrderDate(order.created_at, isRTL, true)}
                </span>
              </div>

              <div className="delivery-mobile-field">
                <span className="label">
                  {t("cashierDeliveryOrdersPage.invoiceCol")}
                </span>
                <span className="value">
                  {hasLinkedInvoice ? (
                    <button
                      type="button"
                      className="cashier-delivery-invoice-chip-btn"
                      dir="ltr"
                      onClick={() =>
                        onViewIssuedInvoice(
                          order.invoice || {
                            id: linkedInvoiceId,
                            invoice_number: order.invoice?.invoice_number,
                          }
                        )
                      }
                    >
                      <FiCreditCard size={13} />
                      <span>{linkedInvoiceLabel}</span>
                    </button>
                  ) : (
                    <span className="muted-text">—</span>
                  )}
                </span>
              </div>

              <div className="delivery-mobile-field delivery-mobile-field-full">
                <span className="label">
                  {t("cashierDeliveryOrdersPage.deliveryAddressCol")}
                </span>
                <span className="value">{deliveryAddress}</span>
              </div>
            </div>

            <div
              className={`delivery-mobile-actions ${
                canIssue || hasLinkedInvoice ? "cashier-mobile-actions-split" : ""
              }`}
            >
              <button
                type="button"
                className="delivery-details-btn full-width"
                onClick={() => onViewDetails(order)}
              >
                <FiEye size={15} />
                <span>{t("cashierDeliveryOrdersPage.viewDetails")}</span>
              </button>

              {canIssue && (
                <button
                  type="button"
                  className="cashier-issue-invoice-btn"
                  onClick={() => onIssueInvoice(order)}
                >
                  <FiFilePlus size={15} />
                  <span>
                    {t("cashierDeliveryOrdersPage.issueInvoiceAction")}
                  </span>
                </button>
              )}

              {hasLinkedInvoice && !canIssue && (
                <button
                  type="button"
                  className="cashier-view-invoice-btn"
                  onClick={() =>
                    onViewIssuedInvoice(
                      order.invoice || {
                        id: linkedInvoiceId,
                        invoice_number: order.invoice?.invoice_number,
                      }
                    )
                  }
                >
                  <FiCreditCard size={15} />
                  <span>
                    {t("cashierDeliveryOrdersPage.viewIssuedInvoice")}
                  </span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
