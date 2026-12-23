import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  FiX,
  FiAlertTriangle,
  FiUser,
  FiFileText,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { userService } from "../../../../services/userService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import {
  formatInvoiceDate,
  formatInvoiceMoney,
  getInvoiceStatusMeta,
  getPaymentStatusMeta,
} from "../OfflineInvoices/invoiceHelpers";

export default function DirectCustomerDetailsModal({
  customer,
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

  const loadCustomerDetails = useCallback(async () => {
    if (!customer?.id || !token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");

    try {
      const response = await userService.getDirectCustomerById(
        customer.id,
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
              ? "فشل تحميل تفاصيل العميل. يرجى المحاولة مرة أخرى."
              : "Failed to load customer details. Please try again.",
            language
          )
        );
      }
    } catch (err) {
      console.error("Error loading direct customer details:", err);
      setError(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          language === "ar"
            ? "فشل تحميل تفاصيل العميل. يرجى المحاولة مرة أخرى."
            : "Failed to load customer details. Please try again.",
          language
        )
      );
    } finally {
      setLoading(false);
    }
  }, [customer?.id, token, language]);

  useEffect(() => {
    if (isOpen) {
      loadCustomerDetails();
    }
  }, [isOpen, loadCustomerDetails]);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      const closeBtn = modalRef.current?.querySelector(".direct-modal-close-btn");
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

  const current = details || customer || {};
  const invoices = Array.isArray(current.invoices) ? current.invoices : [];
  const currency = t("orders.currency");

  const modalContent = (
    <div
      className="direct-modal-backdrop"
      dir={isRTL ? "rtl" : "ltr"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="direct-modal-container"
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="direct-customer-details-title"
      >
        {/* Header */}
        <div className="direct-modal-header">
          <div className="direct-modal-title-group">
            <FiUser size={20} className="direct-modal-title-icon" />
            <h2 id="direct-customer-details-title">
              {t("customersPage.directDetailsTitle")}
            </h2>
          </div>
          <button
            type="button"
            className="direct-modal-close-btn"
            onClick={onClose}
            aria-label={isRTL ? "إغلاق" : "Close"}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="direct-modal-body">
          {loading ? (
            <div className="direct-modal-loading">
              <div className="direct-spinner" />
              <p>{t("customersPage.loadingDirectDetails")}</p>
            </div>
          ) : error ? (
            <div className="direct-modal-error">
              <FiAlertTriangle size={28} />
              <p>{error}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={loadCustomerDetails}
              >
                {isRTL ? "إعادة المحاولة" : "Retry"}
              </button>
            </div>
          ) : (
            <div className="direct-details-sections">
              {/* Customer Info */}
              <div className="direct-details-section">
                <h3 className="direct-section-title">
                  <FiUser size={16} />
                  <span>{t("customersPage.customerInfoSection")}</span>
                </h3>
                <div className="direct-details-grid">
                  <div className="direct-detail-item">
                    <span className="label">{t("customersPage.name")}</span>
                    <span className="value">{current.name || "—"}</span>
                  </div>
                  <div className="direct-detail-item">
                    <span className="label">{t("customersPage.phone")}</span>
                    <span className="value ltr-value" dir="ltr">
                      {current.phone || "—"}
                    </span>
                  </div>
                  <div className="direct-detail-item">
                    <span className="label">
                      {t("customersPage.invoicesCount")}
                    </span>
                    <span className="value">
                      {current.invoices_count ?? invoices.length}
                    </span>
                  </div>
                  <div className="direct-detail-item">
                    <span className="label">{t("customersPage.createdAt")}</span>
                    <span className="value">
                      {formatInvoiceDate(current.created_at, isRTL, true)}
                    </span>
                  </div>
                  <div className="direct-detail-item direct-detail-full">
                    <span className="label">{t("customersPage.address")}</span>
                    <span className="value">{current.address || "—"}</span>
                  </div>
                </div>
              </div>

              {/* Invoices History */}
              <div className="direct-details-section">
                <h3 className="direct-section-title">
                  <FiFileText size={16} />
                  <span>{t("customersPage.invoicesHistorySection")}</span>
                </h3>

                {invoices.length === 0 ? (
                  <p className="direct-no-invoices">
                    {t("customersPage.noInvoicesHistory")}
                  </p>
                ) : (
                  <div className="direct-invoices-list">
                    {invoices.map((inv) => {
                      const paymentMeta = getPaymentStatusMeta(
                        inv.payment_status,
                        t
                      );
                      const statusMeta = getInvoiceStatusMeta(inv.status, t);
                      const items = Array.isArray(inv.items) ? inv.items : [];

                      return (
                        <div key={inv.id} className="direct-invoice-card">
                          <div className="direct-invoice-card-header">
                            <div>
                              <span className="direct-invoice-num" dir="ltr">
                                {inv.invoice_number || `#${inv.id}`}
                              </span>
                              <span className="direct-invoice-date">
                                {formatInvoiceDate(
                                  inv.issued_at || inv.created_at,
                                  isRTL,
                                  true
                                )}
                              </span>
                            </div>
                            <div className="direct-invoice-badges">
                              <span
                                className={`payment-status-badge ${paymentMeta.badgeClass}`}
                              >
                                {paymentMeta.label}
                              </span>
                              <span
                                className={`invoice-status-badge ${statusMeta.badgeClass}`}
                              >
                                {statusMeta.label}
                              </span>
                            </div>
                          </div>

                          <div className="direct-invoice-summary-grid">
                            <div className="summary-cell">
                              <span>{t("customersPage.subtotal")}:</span>
                              <strong>
                                {formatInvoiceMoney(inv.subtotal, currency)}
                              </strong>
                            </div>
                            <div className="summary-cell">
                              <span>{t("customersPage.discount")}:</span>
                              <strong>
                                {formatInvoiceMoney(
                                  inv.discount_amount,
                                  currency
                                )}
                              </strong>
                            </div>
                            <div className="summary-cell">
                              <span>{t("customersPage.tax")}:</span>
                              <strong>
                                {formatInvoiceMoney(inv.tax_amount, currency)}
                              </strong>
                            </div>
                            <div className="summary-cell total">
                              <span>{t("customersPage.totalAmount")}:</span>
                              <strong>
                                {formatInvoiceMoney(inv.total_amount, currency)}
                              </strong>
                            </div>
                            <div className="summary-cell paid">
                              <span>{t("customersPage.paidAmount")}:</span>
                              <strong>
                                {formatInvoiceMoney(inv.paid_amount, currency)}
                              </strong>
                            </div>
                            <div className="summary-cell">
                              <span>{t("customersPage.remainingAmount")}:</span>
                              <strong>
                                {formatInvoiceMoney(
                                  inv.remaining_amount,
                                  currency
                                )}
                              </strong>
                            </div>
                          </div>

                          {inv.notes && (
                            <div className="direct-invoice-notes">
                              <strong>{t("customersPage.notes")}:</strong>{" "}
                              {inv.notes}
                            </div>
                          )}

                          {items.length > 0 && (
                            <div className="direct-items-table-wrapper">
                              <table
                                className="direct-items-table"
                                dir={isRTL ? "rtl" : "ltr"}
                              >
                                <thead>
                                  <tr>
                                    <th>{t("customersPage.productName")}</th>
                                    <th>{t("customersPage.barcode")}</th>
                                    <th>{t("customersPage.quantity")}</th>
                                    <th>{t("customersPage.unitPrice")}</th>
                                    <th>{t("customersPage.discount")}</th>
                                    <th>{t("customersPage.lineTotal")}</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {items.map((item, idx) => (
                                    <tr key={item.id ?? idx}>
                                      <td>{item.product_name || "—"}</td>
                                      <td>
                                        <span className="ltr-inline" dir="ltr">
                                          {item.barcode || "—"}
                                        </span>
                                      </td>
                                      <td>{item.quantity ?? 0}</td>
                                      <td>
                                        {formatInvoiceMoney(
                                          item.unit_price,
                                          currency
                                        )}
                                      </td>
                                      <td>
                                        {formatInvoiceMoney(
                                          item.discount_amount,
                                          currency
                                        )}
                                      </td>
                                      <td className="line-total-cell">
                                        {formatInvoiceMoney(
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
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="direct-modal-footer">
          <button
            type="button"
            className="direct-modal-footer-close"
            onClick={onClose}
          >
            {isRTL ? "إغلاق" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
