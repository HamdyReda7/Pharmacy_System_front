import React, { useState, useRef } from "react";
import { FiMoreVertical, FiEye } from "react-icons/fi";
import FloatingDropdown from "../../../components/FloatingDropdown/FloatingDropdown";

function TableRow({ user, onViewDetails, language }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const toggleDropdown = (e) => {
    e.stopPropagation();
    setShowDropdown(!showDropdown);
  };

  const initials = user.name ? user.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) : "US";
  const isActive = user.status === 1 || user.status === "active" || user.status === true;

  const formatDate = (dateString) => {
    if (!dateString) return "";
    try {
      const options = { year: "numeric", month: "short", day: "numeric" };
      return new Date(dateString).toLocaleDateString(language === "ar" ? "ar-EG" : "en-US", options);
    } catch {
      return dateString;
    }
  };

  return (
    <tr>
      {/* Avatar & Name */}
      <td>
        <div className="user-user-cell">
          {user.image ? (
            <img src={user.image} alt={user.name} className="user-avatar" />
          ) : (
            <div className="user-avatar-placeholder">{initials}</div>
          )}
          <div className="user-name-sub">
            <span className="user-full-name">{user.name}</span>
          </div>
        </div>
      </td>

      {/* Email */}
      <td>{user.email}</td>

      {/* Phone */}
      <td>{user.phone || "—"}</td>

      {/* Status */}
      <td>
        <span className={`status-badge ${isActive ? "active" : "inactive"}`}>
          {isActive ? (language === "ar" ? "نشط" : "Active") : (language === "ar" ? "غير نشط" : "Inactive")}
        </span>
      </td>

      {/* Created Date */}
      <td>{formatDate(user.created_at || user.createdAt)}</td>

      {/* Actions */}
      <td>
        <div className="actions-menu-container" style={{ position: "relative" }}>
          <button 
            type="button" 
            className="actions-trigger-btn"
            ref={triggerRef}
            onClick={toggleDropdown}
            aria-label="Actions"
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-secondary)" }}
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
                onViewDetails(user);
              }}
              style={{ display: "flex", alignItems: "center", gap: "8px", width: "100%", padding: "0.5rem 1rem", border: "none", background: "none", cursor: "pointer", fontSize: "0.85rem", color: "var(--text-primary)" }}
            >
              <FiEye size={14} />
              <span>{language === "ar" ? "عرض التفاصيل" : "View Details"}</span>
            </button>
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function UsersTable({ users, onViewDetails, language }) {
  return (
    <div className="table-responsive-wrapper">
      <table className="dashboard-users-table">
        <thead>
          <tr>
            <th>{language === "ar" ? "المستخدم" : "User"}</th>
            <th>{language === "ar" ? "البريد الإلكتروني" : "Email"}</th>
            <th>{language === "ar" ? "الهاتف" : "Phone"}</th>
            <th>{language === "ar" ? "الحالة" : "Status"}</th>
            <th>{language === "ar" ? "تاريخ الإنشاء" : "Created Date"}</th>
            <th>{language === "ar" ? "الخيارات" : "Actions"}</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <TableRow 
              key={user.id} 
              user={user} 
              onViewDetails={onViewDetails} 
              language={language} 
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
