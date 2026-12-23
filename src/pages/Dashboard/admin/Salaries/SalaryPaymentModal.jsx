import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  FiX,
  FiLoader,
  FiAlertTriangle,
  FiCreditCard,
  FiCheckCircle,
} from "react-icons/fi";
import { salaryService } from "../../../../services/salaryService";
import { formatCurrency, formatSalaryMonth } from "./salaryUtils";

export default function SalaryPaymentModal({
  salary,
  initialMode = "record_payment", // "record_payment" | "direct_pay"
  isOpen,
  onClose,
  onPaymentSuccess,
  token,
  language,
}) {
  const modalRef = useRef(null);
  const [mode, setMode] = useState(initialMode);
  const remainingAmount = Math.max(0, Number(salary?.remaining_amount ?? 0));

  // Form Fields initialized fresh
  const [amount, setAmount] = useState(String(remainingAmount || ""));
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");

  // UI States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const isRTL = language === "ar";

  // Escape key handler
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isSubmitting) onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, isSubmitting]);

  if (!isOpen || !salary) return null;

  const emp = salary.employee || {};
  const isDirectPay = mode === "direct_pay";

  // Form Validation
  const validate = () => {
    const errors = {};
    const numAmount = parseFloat(amount);

    if (isNaN(numAmount) || numAmount <= 0) {
      errors.amount =
        language === "ar"
          ? "يرجى إدخال مبلغ دفع صالح أكبر من الصفر."
          : "Please enter a valid amount greater than 0.";
    } else if (remainingAmount > 0 && numAmount > remainingAmount) {
      errors.amount =
        language === "ar"
          ? `لا يمكن أن يتجاوز مبلغ الدفع المبلغ المتبقي (${formatCurrency(remainingAmount, language)}).`
          : `Amount cannot exceed remaining balance (${formatCurrency(remainingAmount, language)}).`;
    }

    if (!paymentMethod) {
      errors.paymentMethod =
        language === "ar"
          ? "يرجى تحديد طريقة الدفع."
          : "Payment method is required.";
    }

    // Reference number is optional or checked for standard payments if provided
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    if (isSubmitting || !salary.id || !token) return;

    setIsSubmitting(true);
    setError("");

    try {
      let response;
      let successMsg;

      if (isDirectPay) {
        // API 7: Direct Pay (/pay) - STRICT SCHEMA: amount, payment_method, notes (NO reference_number!)
        const payload = {
          amount: parseFloat(amount),
          payment_method: paymentMethod,
          notes: notes.trim(),
        };

        response = await salaryService.directPay(salary.id, payload, token);
        successMsg =
          language === "ar"
            ? "تم تسجيل الدفع المباشر للمرتب بنجاح!"
            : "Direct salary payment processed successfully!";
      } else {
        // API 5: Record Payment (/payments) - SCHEMA: amount, payment_method, reference_number, notes
        const payload = {
          amount: parseFloat(amount),
          payment_method: paymentMethod,
          reference_number: referenceNumber.trim(),
          notes: notes.trim(),
        };

        response = await salaryService.recordPayment(salary.id, payload, token);
        successMsg =
          language === "ar"
            ? "تم تسجيل دفعة المرتب بنجاح!"
            : "Salary payment recorded successfully!";
      }

      if (response && response.success !== false) {
        if (onPaymentSuccess) {
          onPaymentSuccess(salary.id, response.data || response, successMsg);
        }
        onClose();
      } else {
        throw new Error(
          response?.message ||
            (language === "ar"
              ? "فشلت عملية الدفع."
              : "Payment processing failed.")
        );
      }
    } catch (err) {
      console.error("Error processing salary payment:", err);
      const msg =
        err.response?.data?.message ||
        (language === "ar"
          ? "فشلت عملية الدفع. يرجى مراجعة المدخلات والمحاولة ثانية."
          : "Payment failed. Please verify inputs and try again.");
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="admin-modal-overlay"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
      role="dialog"
      aria-modal="true"
      style={{ display: "flex", zIndex: 10500 }}
    >
      <div
        className="admin-modal-content salary-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Modal Header */}
        <div className="admin-modal-header">
          <div>
            <h3>
              {isDirectPay
                ? language === "ar"
                  ? "الدفع المباشر للمرتب"
                  : "Direct Salary Pay"
                : language === "ar"
                ? "تسجيل دفعة مرتب"
                : "Record Salary Payment"}
            </h3>
            <span
              style={{
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
                marginTop: "2px",
                display: "inline-block",
              }}
            >
              {emp.name || `Employee #${salary.employee_id}`} •{" "}
              {formatSalaryMonth(salary.salary_month, language)}
            </span>
          </div>
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Modal Body Form */}
        <form onSubmit={handleSubmit} className="salary-form-body">
          {/* Operation Type Tabs */}
          <div className="payment-mode-tabs">
            <button
              type="button"
              className={`payment-mode-tab ${!isDirectPay ? "is-active" : ""}`}
              onClick={() => {
                setMode("record_payment");
                setError("");
              }}
              disabled={isSubmitting}
            >
              <FiCreditCard style={{ marginInlineEnd: "6px" }} />
              {language === "ar" ? "تسجيل دفعة (مع رقم مرجعي)" : "Record Payment"}
            </button>

            <button
              type="button"
              className={`payment-mode-tab ${isDirectPay ? "is-active" : ""}`}
              onClick={() => {
                setMode("direct_pay");
                setError("");
              }}
              disabled={isSubmitting}
            >
              <FiCheckCircle style={{ marginInlineEnd: "6px" }} />
              {language === "ar" ? "دفع مباشر (فوري)" : "Direct Pay"}
            </button>
          </div>

          {/* Balance Overview Card */}
          <div
            className="details-section-card"
            style={{
              padding: "0.85rem 1rem",
              backgroundColor: "var(--background)",
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: "0.75rem",
              textAlign: "center",
            }}
          >
            <div>
              <span style={{ fontSize: "0.7rem", color: "var(--text-secondary)", display: "block" }}>
                {language === "ar" ? "صافي المرتب" : "Net Salary"}
              </span>
              <strong style={{ fontSize: "0.95rem", color: "var(--text-primary)" }}>
                {formatCurrency(salary.net_salary, language)}
              </strong>
            </div>

            <div>
              <span style={{ fontSize: "0.7rem", color: "var(--text-secondary)", display: "block" }}>
                {language === "ar" ? "المبلغ المدفوع" : "Already Paid"}
              </span>
              <strong style={{ fontSize: "0.95rem", color: "#059669" }}>
                {formatCurrency(salary.paid_amount || 0, language)}
              </strong>
            </div>

            <div>
              <span style={{ fontSize: "0.7rem", color: "var(--text-secondary)", display: "block" }}>
                {language === "ar" ? "المبلغ المتبقي" : "Remaining"}
              </span>
              <strong style={{ fontSize: "0.95rem", color: remainingAmount > 0 ? "#dc2626" : "#059669" }}>
                {formatCurrency(remainingAmount, language)}
              </strong>
            </div>
          </div>

          {/* Form Alert Error */}
          {error && (
            <div className="form-alert-container error">
              <FiAlertTriangle size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {/* Fields */}
          <div className="form-grid-two-columns">
            {/* 1. Payment Amount */}
            <div className="admin-form-group">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label className="admin-form-label" htmlFor="salary-pay-amount">
                  {language === "ar" ? "مبلغ الدفعة (ج.م)" : "Payment Amount (EGP)"}
                  <span className="req">*</span>
                </label>
                {remainingAmount > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmount(String(remainingAmount))}
                    style={{
                      background: "none",
                      border: "none",
                      color: "var(--brand-purple, #6558d3)",
                      fontSize: "0.75rem",
                      fontWeight: "700",
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    {language === "ar" ? "كامل المتبقي" : "Pay Full"}
                  </button>
                )}
              </div>
              <input
                id="salary-pay-amount"
                type="number"
                step="0.01"
                min="0.01"
                max={remainingAmount > 0 ? remainingAmount : undefined}
                className={`admin-form-input ${fieldErrors.amount ? "has-error" : ""}`}
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (fieldErrors.amount) {
                    setFieldErrors((prev) => ({ ...prev, amount: null }));
                  }
                }}
                disabled={isSubmitting}
                placeholder="0.00"
              />
              {fieldErrors.amount && (
                <span className="form-field-error">{fieldErrors.amount}</span>
              )}
            </div>

            {/* 2. Payment Method */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="salary-pay-method">
                {language === "ar" ? "طريقة الدفع" : "Payment Method"}
                <span className="req">*</span>
              </label>
              <select
                id="salary-pay-method"
                className={`admin-form-input ${fieldErrors.paymentMethod ? "has-error" : ""}`}
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                disabled={isSubmitting}
              >
                <option value="cash">{language === "ar" ? "نقداً (Cash)" : "Cash"}</option>
                <option value="bank_transfer">{language === "ar" ? "تحويل بنكي (Bank Transfer)" : "Bank Transfer"}</option>
                <option value="check">{language === "ar" ? "شيك (Check)" : "Check"}</option>
              </select>
              {fieldErrors.paymentMethod && (
                <span className="form-field-error">{fieldErrors.paymentMethod}</span>
              )}
            </div>
          </div>

          {/* 3. Reference Number (Only in Record Payment mode, NEVER in Direct Pay) */}
          {!isDirectPay && (
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="salary-pay-ref">
                {language === "ar" ? "الرقم المرجعي (Reference Number)" : "Reference Number"}
              </label>
              <input
                id="salary-pay-ref"
                type="text"
                className="admin-form-input"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                disabled={isSubmitting}
                placeholder={
                  language === "ar"
                    ? "مثال: TXN-20261028-001 أو رقم إيصال التحويل"
                    : "e.g. TXN-20261028-001 or receipt number"
                }
              />
            </div>
          )}

          {/* 4. Notes */}
          <div className="admin-form-group">
            <label className="admin-form-label" htmlFor="salary-pay-notes">
              {language === "ar" ? "ملاحظات الدفعة" : "Payment Notes"}
            </label>
            <textarea
              id="salary-pay-notes"
              rows={2}
              className="admin-form-input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isSubmitting}
              placeholder={
                isDirectPay
                  ? language === "ar"
                    ? "دفع مباشر للمرتب..."
                    : "Direct salary payment notes..."
                  : language === "ar"
                  ? "أدخل أي ملاحظات خاصة بعملية الدفع..."
                  : "Enter optional payment notes..."
              }
            />
          </div>

          {/* Actions Footer */}
          <div className="salary-form-footer">
            <button
              type="button"
              className="reset-filters-btn"
              onClick={onClose}
              disabled={isSubmitting}
            >
              {language === "ar" ? "إلغاء" : "Cancel"}
            </button>

            <button
              type="submit"
              className="add-salary-primary-btn"
              disabled={isSubmitting}
              style={{
                backgroundColor: isDirectPay ? "var(--brand-purple, #6558d3)" : "#059669",
                borderColor: isDirectPay ? "var(--brand-purple, #6558d3)" : "#059669",
              }}
            >
              {isSubmitting ? (
                <>
                  <FiLoader className="spin" size={16} />
                  <span>{language === "ar" ? "جاري المعالجة..." : "Processing..."}</span>
                </>
              ) : isDirectPay ? (
                <>
                  <FiCheckCircle size={16} />
                  <span>{language === "ar" ? "تأكيد الدفع المباشر" : "Confirm Direct Pay"}</span>
                </>
              ) : (
                <>
                  <FiCreditCard size={16} />
                  <span>{language === "ar" ? "تسجيل الدفعة" : "Record Payment"}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
