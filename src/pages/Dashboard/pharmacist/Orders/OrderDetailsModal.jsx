import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiDollarSign,
  FiEdit,
  FiFileText,
  FiMapPin,
  FiMessageSquare,
  FiPackage,
  FiShoppingBag,
  FiUser,
  FiX,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { pharmacistOrderService } from "../../../../services/pharmacistOrderService";
import { getPaymentStatusMeta } from "../../admin/OfflineInvoices/invoiceHelpers";
import { canUpdateOrderStatus } from "./orderStatusHelpers";
import {
  formatDeliveryOrderDate,
  formatDeliveryOrderMoney,
  getDeliveryOrderStatusMeta,
  getPaymentMethodLabel,
} from "../../admin/DeliveryOrders/deliveryOrderHelpers";

export default function OrderDetailsModal({
  order,
  isOpen,
  onClose,
  onOpenUpdateStatus,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);
  const languageRef = useRef(language);
  const requestIdRef = useRef(0);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const orderId = order?.id;

  const loadOrderDetails = useCallback(async () => {
    const reqId = ++requestIdRef.current;

    if (!orderId || !token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await pharmacistOrderService.getOrderById(
        orderId,
        token,
        languageRef.current
      );
      if (reqId !== requestIdRef.current) return;

      const data = response?.data?.data || response?.data || response;
      setDetails(data);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      console.error("Error loading pharmacist order details:", err);
      setError(
        err.response?.data?.message ||
          (languageRef.current === "ar"
            ? "تعذر تحميل تفاصيل الأوردر."
            : "Failed to load order details.")
      );
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [orderId, token]);

  useEffect(() => {
    if (!isOpen) {
      requestIdRef.current += 1;
      setDetails(null);
      setError("");
      setLoading(false);
      return undefined;
    }

    setDetails(null);
    setError("");
    loadOrderDetails();

    return () => {
      requestIdRef.current += 1;
    };
  }, [isOpen, loadOrderDetails]);

  // Keep loaded details synchronized if status/payment_status updates externally while modal is open
  useEffect(() => {
    if (!order || !details || details.id !== order.id) return;
    if (
      details.status !== order.status ||
      details.payment_status !== order.payment_status ||
      details.updated_at !== order.updated_at
    ) {
      setDetails((prev) => (prev ? { ...prev, ...order } : order));
    }
  }, [order, details]);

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

  const current = details || order;
  const customer = current.customer || {};
  const currency = t("orders.currency");
  const statusMeta = getDeliveryOrderStatusMeta(current.status, t);
  const paymentMeta = getPaymentStatusMeta(current.payment_status, t);
  const items = Array.isArray(current.items) ? current.items : [];

  const hasCustomerNotes = Boolean(
    current.customer_notes && String(current.customer_notes).trim()
  );
  const hasAdminNotes = Boolean(
    current.admin_notes && String(current.admin_notes).trim()
  );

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
        aria-labelledby="pharmacist-order-details-title"
      >
        {/* Header */}
        <div className="delivery-modal-header">
          <div className="delivery-modal-title-group">
            <FiShoppingBag size={20} className="delivery-modal-title-icon" />
            <h2 id="pharmacist-order-details-title">
              {t("pharmacistOrdersPage.detailsTitle")}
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
              <p>{t("pharmacistOrdersPage.loadingDetails")}</p>
            </div>
          ) : error ? (
            <div className="delivery-modal-error">
              <FiAlertTriangle size={28} />
              <p>{error}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={loadOrderDetails}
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
                  <span>{t("pharmacistOrdersPage.orderInfoSection")}</span>
                </h3>
                <div className="delivery-details-grid">
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.orderNumberCol")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.order_number || `#${current.id}`}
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
                      {t("pharmacistOrdersPage.paymentStatusCol")}
                    </span>
                    <span
                      className={`payment-status-badge ${paymentMeta.badgeClass}`}
                    >
                      {paymentMeta.label}
                    </span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.paymentMethodCol")}
                    </span>
                    <span className="value">
                      {getPaymentMethodLabel(current.payment_method, t)}
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. Customer Info (Separate from Recipient) */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiUser size={16} />
                  <span>{t("pharmacistOrdersPage.customerInfoSection")}</span>
                </h3>
                <div className="delivery-details-grid">
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.customerCol")}
                    </span>
                    <span className="value">{customer.name || "—"}</span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.customerEmail")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {customer.email || "—"}
                    </span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.customerPhoneCol")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {customer.phone || "—"}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Recipient & Shipping Info */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiMapPin size={16} />
                  <span>{t("pharmacistOrdersPage.recipientInfoSection")}</span>
                </h3>
                <div className="delivery-details-grid">
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.recipientCol")}
                    </span>
                    <span className="value">
                      {current.recipient_name || "—"}
                    </span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.primaryPhone")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.primary_phone || "—"}
                    </span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.recipientPhone")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.recipient_phone || "—"}
                    </span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.governorateCol")}
                    </span>
                    <span className="value">{current.governorate || "—"}</span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("pharmacistOrdersPage.shippingFee")}
                    </span>
                    <span className="value">
                      {formatDeliveryOrderMoney(current.shipping_fee, currency)}
                    </span>
                  </div>

                  <div className="delivery-detail-item delivery-detail-full">
                    <span className="label">
                      {t("pharmacistOrdersPage.shippingAddress")}
                    </span>
                    <span className="value">
                      {current.shipping_address || "—"}
                    </span>
                  </div>
                </div>
              </div>

              {/* 4. Order Items */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiPackage size={16} />
                  <span>
                    {t("pharmacistOrdersPage.itemsSection")} ({items.length})
                  </span>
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
                            <th>{t("pharmacistOrdersPage.discountAmount")}</th>
                            <th>{t("pharmacistOrdersPage.taxAmount")}</th>
                            <th>{t("pharmacistOrdersPage.lineTotal")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((item, idx) => (
                            <tr key={item.id ?? idx}>
                              <td className="item-name-cell">
                                {item.product_name || "—"}
                              </td>
                              <td>
                                <span className="mono-ltr" dir="ltr">
                                  {item.barcode || "—"}
                                </span>
                              </td>
                              <td className="qty-cell">{item.quantity ?? 0}</td>
                              <td className="amount-cell">
                                {formatDeliveryOrderMoney(
                                  item.unit_price,
                                  currency
                                )}
                              </td>
                              <td className="amount-cell discount-cell">
                                {formatDeliveryOrderMoney(
                                  item.discount_amount,
                                  currency
                                )}
                              </td>
                              <td className="amount-cell">
                                {formatDeliveryOrderMoney(
                                  item.tax_amount,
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
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="order-items-mobile">
                      {items.map((item, idx) => (
                        <div
                          key={item.id ?? idx}
                          className="order-item-mobile-card"
                        >
                          <div className="order-item-mobile-title">
                            {item.product_name || "—"}
                          </div>
                          <div className="delivery-mobile-grid">
                            <div className="delivery-mobile-field">
                              <span className="label">
                                {t("pharmacistOrdersPage.barcode")}
                              </span>
                              <span className="value mono-ltr" dir="ltr">
                                {item.barcode || "—"}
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
                                {t("pharmacistOrdersPage.discountAmount")}
                              </span>
                              <span className="value discount-cell">
                                {formatDeliveryOrderMoney(
                                  item.discount_amount,
                                  currency
                                )}
                              </span>
                            </div>
                            <div className="delivery-mobile-field">
                              <span className="label">
                                {t("pharmacistOrdersPage.taxAmount")}
                              </span>
                              <span className="value">
                                {formatDeliveryOrderMoney(
                                  item.tax_amount,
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
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* 5. Amounts Summary */}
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
                      {t("pharmacistOrdersPage.discountAmount")}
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
                      {t("pharmacistOrdersPage.taxAmount")}
                    </span>
                    <span className="value">
                      {formatDeliveryOrderMoney(current.tax_amount, currency)}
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

              {/* 6. Notes (Only shown when present) */}
              {(hasCustomerNotes || hasAdminNotes) && (
                <div className="delivery-details-section">
                  <h3 className="delivery-section-title">
                    <FiMessageSquare size={16} />
                    <span>{t("pharmacistOrdersPage.notesSection")}</span>
                  </h3>
                  {hasCustomerNotes && (
                    <div className="delivery-notes-box">
                      <strong>{t("pharmacistOrdersPage.customerNotes")}:</strong>{" "}
                      {current.customer_notes}
                    </div>
                  )}
                  {hasAdminNotes && (
                    <div
                      className="delivery-notes-box"
                      style={{ marginTop: hasCustomerNotes ? "0.6rem" : 0 }}
                    >
                      <strong>{t("pharmacistOrdersPage.adminNotes")}:</strong>{" "}
                      {current.admin_notes}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="delivery-modal-footer">
          {!loading && !error && onOpenUpdateStatus && canUpdateOrderStatus(current) && (
            <button
              type="button"
              className="order-modal-footer-update-btn"
              onClick={() => onOpenUpdateStatus(current)}
            >
              <FiEdit size={14} />
              <span>{t("pharmacistOrdersPage.updateStatus")}</span>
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
