import { useState, useRef } from "react";
import { FiMoreVertical, FiEye, FiEdit2 } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import {
  getEmploymentStatusLabel,
  formatDate,
} from "./employeeUtils";

export default function EmployeeCardMobile({
  employee,
  onViewDetails,
  onEdit,
  language,
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const toggleDropdown = (e) => {
    e.stopPropagation();
    setShowDropdown(!showDropdown);
  };

  const initials = employee.name
    ? employee.name.split(" ").filter(Boolean).map(n => n[0]).join("").toUpperCase().slice(0, 2)
    : "EM";

  const isAccountActive = employee.is_active !== undefined
    ? Boolean(employee.is_active)
    : (employee.status === 1 || employee.status === "active" || employee.status === true);

  const empStatusClass = employee.employment_status
    ? String(employee.employment_status).toLowerCase()
    : "active";

  return (
    <div className="user-mobile-card">
      {/* Header Row: Avatar, Name, Job Title & Actions Menu */}
      <div className="card-header-row">
        <div className="user-user-cell">
          {employee.image ? (
            <img src={employee.image} alt={employee.name} className="user-avatar" />
          ) : (
            <div className="user-avatar-placeholder">{initials}</div>
          )}
          <div className="user-name-sub">
            <span className="user-full-name">{employee.name}</span>
            {employee.job_title && (
              <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                {employee.job_title}
              </span>
            )}
          </div>
        </div>

        {/* Actions Dropdown */}
        <div className="actions-menu-container" style={{ position: "relative" }}>
          <button
            type="button"
            className="actions-trigger-btn"
            ref={triggerRef}
            onClick={toggleDropdown}
            aria-label="Actions"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--text-secondary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "4px",
            }}
          >
            <FiMoreVertical size={16} />
          </button>

          <FloatingDropdown
            triggerRef={triggerRef}
            isOpen={showDropdown}
            onClose={() => setShowDropdown(false)}
            dir={language === "ar" ? "rtl" : "ltr"}
          >
            <button
              type="button"
              className="actions-dropdown-item"
              onClick={() => {
                setShowDropdown(false);
                if (onViewDetails) onViewDetails(employee);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                width: "100%",
                padding: "0.5rem 1rem",
                border: "none",
                background: "none",
                cursor: "pointer",
                fontSize: "0.85rem",
                color: "var(--text-primary)",
              }}
            >
              <FiEye size={14} />
              <span>{language === "ar" ? "عرض التفاصيل" : "View Details"}</span>
            </button>

            <button
              type="button"
              className="actions-dropdown-item"
              onClick={() => {
                setShowDropdown(false);
                if (onEdit) onEdit(employee);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                width: "100%",
                padding: "0.5rem 1rem",
                border: "none",
                background: "none",
                cursor: "pointer",
                fontSize: "0.85rem",
                color: "var(--text-primary)",
              }}
            >
              <FiEdit2 size={14} />
              <span>{language === "ar" ? "تعديل" : "Edit"}</span>
            </button>
          </FloatingDropdown>
        </div>
      </div>

      {/* Body Info */}
      <div className="card-body-info">
        <div className="info-item">
          <span className="info-label">{language === "ar" ? "البريد الإلكتروني" : "Email"}:</span>
          <span className="info-value">{employee.email}</span>
        </div>

        <div className="info-item">
          <span className="info-label">{language === "ar" ? "الهاتف" : "Phone"}:</span>
          <span className="info-value">{employee.phone || "—"}</span>
        </div>

        <div className="info-item">
          <span className="info-label">{language === "ar" ? "الوظيفة" : "Job Title"}:</span>
          <span className="info-value" style={{ fontWeight: "600" }}>{employee.job_title || "—"}</span>
        </div>

        <div className="info-item">
          <span className="info-label">{language === "ar" ? "تاريخ التعيين" : "Hire Date"}:</span>
          <span className="info-value">{formatDate(employee.hire_date || employee.created_at, language)}</span>
        </div>

        <div className="info-item">
          <span className="info-label">{language === "ar" ? "حالة العمل" : "Employment Status"}:</span>
          <span className={`badge-employment ${empStatusClass}`}>
            {getEmploymentStatusLabel(employee.employment_status, language)}
          </span>
        </div>

        <div className="info-item">
          <span className="info-label">{language === "ar" ? "حالة الحساب" : "Account Status"}:</span>
          <span className={`status-badge ${isAccountActive ? "active" : "inactive"}`}>
            {isAccountActive
              ? (language === "ar" ? "نشط" : "Active")
              : (language === "ar" ? "غير نشط" : "Inactive")}
          </span>
        </div>
      </div>
    </div>
  );
}
