import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  FiX,
  FiAlertTriangle,
  FiSend,
  FiFileText,
  FiUser,
  FiUserCheck,
  FiPackage,
  FiDollarSign,
  FiMessageSquare,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { deliveryOrderService } from "../../../../services/deliveryOrderService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import {
  formatDeliveryOrderDate,
  formatDeliveryOrderMoney,
  getDeliveryDiscountTypeLabel,
  getDeliveryOrderStatusMeta,
} from "./deliveryOrderHelpers";

export default function DeliveryOrderDetailsModal({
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
      const response = await deliveryOrderService.getAdminDeliveryOrderById(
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
              ? "فشل تحميل تفاصيل طلب التوصيل."
              : "Failed to load delivery order details.",
            language
          )
        );
      }
    } catch (err) {
      console.error("Error loading delivery order details:", err);
      setError(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          language === "ar"
            ? "فشل تحميل تفاصيل طلب التوصيل."
            : "Failed to load delivery order details.",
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
      if (e.key === "Escape") {
        onClose();
      }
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
  const items = Array.isArray(current.items) ? current.items : [];

  const customerName = current.customer?.name || current.customer_name || "—";
  const customerPhone =
    current.customer?.phone || current.customer_phone || "—";
  const customerAddress =
    current.customer?.address || current.customer_address || "—";
  const deliveryAddress = current.delivery_address || "—";

  const pharmacistName = current.pharmacist?.name || "—";
  const pharmacistEmail = current.pharmacist?.email || "—";

  const hasCustomerNotes = Boolean(
    current.customer_notes && String(current.customer_notes).trim()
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
        aria-labelledby="delivery-order-details-title"
      >
        {/* Header */}
        <div className="delivery-modal-header">
          <div className="delivery-modal-title-group">
            <FiSend size={20} className="delivery-modal-title-icon" />
            <h2 id="delivery-order-details-title">
              {t("deliveryOrdersPage.detailsTitle")}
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
              <p>{t("deliveryOrdersPage.loadingDetails")}</p>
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
                </div>
              </div>

              {/* 2. Customer Info */}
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
                    <span className="value">{customerName}</span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.customerPhone")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {customerPhone}
                    </span>
                  </div>
                  <div className="delivery-detail-item delivery-detail-full">
                    <span className="label">
                      {t("deliveryOrdersPage.customerAddress")}
                    </span>
                    <span className="value">{customerAddress}</span>
                  </div>
                  <div className="delivery-detail-item delivery-detail-full">
                    <span className="label">
                      {t("deliveryOrdersPage.deliveryAddress")}
                    </span>
                    <span className="value">{deliveryAddress}</span>
                  </div>
                </div>
              </div>

              {/* 3. Pharmacist Info */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiUserCheck size={16} />
                  <span>{t("deliveryOrdersPage.pharmacistInfoSection")}</span>
                </h3>
                <div className="delivery-details-grid">
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.pharmacistName")}
                    </span>
                    <span className="value">{pharmacistName}</span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.pharmacistEmail")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {pharmacistEmail}
                    </span>
                  </div>
                </div>
              </div>

              {/* 4. Invoice Info */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiFileText size={16} />
                  <span>{t("deliveryOrdersPage.invoiceInfoSection")}</span>
                </h3>
                <div className="delivery-details-grid">
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.invoiceId")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.invoice_id !== null &&
                      current.invoice_id !== undefined
                        ? `#${current.invoice_id}`
                        : "—"}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.invoicedAt")}
                    </span>
                    <span className="value">
                      {formatDeliveryOrderDate(
                        current.invoiced_at,
                        isRTL,
                        true
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* 5. Items Table */}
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
                          <th>{t("deliveryOrdersPage.lineTotal")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item, idx) => {
                          const productName =
                            item.product_name ||
                            (isRTL
                              ? item.product?.name_ar || item.product?.name_en
                              : item.product?.name_en ||
                                item.product?.name_ar) ||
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
                )}
              </div>

              {/* 6. Amounts Summary */}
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
                      {t("deliveryOrdersPage.discountType")}
                    </span>
                    <span className="value">
                      {getDeliveryDiscountTypeLabel(current.discount_type, t)}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("deliveryOrdersPage.discountValue")}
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

              {/* 7. Customer Notes (hidden if empty/null) */}
              {hasCustomerNotes && (
                <div className="delivery-details-section">
                  <h3 className="delivery-section-title">
                    <FiMessageSquare size={16} />
                    <span>
                      {t("deliveryOrdersPage.customerNotesSection")}
                    </span>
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
