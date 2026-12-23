import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiX } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { pharmacistOrderService } from "../../../../services/pharmacistOrderService";
import {
  buildOrderStatusPatchPayload,
  normalizeOrderFieldValue,
} from "./orderStatusHelpers";
import { getPaymentStatusMeta } from "../../admin/OfflineInvoices/invoiceHelpers";
import { getDeliveryOrderStatusMeta } from "../../admin/DeliveryOrders/deliveryOrderHelpers";

const BASE_ORDER_STATUSES = ["pending", "confirmed", "delivered", "cancelled"];
const BASE_PAYMENT_STATUSES = ["unpaid", "paid"];

export default function UpdateOrderStatusModal({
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

  const orderStatus = order?.status;
  const orderPaymentStatus = order?.payment_status;

  const [initialStatus, setInitialStatus] = useState(
    () => normalizeOrderFieldValue(orderStatus) || "pending"
  );
  const [initialPaymentStatus, setInitialPaymentStatus] = useState(
    () => normalizeOrderFieldValue(orderPaymentStatus) || "unpaid"
  );
  const [status, setStatus] = useState(
    () => normalizeOrderFieldValue(orderStatus) || "pending"
  );
  const [paymentStatus, setPaymentStatus] = useState(
    () => normalizeOrderFieldValue(orderPaymentStatus) || "unpaid"
  );
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [noChangeNotice, setNoChangeNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = setTimeout(() => {
      modalRef.current?.querySelector(".admin-modal-close-btn")?.focus();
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

  const orderStatusOptions = useMemo(() => {
    const set = new Set(BASE_ORDER_STATUSES);
    if (orderStatus) {
      set.add(normalizeOrderFieldValue(orderStatus));
    }
    return Array.from(set);
  }, [orderStatus]);

  const paymentStatusOptions = useMemo(() => {
    const set = new Set(BASE_PAYMENT_STATUSES);
    if (orderPaymentStatus) {
      set.add(normalizeOrderFieldValue(orderPaymentStatus));
    }
    return Array.from(set);
  }, [orderPaymentStatus]);

  if (!isOpen || !order) return null;

  const currentStatusMeta = getDeliveryOrderStatusMeta(order.status, t);
  const currentPaymentMeta = getPaymentStatusMeta(order.payment_status, t);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setErrors({});
    setSubmitError("");
    setNoChangeNotice("");

    const nextErrors = {};
    if (!normalizeOrderFieldValue(status)) {
      nextErrors.status = isRTL ? "يرجى اختيار حالة الأوردر." : "Order status is required.";
    }
    if (!normalizeOrderFieldValue(paymentStatus)) {
      nextErrors.payment_status = isRTL ? "يرجى اختيار حالة الدفع." : "Payment status is required.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload = buildOrderStatusPatchPayload({
      status,
      paymentStatus,
      initialStatus,
      initialPaymentStatus,
    });

    if (Object.keys(payload).length === 0) {
      setNoChangeNotice(t("pharmacistOrdersPage.noStatusChanges"));
      return;
    }

    setSubmitting(true);
    try {
      const res = await pharmacistOrderService.updateOrderStatus(
        order.id,
        payload,
        token,
        language
      );
      const updatedOrder = res?.data?.data || res?.data || {
        ...order,
        ...payload,
      };
      const resolvedStatus =
        normalizeOrderFieldValue(updatedOrder.status) ||
        payload.status ||
        initialStatus;
      const resolvedPaymentStatus =
        normalizeOrderFieldValue(updatedOrder.payment_status) ||
        payload.payment_status ||
        initialPaymentStatus;

      setInitialStatus(resolvedStatus);
      setInitialPaymentStatus(resolvedPaymentStatus);
      setStatus(resolvedStatus);
      setPaymentStatus(resolvedPaymentStatus);

      onSuccess({
        ...order,
        ...updatedOrder,
        status: resolvedStatus,
        payment_status: resolvedPaymentStatus,
      });
    } catch (err) {
      console.error("Error updating pharmacist order status:", err);
      const apiErrors = err.response?.data?.errors;
      if (apiErrors && typeof apiErrors === "object") {
        const mapped = {};
        Object.entries(apiErrors).forEach(([key, msgs]) => {
          mapped[key] = Array.isArray(msgs) ? msgs[0] : String(msgs);
        });
        setErrors(mapped);
      }
      setSubmitError(
        err.response?.data?.message ||
          t("pharmacistOrdersPage.statusUpdateError")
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
      style={{ zIndex: 1060 }}
    >
      <div
        className="admin-modal-content order-status-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        <div className="admin-modal-header">
          <div>
            <h3>{t("pharmacistOrdersPage.updateStatusTitle")}</h3>
            <span className="admin-modal-subtitle">
              {order.order_number || `#${order.id}`} —{" "}
              {t("pharmacistOrdersPage.updateStatusSubtitle")}
            </span>
          </div>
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

        <form onSubmit={handleSubmit} noValidate>
          <div className="admin-modal-body">
            {submitError && (
              <div className="form-alert-container error" role="alert">
                {submitError}
              </div>
            )}

            {noChangeNotice && (
              <div className="form-alert-container warning" role="status">
                {noChangeNotice}
              </div>
            )}

            <div className="order-current-badges-box">
              <div className="order-current-badge-item">
                <span className="order-current-badge-label">
                  {t("pharmacistOrdersPage.currentOrderStatus")}
                </span>
                <span
                  className={`delivery-status-badge ${currentStatusMeta.badgeClass}`}
                >
                  {currentStatusMeta.label}
                </span>
              </div>

              <div className="order-current-badge-item">
                <span className="order-current-badge-label">
                  {t("pharmacistOrdersPage.currentPaymentStatus")}
                </span>
                <span
                  className={`payment-status-badge ${currentPaymentMeta.badgeClass}`}
                >
                  {currentPaymentMeta.label}
                </span>
              </div>
            </div>

            <div className="form-grid-two-columns">
              <div className="admin-form-group">
                <label className="admin-form-label" htmlFor="order-status-select">
                  {t("pharmacistOrdersPage.newOrderStatus")}{" "}
                  <span className="req">*</span>
                </label>
                <select
                  id="order-status-select"
                  className={`admin-form-input ${
                    errors.status ? "has-error" : ""
                  }`}
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setSubmitError("");
                    setNoChangeNotice("");
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.status;
                      return next;
                    });
                  }}
                  disabled={submitting}
                >
                  {orderStatusOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {getDeliveryOrderStatusMeta(opt, t).label}
                    </option>
                  ))}
                </select>
                {errors.status && (
                  <span className="form-field-error">{errors.status}</span>
                )}
              </div>

              <div className="admin-form-group">
                <label
                  className="admin-form-label"
                  htmlFor="payment-status-select"
                >
                  {t("pharmacistOrdersPage.newPaymentStatus")}{" "}
                  <span className="req">*</span>
                </label>
                <select
                  id="payment-status-select"
                  className={`admin-form-input ${
                    errors.payment_status ? "has-error" : ""
                  }`}
                  value={paymentStatus}
                  onChange={(e) => {
                    setPaymentStatus(e.target.value);
                    setSubmitError("");
                    setNoChangeNotice("");
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.payment_status;
                      return next;
                    });
                  }}
                  disabled={submitting}
                >
                  {paymentStatusOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {getPaymentStatusMeta(opt, t).label}
                    </option>
                  ))}
                </select>
                {errors.payment_status && (
                  <span className="form-field-error">
                    {errors.payment_status}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="admin-modal-footer">
            <button
              type="button"
              className="form-cancel-btn"
              onClick={onClose}
              disabled={submitting}
            >
              {t("pharmacistOrdersPage.cancel")}
            </button>
            <button
              type="submit"
              className="form-submit-btn"
              disabled={submitting}
            >
              {submitting
                ? t("pharmacistOrdersPage.savingStatus")
                : t("pharmacistOrdersPage.saveStatus")}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
