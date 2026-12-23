import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  FiX,
  FiAlertTriangle,
  FiBriefcase,
  FiMapPin,
  FiFileText,
  FiCreditCard,
  FiCheckCircle,
  FiClock,
  FiRefreshCw,
  FiAlertCircle,
} from "react-icons/fi";
import { employeeService } from "../../../../services/employeeService";
import { salaryService } from "../../../../services/salaryService";
import { formatCurrency } from "../Salaries/salaryUtils";
import {
  getEmploymentStatusLabel,
  getRoleLabel,
  formatDate,
  formatSalary,
} from "./employeeUtils";

/**
 * Dynamically computes target previous month info (never hardcoded)
 * E.g., in November 2026 -> returns October 2026 (salary_month: "2026-10")
 */
const getPreviousMonthInfo = (lang = "ar") => {
  const now = new Date();
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const year = prevDate.getFullYear();
  const month = String(prevDate.getMonth() + 1).padStart(2, "0");
  const salary_month = `${year}-${month}`; // "YYYY-MM"
  const monthName = prevDate.toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US", {
    month: "long",
    year: "numeric",
  });
  return { salary_month, monthName };
};

export default function EmployeeDetailsModal({
  employee,
  isOpen,
  onClose,
  token,
  language,
}) {
  const modalRef = useRef(null);
  const [fetchedEmployee, setFetchedEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isRTL = language === "ar";
  const targetMonthInfo = useMemo(() => getPreviousMonthInfo(language), [language]);

  // Salary Status States (for target previous month)
  const [salaryData, setSalaryData] = useState(null);
  const [salaryLoading, setSalaryLoading] = useState(true);
  const [salaryError, setSalaryError] = useState("");

  const loadSalaryStatus = useCallback(async () => {
    const targetId = employee?.id;
    if (!targetId || !token) return;

    setSalaryLoading(true);
    setSalaryError("");

    try {
      const { salary_month } = getPreviousMonthInfo(language);
      const res = await salaryService.getSalaries(
        {
          employee_id: targetId,
          salary_month,
        },
        token
      );

      if (res && res.success !== false) {
        const records = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.data)
          ? res.data.data
          : [];

        // Match record by month (slice YYYY-MM) and employee_id
        const matchedRecord =
          records.find((rec) => {
            if (!rec) return false;
            const recMonth = String(rec.salary_month || "").slice(0, 7);
            const recEmpId = Number(rec.employee_id || rec.employee?.id);
            return recMonth === salary_month && recEmpId === Number(targetId);
          }) || (records.length > 0 ? records[0] : null);

        setSalaryData(matchedRecord);
      } else {
        throw new Error(
          res?.message ||
            (language === "ar"
              ? "فشل جلب بيانات المرتب."
              : "Failed to load salary data.")
        );
      }
    } catch (err) {
      console.error("Error loading employee salary status:", err);
      setSalaryError(
        language === "ar"
          ? "تعذر جلب بيانات صرف المرتب لهذا الشهر."
          : "Could not load salary payment data for this month."
      );
      setSalaryData(null);
    } finally {
      setSalaryLoading(false);
    }
  }, [employee, token, language]);

  const loadEmployeeDetails = useCallback(async () => {
    const targetId = employee?.id;
    if (!targetId || !token) return;

    setLoading(true);
    setError("");
    try {
      const response = await employeeService.getEmployeeById(targetId, token);
      if (response && response.success !== false) {
        const employeeData = response.data?.data || response.data || response;
        setFetchedEmployee(employeeData);
      } else {
        throw new Error(
          response?.message ||
            (language === "ar"
              ? "فشل تحميل تفاصيل الموظف."
              : "Failed to load employee details.")
        );
      }
    } catch (err) {
      console.error("Error loading employee details:", err);
      setError(
        language === "ar"
          ? "فشل تحميل تفاصيل الموظف. يرجى المحاولة مرة أخرى."
          : "Failed to load employee details. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [employee, token, language]);

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore && isOpen) {
        loadEmployeeDetails();
        loadSalaryStatus();
      }
    });
    return () => {
      ignore = true;
    };
  }, [isOpen, loadEmployeeDetails, loadSalaryStatus]);

  // Focus trap and Escape key handler
  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      const closeBtn = modalRef.current?.querySelector(".admin-modal-close-btn");
      if (closeBtn) closeBtn.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab") {
        if (!modalRef.current) return;
        const focusableElements = modalRef.current.querySelectorAll(
          "button:not([disabled]), [tabindex]:not([tabindex='-1'])"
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
  }, [isOpen, onClose]);

  if (!isOpen || !employee) return null;

  // Active data record (prioritizing fetched API response over table row summary)
  const data = fetchedEmployee || employee;

  const displayName = data.name || "";
  const initials = displayName
    ? displayName
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "EM";

  const isAccountActive =
    data.is_active !== undefined
      ? Boolean(data.is_active)
      : data.status === 1 ||
        data.status === "active" ||
        data.status === true;

  const empStatusClass = data.employment_status
    ? String(data.employment_status).toLowerCase()
    : "active";

  const renderSkeletons = () => (
    <div className="user-details-layout">
      {/* Sidebar Skeleton */}
      <div className="user-info-sidebar">
        <div
          className="skeleton-pulse"
          style={{ width: "80px", height: "80px", borderRadius: "50%" }}
        />
        <div
          className="skeleton-text skeleton-pulse"
          style={{ width: "130px", height: "16px", marginTop: "1rem" }}
        />
        <div
          className="skeleton-text skeleton-pulse"
          style={{ width: "100px", height: "14px" }}
        />
        <div
          className="skeleton-text skeleton-pulse"
          style={{ width: "160px", height: "12px", marginTop: "0.5rem" }}
        />
      </div>
      {/* Main Content Skeleton */}
      <div className="user-main-content">
        <div className="details-section-card">
          <div
            className="skeleton-text skeleton-pulse"
            style={{ width: "140px", height: "18px", marginBottom: "1.5rem" }}
          />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div className="skeleton-text skeleton-pulse" style={{ height: "35px" }} />
            <div className="skeleton-text skeleton-pulse" style={{ height: "35px" }} />
            <div className="skeleton-text skeleton-pulse" style={{ height: "35px" }} />
            <div className="skeleton-text skeleton-pulse" style={{ height: "35px" }} />
          </div>
        </div>
      </div>
    </div>
  );

  const renderError = () => (
    <div
      className="user-details-layout"
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "220px",
      }}
    >
      <div style={{ textAlign: "center", padding: "2rem" }}>
        <FiAlertTriangle
          size={48}
          style={{ color: "var(--danger)", marginBottom: "1rem" }}
        />
        <p
          style={{
            color: "var(--danger)",
            fontWeight: "600",
            marginBottom: "1rem",
          }}
        >
          {error}
        </p>
        <button
          type="button"
          className="retry-action-btn"
          onClick={loadEmployeeDetails}
          style={{
            padding: "0.5rem 1.5rem",
            borderRadius: "var(--radius-md)",
          }}
        >
          {language === "ar" ? "إعادة المحاولة" : "Retry"}
        </button>
      </div>
    </div>
  );

  return createPortal(
    <div
      className="admin-modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      style={{ display: "flex", zIndex: 10500 }}
    >
      <div
        className="admin-modal-content user-details-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Modal Header */}
        <div className="admin-modal-header">
          <h3>{language === "ar" ? "تفاصيل الموظف" : "Employee Details"}</h3>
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
        {loading ? (
          <div className="admin-details-loading">
            <div className="admin-details-spinner" />
            <p>
              {isRTL
                ? "جاري تحميل تفاصيل الموظف..."
                : "Loading employee details..."}
            </p>
          </div>
        ) : error ? (
          renderError()
        ) : (
          <div className="user-details-layout">
            {/* Left Sidebar: Identity & Badges */}
            <div className="user-info-sidebar">
              {data.image ? (
                <img
                  src={data.image}
                  alt={displayName}
                  className="user-avatar"
                  style={{ width: "80px", height: "80px" }}
                />
              ) : (
                <div
                  className="user-avatar-placeholder"
                  style={{ width: "80px", height: "80px", fontSize: "2rem" }}
                >
                  {initials}
                </div>
              )}

              <h4 style={{ margin: "0.5rem 0 0.25rem 0", fontWeight: "700", color: "var(--text-primary)" }}>
                {displayName}
              </h4>

              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", justifyContent: "center" }}>
                {/* Account Status Badge */}
                <span className={`status-badge ${isAccountActive ? "active" : "inactive"}`}>
                  {isAccountActive
                    ? language === "ar"
                      ? "الحساب نشط"
                      : "Account Active"
                    : language === "ar"
                    ? "الحساب معطل"
                    : "Account Inactive"}
                </span>

                {/* Employment Status Badge */}
                <span className={`badge-employment ${empStatusClass}`}>
                  {getEmploymentStatusLabel(data.employment_status, language)}
                </span>
              </div>

              {/* Sidebar Quick Details */}
              <div
                className="sidebar-quick-details"
                style={{
                  width: "100%",
                  marginTop: "1rem",
                  borderTop: "1px solid var(--border-light)",
                  paddingTop: "1rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.75rem",
                  fontSize: "0.85rem",
                  textAlign: isRTL ? "right" : "left",
                }}
              >
                <div style={{ textAlign: isRTL ? "right" : "left" }}>
                  <span
                    style={{
                      display: "block",
                      color: "var(--text-secondary)",
                      fontSize: "0.75rem",
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {language === "ar" ? "الرقم الوظيفي" : "Employee No."}
                  </span>
                  <span className="badge-emp-number" style={{ marginTop: "2px" }}>
                    {data.employee_number || `#${data.id}`}
                  </span>
                </div>

                <div style={{ textAlign: isRTL ? "right" : "left" }}>
                  <span
                    style={{
                      display: "block",
                      color: "var(--text-secondary)",
                      fontSize: "0.75rem",
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {language === "ar" ? "الوظيفة" : "Job Title"}
                  </span>
                  <span style={{ fontWeight: "600", color: "var(--text-primary)", display: "block", textAlign: isRTL ? "right" : "left" }}>
                    {data.job_title || "—"}
                  </span>
                </div>

                {data.role && (
                  <div style={{ textAlign: isRTL ? "right" : "left" }}>
                    <span
                      style={{
                        display: "block",
                        color: "var(--text-secondary)",
                        fontSize: "0.75rem",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {language === "ar" ? "الدور" : "Role"}
                    </span>
                    <span className="badge-role" style={{ marginTop: "2px" }}>
                      {getRoleLabel(data.role, language)}
                    </span>
                  </div>
                )}

                <div style={{ textAlign: isRTL ? "right" : "left" }}>
                  <span
                    style={{
                      display: "block",
                      color: "var(--text-secondary)",
                      fontSize: "0.75rem",
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {language === "ar" ? "البريد الإلكتروني" : "Email"}
                  </span>
                  <span style={{ fontWeight: "600", color: "var(--text-primary)", wordBreak: "break-all", display: "block", textAlign: isRTL ? "right" : "left" }}>
                    {data.email || "—"}
                  </span>
                </div>

                <div style={{ textAlign: isRTL ? "right" : "left" }}>
                  <span
                    style={{
                      display: "block",
                      color: "var(--text-secondary)",
                      fontSize: "0.75rem",
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {language === "ar" ? "رقم الهاتف" : "Phone"}
                  </span>
                  <span style={{ fontWeight: "600", color: "var(--text-primary)", display: "block", textAlign: isRTL ? "right" : "left" }}>{data.phone || "—"}</span>
                </div>

                <div style={{ textAlign: isRTL ? "right" : "left" }}>
                  <span
                    style={{
                      display: "block",
                      color: "var(--text-secondary)",
                      fontSize: "0.75rem",
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    {language === "ar" ? "تاريخ إنشاء السجل" : "Created Date"}
                  </span>
                  <span style={{ fontWeight: "600", color: "var(--text-primary)", display: "block", textAlign: isRTL ? "right" : "left" }}>
                    {formatDate(data.created_at || data.createdAt, language)}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Panel: Detailed Cards */}
            <div className="user-main-content">
              {/* Card 1: Employment & Compensation */}
              <div className="details-section-card">
                <h3
                  className="details-section-title"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    textAlign: isRTL ? "right" : "left",
                    justifyContent: "flex-start",
                  }}
                >
                  <FiBriefcase />
                  {language === "ar" ? "بيانات العمل والتوظيف" : "Employment Information"}
                </h3>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: "1rem",
                    fontSize: "0.85rem",
                    textAlign: isRTL ? "right" : "left",
                  }}
                >
                  <div style={{ textAlign: isRTL ? "right" : "left" }}>
                    <span
                      style={{
                        display: "block",
                        color: "var(--text-secondary)",
                        fontSize: "0.75rem",
                        marginBottom: "4px",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {language === "ar" ? "المسمى الوظيفي" : "Job Title"}
                    </span>
                    <strong
                      style={{
                        color: "var(--text-primary)",
                        display: "block",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {data.job_title || "—"}
                    </strong>
                  </div>

                  <div style={{ textAlign: isRTL ? "right" : "left" }}>
                    <span
                      style={{
                        display: "block",
                        color: "var(--text-secondary)",
                        fontSize: "0.75rem",
                        marginBottom: "4px",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {language === "ar" ? "تاريخ التعيين" : "Hire Date"}
                    </span>
                    <strong
                      style={{
                        color: "var(--text-primary)",
                        display: "block",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {formatDate(data.hire_date || data.created_at, language)}
                    </strong>
                  </div>

                  <div style={{ textAlign: isRTL ? "right" : "left" }}>
                    <span
                      style={{
                        display: "block",
                        color: "var(--text-secondary)",
                        fontSize: "0.75rem",
                        marginBottom: "4px",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {language === "ar" ? "الراتب الأساسي" : "Base Salary"}
                    </span>
                    <strong
                      style={{
                        color: "var(--brand-purple, #6558d3)",
                        fontSize: "0.95rem",
                        display: "block",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {formatSalary(data.base_salary)}
                    </strong>
                  </div>

                  <div style={{ textAlign: isRTL ? "right" : "left" }}>
                    <span
                      style={{
                        display: "block",
                        color: "var(--text-secondary)",
                        fontSize: "0.75rem",
                        marginBottom: "4px",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {language === "ar" ? "حالة العمل" : "Employment Status"}
                    </span>
                    <span className={`badge-employment ${empStatusClass}`}>
                      {getEmploymentStatusLabel(data.employment_status, language)}
                    </span>
                  </div>

                  <div style={{ textAlign: isRTL ? "right" : "left" }}>
                    <span
                      style={{
                        display: "block",
                        color: "var(--text-secondary)",
                        fontSize: "0.75rem",
                        marginBottom: "4px",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {language === "ar" ? "حالة الحساب" : "Account Status"}
                    </span>
                    <span className={`status-badge ${isAccountActive ? "active" : "inactive"}`}>
                      {isAccountActive
                        ? language === "ar"
                          ? "نشط"
                          : "Active"
                        : language === "ar"
                        ? "غير نشط"
                        : "Inactive"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card: Last Completed Month Salary Status */}
              <div className="details-section-card employee-salary-status-card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px solid var(--border-light)",
                    paddingBottom: "0.5rem",
                    marginBottom: "0.85rem",
                    flexWrap: "wrap",
                    gap: "0.5rem",
                  }}
                >
                  <h3 className="details-section-title" style={{ margin: 0, padding: 0, border: "none" }}>
                    <FiCreditCard />
                    {language === "ar"
                      ? `حالة صرف المرتب (${targetMonthInfo.monthName})`
                      : `Salary Payment Status (${targetMonthInfo.monthName})`}
                  </h3>

                  <button
                    type="button"
                    onClick={loadSalaryStatus}
                    disabled={salaryLoading}
                    title={language === "ar" ? "تحديث حالة المرتب" : "Refresh salary status"}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: salaryLoading ? "not-allowed" : "pointer",
                      color: "var(--text-secondary)",
                      padding: "4px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: "4px",
                      opacity: salaryLoading ? 0.5 : 1,
                    }}
                  >
                    <FiRefreshCw size={14} className={salaryLoading ? "animate-spin" : ""} />
                  </button>
                </div>

                {salaryLoading ? (
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "1.25rem 0.5rem", justifyContent: "center" }}>
                    <FiRefreshCw size={18} className="animate-spin" style={{ color: "var(--brand-purple, #6558d3)" }} />
                    <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                      {language === "ar"
                        ? `جاري التحقق من سجل مرتب شهر ${targetMonthInfo.monthName}...`
                        : `Checking salary record for ${targetMonthInfo.monthName}...`}
                    </span>
                  </div>
                ) : salaryError ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "0.75rem",
                      backgroundColor: "rgba(239, 68, 68, 0.08)",
                      border: "1px solid rgba(239, 68, 68, 0.2)",
                      borderRadius: "var(--radius-md, 8px)",
                      padding: "0.75rem 1rem",
                      fontSize: "0.85rem",
                      color: "var(--danger, #dc2626)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <FiAlertCircle size={16} />
                      <span>{salaryError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={loadSalaryStatus}
                      style={{
                        background: "transparent",
                        border: "1px solid var(--danger, #dc2626)",
                        color: "var(--danger, #dc2626)",
                        borderRadius: "var(--radius-sm, 4px)",
                        padding: "2px 8px",
                        fontSize: "0.75rem",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                    >
                      {language === "ar" ? "إعادة المحاولة" : "Retry"}
                    </button>
                  </div>
                ) : !salaryData ? (
                  /* Case 1: No Salary Record Created Yet */
                  <div
                    style={{
                      backgroundColor: "var(--background)",
                      border: "1px dashed var(--border-light)",
                      borderRadius: "var(--radius-md, 8px)",
                      padding: "1rem 1.25rem",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "0.75rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                      <FiClock size={20} style={{ color: "var(--text-secondary)", flexShrink: 0 }} />
                      <div>
                        <p style={{ margin: 0, fontWeight: "700", color: "var(--text-primary)", fontSize: "0.9rem" }}>
                          {language === "ar"
                            ? "لم يتم إنشاء سجل مرتب لهذا الشهر بعد"
                            : "No salary record created for this month yet"}
                        </p>
                        <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                          {language === "ar"
                            ? `لم يتم إصدار مسير مرتب شهر ${targetMonthInfo.monthName} لهذا الموظف حتى الآن.`
                            : `Salary record for ${targetMonthInfo.monthName} has not been issued yet.`}
                        </span>
                      </div>
                    </div>
                    <span
                      style={{
                        backgroundColor: "rgba(107, 114, 128, 0.12)",
                        color: "#4b5563",
                        fontWeight: "700",
                        fontSize: "0.75rem",
                        padding: "3px 10px",
                        borderRadius: "50px",
                      }}
                    >
                      {language === "ar" ? "غير مسجل" : "Not Created"}
                    </span>
                  </div>
                ) : salaryData.status === "paid" ? (
                  /* Case 4: Fully Paid */
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.75rem",
                    }}
                  >
                    <div
                      style={{
                        backgroundColor: "rgba(16, 185, 129, 0.08)",
                        border: "1px solid rgba(16, 185, 129, 0.25)",
                        borderRadius: "var(--radius-md, 8px)",
                        padding: "0.85rem 1rem",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.75rem",
                        flexWrap: "wrap",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                        <FiCheckCircle size={22} style={{ color: "#059669", flexShrink: 0 }} />
                        <div>
                          <p style={{ margin: 0, fontWeight: "700", color: "#059669", fontSize: "0.9rem" }}>
                            {language === "ar"
                              ? `تم صرف مرتب شهر ${targetMonthInfo.monthName} بالكامل`
                              : `${targetMonthInfo.monthName} salary fully paid`}
                          </p>
                          <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                            {language === "ar"
                              ? "تم سداد كامل المستحقات والراتب الصافي بنجاح."
                              : "All entitlements and net salary have been paid in full."}
                          </span>
                        </div>
                      </div>
                      <span
                        style={{
                          backgroundColor: "rgba(16, 185, 129, 0.15)",
                          color: "#059669",
                          fontWeight: "700",
                          fontSize: "0.75rem",
                          padding: "4px 12px",
                          borderRadius: "50px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <FiCheckCircle size={12} />
                        {language === "ar" ? "مدفوع بالكامل" : "Fully Paid"}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                        gap: "0.75rem",
                        fontSize: "0.85rem",
                      }}
                    >
                      <div className="salary-status-mini-chip">
                        <span className="mini-chip-label">{language === "ar" ? "صافي المرتب المستحق" : "Net Salary"}</span>
                        <strong className="mini-chip-val" style={{ color: "var(--brand-purple, #6558d3)" }}>
                          {formatCurrency(salaryData.net_salary, language)}
                        </strong>
                      </div>
                      <div className="salary-status-mini-chip">
                        <span className="mini-chip-label">{language === "ar" ? "إجمالي المدفوع" : "Total Paid"}</span>
                        <strong className="mini-chip-val" style={{ color: "#059669" }}>
                          {formatCurrency(salaryData.paid_amount ?? salaryData.net_salary, language)}
                        </strong>
                      </div>
                      <div className="salary-status-mini-chip">
                        <span className="mini-chip-label">{language === "ar" ? "المبلغ المتبقي" : "Remaining"}</span>
                        <strong className="mini-chip-val" style={{ color: "var(--text-secondary)" }}>
                          {formatCurrency(0, language)}
                        </strong>
                      </div>
                    </div>
                  </div>
                ) : salaryData.status === "partially_paid" ? (
                  /* Case 3: Partially Paid */
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.75rem",
                    }}
                  >
                    <div
                      style={{
                        backgroundColor: "rgba(245, 158, 11, 0.08)",
                        border: "1px solid rgba(245, 158, 11, 0.25)",
                        borderRadius: "var(--radius-md, 8px)",
                        padding: "0.85rem 1rem",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.75rem",
                        flexWrap: "wrap",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                        <FiAlertCircle size={22} style={{ color: "#d97706", flexShrink: 0 }} />
                        <div>
                          <p style={{ margin: 0, fontWeight: "700", color: "#d97706", fontSize: "0.9rem" }}>
                            {language === "ar" ? "تم صرف جزء من المرتب" : "Partially paid salary"}
                          </p>
                          <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                            {language === "ar"
                              ? `تم سداد دفعة جزئية من مرتب شهر ${targetMonthInfo.monthName} وما زال هناك رصيد متبقي.`
                              : `A partial payment was recorded for ${targetMonthInfo.monthName}; balance remaining.`}
                          </span>
                        </div>
                      </div>
                      <span
                        style={{
                          backgroundColor: "rgba(245, 158, 11, 0.15)",
                          color: "#d97706",
                          fontWeight: "700",
                          fontSize: "0.75rem",
                          padding: "4px 12px",
                          borderRadius: "50px",
                        }}
                      >
                        {language === "ar" ? "مدفوع جزئياً" : "Partially Paid"}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                        gap: "0.75rem",
                        fontSize: "0.85rem",
                      }}
                    >
                      <div className="salary-status-mini-chip">
                        <span className="mini-chip-label">{language === "ar" ? "صافي المرتب" : "Net Salary"}</span>
                        <strong className="mini-chip-val" style={{ color: "var(--brand-purple, #6558d3)" }}>
                          {formatCurrency(salaryData.net_salary, language)}
                        </strong>
                      </div>
                      <div className="salary-status-mini-chip">
                        <span className="mini-chip-label">{language === "ar" ? "المبلغ المدفوع" : "Paid Amount"}</span>
                        <strong className="mini-chip-val" style={{ color: "#059669" }}>
                          {formatCurrency(salaryData.paid_amount, language)}
                        </strong>
                      </div>
                      <div className="salary-status-mini-chip">
                        <span className="mini-chip-label">{language === "ar" ? "المبلغ المتبقي" : "Remaining Amount"}</span>
                        <strong className="mini-chip-val" style={{ color: "#dc2626" }}>
                          {formatCurrency(salaryData.remaining_amount, language)}
                        </strong>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Case 2: Pending / Not Paid Yet */
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.75rem",
                    }}
                  >
                    <div
                      style={{
                        backgroundColor: "rgba(239, 68, 68, 0.08)",
                        border: "1px solid rgba(239, 68, 68, 0.25)",
                        borderRadius: "var(--radius-md, 8px)",
                        padding: "0.85rem 1rem",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.75rem",
                        flexWrap: "wrap",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                        <FiAlertTriangle size={22} style={{ color: "#dc2626", flexShrink: 0 }} />
                        <div>
                          <p style={{ margin: 0, fontWeight: "700", color: "#dc2626", fontSize: "0.9rem" }}>
                            {language === "ar" ? "لم يتم صرف المرتب بعد" : "Salary not paid yet"}
                          </p>
                          <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                            {language === "ar"
                              ? `مرتب شهر ${targetMonthInfo.monthName} مستحق بالكامل ولم يتم تسجيل أي دفعة له حتى الآن.`
                              : `Salary for ${targetMonthInfo.monthName} is due and no payments have been recorded yet.`}
                          </span>
                        </div>
                      </div>
                      <span
                        style={{
                          backgroundColor: "rgba(239, 68, 68, 0.15)",
                          color: "#dc2626",
                          fontWeight: "700",
                          fontSize: "0.75rem",
                          padding: "4px 12px",
                          borderRadius: "50px",
                        }}
                      >
                        {language === "ar" ? "معلّق (لم يصرف)" : "Pending"}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                        gap: "0.75rem",
                        fontSize: "0.85rem",
                      }}
                    >
                      <div className="salary-status-mini-chip">
                        <span className="mini-chip-label">{language === "ar" ? "صافي المرتب المستحق" : "Net Salary Due"}</span>
                        <strong className="mini-chip-val" style={{ color: "var(--brand-purple, #6558d3)" }}>
                          {formatCurrency(salaryData.net_salary, language)}
                        </strong>
                      </div>
                      <div className="salary-status-mini-chip">
                        <span className="mini-chip-label">{language === "ar" ? "المبلغ المتبقي" : "Remaining Amount"}</span>
                        <strong className="mini-chip-val" style={{ color: "#dc2626" }}>
                          {formatCurrency(salaryData.remaining_amount ?? salaryData.net_salary, language)}
                        </strong>
                      </div>
                      <div className="salary-status-mini-chip">
                        <span className="mini-chip-label">{language === "ar" ? "المبلغ المدفوع" : "Paid Amount"}</span>
                        <strong className="mini-chip-val" style={{ color: "var(--text-secondary)" }}>
                          {formatCurrency(salaryData.paid_amount || 0, language)}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Card 2: Contact & Emergency Info */}
              <div className="details-section-card">
                <h3
                  className="details-section-title"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    textAlign: isRTL ? "right" : "left",
                    justifyContent: "flex-start",
                  }}
                >
                  <FiMapPin />
                  {language === "ar" ? "بيانات الاتصال والعنوان" : "Contact & Address"}
                </h3>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: "1rem",
                    fontSize: "0.85rem",
                    textAlign: isRTL ? "right" : "left",
                  }}
                >
                  <div style={{ textAlign: isRTL ? "right" : "left" }}>
                    <span
                      style={{
                        display: "block",
                        color: "var(--text-secondary)",
                        fontSize: "0.75rem",
                        marginBottom: "4px",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {language === "ar" ? "العنوان" : "Address"}
                    </span>
                    <strong
                      style={{
                        color: "var(--text-primary)",
                        display: "block",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {data.address || "—"}
                    </strong>
                  </div>

                  <div style={{ textAlign: isRTL ? "right" : "left" }}>
                    <span
                      style={{
                        display: "block",
                        color: "var(--text-secondary)",
                        fontSize: "0.75rem",
                        marginBottom: "4px",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {language === "ar" ? "الهاتف" : "Phone"}
                    </span>
                    <strong
                      style={{
                        color: "var(--text-primary)",
                        display: "block",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {data.phone || "—"}
                    </strong>
                  </div>

                  <div style={{ textAlign: isRTL ? "right" : "left" }}>
                    <span
                      style={{
                        display: "block",
                        color: "var(--text-secondary)",
                        fontSize: "0.75rem",
                        marginBottom: "4px",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {language === "ar" ? "البريد الإلكتروني" : "Email"}
                    </span>
                    <strong
                      style={{
                        color: "var(--text-primary)",
                        wordBreak: "break-all",
                        display: "block",
                        textAlign: isRTL ? "right" : "left",
                      }}
                    >
                      {data.email || "—"}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Card 3: Notes (if available) */}
              {(data.notes || data.remarks) && (
                <div className="details-section-card" style={{ textAlign: isRTL ? "right" : "left" }}>
                  <h3
                    className="details-section-title"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      textAlign: isRTL ? "right" : "left",
                      justifyContent: "flex-start",
                    }}
                  >
                    <FiFileText />
                    {language === "ar" ? "الملاحظات" : "Notes"}
                  </h3>
                  <p
                    style={{
                      fontSize: "0.85rem",
                      color: "var(--text-primary)",
                      whiteSpace: "pre-wrap",
                      textAlign: isRTL ? "right" : "left",
                      margin: 0,
                    }}
                  >
                    {data.notes || data.remarks}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
