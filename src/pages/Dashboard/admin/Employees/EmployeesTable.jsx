import { useState, useRef } from "react";
import { FiMoreVertical, FiEye, FiEdit2 } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import {
  getEmploymentStatusLabel,
  formatDate,
} from "./employeeUtils";

function EmployeeTableRow({ employee, onViewDetails, onEdit, language }) {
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
    <tr>
      {/* 1. Employee: Avatar & Name */}
      <td>
        <div className="user-user-cell">
          {employee.image ? (
            <img src={employee.image} alt={employee.name} className="user-avatar" />
          ) : (
            <div className="user-avatar-placeholder">{initials}</div>
          )}
          <div className="user-name-sub">
            <span className="user-full-name">{employee.name}</span>
          </div>
        </div>
      </td>

      {/* 2. Email */}
      <td>{employee.email}</td>

      {/* 3. Phone */}
      <td>{employee.phone || "—"}</td>

      {/* 4. Job Title */}
      <td>{employee.job_title || "—"}</td>

      {/* 5. Hire Date */}
      <td>{formatDate(employee.hire_date || employee.created_at, language)}</td>

      {/* 6. Employment Status */}
      <td>
        <span className={`badge-employment ${empStatusClass}`}>
          {getEmploymentStatusLabel(employee.employment_status, language)}
        </span>
      </td>

      {/* 7. Account Status */}
      <td>
        <span className={`status-badge ${isAccountActive ? "active" : "inactive"}`}>
          {isAccountActive
            ? (language === "ar" ? "نشط" : "Active")
            : (language === "ar" ? "غير نشط" : "Inactive")}
        </span>
      </td>

      {/* 8. Actions Menu (Three dots) */}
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
      </td>
    </tr>
  );
}

export default function EmployeesTable({
  employees = [],
  onViewDetails,
  onEdit,
  language,
}) {
  return (
    <div className="table-responsive-wrapper">
      <table className="dashboard-employees-table">
        <thead>
          <tr>
            <th>{language === "ar" ? "الموظف" : "Employee"}</th>
            <th>{language === "ar" ? "البريد الإلكتروني" : "Email"}</th>
            <th>{language === "ar" ? "الهاتف" : "Phone"}</th>
            <th>{language === "ar" ? "الوظيفة" : "Job Title"}</th>
            <th>{language === "ar" ? "تاريخ التعيين" : "Hire Date"}</th>
            <th>{language === "ar" ? "حالة العمل" : "Employment Status"}</th>
            <th>{language === "ar" ? "حالة الحساب" : "Account Status"}</th>
            <th>{language === "ar" ? "الخيارات" : "Actions"}</th>
          </tr>
        </thead>
        <tbody>
          {employees.map((emp) => (
            <EmployeeTableRow
              key={emp.id}
              employee={emp}
              onViewDetails={onViewDetails}
              onEdit={onEdit}
              language={language}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
