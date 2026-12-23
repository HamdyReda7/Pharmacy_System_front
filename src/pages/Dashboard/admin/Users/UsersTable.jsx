import { useState, useRef } from "react";
import { FiMoreVertical, FiEye, FiEdit2 } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import { useAuth } from "../../../../context/AuthContext";
import UserStatusModal from "./UserStatusModal";

function TableRow({ user, onViewDetails, onEditStatus, language }) {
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

            <button 
              type="button" 
              className="actions-dropdown-item"
              onClick={() => {
                setShowDropdown(false);
                onEditStatus(user);
              }}
              style={{ display: "flex", alignItems: "center", gap: "8px", width: "100%", padding: "0.5rem 1rem", border: "none", background: "none", cursor: "pointer", fontSize: "0.85rem", color: "var(--text-primary)" }}
            >
              <FiEdit2 size={14} />
              <span>{language === "ar" ? "تعديل الحالة" : "Edit Status"}</span>
            </button>
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function UsersTable({ users = [], onViewDetails, onEditStatus: propOnEditStatus, language }) {
  const { token } = useAuth();
  const [statusOverrides, setStatusOverrides] = useState({});
  const [selectedStatusUser, setSelectedStatusUser] = useState(null);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);

  const handleOpenStatusModal = (user) => {
    if (propOnEditStatus) {
      propOnEditStatus(user);
      return;
    }

    // Pass current effective status to modal
    const overrideStatus = statusOverrides[user.id];
    const userWithCurrentStatus = overrideStatus !== undefined
      ? { ...user, status: overrideStatus, is_active: overrideStatus }
      : user;

    setSelectedStatusUser(userWithCurrentStatus);
    setIsStatusModalOpen(true);
  };

  const handleCloseStatusModal = () => {
    setSelectedStatusUser(null);
    setIsStatusModalOpen(false);
  };

  const handleStatusUpdated = (userId, newStatus) => {
    // Update local override state to re-render row immediately without refresh
    setStatusOverrides((prev) => ({
      ...prev,
      [userId]: newStatus,
    }));

    // Keep source user reference updated if applicable
    const orig = (users || []).find((u) => u.id === userId);
    if (orig) {
      orig.status = newStatus;
      orig.is_active = newStatus;
    }
  };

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
          {users.map((user) => {
            const overrideStatus = statusOverrides[user.id];
            const effectiveUser = overrideStatus !== undefined
              ? { ...user, status: overrideStatus, is_active: overrideStatus }
              : user;

            return (
              <TableRow 
                key={user.id} 
                user={effectiveUser} 
                onViewDetails={onViewDetails}
                onEditStatus={handleOpenStatusModal}
                language={language} 
              />
            );
          })}
        </tbody>
      </table>

      {/* User Status Modal (rendered locally only when no external onEditStatus is passed) */}
      {!propOnEditStatus && isStatusModalOpen && (
        <UserStatusModal
          key={selectedStatusUser?.id}
          user={selectedStatusUser}
          isOpen={isStatusModalOpen}
          onClose={handleCloseStatusModal}
          onStatusUpdated={handleStatusUpdated}
          token={token}
          language={language}
        />
      )}
    </div>
  );
}
