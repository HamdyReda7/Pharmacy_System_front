import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiFilePlus, FiX } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { cashierInvoiceService } from "../../../../services/cashierInvoiceService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import { formatDeliveryOrderMoney } from "../../admin/DeliveryOrders/deliveryOrderHelpers";
import {
  canIssueDeliveryOrderInvoice,
  extractIssuedInvoiceFromResponse,
} from "../Invoices/cashierInvoiceHelpers";

export default function IssueDeliveryInvoiceModal({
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
  const submittingRef = useRef(false);

  const [submitError, setSubmitError] = useState("");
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

  if (!isOpen || !order) return null;

  const currency = t("orders.currency");
  const canIssue = canIssueDeliveryOrderInvoice(order);
  const customerName = order.customer_name || order.customer?.name || "—";
  const customerPhone = order.customer_phone || order.customer?.phone || "—";
  const deliveryAddress = order.delivery_address || "—";
  const itemsCount = Array.isArray(order.items)
    ? order.items.length
    : order.items_count ?? 0;

  const handleConfirm = async () => {
    if (submitting || submittingRef.current) return;

    if (!canIssue) {
      setSubmitError(t("cashierDeliveryOrdersPage.alreadyInvoicedError"));
      return;
    }

    setSubmitError("");
    submittingRef.current = true;
    setSubmitting(true);

    try {
      const res = await cashierInvoiceService.issueDeliveryOrderInvoice(
        order.id,
        token,
        language
      );
      if (!res || res.success === false) {
        throw new Error(
          resolveLocalizedMessage(
            res?.message,
            t("cashierDeliveryOrdersPage.issueError"),
            language
          )
        );
      }
      const issuedInvoice = extractIssuedInvoiceFromResponse(res);
      const resolvedInvoice =
        issuedInvoice && !issuedInvoice.id && order?.invoice_id
          ? { ...issuedInvoice, id: order.invoice_id }
          : issuedInvoice;
      if (!resolvedInvoice?.id) {
        throw new Error(t("cashierDeliveryOrdersPage.issueError"));
      }
      const updatedOrder =
        res?.data?.delivery_order || res?.data?.order || res?.delivery_order || null;
      onSuccess(resolvedInvoice, updatedOrder, order);
    } catch (err) {
      console.error("Error issuing delivery order invoice:", err);
      setSubmitError(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          t("cashierDeliveryOrdersPage.issueError"),
          language
        )
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="admin-modal-overlay"
      onClick={() => !submitting && onClose()}
      role="dialog"
      aria-modal="true"
      style={{ zIndex: 1080 }}
    >
      <div
        className="cashier-form-modal-content is-compact"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        <div className="admin-modal-header">
          <div>
            <h3>{t("cashierDeliveryOrdersPage.issueModalTitle")}</h3>
            <span className="admin-modal-subtitle" dir="ltr">
              {order.order_number || `#${order.id}`}
            </span>
          </div>
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label={t("offlineInvoicesPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        <div className="admin-modal-body">
          {submitError && (
            <div className="cashier-form-banner-error" role="alert">
              {submitError}
            </div>
          )}

          <div className="cashier-summary-box">
            <div className="cashier-summary-row">
              <span>{t("cashierDeliveryOrdersPage.customerCol")}</span>
              <strong>{customerName}</strong>
            </div>
            <div className="cashier-summary-row">
              <span>{t("cashierDeliveryOrdersPage.customerPhoneCol")}</span>
              <strong dir="ltr">{customerPhone}</strong>
            </div>
            <div className="cashier-summary-row">
              <span>{t("cashierDeliveryOrdersPage.deliveryAddressCol")}</span>
              <strong>{deliveryAddress}</strong>
            </div>
            <div className="cashier-summary-row">
              <span>{t("cashierDeliveryOrdersPage.itemsCountCol")}</span>
              <strong>{itemsCount}</strong>
            </div>
            <div className="cashier-summary-row total-row">
              <span>{t("cashierDeliveryOrdersPage.totalAmountCol")}</span>
              <strong>
                {formatDeliveryOrderMoney(order.total_amount, currency)}
              </strong>
            </div>
            <p className="cashier-summary-note">
              {t("cashierDeliveryOrdersPage.issueConfirmationNote")}
            </p>
          </div>
        </div>

        <div className="admin-modal-footer">
          <button
            type="button"
            className="form-cancel-btn"
            onClick={onClose}
            disabled={submitting}
          >
            {t("cashierInvoicesPage.cancel")}
          </button>
          <button
            type="button"
            className="cashier-issue-invoice-btn"
            onClick={handleConfirm}
            disabled={submitting || !canIssue}
          >
            <FiFilePlus size={15} />
            <span>
              {submitting
                ? t("cashierDeliveryOrdersPage.issuingInvoice")
                : t("cashierDeliveryOrdersPage.confirmIssueInvoice")}
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
