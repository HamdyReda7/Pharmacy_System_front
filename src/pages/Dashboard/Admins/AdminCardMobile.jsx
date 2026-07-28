import React, { useState, useRef } from "react";
import { FiMoreVertical, FiEye, FiEdit2, FiToggleLeft, FiKey, FiTrash2 } from "react-icons/fi";
import FloatingDropdown from "../../../components/FloatingDropdown/FloatingDropdown";

export default function AdminCardMobile({ admin, onViewDetails, onEdit, onDelete, user, language, t }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);
  const isRTL = language === "ar";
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
    <div className="admin-mobile-card">
      <div className="card-header-row">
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

        {/* Future-Ready Actions Dropdown */}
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
      </div>

      <div className="card-body-info">
        <div className="info-item">
          <span className="info-label">{language === "ar" ? "البريد الإلكتروني" : "Email"}:</span>
          <span className="info-value">{admin.email}</span>
        </div>
        <div className="info-item">
          <span className="info-label">{language === "ar" ? "الهاتف" : "Phone"}:</span>
          <span className="info-value">{admin.phone || "—"}</span>
        </div>
        <div className="info-item">
          <span className="info-label">{language === "ar" ? "الحالة" : "Status"}:</span>
          <span className={`status-badge ${isActive ? "active" : "inactive"}`}>
            {isActive ? (language === "ar" ? "نشط" : "Active") : (language === "ar" ? "غير نشط" : "Inactive")}
          </span>
        </div>
        <div className="info-item">
          <span className="info-label">{language === "ar" ? "تاريخ الإنشاء" : "Created"}:</span>
          <span className="info-value">{formatDate(admin.created_at || admin.createdAt)}</span>
        </div>
      </div>
    </div>
  );
}
