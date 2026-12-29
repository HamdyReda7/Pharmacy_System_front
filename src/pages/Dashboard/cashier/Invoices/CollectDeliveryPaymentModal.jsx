import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiDollarSign, FiX } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { cashierInvoiceService } from "../../../../services/cashierInvoiceService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import {
  buildRecordPaymentPayload,
  canCollectDeliveryInvoice,
  CASHIER_PAYMENT_METHODS,
  formatInvoiceMoney,
} from "./cashierInvoiceHelpers";
import { resolveInvoiceNetSales } from "../../admin/Dashboard/dashboardProfitHelpers";

export default function CollectDeliveryPaymentModal({
  invoice,
  isOpen,
  onClose,
  onSuccess,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);
  const submittingRef = useRef(false);

  const [paymentMethod, setPaymentMethod] = useState(
    CASHIER_PAYMENT_METHODS[0]?.value || "cash"
  );
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;

    const timer = setTimeout(() => {
      modalRef.current?.querySelector(".admin-modal-close-btn")?.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, submitting]);

  if (!isOpen || !invoice) return null;

  const currency = t("orders.currency");
  const collectible = canCollectDeliveryInvoice(invoice);
  const shippingFee = Number(
    invoice.shipping_fee ?? invoice.delivery_order?.shipping_fee ?? 0
  ) || 0;
  const productsTotal = resolveInvoiceNetSales(invoice);
  const paidAmount = Number(invoice.paid_amount) || 0;
  const amountDue = Math.max(0, productsTotal - paidAmount);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || submittingRef.current) return;

    if (!collectible) {
      setSubmitError(t("cashierInvoicesPage.cannotCollectError"));
      return;
    }

    setSubmitError("");
    setFieldErrors({});
    submittingRef.current = true;
    setSubmitting(true);

    try {
      const payload = buildRecordPaymentPayload({
        paymentMethod,
        referenceNumber,
        notes,
      });

      const res = await cashierInvoiceService.recordPayment(
        invoice.id,
        payload,
        token,
        language
      );

      const updatedInvoice = res?.data?.data || res?.data || res;
      onSuccess(updatedInvoice);
    } catch (err) {
      console.error("Error recording delivery invoice payment:", err);
      const apiErrors = err.response?.data?.errors;
      if (apiErrors && typeof apiErrors === "object") {
        const mapped = {};
        Object.entries(apiErrors).forEach(([key, msgs]) => {
          mapped[key] = Array.isArray(msgs) ? msgs[0] : String(msgs);
        });
        setFieldErrors(mapped);
      }
      setSubmitError(
        resolveLocalizedMessage(
          err.response?.data?.message || err.message,
          t("cashierInvoicesPage.collectError"),
          language
        )
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="admin-modal-overlay"
      onClick={() => !submitting && onClose()}
      role="dialog"
      aria-modal="true"
      style={{ zIndex: 1070 }}
    >
      <div
        className="cashier-form-modal-content is-compact"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        <div className="admin-modal-header">
          <div>
            <h3>{t("cashierInvoicesPage.collectModalTitle")}</h3>
            <span className="admin-modal-subtitle" dir="ltr">
              {invoice.invoice_number || `#${invoice.id}`}
            </span>
          </div>
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label={t("offlineInvoicesPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="admin-modal-body">
            {submitError && (
              <div className="cashier-form-banner-error" role="alert">
                {submitError}
              </div>
            )}

            {/* Read-only Invoice Summary (Full collection only) */}
            <div className="cashier-summary-box">
              <div className="cashier-summary-row">
                <span>{t("offlineInvoicesPage.customerName")}</span>
                <strong>
                  {invoice.customer_name ||
                    t("offlineInvoicesPage.walkInCustomer")}
                </strong>
              </div>
              <div className="cashier-summary-row">
                <span>{t("cashierDeliveryOrdersPage.productsTotalLabel")}</span>
                <strong>
                  {formatInvoiceMoney(productsTotal, currency)}
                </strong>
              </div>
              {shippingFee > 0 && (
                <div className="cashier-summary-row">
                  <span>{t("cashierInvoicesPage.shippingExcludedLabel")}</span>
                  <strong>
                    {formatInvoiceMoney(shippingFee, currency)}
                  </strong>
                </div>
              )}
              <div className="cashier-summary-row">
                <span>{t("offlineInvoicesPage.paidAmount")}</span>
                <strong>
                  {formatInvoiceMoney(paidAmount, currency)}
                </strong>
              </div>
              <div className="cashier-summary-row total-row">
                <span>{t("cashierInvoicesPage.fullCollectionAmount")}</span>
                <strong>{formatInvoiceMoney(amountDue, currency)}</strong>
              </div>
              <p className="cashier-summary-note">
                {t("cashierInvoicesPage.productsOnlyCollectionNote")}
              </p>
            </div>

            <div className="admin-form-group">
              <label
                className="admin-form-label"
                htmlFor="cashier-payment-method"
              >
                {t("cashierInvoicesPage.paymentMethodLabel")}{" "}
                <span className="req">*</span>
              </label>
              <select
                id="cashier-payment-method"
                className={`admin-form-input ${
                  fieldErrors.payment_method ? "has-error" : ""
                }`}
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                disabled={submitting}
              >
                {CASHIER_PAYMENT_METHODS.map((method) => (
                  <option key={method.value} value={method.value}>
                    {t(method.labelKey)}
                  </option>
                ))}
              </select>
              {fieldErrors.payment_method && (
                <span className="form-field-error">
                  {fieldErrors.payment_method}
                </span>
              )}
            </div>

            <div className="admin-form-group">
              <label
                className="admin-form-label"
                htmlFor="cashier-payment-reference"
              >
                {t("cashierInvoicesPage.referenceNumberLabel")}
              </label>
              <input
                id="cashier-payment-reference"
                type="text"
                dir="ltr"
                className={`admin-form-input ${
                  fieldErrors.reference_number ? "has-error" : ""
                }`}
                placeholder={t("cashierInvoicesPage.referenceNumberPlaceholder")}
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                disabled={submitting}
              />
              {fieldErrors.reference_number && (
                <span className="form-field-error">
                  {fieldErrors.reference_number}
                </span>
              )}
            </div>

            <div className="admin-form-group">
              <label
                className="admin-form-label"
                htmlFor="cashier-payment-notes"
              >
                {t("offlineInvoicesPage.notes")}
              </label>
              <textarea
                id="cashier-payment-notes"
                className={`admin-form-input ${
                  fieldErrors.notes ? "has-error" : ""
                }`}
                placeholder={t("cashierInvoicesPage.collectNotesPlaceholder")}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={submitting}
              />
              {fieldErrors.notes && (
                <span className="form-field-error">{fieldErrors.notes}</span>
              )}
            </div>
          </div>

          <div className="admin-modal-footer">
            <button
              type="button"
              className="form-cancel-btn"
              onClick={onClose}
              disabled={submitting}
            >
              {t("cashierInvoicesPage.cancel")}
            </button>
            <button
              type="submit"
              className="form-submit-btn"
              disabled={submitting || !collectible}
            >
              <FiDollarSign size={15} />
              <span>
                {submitting
                  ? t("cashierInvoicesPage.collectingPayment")
                  : t("cashierInvoicesPage.confirmCollectPayment")}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
