import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { FiX, FiAlertTriangle, FiLoader } from "react-icons/fi";
import { userService } from "../../../../services/userService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import useTranslation from "../../../../hooks/useTranslation";

export default function UserStatusModal({ user, isOpen, onClose, onStatusUpdated, token, language }) {
  const { t } = useTranslation();
  const modalRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isRTL = language === "ar";

  const isActive = user?.is_active !== undefined
    ? Boolean(user.is_active)
    : (user?.status === 1 || user?.status === "active" || user?.status === true);

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "US";

  // Accessibility: Focus trap & Escape key handler
  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      const closeBtn = modalRef.current?.querySelector(".admin-modal-close-btn");
      if (closeBtn) closeBtn.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (!loading) onClose();
        return;
      }
      if (e.key === "Tab") {
        if (!modalRef.current) return;
        const focusableElements = modalRef.current.querySelectorAll("button:not([disabled])");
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
  }, [isOpen, onClose, loading]);

  if (!isOpen || !user) return null;

  const handleToggle = async () => {
    if (loading || !user?.id || !token) return;
    const newStatus = !isActive;
    setLoading(true);
    setError("");

    try {
      const response = await userService.updateUserStatus(
        user.id,
        newStatus,
        token,
        language
      );
      if (response && response.success !== false) {
        if (onStatusUpdated) {
          onStatusUpdated(user.id, newStatus, response?.message);
        }
        onClose();
      } else {
        throw new Error(
          resolveLocalizedMessage(
            response?.message,
            t("customersPage.statusUpdateError"),
            language
          )
        );
      }
    } catch (err) {
      console.error("Error updating user status:", err);
      const msg = resolveLocalizedMessage(
        err.response?.data?.message || err?.message,
        t("customersPage.statusUpdateError"),
        language
      );
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      className="admin-modal-overlay"
      onClick={() => {
        if (!loading) onClose();
      }}
      role="dialog"
      aria-modal="true"
      style={{ display: "flex", zIndex: 10500 }}
    >
      <div
        className="admin-modal-content user-status-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Modal Header */}
        <div className="admin-modal-header">
          <h3>{language === "ar" ? "تعديل حالة المستخدم" : "Edit User Status"}</h3>
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            disabled={loading}
            aria-label="Close modal"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
          
          {/* User Details Card */}
          <div className="details-section-card" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <div className="user-user-cell" style={{ marginBottom: "0.25rem" }}>
              {user.image ? (
                <img src={user.image} alt={user.name} className="user-avatar" />
              ) : (
                <div className="user-avatar-placeholder">{initials}</div>
              )}
              <div className="user-name-sub">
                <span className="user-full-name" style={{ fontSize: "1rem" }}>{user.name}</span>
                <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", wordBreak: "break-all" }}>
                  {user.email}
                </span>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", borderTop: "1px solid var(--border-light)", paddingTop: "0.75rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.85rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>
                  {language === "ar" ? "البريد الإلكتروني" : "Email"}
                </span>
                <span style={{ fontWeight: "600", color: "var(--text-primary)", wordBreak: "break-all" }}>
                  {user.email}
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.85rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>
                  {language === "ar" ? "رقم الهاتف" : "Phone"}
                </span>
                <span style={{ fontWeight: "600", color: "var(--text-primary)" }}>
                  {user.phone || "—"}
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.85rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>
                  {language === "ar" ? "الحالة الحالية" : "Current Status"}
                </span>
                <span className={`status-badge ${isActive ? "active" : "inactive"}`}>
                  {isActive ? (language === "ar" ? "نشط" : "Active") : (language === "ar" ? "غير نشط" : "Inactive")}
                </span>
              </div>
            </div>
          </div>

          {/* Toggle Action Card */}
          <div className="status-toggle-card">
            <div>
              <span style={{ display: "block", fontWeight: "700", fontSize: "0.9rem", color: "var(--text-primary)" }}>
                {language === "ar" ? "تغيير حالة الحساب" : "Change Account Status"}
              </span>
              <span style={{ display: "block", fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: "2px" }}>
                {isActive
                  ? (language === "ar" ? "الحساب نشط (اضغط للتعطيل)" : "Account is active (click to deactivate)")
                  : (language === "ar" ? "الحساب غير نشط (اضغط للتفعيل)" : "Account is inactive (click to activate)")}
              </span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              disabled={loading}
              onClick={handleToggle}
              className={`status-switch-btn ${isActive ? "active" : "inactive"}`}
              title={
                isActive
                  ? (language === "ar" ? "تعطيل الحساب" : "Deactivate account")
                  : (language === "ar" ? "تفعيل الحساب" : "Activate account")
              }
            >
              <span className="status-switch-label">
                {isActive ? "ON" : "OFF"}
              </span>
              <span className="status-switch-knob">
                {loading ? (
                  <FiLoader
                    className="animate-spin"
                    size={14}
                    style={{ color: isActive ? "#10b981" : "#ef4444" }}
                  />
                ) : null}
              </span>
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "0.75rem 1rem",
                borderRadius: "var(--radius-sm, 6px)",
                backgroundColor: "rgba(239, 68, 68, 0.1)",
                color: "var(--danger, #ef4444)",
                fontSize: "0.85rem",
              }}
            >
              <FiAlertTriangle size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {/* Footer Actions */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "0.25rem" }}>
            <button
              type="button"
              className="retry-action-btn"
              onClick={onClose}
              disabled={loading}
              style={{
                background: "var(--surface)",
                border: "1px solid var(--border-light)",
                color: "var(--text-primary)",
                padding: "0.4rem 1.25rem",
                borderRadius: "var(--radius-md, 8px)",
              }}
            >
              {language === "ar" ? "إلغاء" : "Cancel"}
            </button>
          </div>

        </div>
      </div>
    </div>,
    document.body
  );
}
