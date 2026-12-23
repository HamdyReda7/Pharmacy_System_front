import { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { FiX, FiLoader, FiAlertTriangle, FiCheck } from "react-icons/fi";
import { salaryService } from "../../../../services/salaryService";
import { formatCurrency, formatSalaryMonth } from "./salaryUtils";

export default function SalaryEditModal({
  salary,
  isOpen,
  onClose,
  onSalaryUpdated,
  token,
  language,
}) {
  const modalRef = useRef(null);

  // Form Fields - Only editable fields per API specs: bonuses, deductions, notes
  const [bonuses, setBonuses] = useState(String(salary?.bonuses ?? "0"));
  const [deductions, setDeductions] = useState(String(salary?.deductions ?? "0"));
  const [notes, setNotes] = useState(salary?.notes || "");

  // UI States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const isRTL = language === "ar";

  // Base salary is read-only
  const baseSalary = Number(salary?.base_salary || 0);

  // Dynamic preview of expected net salary: base_salary + bonuses - deductions
  const netSalaryPreview = useMemo(() => {
    const bonus = parseFloat(bonuses) || 0;
    const ded = parseFloat(deductions) || 0;
    return Math.max(0, baseSalary + bonus - ded);
  }, [baseSalary, bonuses, deductions]);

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
  const initials = emp.name
    ? emp.name
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "EM";

  const validate = () => {
    const errors = {};
    if (bonuses !== "" && (isNaN(Number(bonuses)) || Number(bonuses) < 0)) {
      errors.bonuses =
        language === "ar" ? "قيمة المكافآت غير صالحة." : "Invalid bonuses amount.";
    }

    if (deductions !== "" && (isNaN(Number(deductions)) || Number(deductions) < 0)) {
      errors.deductions =
        language === "ar" ? "قيمة الخصومات غير صالحة." : "Invalid deductions amount.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    if (isSubmitting || !salary.id || !token) return;

    setIsSubmitting(true);
    setError("");

    // STRICT API SCHEMA: Only bonuses, deductions, notes
    // DO NOT send employee_id, salary_month, or base_salary!
    const payload = {
      bonuses: Number(bonuses || 0),
      deductions: Number(deductions || 0),
      notes: notes.trim(),
    };

    try {
      const response = await salaryService.updateSalary(salary.id, payload, token);
      if (response && response.success !== false) {
        const successMsg =
          language === "ar"
            ? "تم تحديث سجل المرتب بنجاح!"
            : "Salary record updated successfully!";

        const updatedData = response.data || response;
        if (onSalaryUpdated) {
          onSalaryUpdated(salary.id, updatedData, successMsg);
        }
        onClose();
      } else {
        throw new Error(
          response?.message ||
            (language === "ar"
              ? "فشل تحديث سجل المرتب."
              : "Failed to update salary record.")
        );
      }
    } catch (err) {
      console.error("Error updating salary record:", err);
      const msg =
        err.response?.data?.message ||
        (language === "ar"
          ? "فشل تحديث سجل المرتب. يرجى مراجعة المدخلات والمحاولة ثانية."
          : "Failed to update salary record. Please check inputs and try again.");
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
              {language === "ar" ? "تعديل سجل المرتب" : "Edit Salary Record"}
            </h3>
            <span
              style={{
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
                marginTop: "2px",
                display: "inline-block",
              }}
            >
              #{salary.id} • {formatSalaryMonth(salary.salary_month, language)}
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
          {/* Read-Only Employee & Record Overview Card */}
          <div
            className="details-section-card"
            style={{
              padding: "0.85rem 1rem",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              backgroundColor: "var(--background)",
              width: "100%",
            }}
          >
            {emp.image ? (
              <img
                src={emp.image}
                alt={emp.name}
                className="user-avatar"
                style={{ width: "42px", height: "42px", flexShrink: 0 }}
              />
            ) : (
              <div
                className="user-avatar-placeholder"
                style={{ width: "42px", height: "42px", fontSize: "0.95rem", flexShrink: 0 }}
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
              <span
                style={{
                  fontWeight: "700",
                  color: "var(--text-primary)",
                  textAlign: isRTL ? "right" : "left",
                }}
              >
                {emp.name || `Employee #${salary.employee_id}`}
              </span>
              <span
                style={{
                  fontSize: "0.75rem",
                  color: "var(--text-secondary)",
                  textAlign: isRTL ? "right" : "left",
                }}
              >
                {language === "ar" ? "الشهر:" : "Month:"}{" "}
                <strong>{formatSalaryMonth(salary.salary_month, language)}</strong>
                {" • "}
                {language === "ar" ? "الراتب الأساسي الثابت:" : "Base Salary:"}{" "}
                <strong>{formatCurrency(baseSalary, language)}</strong>
              </span>
            </div>
          </div>

          {/* Form Alert Error */}
          {error && (
            <div className="form-alert-container error">
              <FiAlertTriangle size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {/* Editable Fields Grid */}
          <div className="form-grid-two-columns">
            {/* 1. Bonuses */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="salary-edit-bonuses">
                {language === "ar" ? "المكافآت (ج.م)" : "Bonuses (EGP)"}
              </label>
              <input
                id="salary-edit-bonuses"
                type="number"
                step="0.01"
                min="0"
                className={`admin-form-input ${fieldErrors.bonuses ? "has-error" : ""}`}
                value={bonuses}
                onChange={(e) => {
                  setBonuses(e.target.value);
                  if (fieldErrors.bonuses) {
                    setFieldErrors((prev) => ({ ...prev, bonuses: null }));
                  }
                }}
                disabled={isSubmitting}
                placeholder="0.00"
              />
              {fieldErrors.bonuses && (
                <span className="form-field-error">{fieldErrors.bonuses}</span>
              )}
            </div>

            {/* 2. Deductions */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="salary-edit-deductions">
                {language === "ar" ? "الخصومات (ج.م)" : "Deductions (EGP)"}
              </label>
              <input
                id="salary-edit-deductions"
                type="number"
                step="0.01"
                min="0"
                className={`admin-form-input ${fieldErrors.deductions ? "has-error" : ""}`}
                value={deductions}
                onChange={(e) => {
                  setDeductions(e.target.value);
                  if (fieldErrors.deductions) {
                    setFieldErrors((prev) => ({ ...prev, deductions: null }));
                  }
                }}
                disabled={isSubmitting}
                placeholder="0.00"
              />
              {fieldErrors.deductions && (
                <span className="form-field-error">{fieldErrors.deductions}</span>
              )}
            </div>
          </div>

          {/* Net Salary Live Preview Banner */}
          <div className="net-salary-preview-banner">
            <div>
              <span className="label">
                {language === "ar" ? "صافي المرتب بعد التعديل:" : "Updated Net Salary:"}
              </span>
              <div className="formula">
                {formatCurrency(baseSalary, language)} +{" "}
                {formatCurrency(bonuses || 0, language)} -{" "}
                {formatCurrency(deductions || 0, language)}
              </div>
            </div>
            <div className="amount">{formatCurrency(netSalaryPreview, language)}</div>
          </div>

          {/* 3. Notes */}
          <div className="admin-form-group">
            <label className="admin-form-label" htmlFor="salary-edit-notes">
              {language === "ar" ? "ملاحظات التعديل" : "Notes"}
            </label>
            <textarea
              id="salary-edit-notes"
              rows={3}
              className="admin-form-input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isSubmitting}
              placeholder={
                language === "ar"
                  ? "أدخل سبب التعديل أو أي ملاحظات إضافية..."
                  : "Enter reasons for updates or extra notes..."
              }
            />
          </div>

          {/* Form Actions Footer */}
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
            >
              {isSubmitting ? (
                <>
                  <FiLoader className="spin" size={16} />
                  <span>{language === "ar" ? "جاري الحفظ..." : "Saving..."}</span>
                </>
              ) : (
                <>
                  <FiCheck size={16} />
                  <span>{language === "ar" ? "حفظ التعديلات" : "Save Changes"}</span>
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

