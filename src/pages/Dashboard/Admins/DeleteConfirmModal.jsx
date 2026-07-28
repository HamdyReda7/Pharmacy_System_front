import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { FiX, FiTrash2, FiLoader, FiAlertTriangle, FiAlertCircle } from "react-icons/fi";

export default function DeleteConfirmModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  admin, 
  user, 
  isDeleting, 
  error, 
  language,
  triggerRef
}) {
  const modalRef = useRef(null);
  const wasOpenRef = useRef(isOpen);

  // Focus restoration hook when modal closes
  useEffect(() => {
    if (wasOpenRef.current && !isOpen) {
      if (triggerRef && triggerRef.current) {
        triggerRef.current.focus();
      }
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, triggerRef]);

  // Focus trapping and Escape key closure
  useEffect(() => {
    if (!isOpen) return;
    
    // Automatically focus the safety "Cancel" button on mount
    const timer = setTimeout(() => {
      const cancelBtn = modalRef.current?.querySelector(".form-cancel-btn");
      if (cancelBtn) cancelBtn.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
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
  }, [isOpen, onClose]);

  if (!isOpen || !admin) return null;

  const isSelf = admin.id === user?.id;

  return createPortal(
    <div 
      className="admin-modal-overlay" 
      onClick={onClose} 
      style={{ display: "flex", zIndex: 10600 }}
    >
      <div 
        className="admin-modal-content" 
        ref={modalRef} 
        onClick={(e) => e.stopPropagation()} 
        style={{ maxWidth: "450px" }}
      >
        
        {/* Modal Header */}
        <div className="admin-modal-header" style={{ borderBottom: "none", paddingBottom: 0 }}>
          <h3 style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--danger)" }}>
            <FiAlertTriangle />
            {language === "ar" ? "حذف حساب المشرف" : "Delete Admin"}
          </h3>
          <button 
            type="button" 
            className="admin-modal-close-btn" 
            onClick={onClose} 
            disabled={isDeleting}
            aria-label="Close"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="admin-modal-body" style={{ padding: "1.5rem" }}>
          {error && (
            <div className="form-alert-container error" style={{ marginBottom: "1rem" }}>
              <FiAlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {isSelf ? (
            <p style={{ color: "var(--danger)", fontWeight: "bold" }}>
              {language === "ar" ? "لا يمكنك حذف حسابك الخاص." : "You cannot delete your own account."}
            </p>
          ) : (
            <p style={{ color: "var(--text-primary)", fontSize: "0.95rem", lineHeight: "1.5" }}>
              {language === "ar" 
                ? `هل أنت متأكد أنك تريد حذف المشرف "${admin.name}"؟ لا يمكن التراجع عن هذا الإجراء.`
                : `Are you sure you want to delete this administrator "${admin.name}"? This action cannot be undone.`}
            </p>
          )}
        </div>

        {/* Modal Actions Footer */}
        <div className="admin-modal-header" style={{ borderTop: "none", paddingTop: 0, justifyContent: "flex-end", gap: "10px" }}>
          <button 
            type="button" 
            className="form-cancel-btn" 
            onClick={onClose} 
            disabled={isDeleting} 
            style={{ margin: 0 }}
          >
            {language === "ar" ? "إلغاء" : "Cancel"}
          </button>
          <button 
            type="button" 
            className="form-submit-btn" 
            onClick={onConfirm} 
            disabled={isDeleting || isSelf} 
            style={{ margin: 0, backgroundColor: "var(--danger)", borderColor: "var(--danger)" }}
          >
            {isDeleting ? (
              <>
                <FiLoader className="animate-spin" size={16} />
                <span>{language === "ar" ? "جاري الحذف..." : "Deleting..."}</span>
              </>
            ) : (
              <>
                <FiTrash2 size={16} />
                <span>{language === "ar" ? "حذف" : "Delete"}</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>,
    document.body
  );
}
