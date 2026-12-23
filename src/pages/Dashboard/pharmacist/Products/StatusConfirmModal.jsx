import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiCheckCircle,
  FiLoader,
  FiX,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";

export default function StatusConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  product,
  isUpdating,
  error,
  language,
  triggerRef,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);
  const wasOpenRef = useRef(isOpen);

  useEffect(() => {
    if (wasOpenRef.current && !isOpen) {
      if (triggerRef?.current) {
        triggerRef.current.focus();
      }
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, triggerRef]);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      const cancelBtn = modalRef.current?.querySelector(".form-cancel-btn");
      if (cancelBtn) cancelBtn.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isUpdating) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isUpdating, onClose]);

  if (!isOpen || !product) return null;

  const isActive = product.status === "active" || product.is_active === true;
  const displayName = isRTL
    ? product.name_ar || product.name_en || product.name || "—"
    : product.name_en || product.name_ar || product.name || "—";

  const title = isActive
    ? t("pharmacistProductsPage.confirmDeactivateTitle")
    : t("pharmacistProductsPage.confirmActivateTitle");

  const message = (
    isActive
      ? t("pharmacistProductsPage.confirmDeactivateMsg")
      : t("pharmacistProductsPage.confirmActivateMsg")
  ).replace("{name}", displayName);

  return createPortal(
    <div
      className="admin-modal-overlay"
      onClick={() => !isUpdating && onClose()}
      role="dialog"
      aria-modal="true"
      style={{ display: "flex", zIndex: 10600 }}
    >
      <div
        className="admin-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "450px" }}
        dir={isRTL ? "rtl" : "ltr"}
      >
        <div
          className="admin-modal-header"
          style={{ borderBottom: "none", paddingBottom: 0 }}
        >
          <h3
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              color: isActive ? "var(--danger, #dc2626)" : "#15803d",
            }}
          >
            {isActive ? <FiAlertTriangle /> : <FiCheckCircle />}
            <span>{title}</span>
          </h3>
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            disabled={isUpdating}
            aria-label={t("pharmacistProductsPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        <div
          style={{
            padding: "1rem 1.5rem 1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          {error && (
            <div className="form-alert-container error">
              <FiAlertTriangle size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <p
            style={{
              fontSize: "0.95rem",
              lineHeight: "1.55",
              color: "var(--text-primary)",
              margin: 0,
            }}
          >
            {message}
          </p>

          <div className="employee-create-footer">
            <button
              type="button"
              className="form-cancel-btn"
              onClick={onClose}
              disabled={isUpdating}
            >
              {t("pharmacistProductsPage.cancel")}
            </button>
            <button
              type="button"
              className="form-submit-btn"
              style={
                isActive
                  ? {
                      backgroundColor: "var(--danger, #dc2626)",
                      borderColor: "var(--danger, #dc2626)",
                    }
                  : { backgroundColor: "#15803d", borderColor: "#15803d" }
              }
              onClick={onConfirm}
              disabled={isUpdating}
            >
              {isUpdating ? (
                <>
                  <FiLoader className="spin" size={16} />
                  <span>{t("pharmacistProductsPage.processing")}</span>
                </>
              ) : (
                <span>{t("pharmacistProductsPage.confirmBtn")}</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
