import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiCalendar,
  FiClock,
  FiFileText,
  FiHash,
  FiInfo,
  FiMail,
  FiMapPin,
  FiPackage,
  FiPhone,
  FiUser,
  FiX,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { pharmacistPurchaseService } from "../../../../services/pharmacistPurchaseService";

const formatDate = (dateStr, language, withTime = false) => {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleDateString(
      language === "ar" ? "ar-EG" : "en-US",
      {
        year: "numeric",
        month: "short",
        day: "numeric",
        ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
      }
    );
  } catch {
    return "—";
  }
};

export default function PurchaseDetailsModal({
  purchase,
  isOpen,
  onClose,
  token,
  language,
}) {
  const { t } = useTranslation();
  const modalRef = useRef(null);
  const isRTL = language === "ar";

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPurchaseDetails = useCallback(async () => {
    if (!purchase?.id || !token) return;
    setLoading(true);
    setError("");
    setDetails(null);

    try {
      const response = await pharmacistPurchaseService.getPurchaseById(
        purchase.id,
        token,
        language
      );
      const raw = response?.data?.data || response?.data || response || {};
      const normalized = raw.purchase
        ? {
            ...raw.purchase,
            items: raw.items ?? raw.purchase.items ?? [],
            confirmer: raw.confirmer ?? raw.purchase.confirmer ?? null,
            creator: raw.creator ?? raw.purchase.creator ?? null,
          }
        : raw;
      setDetails(normalized);
    } catch (err) {
      console.error("Error loading pharmacist purchase details:", err);
      setError(
        err.response?.data?.message ||
          (language === "ar"
            ? "تعذر تحميل تفاصيل فاتورة الشراء."
            : "Failed to load purchase invoice details.")
      );
    } finally {
      setLoading(false);
    }
  }, [purchase?.id, token, language]);

  useEffect(() => {
    if (!isOpen || !purchase?.id) return undefined;
    loadPurchaseDetails();
    return undefined;
  }, [isOpen, purchase?.id, loadPurchaseDetails]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = setTimeout(() => {
      modalRef.current?.querySelector(".purchase-modal-close-btn")?.focus();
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

  if (!isOpen || !purchase) return null;

  const currentPurchase = details || purchase;
  const supplier = currentPurchase?.supplier || {};
  const items = Array.isArray(currentPurchase?.items)
    ? currentPurchase.items
    : [];

  const isDraft =
    String(currentPurchase?.status || "").toLowerCase() === "draft";

  const extractUserName = (value) => {
    if (!value) return null;
    if (typeof value === "object") {
      if (value.name) return String(value.name).trim();
      if (value.full_name) return String(value.full_name).trim();
      const combined = [value.first_name, value.last_name]
        .filter(Boolean)
        .join(" ")
        .trim();
      if (combined) return combined;
      return null;
    }
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (!trimmed || /^\d+$/.test(trimmed)) return null;
      return trimmed;
    }
    return null;
  };

  const creatorName =
    extractUserName(currentPurchase?.creator) ||
    extractUserName(currentPurchase?.created_by) ||
    (currentPurchase?.created_by ? String(currentPurchase.created_by) : "—");

  const isConfirmed =
    String(currentPurchase?.status || "").toLowerCase() === "confirmed";

  const confirmedByName =
    extractUserName(currentPurchase?.confirmer) ||
    extractUserName(currentPurchase?.confirmedBy) ||
    extractUserName(currentPurchase?.confirmed_by_user) ||
    extractUserName(currentPurchase?.confirmed_by_name) ||
    extractUserName(currentPurchase?.confirmed_by) ||
    "—";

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
        <div className="purchase-modal-header">
          <div className="purchase-modal-header-info">
            <h3>{t("pharmacistPurchasesPage.detailsTitle")}</h3>
            <span className="purchase-modal-subtitle" dir="ltr">
              {currentPurchase?.purchase_number || `#${currentPurchase?.id}`}
            </span>
          </div>
          <button
            type="button"
            className="purchase-modal-close-btn"
            onClick={onClose}
            aria-label={t("pharmacistPurchasesPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        <div className="purchase-modal-body">
          {loading ? (
            <div className="admin-details-loading">
              <div className="admin-details-spinner" />
              <p>{t("pharmacistPurchasesPage.loadingDetails")}</p>
            </div>
          ) : error ? (
            <div className="purchase-modal-error">
              <FiAlertTriangle
                size={42}
                className="purchases-state-icon error"
              />
              <p className="purchases-state-text error">{error}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={loadPurchaseDetails}
              >
                {t("pharmacistPurchasesPage.retry")}
              </button>
            </div>
          ) : (
            <div className="purchase-details-sections">
              {/* 1. Invoice Info Section */}
              <div className="purchase-details-section">
                <h4 className="purchase-section-heading">
                  <FiFileText size={16} />
                  <span>{t("pharmacistPurchasesPage.invoiceInfoSection")}</span>
                </h4>
                <div className="purchase-details-grid">
                  <div className="purchase-detail-item">
                    <span className="label">
                      <FiHash size={13} />
                      <span>
                        {t("pharmacistPurchasesPage.purchaseNumberCol")}
                      </span>
                    </span>
                    <span
                      className="value purchase-number-cell ltr-cell"
                      dir="ltr"
                    >
                      {currentPurchase.purchase_number ||
                        `#${currentPurchase.id}`}
                    </span>
                  </div>

                  <div className="purchase-detail-item">
                    <span className="label">
                      <FiFileText size={13} />
                      <span>
                        {t("pharmacistPurchasesPage.supplierInvoiceCol")}
                      </span>
                    </span>
                    <span className="value ltr-cell" dir="ltr">
                      {currentPurchase.supplier_invoice_number || "—"}
                    </span>
                  </div>

                  <div className="purchase-detail-item">
                    <span className="label">
                      <FiCalendar size={13} />
                      <span>
                        {t("pharmacistPurchasesPage.purchaseDateCol")}
                      </span>
                    </span>
                    <span className="value">
                      {formatDate(currentPurchase.purchase_date, language)}
                    </span>
                  </div>

                  <div className="purchase-detail-item">
                    <span className="label">
                      {t("pharmacistPurchasesPage.statusCol")}
                    </span>
                    <span className="value">
                      <span
                        className={`purchase-status-badge ${
                          isDraft ? "draft" : "confirmed"
                        }`}
                      >
                        {isDraft
                          ? t("pharmacistPurchasesPage.statusDraft")
                          : t("pharmacistPurchasesPage.statusConfirmed")}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. Supplier Info Section */}
              <div className="purchase-details-section">
                <h4 className="purchase-section-heading">
                  <FiUser size={16} />
                  <span>
                    {t("pharmacistPurchasesPage.supplierInfoSection")}
                  </span>
                </h4>
                <div className="purchase-details-grid">
                  <div className="purchase-detail-item">
                    <span className="label">
                      <FiUser size={13} />
                      <span>{t("pharmacistPurchasesPage.supplierCol")}</span>
                    </span>
                    <span className="value">{supplier.name || "—"}</span>
                  </div>

                  <div className="purchase-detail-item">
                    <span className="label">
                      <FiPhone size={13} />
                      <span>{t("pharmacistPurchasesPage.supplierPhone")}</span>
                    </span>
                    <span className="value ltr-cell" dir="ltr">
                      {supplier.phone || "—"}
                    </span>
                  </div>

                  <div className="purchase-detail-item">
                    <span className="label">
                      <FiMail size={13} />
                      <span>{t("pharmacistPurchasesPage.supplierEmail")}</span>
                    </span>
                    <span className="value ltr-cell" dir="ltr">
                      {supplier.email || "—"}
                    </span>
                  </div>

                  <div className="purchase-detail-item">
                    <span className="label">
                      <FiMapPin size={13} />
                      <span>
                        {t("pharmacistPurchasesPage.supplierAddress")}
                      </span>
                    </span>
                    <span className="value">{supplier.address || "—"}</span>
                  </div>

                  <div className="purchase-detail-item">
                    <span className="label">
                      <FiHash size={13} />
                      <span>
                        {t("pharmacistPurchasesPage.supplierTaxNumber")}
                      </span>
                    </span>
                    <span className="value ltr-cell" dir="ltr">
                      {supplier.tax_number || "—"}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Items Section (Product Name & Quantity only) */}
              <div className="purchase-details-section">
                <h4 className="purchase-section-heading">
                  <FiPackage size={16} />
                  <span>
                    {t("pharmacistPurchasesPage.itemsSection")} ({items.length})
                  </span>
                </h4>

                <div className="purchase-items-table-wrapper">
                  <table className="purchase-items-table">
                    <thead>
                      <tr>
                        <th>{t("pharmacistPurchasesPage.productName")}</th>
                        <th>{t("pharmacistPurchasesPage.batchNumber")}</th>
                        <th>{t("pharmacistPurchasesPage.expiryDate")}</th>
                        <th>{t("pharmacistPurchasesPage.quantity")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, idx) => {
                        const itemId = item.purchase_item_id ?? item.id ?? idx;
                        return (
                          <tr key={itemId}>
                            <td className="product-name-cell">
                              {item.product_name || "—"}
                            </td>
                            <td className="ltr-cell" dir="ltr">
                              {item.batch_number || "—"}
                            </td>
                            <td>
                              {item.expiry_date
                                ? formatDate(item.expiry_date, language)
                                : "—"}
                            </td>
                            <td>{Number(item.quantity) || 0}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="purchase-items-mobile">
                  {items.map((item, idx) => {
                    const itemId = item.purchase_item_id ?? item.id ?? idx;
                    return (
                      <div key={itemId} className="purchase-item-mobile-card">
                        <div className="purchase-item-mobile-title">
                          {item.product_name || "—"}
                        </div>
                        <div className="purchase-mobile-row">
                          <span className="label">
                            {t("pharmacistPurchasesPage.batchNumber")}
                          </span>
                          <span className="value ltr-cell" dir="ltr">
                            {item.batch_number || "—"}
                          </span>
                        </div>
                        <div className="purchase-mobile-row">
                          <span className="label">
                            {t("pharmacistPurchasesPage.expiryDate")}
                          </span>
                          <span className="value">
                            {item.expiry_date
                              ? formatDate(item.expiry_date, language)
                              : "—"}
                          </span>
                        </div>
                        <div className="purchase-mobile-row">
                          <span className="label">
                            {t("pharmacistPurchasesPage.quantity")}
                          </span>
                          <span className="value">
                            {Number(item.quantity) || 0}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 4. Additional Info Section */}
              <div className="purchase-details-section">
                <h4 className="purchase-section-heading">
                  <FiInfo size={16} />
                  <span>
                    {t("pharmacistPurchasesPage.additionalInfoSection")}
                  </span>
                </h4>
                <div className="purchase-details-grid">
                  <div className="purchase-detail-item">
                    <span className="label">
                      <FiUser size={13} />
                      <span>{t("pharmacistPurchasesPage.createdBy")}</span>
                    </span>
                    <span className="value">{creatorName}</span>
                  </div>

                  {isConfirmed && (
                    <>
                      <div className="purchase-detail-item">
                        <span className="label">
                          <FiUser size={13} />
                          <span>{t("pharmacistPurchasesPage.confirmedBy")}</span>
                        </span>
                        <span className="value">{confirmedByName}</span>
                      </div>

                      {currentPurchase.confirmed_at && (
                        <div className="purchase-detail-item">
                          <span className="label">
                            <FiCalendar size={13} />
                            <span>{t("pharmacistPurchasesPage.confirmedAt")}</span>
                          </span>
                          <span className="value">
                            {formatDate(
                              currentPurchase.confirmed_at,
                              language,
                              true
                            )}
                          </span>
                        </div>
                      )}
                    </>
                  )}

                  <div className="purchase-detail-item">
                    <span className="label">
                      <FiCalendar size={13} />
                      <span>{t("pharmacistPurchasesPage.createdAt")}</span>
                    </span>
                    <span className="value">
                      {formatDate(currentPurchase.created_at, language, true)}
                    </span>
                  </div>

                  <div className="purchase-detail-item">
                    <span className="label">
                      <FiClock size={13} />
                      <span>{t("pharmacistPurchasesPage.updatedAt")}</span>
                    </span>
                    <span className="value">
                      {formatDate(currentPurchase.updated_at, language, true)}
                    </span>
                  </div>
                </div>

                <div className="purchase-notes-box" style={{ marginTop: "12px" }}>
                  <span className="purchase-notes-label">
                    {t("pharmacistPurchasesPage.notes")}
                  </span>
                  <p className="purchase-notes-text">
                    {currentPurchase.notes ||
                      t("pharmacistPurchasesPage.noNotes")}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="purchase-modal-footer">
          <button
            type="button"
            className="purchase-btn-secondary"
            onClick={onClose}
          >
            {t("pharmacistPurchasesPage.close")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
