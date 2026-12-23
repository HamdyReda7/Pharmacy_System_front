import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  FiX,
  FiAlertTriangle,
  FiFileText,
  FiUser,
  FiPhone,
  FiMail,
  FiMapPin,
  FiCalendar,
  FiHash,
  FiPackage,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { purchaseService } from "../../../../services/purchaseService";

export default function PurchaseDetailsModal({
  purchase,
  isOpen,
  onClose,
  refreshKey = 0,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPurchaseDetails = useCallback(async () => {
    const purchaseId = purchase?.id ?? purchase?.purchase_id;
    if (!purchaseId || !token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");

    try {
      const response = await purchaseService.getPurchaseById(purchaseId, token);
      if (response && response.success !== false) {
        const raw = response.data?.data || response.data || response;
        const normalized = raw?.purchase
          ? {
              ...raw.purchase,
              items: raw.items ?? raw.purchase.items ?? [],
            }
          : raw;
        setDetails(normalized);
      } else {
        throw new Error(
          response?.message ||
            (language === "ar"
              ? "فشل تحميل تفاصيل الفاتورة."
              : "Failed to load purchase details.")
        );
      }
    } catch (err) {
      console.error("Error loading purchase details:", err);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          (language === "ar"
            ? "فشل تحميل تفاصيل الفاتورة."
            : "Failed to load purchase details.")
      );
    } finally {
      setLoading(false);
    }
  }, [purchase?.id, purchase?.purchase_id, token, language]);

  useEffect(() => {
    if (isOpen) {
      loadPurchaseDetails();
    }
  }, [isOpen, refreshKey, loadPurchaseDetails]);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      const closeBtn = modalRef.current?.querySelector(".purchase-modal-close-btn");
      if (closeBtn) closeBtn.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const currentPurchase = details || purchase;
  const isDraft = currentPurchase?.status === "draft";
  const items = useMemo(
    () => (Array.isArray(currentPurchase?.items) ? currentPurchase.items : []),
    [currentPurchase]
  );

  // Use header discount if present (> 0), otherwise fall back to sum of item-level discounts (avoiding double counting)
  const effectiveDiscount = useMemo(() => {
    const headerDiscount =
      Number(
        currentPurchase?.discount_amount ??
          currentPurchase?.total_discount ??
          currentPurchase?.discount ??
          currentPurchase?.discount_value ??
          0
      ) || 0;

    if (headerDiscount > 0) return headerDiscount;

    return items.reduce(
      (sum, item) =>
        sum + (Number(item?.discount_amount ?? item?.discount ?? 0) || 0),
      0
    );
  }, [currentPurchase, items]);

  if (!isOpen || !purchase) return null;

  const formatDate = (dateStr, includeTime = false) => {
    if (!dateStr) return "—";
    try {
      const date = new Date(dateStr);
      const options = {
        year: "numeric",
        month: "short",
        day: "numeric",
      };
      if (includeTime) {
        options.hour = "2-digit";
        options.minute = "2-digit";
      }
      return date.toLocaleDateString(isRTL ? "ar-EG" : "en-US", options);
    } catch {
      return dateStr;
    }
  };

  const formatMoney = (val) => {
    if (val === null || val === undefined || val === "") return "—";
    const num = Number(val);
    if (Number.isNaN(num)) return val;
    return `${num.toFixed(2)} ${t("orders.currency")}`;
  };

  const getStatusLabel = (status) => {
    if (status === "confirmed") return t("purchases.statusConfirmed");
    if (status === "draft") return t("purchases.statusDraft");
    return status || "—";
  };

  const supplier = currentPurchase?.supplier || {};
  const creatorName =
    currentPurchase?.creator?.name ||
    currentPurchase?.created_by_name ||
    (typeof currentPurchase?.created_by === "object" &&
    currentPurchase?.created_by !== null
      ? currentPurchase.created_by.name || `#${currentPurchase.created_by.id}`
      : typeof currentPurchase?.created_by === "string"
      ? currentPurchase.created_by
      : currentPurchase?.created_by
      ? `#${currentPurchase.created_by}`
      : "—");

  return createPortal(
    <div
      className="purchase-modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="purchase-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Header */}
        <div className="purchase-modal-header">
          <div className="purchase-modal-header-info">
            <h3>{t("purchases.modalTitle")}</h3>
            <span className="purchase-modal-subtitle">
              {currentPurchase?.purchase_number || `#${currentPurchase?.id}`}
            </span>
          </div>
          <button
            type="button"
            className="purchase-modal-close-btn"
            onClick={onClose}
            aria-label={t("purchases.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="purchase-modal-body">
          {loading ? (
            <div className="admin-details-loading">
              <div className="admin-details-spinner" />
              <p>
                {isRTL
                  ? "جاري تحميل تفاصيل فاتورة الشراء..."
                  : "Loading purchase details..."}
              </p>
            </div>
          ) : error ? (
            <div className="purchase-modal-error">
              <FiAlertTriangle size={42} className="purchases-state-icon error" />
              <p className="purchases-state-text error">{error}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={loadPurchaseDetails}
              >
                {t("purchases.retry")}
              </button>
            </div>
          ) : (
            <>
              {/* Invoice & Supplier Info Grid */}
              <div className="purchase-details-grid">
                <div className="purchase-detail-item">
                  <span className="label">
                    <FiHash size={13} />
                    <span>{t("purchases.purchaseNumber")}</span>
                  </span>
                  <span className="value purchase-number-cell">
                    {currentPurchase.purchase_number || `#${currentPurchase.id}`}
                  </span>
                </div>

                <div className="purchase-detail-item">
                  <span className="label">
                    <FiFileText size={13} />
                    <span>{t("purchases.supplierInvoiceNumber")}</span>
                  </span>
                  <span className="value ltr-cell">
                    {currentPurchase.supplier_invoice_number || "—"}
                  </span>
                </div>

                <div className="purchase-detail-item">
                  <span className="label">
                    <FiUser size={13} />
                    <span>{t("purchases.supplierName")}</span>
                  </span>
                  <span className="value">{supplier.name || "—"}</span>
                </div>

                <div className="purchase-detail-item">
                  <span className="label">
                    <FiPhone size={13} />
                    <span>{t("purchases.supplierPhone")}</span>
                  </span>
                  <span className="value ltr-cell">{supplier.phone || "—"}</span>
                </div>

                {supplier.email && (
                  <div className="purchase-detail-item">
                    <span className="label">
                      <FiMail size={13} />
                      <span>{t("purchases.supplierEmail")}</span>
                    </span>
                    <span className="value ltr-cell">{supplier.email}</span>
                  </div>
                )}

                {supplier.address && (
                  <div className="purchase-detail-item">
                    <span className="label">
                      <FiMapPin size={13} />
                      <span>{t("purchases.supplierAddress")}</span>
                    </span>
                    <span className="value">{supplier.address}</span>
                  </div>
                )}

                {supplier.tax_number && (
                  <div className="purchase-detail-item">
                    <span className="label">
                      <FiHash size={13} />
                      <span>{t("purchases.supplierTaxNumber")}</span>
                    </span>
                    <span className="value ltr-cell">{supplier.tax_number}</span>
                  </div>
                )}

                <div className="purchase-detail-item">
                  <span className="label">
                    <FiCalendar size={13} />
                    <span>{t("purchases.purchaseDate")}</span>
                  </span>
                  <span className="value">
                    {formatDate(currentPurchase.purchase_date)}
                  </span>
                </div>

                <div className="purchase-detail-item">
                  <span className="label">{t("purchases.invoiceStatus")}</span>
                  <span className="value">
                    <span
                      className={`purchase-status-badge ${
                        isDraft ? "draft" : "confirmed"
                      }`}
                    >
                      {getStatusLabel(currentPurchase.status)}
                    </span>
                  </span>
                </div>

                <div className="purchase-detail-item">
                  <span className="label">
                    <FiUser size={13} />
                    <span>{t("purchases.createdBy")}</span>
                  </span>
                  <span className="value">{creatorName}</span>
                </div>

                {currentPurchase.confirmed_at && (
                  <div className="purchase-detail-item">
                    <span className="label">
                      <FiCalendar size={13} />
                      <span>{t("purchases.confirmedAt")}</span>
                    </span>
                    <span className="value">
                      {formatDate(currentPurchase.confirmed_at, true)}
                    </span>
                  </div>
                )}
              </div>

              {/* Notes */}
              {currentPurchase.notes && (
                <div className="purchase-notes-box">
                  <span className="purchase-notes-label">
                    {t("purchases.notes")}
                  </span>
                  <p className="purchase-notes-text">{currentPurchase.notes}</p>
                </div>
              )}

              {/* Items Section (Read-Only) */}
              <div className="purchase-items-section">
                <div className="purchase-items-header">
                  <FiPackage size={16} />
                  <h4>
                    {t("purchases.itemsList")} ({items.length})
                  </h4>
                </div>

                {/* Desktop Items Table (No Discount / No Tax columns) */}
                <div className="purchase-items-table-wrapper">
                  <table className="purchase-items-table">
                    <thead>
                      <tr>
                        <th>{t("purchases.productName")}</th>
                        <th>{t("purchases.batchNumber")}</th>
                        <th>{t("purchases.expiryDate")}</th>
                        <th>{t("purchases.quantity")}</th>
                        <th>{t("purchases.unitCost")}</th>
                        <th>{t("purchases.lineTotal")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, idx) => {
                        const itemId = item.purchase_item_id ?? item.id ?? idx;
                        return (
                          <tr key={itemId}>
                            <td className="product-name-cell">
                              {item.product_name || item.product?.name || "—"}
                            </td>
                            <td className="ltr-cell" dir="ltr">
                              {item.batch_number || "—"}
                            </td>
                            <td>{formatDate(item.expiry_date)}</td>
                            <td>{Number(item.quantity) || 0}</td>
                            <td>{formatMoney(item.unit_cost)}</td>
                            <td className="amount-cell">
                              {formatMoney(item.line_total)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Items Cards */}
                <div className="purchase-items-mobile">
                  {items.map((item, idx) => {
                    const itemId = item.purchase_item_id ?? item.id ?? idx;
                    return (
                      <div key={itemId} className="purchase-item-mobile-card">
                        <div className="purchase-item-mobile-title">
                          {item.product_name || item.product?.name || "—"}
                        </div>
                        <div className="purchase-mobile-row">
                          <span className="label">{t("purchases.batchNumber")}</span>
                          <span className="value ltr-cell" dir="ltr">
                            {item.batch_number || "—"}
                          </span>
                        </div>
                        <div className="purchase-mobile-row">
                          <span className="label">{t("purchases.expiryDate")}</span>
                          <span className="value">
                            {formatDate(item.expiry_date)}
                          </span>
                        </div>
                        <div className="purchase-mobile-row">
                          <span className="label">{t("purchases.quantity")}</span>
                          <span className="value">
                            {Number(item.quantity) || 0}
                          </span>
                        </div>
                        <div className="purchase-mobile-row">
                          <span className="label">{t("purchases.unitCost")}</span>
                          <span className="value">
                            {formatMoney(item.unit_cost)}
                          </span>
                        </div>
                        <div className="purchase-mobile-row">
                          <span className="label">{t("purchases.lineTotal")}</span>
                          <span className="value amount-cell">
                            {formatMoney(item.line_total)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Invoice Totals Summary (Only place showing discount, no tax) */}
              <div className="purchase-summary-box">
                <div className="purchase-summary-row">
                  <span>{t("purchases.subtotal")}</span>
                  <span>{formatMoney(currentPurchase.subtotal)}</span>
                </div>
                {currentPurchase.discount_percentage !== null &&
                  currentPurchase.discount_percentage !== undefined &&
                  currentPurchase.discount_percentage !== "" && (
                    <div className="purchase-summary-row">
                      <span>{t("purchases.discountPercentage")}</span>
                      <span>{Number(currentPurchase.discount_percentage)}%</span>
                    </div>
                  )}
                <div className="purchase-summary-row discount-amount">
                  <span>{t("purchases.discountAmount")}</span>
                  <span>{formatMoney(effectiveDiscount)}</span>
                </div>
                {Number(currentPurchase.tax_amount) > 0 && (
                  <div className="purchase-summary-row">
                    <span>{t("purchases.tax")}</span>
                    <span>{formatMoney(currentPurchase.tax_amount)}</span>
                  </div>
                )}
                <div className="purchase-summary-row total">
                  <span>{t("purchases.totalAmount")}</span>
                  <span>{formatMoney(currentPurchase.total_amount)}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="purchase-modal-footer">
          <button
            type="button"
            className="purchase-btn-secondary"
            onClick={onClose}
          >
            {t("purchases.close")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
