import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiCreditCard,
  FiDollarSign,
  FiFilePlus,
  FiFileText,
  FiMessageSquare,
  FiPackage,
  FiSend,
  FiUser,
  FiX,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { cashierInvoiceService } from "../../../../services/cashierInvoiceService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import {
  formatDeliveryOrderDate,
  formatDeliveryOrderMoney,
  getDeliveryDiscountTypeLabel,
  getDeliveryOrderStatusMeta,
} from "../../admin/DeliveryOrders/deliveryOrderHelpers";
import { canIssueDeliveryOrderInvoice } from "../Invoices/cashierInvoiceHelpers";

export default function CashierDeliveryOrderDetailsModal({
  order,
  isOpen,
  onClose,
  onIssueInvoice,
  onViewIssuedInvoice,
  refreshKey = 0,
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

  const orderId = order?.id ?? null;

  const fetchDetails = useCallback(async () => {
    const reqId = ++requestIdRef.current;

    if (!orderId || !token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await cashierInvoiceService.getDeliveryOrderById(
        orderId,
        token,
        languageRef.current
      );
      if (reqId !== requestIdRef.current) return;
      const data = response?.data?.data || response?.data || response;
      setDetails(data);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      console.error("Error loading cashier delivery order details:", err);
      setError(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          languageRef.current === "ar"
            ? "تعذر تحميل تفاصيل طلب التوصيل."
            : "Failed to load delivery order details.",
          languageRef.current
        )
      );
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [orderId, token]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const p = Promise.resolve().then(() => {
      fetchDetails();
    });
    return () => {
      void p;
    };
  }, [isOpen, refreshKey, fetchDetails]);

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

  if (!isOpen) return null;

  const current = details || order || {};
  const currency = t("orders.currency");
  const statusMeta = getDeliveryOrderStatusMeta(current.status, t);
  const items = Array.isArray(current.items) ? current.items : [];

  const customerName = current.customer_name || current.customer?.name || "—";
  const customerPhone =
    current.customer_phone || current.customer?.phone || "—";
  const deliveryAddress = current.delivery_address || "—";

  const linkedInvoiceId = current.invoice_id ?? current.invoice?.id ?? null;
  const hasLinkedInvoice =
    linkedInvoiceId !== null &&
    linkedInvoiceId !== undefined &&
    linkedInvoiceId !== "";
  const canIssue = canIssueDeliveryOrderInvoice(current);

  const hasCustomerNotes = Boolean(
    current.customer_notes && String(current.customer_notes).trim()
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
        aria-labelledby="cashier-delivery-details-title"
      >
        <div className="delivery-modal-header">
          <div className="delivery-modal-title-group">
            <FiSend size={20} className="delivery-modal-title-icon" />
            <h2 id="cashier-delivery-details-title">
              {t("cashierDeliveryOrdersPage.detailsTitle")}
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
            aria-label={t("offlineInvoicesPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        <div className="delivery-modal-body">
          {loading ? (
            <div className="delivery-modal-loading">
              <div className="delivery-spinner" />
              <p>{t("cashierDeliveryOrdersPage.loadingDetails")}</p>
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
                {t("cashierDeliveryOrdersPage.retry")}
              </button>
            </div>
          ) : (
            <div className="delivery-details-sections">
              {/* 1. Order Info */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiFileText size={16} />
                  <span>{t("cashierDeliveryOrdersPage.orderInfoSection")}</span>
                </h3>
                <div className="delivery-details-grid">
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("cashierDeliveryOrdersPage.orderNumberCol")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.order_number || `#${current.id}`}
                    </span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("cashierDeliveryOrdersPage.statusCol")}
                    </span>
                    <span
                      className={`delivery-status-badge ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("cashierDeliveryOrdersPage.createdAtCol")}
                    </span>
                    <span className="value">
                      {formatDeliveryOrderDate(current.created_at, isRTL, true)}
                    </span>
                  </div>

                  <div className="delivery-detail-item">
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
                              current.invoice || {
                                id: linkedInvoiceId,
                                invoice_number: current.invoice?.invoice_number,
                              }
                            )
                          }
                        >
                          <FiCreditCard size={13} />
                          <span>
                            {current.invoice?.invoice_number ||
                              `#${linkedInvoiceId}`}
                          </span>
                        </button>
                      ) : (
                        t("cashierDeliveryOrdersPage.notInvoicedYet")
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. Customer Info */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiUser size={16} />
                  <span>
                    {t("cashierDeliveryOrdersPage.customerInfoSection")}
                  </span>
                </h3>
                <div className="delivery-details-grid">
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("cashierDeliveryOrdersPage.customerCol")}
                    </span>
                    <span className="value">{customerName}</span>
                  </div>

                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("cashierDeliveryOrdersPage.customerPhoneCol")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {customerPhone}
                    </span>
                  </div>

                  <div className="delivery-detail-item delivery-detail-full">
                    <span className="label">
                      {t("cashierDeliveryOrdersPage.deliveryAddressCol")}
                    </span>
                    <span className="value">{deliveryAddress}</span>
                  </div>
                </div>
              </div>

              {/* 3. Items Table */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiPackage size={16} />
                  <span>{t("cashierDeliveryOrdersPage.itemsSection")}</span>
                </h3>

                {items.length === 0 ? (
                  <p className="delivery-no-items">
                    {t("cashierDeliveryOrdersPage.noItems")}
                  </p>
                ) : (
                  <div className="delivery-items-table-wrapper">
                    <table
                      className="delivery-items-table"
                      dir={isRTL ? "rtl" : "ltr"}
                    >
                      <thead>
                        <tr>
                          <th>{t("offlineInvoicesPage.productName")}</th>
                          <th>{t("offlineInvoicesPage.barcode")}</th>
                          <th>{t("offlineInvoicesPage.quantity")}</th>
                          <th>{t("offlineInvoicesPage.unitPrice")}</th>
                          <th>{t("offlineInvoicesPage.lineTotal")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item, idx) => {
                          const prodName =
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
                              <td className="item-name-cell">{prodName}</td>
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

              {/* 4. Financial Summary */}
              <div className="delivery-details-section">
                <h3 className="delivery-section-title">
                  <FiDollarSign size={16} />
                  <span>
                    {t("offlineInvoicesPage.financialSummarySection")}
                  </span>
                </h3>
                <div className="delivery-details-grid">
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.subtotal")}
                    </span>
                    <span className="value">
                      {formatDeliveryOrderMoney(current.subtotal, currency)}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.discountType")}
                    </span>
                    <span className="value">
                      {getDeliveryDiscountTypeLabel(current.discount_type, t)}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.discountValue")}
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
                      {t("offlineInvoicesPage.discountAmount")}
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
                      {t("offlineInvoicesPage.shippingFee")}
                    </span>
                    <span className="value">
                      {formatDeliveryOrderMoney(current.shipping_fee, currency)}
                    </span>
                  </div>
                  <div className="delivery-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.totalAmount")}
                    </span>
                    <span className="value total-amount-cell">
                      {formatDeliveryOrderMoney(current.total_amount, currency)}
                    </span>
                  </div>
                </div>
              </div>

              {/* 5. Customer Notes */}
              {hasCustomerNotes && (
                <div className="delivery-details-section">
                  <h3 className="delivery-section-title">
                    <FiMessageSquare size={16} />
                    <span>{t("cashierDeliveryOrdersPage.customerNotes")}</span>
                  </h3>
                  <div className="delivery-details-grid">
                    <div className="delivery-detail-item delivery-detail-full">
                      <span className="value">{current.customer_notes}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div
          className="delivery-modal-footer"
          style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}
        >
          {canIssue && !loading && !error && (
            <button
              type="button"
              className="cashier-issue-invoice-btn"
              onClick={() => onIssueInvoice(current)}
            >
              <FiFilePlus size={15} />
              <span>{t("cashierDeliveryOrdersPage.issueInvoiceAction")}</span>
            </button>
          )}

          {hasLinkedInvoice && !canIssue && !loading && !error && (
            <button
              type="button"
              className="cashier-view-invoice-btn"
              onClick={() =>
                onViewIssuedInvoice(
                  current.invoice || {
                    id: linkedInvoiceId,
                    invoice_number: current.invoice?.invoice_number,
                  }
                )
              }
            >
              <FiCreditCard size={15} />
              <span>{t("cashierDeliveryOrdersPage.viewIssuedInvoice")}</span>
            </button>
          )}

          <button
            type="button"
            className="delivery-modal-footer-close"
            onClick={onClose}
          >
            {t("offlineInvoicesPage.close")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
