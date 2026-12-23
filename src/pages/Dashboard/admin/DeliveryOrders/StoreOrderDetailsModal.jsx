import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  FiX,
  FiAlertTriangle,
  FiShoppingBag,
  FiFileText,
  FiUser,
  FiPackage,
  FiDollarSign,
  FiMessageSquare,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { deliveryOrderService } from "../../../../services/deliveryOrderService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import { getPaymentStatusMeta } from "../OfflineInvoices/invoiceHelpers";
import {
  formatDeliveryOrderDate,
  formatDeliveryOrderMoney,
  getDeliveryOrderStatusMeta,
  getPaymentMethodLabel,
} from "./deliveryOrderHelpers";

export default function StoreOrderDetailsModal({
  order,
  isOpen,
  onClose,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrderDetails = useCallback(async () => {
    if (!order?.id || !token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");

    try {
      const response = await deliveryOrderService.getAdminStoreOrderById(
        order.id,
        token,
        language
      );
      if (response && response.success !== false) {
        const data = response.data?.data || response.data || response;
        setDetails(data);
      } else {
        throw new Error(
          resolveLocalizedMessage(
            response?.message,
            language === "ar"
              ? "فشل تحميل تفاصيل طلب المتجر."
              : "Failed to load store order details.",
            language
          )
        );
      }
    } catch (err) {
      console.error("Error loading store order details:", err);
      setError(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          language === "ar"
            ? "فشل تحميل تفاصيل طلب المتجر."
            : "Failed to load store order details.",
          language
        )
      );
    } finally {
      setLoading(false);
    }
  }, [order?.id, token, language]);

  useEffect(() => {
    if (isOpen) {
      loadOrderDetails();
    }
  }, [isOpen, loadOrderDetails]);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      const closeBtn = modalRef.current?.querySelector(".delivery-modal-close-btn");
      if (closeBtn) closeBtn.focus();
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

  if (!isOpen) return null;

  const current = details || order || {};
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

  const modalContent = (
    <div
      className="delivery-modal-backdrop"
      dir={isRTL ? "rtl" : "ltr"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="delivery-modal-container"
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="store-order-details-title"
      >
        {/* Header */}
        <div className="delivery-modal-header">
          <div className="delivery-modal-title-group">
            <FiShoppingBag size={20} className="delivery-modal-title-icon" />
            <h2 id="store-order-details-title">
              {t("deliveryOrdersPage.storeOrderDetailsTitle")}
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
            aria-label={t("deliveryOrdersPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="delivery-modal-body">
          {loading ? (
            <div className="delivery-modal-loading">
              <div className="delivery-spinner" />
              <p>{t("deliveryOrdersPage.loadingStoreOrderDetails")}</p>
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
                {t("deliveryOrdersPage.retry")}
              </button>
            </div>
          ) : (
            <div className="delivery-details-sections">
              {/* 1. Order Info */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiFileText size={16} />
                  <span>{t("deliveryOrdersPage.orderInfoSection")}</span>
                </h3>
                <div className="delivery-details-grid">
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.orderNumber")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.order_number || "—"}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.orderStatus")}
                    </span>
                    <span
                      className={`delivery-status-badge ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.paymentStatus")}
                    </span>
                    <span
                      className={`payment-status-badge ${paymentMeta.badgeClass}`}
                    >
                      {paymentMeta.label}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.paymentMethod")}
                    </span>
                    <span className="value">
                      {getPaymentMethodLabel(current.payment_method, t)}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.createdAt")}
                    </span>
                    <span className="value">
                      {formatDeliveryOrderDate(current.created_at, isRTL, true)}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.updatedAt")}
                    </span>
                    <span className="value">
                      {formatDeliveryOrderDate(current.updated_at, isRTL, true)}
                    </span>
                  </div>
                  {current.confirmed_at && (
                    <div className="delivery-detail-item">
                      <span className="label">
                        {t("deliveryOrdersPage.confirmedAt")}
                      </span>
                      <span className="value">
                        {formatDeliveryOrderDate(
                          current.confirmed_at,
                          isRTL,
                          true
                        )}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Customer & Recipient Info */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiUser size={16} />
                  <span>{t("deliveryOrdersPage.customerInfoSection")}</span>
                </h3>
                <div className="delivery-details-grid">
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.customerName")}
                    </span>
                    <span className="value">
                      {current.customer?.name || "—"}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.customerEmail")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.customer?.email || "—"}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.recipientName")}
                    </span>
                    <span className="value">
                      {current.recipient_name || "—"}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.primaryPhone")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.primary_phone || current.customer?.phone || "—"}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.recipientPhone")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.recipient_phone || "—"}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.governorate")}
                    </span>
                    <span className="value">{current.governorate || "—"}</span>
                  </div>
                  <div className="delivery-detail-item delivery-detail-full">
                    <span className="label">
                      {t("deliveryOrdersPage.shippingAddress")}
                    </span>
                    <span className="value">
                      {current.shipping_address || "—"}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Items Table */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiPackage size={16} />
                  <span>{t("deliveryOrdersPage.itemsSection")}</span>
                </h3>

                {items.length === 0 ? (
                  <p className="delivery-no-items">
                    {t("deliveryOrdersPage.noItems")}
                  </p>
                ) : (
                  <div className="delivery-items-table-wrapper">
                    <table
                      className="delivery-items-table"
                      dir={isRTL ? "rtl" : "ltr"}
                    >
                      <thead>
                        <tr>
                          <th>{t("deliveryOrdersPage.productName")}</th>
                          <th>{t("deliveryOrdersPage.barcode")}</th>
                          <th>{t("deliveryOrdersPage.quantity")}</th>
                          <th>{t("deliveryOrdersPage.unitPrice")}</th>
                          <th>{t("deliveryOrdersPage.discount")}</th>
                          <th>{t("deliveryOrdersPage.taxAmount")}</th>
                          <th>{t("deliveryOrdersPage.lineTotal")}</th>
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
                )}
              </div>

              {/* 4. Amounts Summary */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiDollarSign size={16} />
                  <span>{t("deliveryOrdersPage.amountsSummarySection")}</span>
                </h3>
                <div className="delivery-details-grid">
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.subtotal")}
                    </span>
                    <span className="value">
                      {formatDeliveryOrderMoney(current.subtotal, currency)}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.discountAmount")}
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
                      {t("deliveryOrdersPage.taxAmount")}
                    </span>
                    <span className="value">
                      {formatDeliveryOrderMoney(current.tax_amount, currency)}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.shippingFee")}
                    </span>
                    <span className="value">
                      {formatDeliveryOrderMoney(current.shipping_fee, currency)}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.finalTotal")}
                    </span>
                    <span className="value total-amount-cell">
                      {formatDeliveryOrderMoney(current.total_amount, currency)}
                    </span>
                  </div>
                </div>
              </div>

              {/* 5. Notes */}
              {(hasCustomerNotes || hasAdminNotes) && (
                <div className="delivery-details-section">
                  <h3 className="delivery-section-title">
                    <FiMessageSquare size={16} />
                    <span>
                      {t("deliveryOrdersPage.customerNotesSection")}
                    </span>
                  </h3>
                  {hasCustomerNotes && (
                    <div className="delivery-notes-box">
                      {current.customer_notes}
                    </div>
                  )}
                  {hasAdminNotes && (
                    <div className="delivery-notes-box" style={{ marginTop: hasCustomerNotes ? "0.6rem" : 0 }}>
                      <strong>{t("deliveryOrdersPage.adminNotes")}:</strong>{" "}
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
          <button
            type="button"
            className="delivery-modal-footer-close"
            onClick={onClose}
          >
            {t("deliveryOrdersPage.close")}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
