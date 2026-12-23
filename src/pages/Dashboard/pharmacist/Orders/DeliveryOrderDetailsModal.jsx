import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiDollarSign,
  FiEdit,
  FiFileText,
  FiMessageSquare,
  FiPackage,
  FiSend,
  FiUser,
  FiX,
  FiXCircle,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { pharmacistDeliveryOrderService } from "../../../../services/pharmacistDeliveryOrderService";
import {
  formatDeliveryOrderDate,
  formatDeliveryOrderMoney,
  getDeliveryDiscountTypeLabel,
  getDeliveryOrderStatusMeta,
} from "../../admin/DeliveryOrders/deliveryOrderHelpers";
import {
  canCancelDeliveryOrder,
  canEditDeliveryOrder,
} from "./deliveryOrderFormHelpers";

export default function DeliveryOrderDetailsModal({
  order,
  isOpen,
  onClose,
  onEditOrder,
  onCancelOrder,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);
  const languageRef = useRef(language);
  const tRef = useRef(t);
  const requestIdRef = useRef(0);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const orderId = order?.id;

  const fetchDetails = useCallback(async () => {
    const reqId = ++requestIdRef.current;

    if (!orderId || !token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response =
        await pharmacistDeliveryOrderService.getDeliveryOrderById(
          orderId,
          token,
          languageRef.current
        );
      if (reqId !== requestIdRef.current) return;
      const data = response?.data?.data || response?.data || response;
      setDetails(data);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      console.error("Error loading pharmacist delivery order details:", err);
      setError(
        err.response?.data?.message ||
          tRef.current("pharmacistOrdersPage.detailsError")
      );
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [orderId, token]);

  useEffect(() => {
    if (!isOpen || !orderId || !token) return undefined;

    let cancelled = false;
    const reqId = ++requestIdRef.current;

    Promise.resolve().then(async () => {
      if (cancelled) return;
      setDetails(null);
      setError("");
      setLoading(true);

      try {
        const response =
          await pharmacistDeliveryOrderService.getDeliveryOrderById(
            orderId,
            token,
            languageRef.current
          );
        if (cancelled || reqId !== requestIdRef.current) return;
        const data = response?.data?.data || response?.data || response;
        setDetails(data);
      } catch (err) {
        if (cancelled || reqId !== requestIdRef.current) return;
        console.error("Error loading pharmacist delivery order details:", err);
        setError(
          err.response?.data?.message ||
            tRef.current("pharmacistOrdersPage.detailsError")
        );
      } finally {
        if (!cancelled && reqId === requestIdRef.current) {
          setLoading(false);
        }
      }
    });

    return () => {
      cancelled = true;
      requestIdRef.current += 1;
    };
  }, [isOpen, orderId, token]);

  const effectiveDetails =
    details && order && details.id === order.id
      ? { ...details, ...order, items: order.items || details.items }
      : details || order;

  useEffect(() => {
    if (!isOpen) return undefined;

    const timer = setTimeout(() => {
      modalRef.current?.querySelector(".delivery-modal-close-btn")?.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !order) return null;

  const current = effectiveDetails || {};
  const currency = t("orders.currency");
  const statusMeta = getDeliveryOrderStatusMeta(current.status, t);
  const items = Array.isArray(current.items) ? current.items : [];

  const customerName = current.customer_name || current.customer?.name || "—";
  const customerPhone =
    current.customer_phone || current.customer?.phone || "—";
  const deliveryAddress = current.delivery_address || "—";

  const hasInvoiceId =
    current.invoice_id !== null &&
    current.invoice_id !== undefined &&
    current.invoice_id !== "";
  const invoicedByLabel =
    current.invoiced_by && typeof current.invoiced_by === "object"
      ? current.invoiced_by.name ||
        current.invoiced_by.email ||
        (current.invoiced_by.id ? `#${current.invoiced_by.id}` : "")
      : current.invoiced_by !== null &&
        current.invoiced_by !== undefined &&
        String(current.invoiced_by).trim() !== ""
      ? String(current.invoiced_by)
      : current.invoice?.issued_by?.name ||
        current.invoiced_by_name ||
        "";
  const hasInvoicedBy = Boolean(invoicedByLabel);
  const hasInvoicedAt = Boolean(current.invoiced_at);
  const hasInvoiceInfo = hasInvoiceId || hasInvoicedBy || hasInvoicedAt;

  const hasCustomerNotes = Boolean(
    current.customer_notes && String(current.customer_notes).trim()
  );

  const canEdit = canEditDeliveryOrder(current);
  const canCancel = canCancelDeliveryOrder(current);

  return createPortal(
    <div
      className="delivery-modal-backdrop"
      dir={isRTL ? "rtl" : "ltr"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="delivery-modal-container"
        dir={isRTL ? "rtl" : "ltr"}
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pharmacist-delivery-details-title"
      >
        {/* Header */}
        <div className="delivery-modal-header">
          <div className="delivery-modal-title-group">
            <FiSend size={20} className="delivery-modal-title-icon" />
            <h2 id="pharmacist-delivery-details-title">
              {t("pharmacistOrdersPage.deliveryDetailsTitle")}
            </h2>
            {current.order_number && (
              <span className="delivery-order-chip" dir="ltr">
                {current.order_number}
              </span>
            )}
          </div>
          <button
            type="button"
            className="delivery-modal-close-btn"
            onClick={onClose}
            aria-label={t("pharmacistOrdersPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="delivery-modal-body">
          {loading ? (
            <div className="delivery-modal-loading">
              <div className="delivery-spinner" />
              <p>{t("pharmacistOrdersPage.loadingDeliveryDetails")}</p>
            </div>
          ) : error ? (
            <div className="delivery-modal-error">
              <FiAlertTriangle size={28} />
              <p>{error}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={fetchDetails}
              >
                {t("pharmacistOrdersPage.retry")}
              </button>
            </div>
          ) : (
            <div className="delivery-details-sections">
              {/* 1. Order Info */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiFileText size={16} />
                  <span>{t("pharmacistOrdersPage.deliveryOrderInfoSection")}</span>
                </h3>
                <div className="delivery-details-grid">
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.deliveryNumberCol")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.order_number || `#${current.id}`}
                    </span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.orderStatusCol")}
                    </span>
                    <span
                      className={`delivery-status-badge ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.createdAtCol")}
                    </span>
                    <span className="value">
                      {formatDeliveryOrderDate(current.created_at, isRTL, true)}
                    </span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.updatedAt")}
                    </span>
                    <span className="value">
                      {formatDeliveryOrderDate(current.updated_at, isRTL, true)}
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. Customer Info */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiUser size={16} />
                  <span>
                    {t("pharmacistOrdersPage.deliveryCustomerInfoSection")}
                  </span>
                </h3>
                <div className="delivery-details-grid">
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.customerCol")}
                    </span>
                    <span className="value">{customerName}</span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.customerPhoneCol")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {customerPhone}
                    </span>
                  </div>

                  <div className="delivery-detail-item delivery-detail-full">
                    <span className="label">
                      {t("pharmacistOrdersPage.deliveryAddressCol")}
                    </span>
                    <span className="value">{deliveryAddress}</span>
                  </div>
                </div>
              </div>

              {/* 3. Items Table */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiPackage size={16} />
                  <span>{t("pharmacistOrdersPage.itemsSection")}</span>
                </h3>

                {items.length === 0 ? (
                  <p className="delivery-no-items">
                    {t("pharmacistOrdersPage.noItems")}
                  </p>
                ) : (
                  <>
                    <div className="delivery-items-table-wrapper">
                      <table
                        className="delivery-items-table"
                        dir={isRTL ? "rtl" : "ltr"}
                      >
                        <thead>
                          <tr>
                            <th>{t("pharmacistOrdersPage.productName")}</th>
                            <th>{t("pharmacistOrdersPage.barcode")}</th>
                            <th>{t("pharmacistOrdersPage.quantity")}</th>
                            <th>{t("pharmacistOrdersPage.unitPrice")}</th>
                            <th>{t("pharmacistOrdersPage.lineTotal")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((item, idx) => {
                            const productName =
                              item.product_name ||
                              (isRTL
                                ? item.product?.name_ar ||
                                  item.product?.name_en ||
                                  item.product?.name
                                : item.product?.name_en ||
                                  item.product?.name_ar ||
                                  item.product?.name) ||
                              "—";
                            const barcode =
                              item.barcode || item.product?.barcode || "—";

                            return (
                              <tr key={item.id ?? idx}>
                                <td className="item-name-cell">{productName}</td>
                                <td>
                                  <span className="mono-ltr" dir="ltr">
                                    {barcode}
                                  </span>
                                </td>
                                <td className="qty-cell">{item.quantity ?? 0}</td>
                                <td className="amount-cell">
                                  {formatDeliveryOrderMoney(
                                    item.unit_price,
                                    currency
                                  )}
                                </td>
                                <td className="amount-cell total-amount-cell">
                                  {formatDeliveryOrderMoney(
                                    item.line_total,
                                    currency
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Responsive Mobile Cards for Order Items */}
                    <div className="order-items-mobile">
                      {items.map((item, idx) => {
                        const productName =
                          item.product_name ||
                          (isRTL
                            ? item.product?.name_ar ||
                              item.product?.name_en ||
                              item.product?.name
                            : item.product?.name_en ||
                              item.product?.name_ar ||
                              item.product?.name) ||
                          "—";
                        const barcode =
                          item.barcode || item.product?.barcode || "—";

                        return (
                          <div key={item.id ?? idx} className="order-item-mobile-card">
                            <div className="order-item-mobile-title">
                              {productName}
                            </div>
                            <div className="delivery-mobile-grid">
                              <div className="delivery-mobile-field">
                                <span className="label">
                                  {t("pharmacistOrdersPage.barcode")}
                                </span>
                                <span className="value ltr-inline" dir="ltr">
                                  {barcode}
                                </span>
                              </div>
                              <div className="delivery-mobile-field">
                                <span className="label">
                                  {t("pharmacistOrdersPage.quantity")}
                                </span>
                                <span className="value">{item.quantity ?? 0}</span>
                              </div>
                              <div className="delivery-mobile-field">
                                <span className="label">
                                  {t("pharmacistOrdersPage.unitPrice")}
                                </span>
                                <span className="value">
                                  {formatDeliveryOrderMoney(
                                    item.unit_price,
                                    currency
                                  )}
                                </span>
                              </div>
                              <div className="delivery-mobile-field">
                                <span className="label">
                                  {t("pharmacistOrdersPage.lineTotal")}
                                </span>
                                <span className="value total-amount-cell">
                                  {formatDeliveryOrderMoney(
                                    item.line_total,
                                    currency
                                  )}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>

              {/* 4. Amounts Summary */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiDollarSign size={16} />
                  <span>{t("pharmacistOrdersPage.amountsSummarySection")}</span>
                </h3>
                <div className="delivery-details-grid">
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.subtotal")}
                    </span>
                    <span className="value">
                      {formatDeliveryOrderMoney(current.subtotal, currency)}
                    </span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.discountType")}
                    </span>
                    <span className="value">
                      {getDeliveryDiscountTypeLabel(current.discount_type, t)}
                    </span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.discountValue")}
                    </span>
                    <span className="value">
                      {current.discount_value !== null &&
                      current.discount_value !== undefined
                        ? current.discount_value
                        : "—"}
                    </span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.discountAmountLabel")}
                    </span>
                    <span className="value discount-cell">
                      {formatDeliveryOrderMoney(
                        current.discount_amount,
                        currency
                      )}
                    </span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.shippingFee")}
                    </span>
                    <span className="value">
                      {formatDeliveryOrderMoney(current.shipping_fee, currency)}
                    </span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.totalAmount")}
                    </span>
                    <span className="value total-amount-cell">
                      {formatDeliveryOrderMoney(current.total_amount, currency)}
                    </span>
                  </div>
                </div>
              </div>

              {/* 5. Invoice Info (ONLY rendered when real invoice data exists) */}
              {hasInvoiceInfo && (
                <div className="delivery-details-section">
                  <h3 className="delivery-section-title">
                    <FiFileText size={16} />
                    <span>{t("pharmacistOrdersPage.invoiceInfoSection")}</span>
                  </h3>
                  <div className="delivery-details-grid">
                    {hasInvoiceId && (
                      <div className="delivery-detail-item">
                        <span className="label">
                          {t("pharmacistOrdersPage.invoiceNumberCol")}
                        </span>
                        <span className="value ltr-value" dir="ltr">
                          #{current.invoice_id}
                        </span>
                      </div>
                    )}

                    {hasInvoicedBy && (
                      <div className="delivery-detail-item">
                        <span className="label">
                          {t("pharmacistOrdersPage.invoicedBy")}
                        </span>
                        <span className="value">{invoicedByLabel}</span>
                      </div>
                    )}

                    {hasInvoicedAt && (
                      <div className="delivery-detail-item">
                        <span className="label">
                          {t("pharmacistOrdersPage.invoicedAt")}
                        </span>
                        <span className="value">
                          {formatDeliveryOrderDate(
                            current.invoiced_at,
                            isRTL,
                            true
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 6. Customer Notes (Only shown when present) */}
              {hasCustomerNotes && (
                <div className="delivery-details-section">
                  <h3 className="delivery-section-title">
                    <FiMessageSquare size={16} />
                    <span>{t("pharmacistOrdersPage.customerNotes")}</span>
                  </h3>
                  <div className="delivery-notes-box">
                    {current.customer_notes}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="delivery-modal-footer">
          {!loading && !error && canEdit && onEditOrder && (
            <button
              type="button"
              className="order-modal-footer-update-btn"
              onClick={() => onEditOrder(current)}
            >
              <FiEdit size={14} />
              <span>{t("pharmacistOrdersPage.editOrder")}</span>
            </button>
          )}

          {!loading && !error && canCancel && onCancelOrder && (
            <button
              type="button"
              className="delivery-footer-cancel-btn"
              onClick={() => onCancelOrder(current)}
            >
              <FiXCircle size={14} />
              <span>{t("pharmacistOrdersPage.cancelOrder")}</span>
            </button>
          )}

          <button
            type="button"
            className="delivery-modal-footer-close"
            onClick={onClose}
          >
            {t("pharmacistOrdersPage.close")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
