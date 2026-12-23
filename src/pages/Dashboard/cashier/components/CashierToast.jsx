import { FiAlertCircle, FiCheckCircle } from "react-icons/fi";

/**
 * Unified Toast Notification matching Admin & Pharmacist Dashboards
 * (.toast-notification, .toast-content, .toast-icon, .animate-toast-slide).
 */
export default function CashierToast({ toast, isRTL = true }) {
  if (!toast || !toast.message) return null;

  const type = toast.type === "error" ? "error" : "success";

  return (
    <div
      className={`toast-notification ${type} animate-toast-slide`}
      role="status"
      aria-live="polite"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <div className="toast-content">
        {type === "error" ? (
          <FiAlertCircle className="toast-icon" />
        ) : (
          <FiCheckCircle className="toast-icon" />
        )}
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
