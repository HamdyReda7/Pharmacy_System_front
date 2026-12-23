import { useState, useRef } from "react";
import { FiMoreVertical, FiEye, FiEdit2 } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";

export default function UserCardMobile({ user, onViewDetails, onEditStatus, language }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const toggleDropdown = (e) => {
    e.stopPropagation();
    setShowDropdown(!showDropdown);
  };

  const initials = user.name ? user.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) : "US";
  const isActive = user.is_active !== undefined
    ? Boolean(user.is_active)
    : (user.status === 1 || user.status === "active" || user.status === true);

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
    <div className="user-mobile-card">
      <div className="card-header-row">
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

        {/* Actions Dropdown */}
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

            <button 
              type="button" 
              className="actions-dropdown-item"
              onClick={() => {
                setShowDropdown(false);
                if (onEditStatus) onEditStatus(user);
              }}
              style={{ display: "flex", alignItems: "center", gap: "8px", width: "100%", padding: "0.5rem 1rem", border: "none", background: "none", cursor: "pointer", fontSize: "0.85rem", color: "var(--text-primary)" }}
            >
              <FiEdit2 size={14} />
              <span>{language === "ar" ? "تعديل الحالة" : "Edit Status"}</span>
            </button>
          </FloatingDropdown>
        </div>
      </div>

      <div className="card-body-info">
        <div className="info-item">
          <span className="info-label">{language === "ar" ? "البريد الإلكتروني" : "Email"}:</span>
          <span className="info-value">{user.email}</span>
        </div>
        <div className="info-item">
          <span className="info-label">{language === "ar" ? "الهاتف" : "Phone"}:</span>
          <span className="info-value">{user.phone || "—"}</span>
        </div>
        <div className="info-item">
          <span className="info-label">{language === "ar" ? "الحالة" : "Status"}:</span>
          <span className={`status-badge ${isActive ? "active" : "inactive"}`}>
            {isActive ? (language === "ar" ? "نشط" : "Active") : (language === "ar" ? "غير نشط" : "Inactive")}
          </span>
        </div>
        <div className="info-item">
          <span className="info-label">{language === "ar" ? "تاريخ الإنشاء" : "Created Date"}:</span>
          <span className="info-value">{formatDate(user.created_at || user.createdAt)}</span>
        </div>
      </div>
    </div>
  );
}
