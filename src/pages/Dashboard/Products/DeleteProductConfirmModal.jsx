import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { FiX, FiTrash2, FiLoader, FiAlertTriangle, FiAlertCircle } from "react-icons/fi";

export default function DeleteProductConfirmModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  product, 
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

  if (!isOpen || !product) return null;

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
            {language === "ar" ? "حذف المنتج" : "Delete Product"}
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
        <div className="admin-modal-body" style={{ display: "flex", flexDirection: "column", gap: "12px", paddingTop: "8px" }}>
          
          {error && (
            <div style={{ color: "var(--danger)", backgroundColor: "rgba(239, 68, 68, 0.05)", border: "1px solid var(--danger)", borderRadius: "var(--radius-sm)", padding: "0.75rem", fontSize: "0.85rem", fontWeight: "600", display: "flex", alignItems: "center", gap: "8px" }}>
              <FiAlertCircle />
              <span>{error}</span>
            </div>
          )}

          <p style={{ fontSize: "0.95rem", lineHeight: "1.5", color: "var(--text-primary)" }}>
            {language === "ar"
              ? `هل أنت متأكد من رغبتك في حذف المنتج "${product.name[language] || product.name.en}"؟`
              : `Are you sure you want to delete this product?`}
          </p>
          <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: "-4px" }}>
            {language === "ar"
              ? "لا يمكن التراجع عن هذا الإجراء."
              : "This action cannot be undone."}
          </p>

          {/* Form Actions */}
          <div className="form-actions-row" style={{ marginTop: "12px" }}>
            <button 
              type="button" 
              className="form-cancel-btn" 
              onClick={onClose}
              disabled={isDeleting}
            >
              {language === "ar" ? "إلغاء" : "Cancel"}
            </button>
            <button 
              type="button" 
              className="form-submit-btn danger" 
              onClick={onConfirm}
              disabled={isDeleting}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", backgroundColor: "var(--danger)" }}
            >
              {isDeleting ? (
                <>
                  <FiLoader className="animate-spin" />
                  <span>{language === "ar" ? "جاري الحذف..." : "Deleting..."}</span>
                </>
              ) : (
                <>
                  <FiTrash2 />
                  <span>{language === "ar" ? "حذف" : "Delete"}</span>
                </>
              )}
            </button>
          </div>

        </div>

      </div>
    </div>,
    document.body
  );
}
