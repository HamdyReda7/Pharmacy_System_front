import { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { FiX, FiLoader, FiAlertTriangle, FiPlus } from "react-icons/fi";
import { salaryService } from "../../../../services/salaryService";
import { employeeService } from "../../../../services/employeeService";
import { formatCurrency } from "./salaryUtils";

export default function SalaryCreateModal({
  isOpen,
  onClose,
  onSalaryCreated,
  token,
  language,
}) {
  const modalRef = useRef(null);

  // Form Fields
  const [employeeId, setEmployeeId] = useState("");
  const [salaryMonth, setSalaryMonth] = useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
  });
  const [baseSalary, setBaseSalary] = useState("");
  const [bonuses, setBonuses] = useState("0");
  const [deductions, setDeductions] = useState("0");
  const [notes, setNotes] = useState("");

  // Employees List for dropdown
  const [employeesList, setEmployeesList] = useState([]);

  // UI States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const isRTL = language === "ar";

  // Calculate live net salary: base_salary + bonuses - deductions
  const netSalaryPreview = useMemo(() => {
    const base = parseFloat(baseSalary) || 0;
    const bonus = parseFloat(bonuses) || 0;
    const ded = parseFloat(deductions) || 0;
    return Math.max(0, base + bonus - ded);
  }, [baseSalary, bonuses, deductions]);

  // Load existing employees for selection
  useEffect(() => {
    if (!isOpen || !token) return;

    let ignore = false;
    const fetchEmployees = async () => {
      try {
        const res = await employeeService.getEmployees(1, token);
        if (!ignore && res?.data) {
          setEmployeesList(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.warn("Could not load employees list for dropdown:", err);
      }
    };

    fetchEmployees();
    return () => {
      ignore = true;
    };
  }, [isOpen, token]);

  // Escape key handler
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isSubmitting) onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, isSubmitting]);

  if (!isOpen) return null;

  // Handle employee selection from dropdown
  const handleEmployeeChange = (e) => {
    const val = e.target.value;
    setEmployeeId(val);
    if (fieldErrors.employeeId) {
      setFieldErrors((prev) => ({ ...prev, employeeId: null }));
    }

    // Auto-populate base_salary if available on selected employee
    if (val) {
      const found = employeesList.find((emp) => String(emp.id) === String(val));
      if (found && found.base_salary && !baseSalary) {
        setBaseSalary(String(found.base_salary));
      }
    }
  };

  // Form Validation
  const validate = () => {
    const errors = {};
    if (!employeeId || !String(employeeId).trim()) {
      errors.employeeId =
        language === "ar"
          ? "يرجى تحديد أو إدخال معرّف الموظف."
          : "Employee ID is required.";
    }

    if (!salaryMonth || !/^\d{4}-\d{2}$/.test(salaryMonth)) {
      errors.salaryMonth =
        language === "ar"
          ? "يرجى إدخال شهر المرتب بصيغة YYYY-MM."
          : "Salary month (YYYY-MM) is required.";
    }

    if (baseSalary === "" || isNaN(Number(baseSalary)) || Number(baseSalary) < 0) {
      errors.baseSalary =
        language === "ar"
          ? "الراتب الأساسي مطلوب ويجب أن يكون رقماً صحيحاً."
          : "Valid base salary is required.";
    }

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
    if (isSubmitting || !token) return;

    setIsSubmitting(true);
    setError("");

    // Exact API request payload - DO NOT send net_salary or extra fields
    const payload = {
      employee_id: Number(employeeId),
      salary_month: salaryMonth.trim(),
      base_salary: Number(baseSalary),
      bonuses: Number(bonuses || 0),
      deductions: Number(deductions || 0),
      notes: notes.trim(),
    };

    try {
      const response = await salaryService.createSalary(payload, token);
      if (response && response.success !== false) {
        const successMsg =
          language === "ar"
            ? "تم إنشاء سجل المرتب بنجاح!"
            : "Salary record created successfully!";

        if (onSalaryCreated) {
          onSalaryCreated(response.data || response, successMsg);
        }
        onClose();
      } else {
        throw new Error(
          response?.message ||
            (language === "ar"
              ? "فشل إنشاء سجل المرتب."
              : "Failed to create salary record.")
        );
      }
    } catch (err) {
      console.error("Error creating salary record:", err);
      const msg =
        err.response?.data?.message ||
        (language === "ar"
          ? "فشل إنشاء سجل المرتب. يرجى التحقق من صحة المدخلات والمحاولة ثانية."
          : "Failed to create salary record. Please check inputs and try again.");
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
              {language === "ar" ? "إنشاء سجل مرتب جديد" : "Create Salary Record"}
            </h3>
            <span
              style={{
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
                marginTop: "2px",
                display: "inline-block",
              }}
            >
              {language === "ar"
                ? "إضافة استحقاق مرتب جديد لأحد موظفي الصيدلية"
                : "Add a new salary record for an employee"}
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
          {/* Error Message */}
          {error && (
            <div className="form-alert-container error">
              <FiAlertTriangle size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {/* Form Fields Grid */}
          <div className="form-grid-two-columns">
            {/* 1. Employee Selection */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="salary-employee-select">
                {language === "ar" ? "الموظف" : "Employee"}
                <span className="req">*</span>
              </label>

              {employeesList.length > 0 ? (
                <select
                  id="salary-employee-select"
                  className={`admin-form-input ${fieldErrors.employeeId ? "has-error" : ""}`}
                  value={employeeId}
                  onChange={handleEmployeeChange}
                  disabled={isSubmitting}
                >
                  <option value="">
                    {language === "ar" ? "-- اختر الموظف --" : "-- Select Employee --"}
                  </option>
                  {employeesList.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.employee_number || `#${emp.id}`})
                      {emp.job_title ? ` - ${emp.job_title}` : ""}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="salary-employee-select"
                  type="number"
                  className={`admin-form-input ${fieldErrors.employeeId ? "has-error" : ""}`}
                  value={employeeId}
                  onChange={(e) => {
                    setEmployeeId(e.target.value);
                    if (fieldErrors.employeeId) {
                      setFieldErrors((prev) => ({ ...prev, employeeId: null }));
                    }
                  }}
                  disabled={isSubmitting}
                  placeholder={
                    language === "ar"
                      ? "أدخل معرّف الموظف (ID)"
                      : "Enter Employee ID"
                  }
                />
              )}

              {fieldErrors.employeeId && (
                <span className="form-field-error">{fieldErrors.employeeId}</span>
              )}
            </div>

            {/* 2. Salary Month */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="salary-month-input">
                {language === "ar" ? "شهر المرتب" : "Salary Month"}
                <span className="req">*</span>
              </label>
              <input
                id="salary-month-input"
                type="month"
                className={`admin-form-input ${fieldErrors.salaryMonth ? "has-error" : ""}`}
                value={salaryMonth}
                onChange={(e) => {
                  setSalaryMonth(e.target.value);
                  if (fieldErrors.salaryMonth) {
                    setFieldErrors((prev) => ({ ...prev, salaryMonth: null }));
                  }
                }}
                disabled={isSubmitting}
              />
              {fieldErrors.salaryMonth && (
                <span className="form-field-error">{fieldErrors.salaryMonth}</span>
              )}
            </div>

            {/* 3. Base Salary */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="salary-base-input">
                {language === "ar" ? "الراتب الأساسي (ج.م)" : "Base Salary (EGP)"}
                <span className="req">*</span>
              </label>
              <input
                id="salary-base-input"
                type="number"
                step="0.01"
                min="0"
                className={`admin-form-input ${fieldErrors.baseSalary ? "has-error" : ""}`}
                value={baseSalary}
                onChange={(e) => {
                  setBaseSalary(e.target.value);
                  if (fieldErrors.baseSalary) {
                    setFieldErrors((prev) => ({ ...prev, baseSalary: null }));
                  }
                }}
                disabled={isSubmitting}
                placeholder="0.00"
              />
              {fieldErrors.baseSalary && (
                <span className="form-field-error">{fieldErrors.baseSalary}</span>
              )}
            </div>

            {/* 4. Bonuses */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="salary-bonuses-input">
                {language === "ar" ? "المكافآت (ج.م)" : "Bonuses (EGP)"}
              </label>
              <input
                id="salary-bonuses-input"
                type="number"
                step="0.01"
                min="0"
                className={`admin-form-input ${fieldErrors.bonuses ? "has-error" : ""}`}
                value={bonuses}
                onChange={(e) => setBonuses(e.target.value)}
                disabled={isSubmitting}
                placeholder="0.00"
              />
              {fieldErrors.bonuses && (
                <span className="form-field-error">{fieldErrors.bonuses}</span>
              )}
            </div>

            {/* 5. Deductions */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="salary-deductions-input">
                {language === "ar" ? "الخصومات (ج.م)" : "Deductions (EGP)"}
              </label>
              <input
                id="salary-deductions-input"
                type="number"
                step="0.01"
                min="0"
                className={`admin-form-input ${fieldErrors.deductions ? "has-error" : ""}`}
                value={deductions}
                onChange={(e) => setDeductions(e.target.value)}
                disabled={isSubmitting}
                placeholder="0.00"
              />
              {fieldErrors.deductions && (
                <span className="form-field-error">{fieldErrors.deductions}</span>
              )}
            </div>

            {/* Empty space or additional note */}
            <div className="admin-form-group" style={{ justifyContent: "center" }}>
              <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                {language === "ar"
                  ? "* سيتم احتساب صافي المرتب وتحديثه فورياً كمعاينة"
                  : "* Net salary is calculated dynamically in live preview"}
              </span>
            </div>
          </div>

          {/* Net Salary Live Calculation Banner */}
          <div className="net-salary-preview-banner">
            <div>
              <span className="label">
                {language === "ar" ? "صافي المرتب المتوقع:" : "Expected Net Salary:"}
              </span>
              <div className="formula">
                {language === "ar"
                  ? "(الأساسي + المكافآت - الخصومات)"
                  : "(Base + Bonuses - Deductions)"}
              </div>
            </div>
            <div className="amount">{formatCurrency(netSalaryPreview, language)}</div>
          </div>

          {/* 6. Notes */}
          <div className="admin-form-group">
            <label className="admin-form-label" htmlFor="salary-notes-input">
              {language === "ar" ? "ملاحظات السجل" : "Notes"}
            </label>
            <textarea
              id="salary-notes-input"
              rows={3}
              className="admin-form-input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isSubmitting}
              placeholder={
                language === "ar"
                  ? "أدخل أي ملاحظات خاصة بمرتب هذا الشهر..."
                  : "Add any optional notes regarding this month's salary..."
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
                  <span>{language === "ar" ? "جاري الإنشاء..." : "Creating..."}</span>
                </>
              ) : (
                <>
                  <FiPlus size={16} />
                  <span>{language === "ar" ? "إنشاء سجل المرتب" : "Create Record"}</span>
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
