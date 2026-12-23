import {
  FiActivity,
  FiAlertCircle,
  FiChevronDown,
  FiChevronUp,
  FiCreditCard,
  FiDollarSign,
  FiInfo,
  FiMapPin,
  FiPackage,
  FiRefreshCw,
  FiXCircle,
} from "react-icons/fi";
import {
  canCancelCustomerOrder,
  formatCustomerOrderDate,
  formatCustomerOrderMoney,
  getOrderStatusMeta,
  getPaymentMethodLabel,
  getPaymentStatusMeta,
} from "./customerOrderHelpers";

export default function OrderCard({
  order,
  details,
  isExpanded,
  isLoadingDetails,
  detailsError,
  isCancelling,
  language,
  t,
  onToggleDetails,
  onRetryDetails,
  onRequestCancel,
}) {
  const isRTL = language === "ar";
  const currency = t("orders.currency");

  const activeOrder = details || order;
  const statusInfo = getOrderStatusMeta(activeOrder?.status, t);
  const paymentStatusInfo = getPaymentStatusMeta(activeOrder?.payment_status, t);
  const paymentMethodText = getPaymentMethodLabel(activeOrder?.payment_method, t);
  const canCancel = canCancelCustomerOrder(activeOrder);

  const items = Array.isArray(details?.items) ? details.items : [];
  const hasNotes =
    details?.customer_notes !== undefined &&
    details?.customer_notes !== null &&
    String(details.customer_notes).trim() !== "";

  return (
    <article className="order-card" dir={isRTL ? "rtl" : "ltr"}>
      {/* Header: Order Number & Status */}
      <div className="order-card-header">
        <div className="order-info-block">
          <span className="order-num-label">{t("orders.orderNumber")}</span>
          <span className="order-num-val" dir="ltr">
            {activeOrder.order_number || `#${activeOrder.id}`}
          </span>
        </div>

        <div className="order-header-badges">
          <span className={`order-status-badge ${statusInfo.className}`}>
            {statusInfo.label}
          </span>
          <span className={`order-payment-badge ${paymentStatusInfo.className}`}>
            {paymentStatusInfo.label}
          </span>
        </div>
      </div>

      {/* Summary Grid: Date, Payment Method, Shipping Fee, Total */}
      <div className="order-card-summary">
        <div className="order-meta-grid">
          <div className="order-meta-item">
            <span className="meta-label">{t("orders.date")}</span>
            <span className="meta-value">
              {formatCustomerOrderDate(activeOrder.created_at, language)}
            </span>
          </div>

          <div className="order-meta-item">
            <span className="meta-label">{t("orders.paymentMethod")}</span>
            <span className="meta-value">{paymentMethodText}</span>
          </div>

          <div className="order-meta-item">
            <span className="meta-label">{t("orders.shippingFee")}</span>
            <span className="meta-value">
              {formatCustomerOrderMoney(activeOrder.shipping_fee, currency)}
            </span>
          </div>

          <div className="order-meta-item">
            <span className="meta-label">{t("orders.totalAmount")}</span>
            <span className="meta-value price">
              {formatCustomerOrderMoney(activeOrder.total_amount, currency)}
            </span>
          </div>
        </div>

        <div className="order-card-actions">
          <button
            type="button"
            className="order-details-toggle-btn"
            onClick={() => onToggleDetails(order.id)}
            aria-expanded={isExpanded}
          >
            <span>
              {isExpanded ? t("orders.hideDetails") : t("orders.viewDetails")}
            </span>
            {isExpanded ? <FiChevronUp size={16} /> : <FiChevronDown size={16} />}
          </button>

          {canCancel && (
            <button
              type="button"
              className="order-cancel-btn"
              onClick={() => onRequestCancel(activeOrder)}
              disabled={isCancelling}
            >
              {isCancelling ? (
                <FiActivity size={15} className="animate-spin" />
              ) : (
                <FiXCircle size={15} />
              )}
              <span>
                {isCancelling ? t("orders.cancelling") : t("orders.cancelOrder")}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Expandable Full Details */}
      {isExpanded && (
        <div className="order-details-expanded">
          {isLoadingDetails && (
            <div className="order-details-state">
              <FiActivity size={24} className="animate-spin loading-icon" />
              <span>{t("orders.loadingDetails")}</span>
            </div>
          )}

          {!isLoadingDetails && detailsError && (
            <div className="order-details-state is-error" role="alert">
              <FiAlertCircle size={24} className="error-icon" />
              <p>{detailsError}</p>
              <button
                type="button"
                className="orders-retry-btn"
                onClick={() => onRetryDetails(order.id)}
              >
                <FiRefreshCw size={14} />
                <span>{t("orders.retry")}</span>
              </button>
            </div>
          )}

          {!isLoadingDetails && !detailsError && details && (
            <div className="order-details-sections">
              {/* 1. Order Information */}
              <section className="order-detail-card">
                <h4 className="order-detail-card-title">
                  <FiInfo size={16} />
                  <span>{t("orders.orderInfoSection")}</span>
                </h4>
                <div className="order-detail-grid">
                  <div className="order-detail-field">
                    <span className="detail-label">{t("orders.orderNumber")}</span>
                    <span className="detail-value" dir="ltr">
                      {details.order_number || `#${details.id}`}
                    </span>
                  </div>
                  <div className="order-detail-field">
                    <span className="detail-label">{t("orders.createdAt")}</span>
                    <span className="detail-value">
                      {formatCustomerOrderDate(details.created_at, language)}
                    </span>
                  </div>
                  <div className="order-detail-field">
                    <span className="detail-label">{t("orders.updatedAt")}</span>
                    <span className="detail-value">
                      {formatCustomerOrderDate(details.updated_at, language)}
                    </span>
                  </div>
                  <div className="order-detail-field">
                    <span className="detail-label">{t("orders.status")}</span>
                    <span className={`order-status-badge ${statusInfo.className}`}>
                      {statusInfo.label}
                    </span>
                  </div>
                  <div className="order-detail-field">
                    <span className="detail-label">{t("orders.paymentStatus")}</span>
                    <span
                      className={`order-payment-badge ${paymentStatusInfo.className}`}
                    >
                      {paymentStatusInfo.label}
                    </span>
                  </div>
                  <div className="order-detail-field">
                    <span className="detail-label">{t("orders.paymentMethod")}</span>
                    <span className="detail-value">
                      <FiCreditCard size={13} className="inline-meta-icon" />
                      <span>{paymentMethodText}</span>
                    </span>
                  </div>
                </div>
              </section>

              {/* 2. Recipient & Delivery */}
              <section className="order-detail-card">
                <h4 className="order-detail-card-title">
                  <FiMapPin size={16} />
                  <span>{t("orders.deliveryInfoSection")}</span>
                </h4>
                <div className="order-detail-grid">
                  <div className="order-detail-field">
                    <span className="detail-label">{t("orders.recipientName")}</span>
                    <span className="detail-value">
                      {details.recipient_name || "—"}
                    </span>
                  </div>
                  <div className="order-detail-field">
                    <span className="detail-label">{t("orders.primaryPhone")}</span>
                    <span className="detail-value" dir="ltr">
                      {details.primary_phone || "—"}
                    </span>
                  </div>
                  <div className="order-detail-field">
                    <span className="detail-label">{t("orders.recipientPhone")}</span>
                    <span className="detail-value" dir="ltr">
                      {details.recipient_phone || "—"}
                    </span>
                  </div>
                  <div className="order-detail-field">
                    <span className="detail-label">{t("orders.governorate")}</span>
                    <span className="detail-value">
                      {details.governorate || "—"}
                    </span>
                  </div>
                  <div className="order-detail-field full-span">
                    <span className="detail-label">{t("orders.shippingAddress")}</span>
                    <span className="detail-value">
                      {details.shipping_address || "—"}
                    </span>
                  </div>
                </div>

                {hasNotes && (
                  <div className="order-notes-block">
                    <div className="notes-label">{t("orders.customerNotes")}</div>
                    <p className="notes-text">{details.customer_notes}</p>
                  </div>
                )}
              </section>

              {/* 3. Items (Responsive Cards — no horizontal-scroll table) */}
              <section className="order-detail-card">
                <h4 className="order-detail-card-title">
                  <FiPackage size={16} />
                  <span>
                    {t("orders.products")} ({items.length})
                  </span>
                </h4>

                {items.length === 0 ? (
                  <p className="order-empty-items">{t("orders.noItems")}</p>
                ) : (
                  <div className="products-list-wrapper">
                    {items.map((item, idx) => (
                      <div key={item.id ?? `${order.id}-item-${idx}`} className="order-item-card">
                        <div className="order-item-card-header">
                          <h5 className="order-item-name">
                            {item.product_name || "—"}
                          </h5>
                          <span className="order-item-line-total">
                            {formatCustomerOrderMoney(item.line_total, currency)}
                          </span>
                        </div>
                        <div className="order-item-metrics">
                          <div className="order-item-metric">
                            <span className="metric-label">{t("orders.quantity")}</span>
                            <span className="metric-value">{item.quantity ?? 0}</span>
                          </div>
                          <div className="order-item-metric">
                            <span className="metric-label">{t("orders.unitPrice")}</span>
                            <span className="metric-value">
                              {formatCustomerOrderMoney(item.unit_price, currency)}
                            </span>
                          </div>
                          <div className="order-item-metric">
                            <span className="metric-label">{t("orders.discountAmount")}</span>
                            <span className="metric-value">
                              {formatCustomerOrderMoney(item.discount_amount, currency)}
                            </span>
                          </div>
                          <div className="order-item-metric">
                            <span className="metric-label">{t("orders.taxAmount")}</span>
                            <span className="metric-value">
                              {formatCustomerOrderMoney(item.tax_amount, currency)}
                            </span>
                          </div>
                          <div className="order-item-metric">
                            <span className="metric-label">{t("orders.lineTotal")}</span>
                            <span className="metric-value emphasis">
                              {formatCustomerOrderMoney(item.line_total, currency)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* 4. Financial Summary */}
              <section className="order-detail-card order-financial-card">
                <h4 className="order-detail-card-title">
                  <FiDollarSign size={16} />
                  <span>{t("orders.financialSummarySection")}</span>
                </h4>
                <div className="order-financial-rows">
                  <div className="order-financial-row">
                    <span>{t("orders.subtotal")}</span>
                    <strong>{formatCustomerOrderMoney(details.subtotal, currency)}</strong>
                  </div>
                  <div className="order-financial-row">
                    <span>{t("orders.discountAmount")}</span>
                    <strong>
                      {formatCustomerOrderMoney(details.discount_amount, currency)}
                    </strong>
                  </div>
                  <div className="order-financial-row">
                    <span>{t("orders.taxAmount")}</span>
                    <strong>{formatCustomerOrderMoney(details.tax_amount, currency)}</strong>
                  </div>
                  <div className="order-financial-row">
                    <span>{t("orders.shippingFee")}</span>
                    <strong>
                      {formatCustomerOrderMoney(details.shipping_fee, currency)}
                    </strong>
                  </div>
                  <div className="order-financial-row total-row">
                    <span>{t("orders.totalAmount")}</span>
                    <strong>
                      {formatCustomerOrderMoney(details.total_amount, currency)}
                    </strong>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
