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

function SalaryTableRow({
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
    <tr>
      {/* 1. Employee: Avatar, Name & Number */}
      <td>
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
      </td>

      {/* 2. Salary Month */}
      <td>
        <strong style={{ color: "var(--text-primary)" }}>
          {formatSalaryMonth(salary.salary_month, language)}
        </strong>
      </td>

      {/* 3. Base Salary */}
      <td>{formatCurrency(salary.base_salary, language)}</td>

      {/* 4. Bonuses & Deductions */}
      <td>
        <div style={{ display: "flex", flexDirection: "column", gap: "2px", fontSize: "0.8rem" }}>
          <span style={{ color: "#059669", fontWeight: "600" }}>
            +{formatCurrency(salary.bonuses || 0, language)}
          </span>
          <span style={{ color: "#dc2626", fontWeight: "600" }}>
            -{formatCurrency(salary.deductions || 0, language)}
          </span>
        </div>
      </td>

      {/* 5. Net Salary */}
      <td>
        <strong style={{ color: "var(--brand-purple, #6558d3)", fontSize: "0.95rem" }}>
          {formatCurrency(salary.net_salary, language)}
        </strong>
      </td>

      {/* 6. Paid & Remaining */}
      <td>
        <div style={{ display: "flex", flexDirection: "column", gap: "2px", fontSize: "0.8rem" }}>
          <span style={{ color: "#059669", fontWeight: "600" }}>
            {language === "ar" ? "مدفوع:" : "Paid:"} {formatCurrency(salary.paid_amount || 0, language)}
          </span>
          <span
            style={{
              color: remaining > 0 ? "#dc2626" : "var(--text-secondary)",
              fontWeight: remaining > 0 ? "700" : "500",
            }}
          >
            {language === "ar" ? "متبقي:" : "Rem:"} {formatCurrency(remaining, language)}
          </span>
        </div>
      </td>

      {/* 7. Status */}
      <td>
        <span className={statusInfo.className}>{statusInfo.label}</span>
      </td>

      {/* 8. Actions Menu */}
      <td>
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
            {/* View Details */}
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

            {/* Record Payment (/payments) */}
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

            {/* Direct Pay (/pay) */}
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
      </td>
    </tr>
  );
}

export default function SalariesTable({
  salaries,
  onViewDetails,
  onEdit,
  onRecordPayment,
  onDirectPay,
  language,
}) {
  return (
    <div className="table-responsive-wrapper">
      <table className="dashboard-salaries-table">
        <thead>
          <tr>
            <th>{language === "ar" ? "الموظف" : "Employee"}</th>
            <th>{language === "ar" ? "الشهر" : "Month"}</th>
            <th>{language === "ar" ? "الراتب الأساسي" : "Base Salary"}</th>
            <th>{language === "ar" ? "المكافآت / الخصومات" : "Bonuses / Deductions"}</th>
            <th>{language === "ar" ? "صافي المرتب" : "Net Salary"}</th>
            <th>{language === "ar" ? "المدفوع / المتبقي" : "Paid / Remaining"}</th>
            <th>{language === "ar" ? "الحالة" : "Status"}</th>
            <th>{language === "ar" ? "الخيارات" : "Actions"}</th>
          </tr>
        </thead>
        <tbody>
          {salaries.map((salary) => (
            <SalaryTableRow
              key={salary.id}
              salary={salary}
              onViewDetails={onViewDetails}
              onEdit={onEdit}
              onRecordPayment={onRecordPayment}
              onDirectPay={onDirectPay}
              language={language}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

