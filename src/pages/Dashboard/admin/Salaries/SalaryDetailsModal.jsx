import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  FiX,
  FiAlertTriangle,
  FiCreditCard,
  FiCheckCircle,
  FiDollarSign,
  FiFileText,
} from "react-icons/fi";
import { salaryService } from "../../../../services/salaryService";
import {
  formatCurrency,
  formatDateTime,
  formatSalaryMonth,
  getSalaryStatusBadge,
  getPaymentMethodLabel,
} from "./salaryUtils";

export default function SalaryDetailsModal({
  salary,
  isOpen,
  onClose,
  onOpenRecordPayment,
  onOpenDirectPay,
  token,
  language,
}) {
  const modalRef = useRef(null);
  const [details, setDetails] = useState(null);
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isRTL = language === "ar";

  const loadDetails = useCallback(async () => {
    if (!salary?.id || !token) return;
    setLoading(true);
    setError("");

    try {
      // Call API 2 (Details) and API 6 (Payments & Summary) in parallel
      const [detailsRes, paymentsRes] = await Promise.allSettled([
        salaryService.getSalaryById(salary.id, token),
        salaryService.getSalaryPayments(salary.id, token),
      ]);

      if (detailsRes.status === "fulfilled" && detailsRes.value?.data) {
        const record = detailsRes.value.data?.data || detailsRes.value.data;
        setDetails(record);
        if (Array.isArray(record.payments)) {
          setPayments(record.payments);
        }
      } else {
        throw new Error(
          language === "ar"
            ? "فشل تحميل تفاصيل سجل المرتب."
            : "Failed to load salary record details."
        );
      }

      if (paymentsRes.status === "fulfilled" && paymentsRes.value) {
        const pData = paymentsRes.value.data?.data || paymentsRes.value.data;
        if (Array.isArray(pData)) {
          setPayments(pData);
        }
        if (paymentsRes.value.summary) {
          setSummary(paymentsRes.value.summary);
        }
      }
    } catch (err) {
      console.error("Error loading salary details:", err);
      setError(
        err.message ||
        (language === "ar"
          ? "فشل تحميل تفاصيل سجل المرتب. يرجى المحاولة مرة أخرى."
          : "Failed to load salary details. Please try again.")
      );
    } finally {
      setLoading(false);
    }
  }, [salary, token, language]);

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore && isOpen) {
        loadDetails();
      }
    });
    return () => {
      ignore = true;
    };
  }, [isOpen, loadDetails]);

  // Focus trap & Escape handler
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentRecord = details || salary;
  const emp = currentRecord?.employee || {};
  const statusInfo = getSalaryStatusBadge(
    summary?.status || currentRecord?.status,
    language
  );

  const remaining = Number(
    summary?.remaining_amount ?? currentRecord?.remaining_amount ?? 0
  );
  const paid = Number(
    summary?.paid_amount ?? currentRecord?.paid_amount ?? 0
  );
  const net = Number(
    summary?.net_salary ?? currentRecord?.net_salary ?? 0
  );
  const isFullyPaid = remaining <= 0 || (summary?.status || currentRecord?.status) === "paid";

  const initials = emp.name
    ? emp.name
      .split(" ")
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
    : "EM";

  return createPortal(
    <div
      className="admin-modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      style={{ display: "flex", zIndex: 10500 }}
    >
      <div
        className="admin-modal-content salary-modal-content large salary-details-modal"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Modal Header */}
        <div className="admin-modal-header">
          <div style={{ textAlign: isRTL ? "right" : "left" }}>
            <h3>
              {language === "ar" ? "تفاصيل سجل المرتب" : "Salary Record Details"}
            </h3>
            <span
              style={{
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
                marginTop: "2px",
                display: "inline-block",
              }}
            >
              {formatSalaryMonth(currentRecord?.salary_month, language)} •{" "}
              {emp.name || `Employee #${currentRecord?.employee_id}`}
            </span>
          </div>
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="salary-form-body">
          {loading ? (
            <div className="admin-details-loading">
              <div className="admin-details-spinner" />
              <p>
                {language === "ar" ? "جاري تحميل تفاصيل المرتب..." : "Loading salary details..."}
              </p>
            </div>
          ) : error ? (
            <div style={{ textAlign: "center", padding: "2rem" }}>
              <FiAlertTriangle size={40} style={{ color: "var(--danger)", marginBottom: "0.5rem" }} />
              <p style={{ color: "var(--danger)", fontWeight: "600" }}>{error}</p>
              <button
                type="button"
                className="reset-filters-btn"
                onClick={loadDetails}
                style={{ margin: "1rem auto 0 auto" }}
              >
                {language === "ar" ? "إعادة المحاولة" : "Retry"}
              </button>
            </div>
          ) : (
            <>
              {/* Employee Summary Card */}
              <div
                className="details-section-card"
                style={{
                  padding: "0.85rem 1.25rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  backgroundColor: "var(--background)",
                  gap: "1rem",
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", flex: 1, minWidth: 0 }}>
                  {emp.image ? (
                    <img
                      src={emp.image}
                      alt={emp.name}
                      className="user-avatar"
                      style={{ width: "46px", height: "46px", flexShrink: 0 }}
                    />
                  ) : (
                    <div
                      className="user-avatar-placeholder"
                      style={{ width: "46px", height: "46px", fontSize: "1.05rem", flexShrink: 0 }}
                    >
                      {initials}
                    </div>
                  )}
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "2px",
                      flex: 1,
                      minWidth: 0,
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    <h6
                      style={{
                        margin: 0,
                        fontWeight: "800",
                        fontSize: "15px",
                        color: "var(--text-primary)",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {emp.name || `Employee #${currentRecord?.employee_id}`}
                    </h6>
                    <span
                      style={{
                        fontSize: "0.8rem",
                        color: "var(--text-secondary)",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {emp.employee_number ? `${emp.employee_number} • ` : ""}
                      {emp.job_title || emp.role || "Employee"}
                      {emp.phone ? ` • ${emp.phone}` : ""}
                    </span>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexShrink: 0 }}>
                  <span className={statusInfo.className}>{statusInfo.label}</span>
                </div>
              </div>

              {/* Financial Breakdown Card */}
              <div className="details-section-card">
                <h6
                  className="details-section-title"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    fontSize: "15px",

                    gap: "8px",
                    textAlign: isRTL ? "right" : "left",
                    justifyContent: "flex-start",
                  }}
                >
                  <FiDollarSign />
                  {language === "ar" ? "تفاصيل المستحقات المالية" : "Financial Breakdown"}
                </h6>

                <div className="salary-financial-summary-grid">
                  <div className="salary-summary-chip">
                    <span className="chip-label">
                      {language === "ar" ? "الراتب الأساسي" : "Base Salary"}
                    </span>
                    <span className="chip-val">
                      {formatCurrency(currentRecord?.base_salary, language)}
                    </span>
                  </div>

                  <div className="salary-summary-chip">
                    <span className="chip-label" style={{ color: "#059669" }}>
                      {language === "ar" ? "المكافآت (+)" : "Bonuses (+)"}
                    </span>
                    <span className="chip-val" style={{ color: "#059669" }}>
                      +{formatCurrency(currentRecord?.bonuses || 0, language)}
                    </span>
                  </div>

                  <div className="salary-summary-chip">
                    <span className="chip-label" style={{ color: "#dc2626" }}>
                      {language === "ar" ? "الخصومات (-)" : "Deductions (-)"}
                    </span>
                    <span className="chip-val" style={{ color: "#dc2626" }}>
                      -{formatCurrency(currentRecord?.deductions || 0, language)}
                    </span>
                  </div>

                  <div className="salary-summary-chip" style={{ borderInlineStart: "3px solid var(--brand-purple, #6558d3)" }}>
                    <span className="chip-label" style={{ color: "var(--brand-purple, #6558d3)", fontWeight: "700" }}>
                      {language === "ar" ? "صافي المرتب" : "Net Salary"}
                    </span>
                    <span className="chip-val" style={{ color: "var(--brand-purple, #6558d3)" }}>
                      {formatCurrency(net, language)}
                    </span>
                  </div>

                  <div className="salary-summary-chip">
                    <span className="chip-label" style={{ color: "#059669" }}>
                      {language === "ar" ? "المبلغ المدفوع" : "Paid Amount"}
                    </span>
                    <span className="chip-val" style={{ color: "#059669" }}>
                      {formatCurrency(paid, language)}
                    </span>
                  </div>

                  <div className="salary-summary-chip">
                    <span className="chip-label" style={{ color: remaining > 0 ? "#dc2626" : "var(--text-secondary)" }}>
                      {language === "ar" ? "المبلغ المتبقي" : "Remaining"}
                    </span>
                    <span className="chip-val" style={{ color: remaining > 0 ? "#dc2626" : "inherit" }}>
                      {formatCurrency(remaining, language)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Record Metadata & Notes */}
              <div className="details-section-card">
                <h6
                  className="details-section-title"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    fontSize: "15px",

                    gap: "8px",
                    textAlign: isRTL ? "right" : "left",
                    justifyContent: "flex-start",
                  }}
                >
                  <FiFileText />
                  {language === "ar" ? "الملاحظات ومعلومات السجل" : "Notes & Record Info"}
                </h6>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: "1rem",
                    fontSize: "0.85rem",
                    marginBottom: currentRecord?.notes ? "1rem" : 0,
                    textAlign: isRTL ? "right" : "left",
                  }}
                >
                  <div style={{ textAlign: isRTL ? "right" : "left" }}>
                    <span style={{ display: "block", color: "var(--text-secondary)", fontSize: "0.75rem" }}>
                      {language === "ar" ? "أنشئ بواسطة" : "Created By"}
                    </span>
                    <span style={{ fontWeight: "600", color: "var(--text-primary)" }}>
                      {currentRecord?.creator?.name || currentRecord?.created_by || "System"}
                    </span>
                  </div>

                  <div style={{ textAlign: isRTL ? "right" : "left" }}>
                    <span style={{ display: "block", color: "var(--text-secondary)", fontSize: "0.75rem" }}>
                      {language === "ar" ? "تاريخ الإنشاء" : "Created Date"}
                    </span>
                    <span style={{ fontWeight: "600", color: "var(--text-primary)" }}>
                      {formatDateTime(currentRecord?.created_at, language)}
                    </span>
                  </div>

                  <div style={{ textAlign: isRTL ? "right" : "left" }}>
                    <span style={{ display: "block", color: "var(--text-secondary)", fontSize: "0.75rem" }}>
                      {language === "ar" ? "شهر المرتب" : "Salary Month"}
                    </span>
                    <span style={{ fontWeight: "600", color: "var(--text-primary)" }}>
                      {formatSalaryMonth(currentRecord?.salary_month, language)}
                    </span>
                  </div>
                </div>

                {currentRecord?.notes && (
                  <div
                    style={{
                      borderTop: "1px solid var(--border-light)",
                      paddingTop: "0.75rem",
                      fontSize: "0.85rem",
                      textAlign: isRTL ? "right" : "left",
                      direction: isRTL ? "rtl" : "ltr",
                    }}
                  >
                    <span
                      style={{
                        display: "block",
                        color: "var(--text-secondary)",
                        fontSize: "0.75rem",
                        marginBottom: "4px",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {language === "ar" ? "ملاحظات السجل:" : "Record Notes:"}
                    </span>
                    <p
                      style={{
                        margin: 0,
                        color: "var(--text-primary)",
                        whiteSpace: "pre-wrap",
                        textAlign: isRTL ? "right" : "left",
                        lineHeight: 1.5,
                      }}
                    >
                      {currentRecord.notes}
                    </p>
                  </div>
                )}
              </div>

              {/* Payments History List */}
              <div className="details-section-card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px solid var(--border-light)",
                    paddingBottom: "0.5rem",
                    marginBottom: "1rem",
                    flexWrap: "wrap",
                    gap: "0.5rem",
                  }}
                >
                  <h6 style={{
                    margin: 0, display: "flex", alignItems: "center", fontSize: "15px",
                    gap: "8px", fontWeight: "700", color: "var(--text-primary)"
                  }}>
                    <FiCreditCard style={{ color: "var(--brand-purple, #6558d3)" }} />
                    {language === "ar" ? "سجل دفعات المرتب" : "Payment History"}
                    <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", fontWeight: "normal" }}>
                      ({payments.length})
                    </span>
                  </h6>

                  {!isFullyPaid && (
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          if (onOpenRecordPayment) onOpenRecordPayment(currentRecord);
                        }}
                        style={{
                          background: "rgba(16, 185, 129, 0.1)",
                          color: "#059669",
                          border: "1px solid rgba(16, 185, 129, 0.2)",
                          borderRadius: "var(--radius-sm)",
                          padding: "0.35rem 0.75rem",
                          fontSize: "0.8rem",
                          fontWeight: "700",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <FiCreditCard size={13} />
                        <span>{language === "ar" ? "تسجيل دفعة" : "Record Payment"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          if (onOpenDirectPay) onOpenDirectPay(currentRecord);
                        }}
                        style={{
                          background: "rgba(101, 88, 211, 0.1)",
                          color: "var(--brand-purple, #6558d3)",
                          border: "1px solid rgba(101, 88, 211, 0.2)",
                          borderRadius: "var(--radius-sm)",
                          padding: "0.35rem 0.75rem",
                          fontSize: "0.8rem",
                          fontWeight: "700",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <FiCheckCircle size={13} />
                        <span>{language === "ar" ? "دفع مباشر" : "Direct Pay"}</span>
                      </button>
                    </div>
                  )}
                </div>

                {payments.length === 0 ? (
                  <p style={{ textAlign: "center", color: "var(--text-secondary)", padding: "1.5rem", fontSize: "0.85rem", margin: 0 }}>
                    {language === "ar" ? "لم يتم تسجيل أي دفعات لهذا المرتب بعد." : "No payments recorded for this salary yet."}
                  </p>
                ) : (
                  <>
                    {/* Desktop Table View */}
                    <div className="salary-payments-table-container">
                      <table className="salary-payments-table">
                        <thead>
                          <tr>
                            <th>#</th>
                            <th>{language === "ar" ? "المبلغ" : "Amount"}</th>
                            <th>{language === "ar" ? "طريقة الدفع" : "Method"}</th>
                            <th>{language === "ar" ? "الرقم المرجعي" : "Ref No."}</th>
                            <th>{language === "ar" ? "تاريخ الدفع" : "Paid At"}</th>
                            <th>{language === "ar" ? "سجل بواسطة" : "Recorded By"}</th>
                            <th>{language === "ar" ? "ملاحظات" : "Notes"}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {payments.map((pmt, idx) => (
                            <tr key={pmt.id || idx}>
                              <td>{idx + 1}</td>
                              <td>
                                <strong style={{ color: "#059669" }}>
                                  {formatCurrency(pmt.amount, language)}
                                </strong>
                              </td>
                              <td>
                                <span style={{ textTransform: "capitalize" }}>
                                  {getPaymentMethodLabel(pmt.payment_method, language)}
                                </span>
                              </td>
                              <td>
                                <code style={{ fontSize: "0.75rem", color: "var(--text-primary)" }}>
                                  {pmt.reference_number || "—"}
                                </code>
                              </td>
                              <td>{formatDateTime(pmt.paid_at || pmt.created_at, language)}</td>
                              <td>{pmt.payer?.name || pmt.paid_by || "—"}</td>
                              <td>{pmt.notes || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Cards View */}
                    <div className="salary-payments-mobile-list">
                      {payments.map((pmt, idx) => (
                        <div key={pmt.id || idx} className="salary-payment-mobile-item">
                          <div className="payment-mobile-header">
                            <div className="payment-mobile-amount-col">
                              <span className="payment-idx-badge">#{idx + 1}</span>
                              <strong className="payment-amount-val">
                                {formatCurrency(pmt.amount, language)}
                              </strong>
                            </div>
                            <span className="payment-method-chip">
                              {getPaymentMethodLabel(pmt.payment_method, language)}
                            </span>
                          </div>

                          <div className="payment-mobile-details">
                            <div className="payment-detail-row">
                              <span className="detail-label">{language === "ar" ? "تاريخ الدفع:" : "Paid At:"}</span>
                              <span className="detail-val">{formatDateTime(pmt.paid_at || pmt.created_at, language)}</span>
                            </div>

                            {pmt.reference_number && (
                              <div className="payment-detail-row">
                                <span className="detail-label">{language === "ar" ? "الرقم المرجعي:" : "Ref No:"}</span>
                                <span className="detail-val"><code>{pmt.reference_number}</code></span>
                              </div>
                            )}

                            <div className="payment-detail-row">
                              <span className="detail-label">{language === "ar" ? "سجل بواسطة:" : "Recorded By:"}</span>
                              <span className="detail-val">{pmt.payer?.name || pmt.paid_by || "—"}</span>
                            </div>

                            {pmt.notes && (
                              <div className="payment-detail-row notes-row">
                                <span className="detail-label">{language === "ar" ? "ملاحظات:" : "Notes:"}</span>
                                <span className="detail-val notes-text">{pmt.notes}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="salary-form-footer" style={{ padding: "1rem 1.5rem", margin: 0 }}>
          <button
            type="button"
            className="reset-filters-btn"
            onClick={onClose}
            style={{ minWidth: "100px" }}
          >
            {language === "ar" ? "إغلاق" : "Close"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
