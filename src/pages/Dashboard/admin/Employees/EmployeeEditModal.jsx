import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { FiX, FiLoader, FiAlertTriangle, FiCheck } from "react-icons/fi";
import { employeeService } from "../../../../services/employeeService";

export default function EmployeeEditModal({
  employee,
  isOpen,
  onClose,
  onEmployeeUpdated,
  token,
  language,
}) {
  const modalRef = useRef(null);

  // Form Fields initialized from employee
  const [name, setName] = useState(employee?.name || "");
  const [jobTitle, setJobTitle] = useState(employee?.job_title || "");
  const [address, setAddress] = useState(employee?.address || "");
  const [notes, setNotes] = useState(employee?.notes || employee?.remarks || "");
  const [employmentStatus, setEmploymentStatus] = useState(
    employee?.employment_status || "active"
  );
  const [isActive, setIsActive] = useState(() => {
    if (employee?.is_active !== undefined) return Boolean(employee.is_active);
    return (
      employee?.status === 1 ||
      employee?.status === "active" ||
      employee?.status === true
    );
  });

  // UI States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const isRTL = language === "ar";

  // Re-sync form fields whenever employee prop changes
  useEffect(() => {
    if (employee) {
      setName(employee.name || "");
      setJobTitle(employee.job_title || "");
      setAddress(employee.address || "");
      setNotes(employee.notes || employee.remarks || "");
      setEmploymentStatus(employee.employment_status || "active");
      setIsActive(
        employee.is_active !== undefined
          ? Boolean(employee.is_active)
          : employee.status === 1 ||
          employee.status === "active" ||
          employee.status === true
      );
    }
  }, [employee]);

  // Fetch full details if employee.notes is not yet loaded in list view
  useEffect(() => {
    let ignore = false;
    if (
      employee?.id &&
      token &&
      employee.notes === undefined &&
      employee.remarks === undefined
    ) {
      employeeService
        .getEmployeeById(employee.id, token)
        .then((res) => {
          if (!ignore && res) {
            const empData = res.data?.data || res.data || res;
            if (empData && (empData.notes !== undefined || empData.remarks !== undefined)) {
              setNotes(empData.notes || empData.remarks || "");
            }
          }
        })
        .catch((err) => {
          console.error("Could not fetch detailed employee notes:", err);
        });
    }
    return () => {
      ignore = true;
    };
  }, [employee?.id, token, employee?.notes, employee?.remarks]);

  // Focus trap and Escape key handler
  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      const firstInput = modalRef.current?.querySelector("input:not([disabled])");
      if (firstInput) firstInput.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (!isSubmitting) onClose();
        return;
      }
      if (e.key === "Tab") {
        if (!modalRef.current) return;
        const focusableElements = modalRef.current.querySelectorAll(
          "button:not([disabled]), input:not([disabled]), select:not([disabled])"
        );
        if (focusableElements.length === 0) return;
        const first = focusableElements[0];
        const last = focusableElements[focusableElements.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first) {
            last.focus();
            e.preventDefault();
          }
        } else {
          if (document.activeElement === last) {
            first.focus();
            e.preventDefault();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, isSubmitting]);

  if (!isOpen || !employee) return null;

  const initials = employee.name
    ? employee.name
      .split(" ")
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
    : "EM";

  const validate = () => {
    const errors = {};
    if (!name.trim()) {
      errors.name =
        language === "ar"
          ? "اسم الموظف مطلوب ولا يمكن تركه فارغًا."
          : "Employee name is required.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const targetId = employee?.id;
    if (!validate()) return;
    if (isSubmitting || !targetId || !token) return;

    setIsSubmitting(true);
    setError("");

    // Payload strictly matching the required schema:
    const trimmedNotes = notes ? notes.trim() : "";
    const payload = {
      name: name.trim(),
      job_title: jobTitle.trim(),
      address: address.trim(),
      employment_status: employmentStatus,
      is_active: Boolean(isActive),
      notes: trimmedNotes || null,
    };

    try {
      const response = await employeeService.updateEmployee(
        targetId,
        payload,
        token
      );

      if (response && response.success !== false) {
        const successMsg =
          language === "ar"
            ? "تم تحديث بيانات الموظف بنجاح!"
            : "Employee details updated successfully!";

        if (onEmployeeUpdated) {
          onEmployeeUpdated(targetId, payload, successMsg);
        }
        onClose();
      } else {
        throw new Error(
          response?.message ||
          (language === "ar"
            ? "فشل تحديث بيانات الموظف."
            : "Failed to update employee.")
        );
      }
    } catch (err) {
      console.error("Error updating employee:", err);
      const msg =
        err.response?.data?.message ||
        (language === "ar"
          ? "فشل تحديث بيانات الموظف. يرجى مراجعة المدخلات والمحاولة ثانية."
          : "Failed to update employee. Please check inputs and try again.");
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
        className="admin-modal-content employee-edit-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Modal Header */}
        <div className="admin-modal-header">
          <div>
            <h3>{language === "ar" ? "تعديل بيانات الموظف" : "Edit Employee"}</h3>
            <span
              style={{
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
                marginTop: "2px",
                display: "inline-block",
              }}
            >
              {employee.employee_number || `#${employee.id}`} • {employee.name}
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
        <form onSubmit={handleSubmit} className="employee-edit-form" dir={isRTL ? "rtl" : "ltr"}>
          {/* Identity summary preview */}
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
            {employee.image ? (
              <img
                src={employee.image}
                alt={employee.name}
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
                {employee.name}
              </span>
              <span
                style={{
                  fontSize: "0.75rem",
                  color: "var(--text-secondary)",
                  wordBreak: "break-all",
                  textAlign: isRTL ? "right" : "left",
                  direction: isRTL ? "rtl" : "ltr",
                }}
              >
                <bdi>{employee.email}</bdi> • <bdi>{employee.phone || "—"}</bdi>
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

          {/* Form Fields Grid */}
          <div className="form-grid-two-columns">
            {/* 1. Name */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="emp-edit-name">
                {language === "ar" ? "الاسم" : "Name"}
                <span className="req">*</span>
              </label>
              <input
                id="emp-edit-name"
                type="text"
                className={`admin-form-input ${fieldErrors.name ? "has-error" : ""}`}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) {
                    setFieldErrors((prev) => ({ ...prev, name: null }));
                  }
                }}
                disabled={isSubmitting}
                placeholder={language === "ar" ? "أدخل اسم الموظف" : "Enter employee name"}
              />
              {fieldErrors.name && (
                <span className="form-field-error">{fieldErrors.name}</span>
              )}
            </div>

            {/* 2. Job Title */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="emp-edit-title">
                {language === "ar" ? "المسمى الوظيفي" : "Job Title"}
              </label>
              <input
                id="emp-edit-title"
                type="text"
                className="admin-form-input"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                disabled={isSubmitting}
                placeholder={
                  language === "ar"
                    ? "مثال: صيدلي أول / كاشير"
                    : "e.g. Lead Pharmacist / Cashier"
                }
              />
            </div>

            {/* 3. Employment Status */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="emp-edit-employment-status">
                {language === "ar" ? "حالة العمل" : "Employment Status"}
              </label>
              <select
                id="emp-edit-employment-status"
                className="admin-form-input"
                value={employmentStatus}
                onChange={(e) => setEmploymentStatus(e.target.value)}
                disabled={isSubmitting}
              >
                <option value="active">
                  {language === "ar" ? "نشط (Active)" : "Active"}
                </option>
                <option value="on_leave">
                  {language === "ar" ? "في إجازة (On Leave)" : "On Leave"}
                </option>
                <option value="suspended">
                  {language === "ar" ? "معلّق (Suspended)" : "Suspended"}
                </option>
                <option value="terminated">
                  {language === "ar" ? "منتهي الخدمة (Terminated)" : "Terminated"}
                </option>
                <option value="probation">
                  {language === "ar" ? "تحت التجربة (Probation)" : "Probation"}
                </option>
              </select>
            </div>

            {/* 5. Address */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="emp-edit-address">
                {language === "ar" ? "العنوان" : "Address"}
              </label>
              <input
                id="emp-edit-address"
                type="text"
                className="admin-form-input"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                disabled={isSubmitting}
                placeholder={
                  language === "ar"
                    ? "المدينة، الشارع، تفاصيل السكن"
                    : "City, Street, Address"
                }
              />
            </div>
          </div>

          {/* 4. Notes */}
          <div className="admin-form-group">
            <label className="admin-form-label" htmlFor="emp-edit-notes">
              {language === "ar" ? "الملاحظات (اختياري)" : "Notes (Optional)"}
            </label>
            <textarea
              id="emp-edit-notes"
              rows={2}
              className="admin-form-input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isSubmitting}
              placeholder={
                language === "ar"
                  ? "أدخل أي ملاحظات عن الموظف..."
                  : "Enter any notes about the employee..."
              }
              style={{ resize: "vertical" }}
            />
          </div>


          {/* 6. Account Status (is_active toggle card) */}
          <div className="status-toggle-card">
            <div>
              <span
                style={{
                  display: "block",
                  fontWeight: "700",
                  fontSize: "0.9rem",
                  color: "var(--text-primary)",
                }}
              >
                {language === "ar" ? "حالة الحساب (is_active)" : "Account Status (is_active)"}
              </span>
              <span
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  color: "var(--text-secondary)",
                  marginTop: "2px",
                }}
              >
                {isActive
                  ? language === "ar"
                    ? "الحساب مفعّل ويسمح بتسجيل الدخول."
                    : "Account is active and can sign in."
                  : language === "ar"
                    ? "الحساب معطّل ولا يمكنه تسجيل الدخول."
                    : "Account is inactive and disabled."}
              </span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              disabled={isSubmitting}
              onClick={() => setIsActive(!isActive)}
              className={`status-switch-btn ${isActive ? "active" : "inactive"}`}
              title={
                isActive
                  ? language === "ar"
                    ? "تعطيل الحساب"
                    : "Deactivate account"
                  : language === "ar"
                    ? "تفعيل الحساب"
                    : "Activate account"
              }
            >
              <span className="status-switch-knob" />
              <span className="status-switch-label">
                {isActive
                  ? language === "ar"
                    ? "نشط"
                    : "ON"
                  : language === "ar"
                    ? "معطل"
                    : "OFF"}
              </span>
            </button>
          </div>

          {/* Modal Footer Buttons */}
          <div className="employee-edit-footer">
            <button
              type="button"
              className="form-cancel-btn"
              onClick={onClose}
              disabled={isSubmitting}
            >
              {language === "ar" ? "إلغاء" : "Cancel"}
            </button>

            <button
              type="submit"
              className="form-submit-btn"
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
