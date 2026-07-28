import React, { useState, useRef } from "react";
import { FiMoreVertical, FiEye, FiEdit2, FiToggleLeft, FiKey, FiTrash2 } from "react-icons/fi";
import FloatingDropdown from "../../../components/FloatingDropdown/FloatingDropdown";

function TableRow({ admin, onViewDetails, onEdit, onDelete, user, language }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);
  const initials = admin.name ? admin.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) : "AD";

  const toggleDropdown = (e) => {
    e.stopPropagation();
    setShowDropdown(!showDropdown);
  };

  const isActive = admin.status === 1 || admin.status === "active" || admin.status === true;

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
        <div className="admin-user-cell">
          {admin.image ? (
            <img src={admin.image} alt={admin.name} className="admin-avatar" />
          ) : (
            <div className="admin-avatar-placeholder">{initials}</div>
          )}
          <div className="admin-name-sub">
            <span className="admin-full-name">{admin.name}</span>
            <span className="admin-role-badge">
              {admin.role === "manager" ? (language === "ar" ? "مدير عام" : "Manager") : (language === "ar" ? "مشرف" : "Admin")}
            </span>
          </div>
        </div>
      </td>

      {/* Email */}
      <td>{admin.email}</td>

      {/* Phone */}
      <td>{admin.phone || "—"}</td>

      {/* Status */}
      <td>
        <span className={`status-badge ${isActive ? "active" : "inactive"}`}>
          {isActive ? (language === "ar" ? "نشط" : "Active") : (language === "ar" ? "غير نشط" : "Inactive")}
        </span>
      </td>

      {/* Created Date */}
      <td>{formatDate(admin.created_at || admin.createdAt)}</td>

      {/* Future-Ready Actions Dropdown Column */}
      <td>
        <div className="actions-menu-container">
          <button 
            type="button" 
            className="actions-trigger-btn"
            ref={triggerRef}
            onClick={toggleDropdown}
            aria-label="Actions"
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
                onViewDetails(admin);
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
                onEdit(admin);
              }}
            >
              <FiEdit2 size={14} />
              <span>{language === "ar" ? "تعديل البيانات" : "Edit Admin"}</span>
            </button>
            
            {admin.id !== user?.id && (
              <button 
                type="button" 
                className="actions-dropdown-item danger"
                onClick={() => {
                  setShowDropdown(false);
                  onDelete(admin, triggerRef);
                }}
              >
                <FiTrash2 size={14} />
                <span>{language === "ar" ? "حذف الحساب" : "Delete Admin"}</span>
              </button>
            )}
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function AdminsTable({ admins, onViewDetails, onEdit, onDelete, user, language }) {
  return (
    <div className="table-responsive-wrapper">
      <table className="dashboard-admins-table">
        <thead>
          <tr>
            <th>{language === "ar" ? "المدير" : "Admin"}</th>
            <th>{language === "ar" ? "البريد الإلكتروني" : "Email"}</th>
            <th>{language === "ar" ? "الهاتف" : "Phone"}</th>
            <th>{language === "ar" ? "الحالة" : "Status"}</th>
            <th>{language === "ar" ? "تاريخ الإنشاء" : "Created Date"}</th>
            <th>{language === "ar" ? "الخيارات" : "Actions"}</th>
          </tr>
        </thead>
        <tbody>
          {admins.map((admin) => (
            <TableRow 
              key={admin.id} 
              admin={admin} 
              onViewDetails={onViewDetails} 
              onEdit={onEdit} 
              onDelete={onDelete}
              user={user}
              language={language} 
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
