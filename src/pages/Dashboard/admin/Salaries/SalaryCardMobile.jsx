import { useState, useRef } from "react";
import {
  FiMoreVertical,
  FiEye,
  FiEdit2,
  FiCreditCard,
  FiCheckCircle,
} from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import {
  formatCurrency,
  formatSalaryMonth,
  getSalaryStatusBadge,
} from "./salaryUtils";

export default function SalaryCardMobile({
  salary,
  onViewDetails,
  onEdit,
  onRecordPayment,
  onDirectPay,
  language,
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const toggleDropdown = (e) => {
    e.stopPropagation();
    setShowDropdown((prev) => !prev);
  };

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

  const statusInfo = getSalaryStatusBadge(salary.status, language);
  const remaining = Number(salary.remaining_amount ?? 0);
  const isFullyPaid = remaining <= 0 || salary.status === "paid";

  return (
    <div className="salary-mobile-card">
      {/* Header: Employee Info & Actions Menu */}
      <div className="card-header-row">
        <div className="user-user-cell">
          {emp.image ? (
            <img src={emp.image} alt={emp.name} className="user-avatar" />
          ) : (
            <div className="user-avatar-placeholder">{initials}</div>
          )}
          <div className="user-name-sub">
            <span className="user-full-name">{emp.name || `Employee #${salary.employee_id}`}</span>
            <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
              {emp.employee_number ? `${emp.employee_number}` : `#${salary.employee_id}`}
              {emp.job_title ? ` • ${emp.job_title}` : ""}
            </span>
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
                if (onViewDetails) onViewDetails(salary);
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

            {/* Edit Record - hidden if status is paid / fully paid */}
            {salary.status !== "paid" && !isFullyPaid && (
              <button
                type="button"
                className="actions-dropdown-item"
                onClick={() => {
                  setShowDropdown(false);
                  if (onEdit) onEdit(salary);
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
                <span>{language === "ar" ? "تعديل السجل" : "Edit Record"}</span>
              </button>
            )}

            {!isFullyPaid && (
              <button
                type="button"
                className="actions-dropdown-item"
                onClick={() => {
                  setShowDropdown(false);
                  if (onRecordPayment) onRecordPayment(salary);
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
                  color: "#059669",
                }}
              >
                <FiCreditCard size={14} />
                <span>{language === "ar" ? "تسجيل دفعة" : "Record Payment"}</span>
              </button>
            )}

            {!isFullyPaid && (
              <button
                type="button"
                className="actions-dropdown-item"
                onClick={() => {
                  setShowDropdown(false);
                  if (onDirectPay) onDirectPay(salary);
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
                  color: "var(--brand-purple, #6558d3)",
                }}
              >
                <FiCheckCircle size={14} />
                <span>{language === "ar" ? "دفع مباشر" : "Direct Pay"}</span>
              </button>
            )}
          </FloatingDropdown>
        </div>
      </div>

      {/* Body Info */}
      <div className="card-body-info">
        <div className="info-item">
          <span className="info-label">{language === "ar" ? "الشهر" : "Month"}:</span>
          <span className="info-value">
            {formatSalaryMonth(salary.salary_month, language)}
          </span>
        </div>

        <div className="info-item">
          <span className="info-label">{language === "ar" ? "الراتب الأساسي" : "Base Salary"}:</span>
          <span className="info-value">{formatCurrency(salary.base_salary, language)}</span>
        </div>

        <div className="info-item">
          <span className="info-label">{language === "ar" ? "المكافآت" : "Bonuses"}:</span>
          <span className="info-value" style={{ color: "#059669" }}>
            +{formatCurrency(salary.bonuses || 0, language)}
          </span>
        </div>

        <div className="info-item">
          <span className="info-label">{language === "ar" ? "الخصومات" : "Deductions"}:</span>
          <span className="info-value" style={{ color: "#dc2626" }}>
            -{formatCurrency(salary.deductions || 0, language)}
          </span>
        </div>

        <div className="info-item">
          <span className="info-label">{language === "ar" ? "صافي المرتب" : "Net Salary"}:</span>
          <span className="info-value" style={{ color: "var(--brand-purple, #6558d3)", fontWeight: "800" }}>
            {formatCurrency(salary.net_salary, language)}
          </span>
        </div>

        <div className="info-item">
          <span className="info-label">{language === "ar" ? "المدفوع" : "Paid"}:</span>
          <span className="info-value" style={{ color: "#059669" }}>
            {formatCurrency(salary.paid_amount || 0, language)}
          </span>
        </div>

        <div className="info-item">
          <span className="info-label">{language === "ar" ? "المتبقي" : "Remaining"}:</span>
          <span className="info-value" style={{ color: remaining > 0 ? "#dc2626" : "inherit" }}>
            {formatCurrency(remaining, language)}
          </span>
        </div>

        <div className="info-item" style={{ marginTop: "4px" }}>
          <span className="info-label">{language === "ar" ? "الحالة" : "Status"}:</span>
          <span className={statusInfo.className}>{statusInfo.label}</span>
        </div>
      </div>
    </div>
  );
}

