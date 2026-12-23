import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  FiX,
  FiLoader,
  FiAlertTriangle,
  FiPlus,
  FiEye,
  FiEyeOff,
} from "react-icons/fi";
import { employeeService } from "../../../../services/employeeService";

export default function EmployeeCreateModal({
  isOpen,
  onClose,
  onEmployeeCreated,
  token,
  language,
}) {
  const modalRef = useRef(null);

  // Form Fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("pharmacist");
  const [jobTitle, setJobTitle] = useState(
    language === "ar" ? "صيدلي" : "Pharmacist"
  );
  const [baseSalary, setBaseSalary] = useState("");
  const [hireDate, setHireDate] = useState(() => {
    return new Date().toISOString().split("T")[0];
  });
  const [employmentStatus, setEmploymentStatus] = useState("active");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  // UI States
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const isRTL = language === "ar";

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
          "button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])"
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

  if (!isOpen) return null;

  // Handle Role change: automatically provide intuitive default job title if empty or matching prior role
  const handleRoleChange = (newRole) => {
    setRole(newRole);
    if (fieldErrors.role) {
      setFieldErrors((prev) => ({ ...prev, role: null }));
    }
    // Update default job title suggestion
    if (
      !jobTitle ||
      jobTitle === "صيدلي" ||
      jobTitle === "Pharmacist" ||
      jobTitle === "كاشير" ||
      jobTitle === "Cashier"
    ) {
      if (newRole === "pharmacist") {
        setJobTitle(language === "ar" ? "صيدلي" : "Pharmacist");
      } else if (newRole === "cashier") {
        setJobTitle(language === "ar" ? "كاشير" : "Cashier");
      }
    }
  };

  const validate = () => {
    const errors = {};

    if (!name.trim()) {
      errors.name =
        language === "ar"
          ? "اسم الموظف مطلوب ولا يمكن تركه فارغًا."
          : "Employee name is required.";
    }

    if (!email.trim()) {
      errors.email =
        language === "ar"
          ? "البريد الإلكتروني مطلوب."
          : "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email =
        language === "ar"
          ? "يرجى إدخال بريد إلكتروني صحيح."
          : "Please enter a valid email address.";
    }

    if (!phone.trim()) {
      errors.phone =
        language === "ar"
          ? "رقم الهاتف مطلوب."
          : "Phone number is required.";
    }

    if (!password) {
      errors.password =
        language === "ar"
          ? "كلمة المرور مطلوبة."
          : "Password is required.";
    } else if (password.length < 6) {
      errors.password =
        language === "ar"
          ? "يجب ألا تقل كلمة المرور عن 6 أحرف."
          : "Password must be at least 6 characters.";
    }

    if (!role) {
      errors.role =
        language === "ar"
          ? "يرجى تحديد دور الموظف."
          : "Please select a role.";
    }

    if (!jobTitle.trim()) {
      errors.jobTitle =
        language === "ar"
          ? "المسمى الوظيفي مطلوب."
          : "Job title is required.";
    }

    if (
      baseSalary === "" ||
      isNaN(Number(baseSalary)) ||
      Number(baseSalary) < 0
    ) {
      errors.baseSalary =
        language === "ar"
          ? "يرجى إدخال راتب أساسي صحيح (رقم موجب)."
          : "Please enter a valid base salary.";
    }

    if (!hireDate) {
      errors.hireDate =
        language === "ar"
          ? "تاريخ التعيين مطلوب."
          : "Hire date is required.";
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

    // Construct request payload strictly as required
    const payload = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password: password,
      role: role,
      base_salary: Number(baseSalary),
      job_title: jobTitle.trim(),
      hire_date: hireDate,
      employment_status: employmentStatus,
    };

    if (address && address.trim()) {
      payload.address = address.trim();
    }

    if (notes && notes.trim()) {
      payload.notes = notes.trim();
    }

    try {
      const response = await employeeService.createEmployee(payload, token);

      if (response && response.success !== false) {
        const successMsg =
          language === "ar"
            ? "تمت إضافة الموظف الجديد بنجاح!"
            : "Employee added successfully!";

        if (onEmployeeCreated) {
          onEmployeeCreated(response.data || payload, successMsg);
        }
        onClose();
      } else {
        throw new Error(
          response?.message ||
            (language === "ar"
              ? "فشل إنشاء حساب الموظف."
              : "Failed to create employee.")
        );
      }
    } catch (err) {
      console.error("Error creating employee:", err);
      const msg =
        err.response?.data?.message ||
        (language === "ar"
          ? "فشل إنشاء حساب الموظف. يرجى مراجعة البيانات والمحاولة ثانية."
          : "Failed to create employee. Please review inputs and try again.");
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
        className="admin-modal-content employee-create-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Modal Header */}
        <div className="admin-modal-header">
          <div>
            <h3>{language === "ar" ? "إضافة موظف جديد" : "Add New Employee"}</h3>
            <span
              style={{
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
                marginTop: "2px",
                display: "inline-block",
              }}
            >
              {language === "ar"
                ? "أدخل بيانات الموظف لإنشاء حسابه في النظام"
                : "Enter employee details to register in the platform"}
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
        <form onSubmit={handleSubmit} className="employee-create-form">
          {/* Error Alert Banner */}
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
              <label className="admin-form-label" htmlFor="emp-create-name">
                {language === "ar" ? "الاسم" : "Name"}
                <span className="req">*</span>
              </label>
              <input
                id="emp-create-name"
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
                placeholder={
                  language === "ar" ? "أدخل اسم الموظف" : "Enter employee name"
                }
              />
              {fieldErrors.name && (
                <span className="form-field-error">{fieldErrors.name}</span>
              )}
            </div>

            {/* 2. Email */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="emp-create-email">
                {language === "ar" ? "البريد الإلكتروني" : "Email"}
                <span className="req">*</span>
              </label>
              <input
                id="emp-create-email"
                type="email"
                className={`admin-form-input ${fieldErrors.email ? "has-error" : ""}`}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: null }));
                  }
                }}
                disabled={isSubmitting}
                placeholder="name@example.com"
              />
              {fieldErrors.email && (
                <span className="form-field-error">{fieldErrors.email}</span>
              )}
            </div>

            {/* 3. Phone */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="emp-create-phone">
                {language === "ar" ? "الهاتف" : "Phone"}
                <span className="req">*</span>
              </label>
              <input
                id="emp-create-phone"
                type="tel"
                className={`admin-form-input ${fieldErrors.phone ? "has-error" : ""}`}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (fieldErrors.phone) {
                    setFieldErrors((prev) => ({ ...prev, phone: null }));
                  }
                }}
                disabled={isSubmitting}
                placeholder="01XXXXXXXXX"
              />
              {fieldErrors.phone && (
                <span className="form-field-error">{fieldErrors.phone}</span>
              )}
            </div>

            {/* 4. Password */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="emp-create-password">
                {language === "ar" ? "كلمة المرور" : "Password"}
                <span className="req">*</span>
              </label>
              <div style={{ position: "relative", width: "100%" }}>
                <input
                  id="emp-create-password"
                  type={showPassword ? "text" : "password"}
                  className={`admin-form-input ${fieldErrors.password ? "has-error" : ""}`}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: null }));
                    }
                  }}
                  disabled={isSubmitting}
                  placeholder="••••••••"
                  style={{ paddingInlineEnd: "2.5rem" }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute",
                    top: "50%",
                    insetInlineEnd: "0.75rem",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--text-secondary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: 0,
                  }}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  tabIndex={-1}
                >
                  {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                </button>
              </div>
              {fieldErrors.password && (
                <span className="form-field-error">{fieldErrors.password}</span>
              )}
            </div>

            {/* 5. Role */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="emp-create-role">
                {language === "ar" ? "الوظيفة / الدور" : "Role"}
                <span className="req">*</span>
              </label>
              <select
                id="emp-create-role"
                className={`admin-form-input ${fieldErrors.role ? "has-error" : ""}`}
                value={role}
                onChange={(e) => handleRoleChange(e.target.value)}
                disabled={isSubmitting}
              >
                <option value="pharmacist">
                  {language === "ar" ? "صيدلي (Pharmacist)" : "Pharmacist"}
                </option>
                <option value="cashier">
                  {language === "ar" ? "كاشير (Cashier)" : "Cashier"}
                </option>
              </select>
              {fieldErrors.role && (
                <span className="form-field-error">{fieldErrors.role}</span>
              )}
            </div>

            {/* 6. Job Title */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="emp-create-title">
                {language === "ar" ? "المسمى الوظيفي" : "Job Title"}
                <span className="req">*</span>
              </label>
              <input
                id="emp-create-title"
                type="text"
                className={`admin-form-input ${fieldErrors.jobTitle ? "has-error" : ""}`}
                value={jobTitle}
                onChange={(e) => {
                  setJobTitle(e.target.value);
                  if (fieldErrors.jobTitle) {
                    setFieldErrors((prev) => ({ ...prev, jobTitle: null }));
                  }
                }}
                disabled={isSubmitting}
                placeholder={
                  language === "ar"
                    ? "مثال: صيدلي / كاشير"
                    : "e.g. Pharmacist / Cashier"
                }
              />
              {fieldErrors.jobTitle && (
                <span className="form-field-error">{fieldErrors.jobTitle}</span>
              )}
            </div>

            {/* 7. Base Salary */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="emp-create-salary">
                {language === "ar" ? "الراتب الأساسي (EGP)" : "Base Salary (EGP)"}
                <span className="req">*</span>
              </label>
              <input
                id="emp-create-salary"
                type="number"
                min="0"
                step="100"
                className={`admin-form-input ${fieldErrors.baseSalary ? "has-error" : ""}`}
                value={baseSalary}
                onChange={(e) => {
                  setBaseSalary(e.target.value);
                  if (fieldErrors.baseSalary) {
                    setFieldErrors((prev) => ({ ...prev, baseSalary: null }));
                  }
                }}
                disabled={isSubmitting}
                placeholder="8000"
              />
              {fieldErrors.baseSalary && (
                <span className="form-field-error">{fieldErrors.baseSalary}</span>
              )}
            </div>

            {/* 8. Hire Date */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="emp-create-hire-date">
                {language === "ar" ? "تاريخ التعيين" : "Hire Date"}
                <span className="req">*</span>
              </label>
              <input
                id="emp-create-hire-date"
                type="date"
                className={`admin-form-input ${fieldErrors.hireDate ? "has-error" : ""}`}
                value={hireDate}
                onChange={(e) => {
                  setHireDate(e.target.value);
                  if (fieldErrors.hireDate) {
                    setFieldErrors((prev) => ({ ...prev, hireDate: null }));
                  }
                }}
                disabled={isSubmitting}
              />
              {fieldErrors.hireDate && (
                <span className="form-field-error">{fieldErrors.hireDate}</span>
              )}
            </div>

            {/* 9. Employment Status */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="emp-create-status">
                {language === "ar" ? "حالة العمل" : "Employment Status"}
              </label>
              <select
                id="emp-create-status"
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

            {/* 10. Address */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="emp-create-address">
                {language === "ar" ? "العنوان (اختياري)" : "Address (Optional)"}
              </label>
              <input
                id="emp-create-address"
                type="text"
                className="admin-form-input"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                disabled={isSubmitting}
                placeholder={
                  language === "ar"
                    ? "المدينة، المنطقة، الشارع"
                    : "City, District, Street"
                }
              />
            </div>
          </div>

          {/* 11. Notes */}
          <div className="admin-form-group">
            <label className="admin-form-label" htmlFor="emp-create-notes">
              {language === "ar" ? "الملاحظات (اختياري)" : "Notes (Optional)"}
            </label>
            <textarea
              id="emp-create-notes"
              rows={2}
              className="admin-form-input"
              // value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isSubmitting}
              placeholder={
                language === "ar"
                  ? "أي ملاحظات إضافية عن الموظف أو ترخيصه المهني..."
                  : "Any additional notes about the employee or license..."
              }
              style={{ resize: "vertical" }}
            />
          </div>

          {/* Modal Footer Buttons */}
          <div className="employee-create-footer">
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
                  <span>{language === "ar" ? "جاري الإضافة..." : "Adding..."}</span>
                </>
              ) : (
                <>
                  <FiPlus size={16} />
                  <span>{language === "ar" ? "إضافة الموظف" : "Add Employee"}</span>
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

