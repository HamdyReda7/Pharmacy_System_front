import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiAlertTriangle, FiLoader, FiX } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { pharmacistDeliveryOrderService } from "../../../../services/pharmacistDeliveryOrderService";

export default function CancelDeliveryOrderModal({
  order,
  isOpen,
  onClose,
  onSuccess,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = setTimeout(() => {
      modalRef.current?.querySelector(".form-cancel-btn")?.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, submitting]);

  if (!isOpen || !order) return null;

  const orderLabel = order.order_number || `#${order.id}`;

  const handleConfirmCancel = async () => {
    if (submitting) return;
    setError("");
    setSubmitting(true);

    try {
      const res = await pharmacistDeliveryOrderService.cancelDeliveryOrder(
        order.id,
        token,
        language
      );
      const updatedOrder = res?.data?.data || res?.data || {
        ...order,
        status: "cancelled",
      };
      onSuccess({
        ...order,
        ...updatedOrder,
        status: updatedOrder.status || "cancelled",
      });
    } catch (err) {
      console.error("Error cancelling pharmacist delivery order:", err);
      setError(
        err.response?.data?.message ||
          t("pharmacistOrdersPage.deliveryCancelError")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="admin-modal-overlay"
      onClick={() => !submitting && onClose()}
      role="dialog"
      aria-modal="true"
      style={{ zIndex: 1065 }}
    >
      <div
        className="admin-modal-content order-status-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "460px" }}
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
              color: "#dc2626",
            }}
          >
            <FiAlertTriangle />
            <span>{t("pharmacistOrdersPage.confirmCancelTitle")}</span>
          </h3>
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label={t("pharmacistOrdersPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        <div className="admin-modal-body" style={{ paddingTop: "14px" }}>
          <p
            style={{
              margin: 0,
              fontSize: "0.92rem",
              lineHeight: 1.6,
              color: "var(--text-primary, #0f172a)",
            }}
          >
            {t("pharmacistOrdersPage.confirmCancelMessage").replace(
              "{order}",
              orderLabel
            )}
          </p>

          {error && (
            <div className="form-alert-container error" role="alert">
              {error}
            </div>
          )}
        </div>

        <div className="admin-modal-footer">
          <button
            type="button"
            className="form-cancel-btn"
            onClick={onClose}
            disabled={submitting}
          >
            {t("pharmacistOrdersPage.close")}
          </button>
          <button
            type="button"
            className="delivery-cancel-confirm-btn"
            onClick={handleConfirmCancel}
            disabled={submitting}
          >
            {submitting && <FiLoader className="animate-spin" size={15} />}
            <span>
              {submitting
                ? t("pharmacistOrdersPage.cancellingOrder")
                : t("pharmacistOrdersPage.confirmCancelBtn")}
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
