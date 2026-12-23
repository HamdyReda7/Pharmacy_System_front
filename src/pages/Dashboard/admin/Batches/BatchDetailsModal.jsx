import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  FiX,
  FiAlertTriangle,
  FiLayers,
  FiPackage,
  FiCalendar,
  FiDollarSign,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { batchService } from "../../../../services/batchService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import {
  formatBatchDate,
  formatUnitCost,
  getBatchStatusMeta,
} from "./batchHelpers";

export default function BatchDetailsModal({
  batch,
  isOpen,
  onClose,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBatchDetails = useCallback(async () => {
    if (!batch?.id || !token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");

    try {
      const response = await batchService.getAdminBatchById(
        batch.id,
        token,
        language
      );
      if (response && response.success !== false) {
        const data = response.data?.data || response.data || response;
        setDetails(data);
      } else {
        throw new Error(
          resolveLocalizedMessage(
            response?.message,
            language === "ar"
              ? "فشل تحميل تفاصيل الدفعة."
              : "Failed to load batch details.",
            language
          )
        );
      }
    } catch (err) {
      console.error("Error loading batch details:", err);
      setError(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          language === "ar"
            ? "فشل تحميل تفاصيل الدفعة."
            : "Failed to load batch details.",
          language
        )
      );
    } finally {
      setLoading(false);
    }
  }, [batch?.id, token, language]);

  useEffect(() => {
    if (isOpen) {
      loadBatchDetails();
    }
  }, [isOpen, loadBatchDetails]);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      const closeBtn = modalRef.current?.querySelector(".batch-modal-close-btn");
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

  if (!isOpen) return null;

  const current = details || batch || {};
  const linkedProduct = current.product || {};
  const statusMeta = getBatchStatusMeta(current.status, t);
  const productStatusMeta = getBatchStatusMeta(linkedProduct.status, t);
  const isExpired = current.is_expired === true;
  const isOutOfStock = Number(current.current_quantity) === 0;

  const formatMoney = (val) =>
    formatUnitCost(val, t("orders.currency"), t("batchesPage.notSpecified"));

  const modalContent = (
    <div
      className="batch-modal-backdrop"
      dir={isRTL ? "rtl" : "ltr"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="batch-modal-container"
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="batch-details-title"
      >
        <div className="batch-modal-header">
          <div className="batch-modal-title-group">
            <FiLayers size={20} className="batch-modal-title-icon" />
            <h2 id="batch-details-title">{t("batchesPage.batchDetailsTitle")}</h2>
            {current.batch_number && (
              <span className="batch-number-chip" dir="ltr">
                {current.batch_number}
              </span>
            )}
          </div>
          <button
            type="button"
            className="batch-modal-close-btn"
            onClick={onClose}
            aria-label={t("batchesPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        <div className="batch-modal-body">
          {loading ? (
            <div className="batch-modal-loading">
              <div className="batch-spinner" />
              <p>{t("batchesPage.loadingDetails")}</p>
            </div>
          ) : error ? (
            <div className="batch-modal-error">
              <FiAlertTriangle size={28} />
              <p>{error}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={loadBatchDetails}
              >
                {t("batchesPage.retry")}
              </button>
            </div>
          ) : (
            <div className="batch-details-sections">
              {(isExpired || isOutOfStock) && (
                <div className="batch-modal-alerts">
                  {isExpired && (
                    <div className="batch-modal-alert-banner expired">
                      <FiAlertTriangle size={16} />
                      <span>{t("batchesPage.expiredBadge")}</span>
                    </div>
                  )}
                  {isOutOfStock && (
                    <div className="batch-modal-alert-banner out-of-stock">
                      <FiAlertTriangle size={16} />
                      <span>{t("batchesPage.outOfStockBadge")}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Batch Info Section */}
              <div className="batch-details-section">
                <h3 className="batch-section-title">
                  <FiCalendar size={16} />
                  <span>{t("batchesPage.batchInfoSection")}</span>
                </h3>
                <div className="batch-details-grid">
                  <div className="batch-detail-item">
                    <span className="label">{t("batchesPage.batchNumber")}</span>
                    <span className="value ltr-value" dir="ltr">
                      {current.batch_number || "—"}
                    </span>
                  </div>
                  <div className="batch-detail-item">
                    <span className="label">{t("batchesPage.status")}</span>
                    <span className={`status-badge ${statusMeta.badgeClass}`}>
                      {statusMeta.label}
                    </span>
                  </div>
                  <div className="batch-detail-item">
                    <span className="label">{t("batchesPage.productionDate")}</span>
                    <span className="value">
                      {formatBatchDate(current.production_date, isRTL)}
                    </span>
                  </div>
                  <div className="batch-detail-item">
                    <span className="label">{t("batchesPage.expiryDate")}</span>
                    <span className="value">
                      {formatBatchDate(current.expiry_date, isRTL)}
                    </span>
                  </div>
                  <div className="batch-detail-item">
                    <span className="label">{t("batchesPage.initialQuantity")}</span>
                    <span className="value">{current.initial_quantity ?? "—"}</span>
                  </div>
                  <div className="batch-detail-item">
                    <span className="label">{t("batchesPage.currentQuantity")}</span>
                    <span className={`value ${isOutOfStock ? "qty-zero" : ""}`}>
                      {current.current_quantity ?? "—"}
                    </span>
                  </div>
                  <div className="batch-detail-item">
                    <span className="label">{t("batchesPage.isExpired")}</span>
                    <span
                      className={`batch-alert-badge ${
                        isExpired ? "expired" : "valid"
                      }`}
                    >
                      {isExpired
                        ? t("batchesPage.expiredBadge")
                        : t("batchesPage.validBadge")}
                    </span>
                  </div>
                  <div className="batch-detail-item">
                    <span className="label">{t("batchesPage.createdAt")}</span>
                    <span className="value">
                      {formatBatchDate(current.created_at, isRTL, true)}
                    </span>
                  </div>
                  <div className="batch-detail-item">
                    <span className="label">{t("batchesPage.updatedAt")}</span>
                    <span className="value">
                      {formatBatchDate(current.updated_at, isRTL, true)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Linked Product Info Section */}
              <div className="batch-details-section">
                <h3 className="batch-section-title">
                  <FiPackage size={16} />
                  <span>{t("batchesPage.productInfoSection")}</span>
                </h3>
                <div className="batch-details-grid">
                  <div className="batch-detail-item">
                    <span className="label">{t("batchesPage.productNameAr")}</span>
                    <span className="value" dir="rtl">
                      {linkedProduct.name_ar || "—"}
                    </span>
                  </div>
                  <div className="batch-detail-item">
                    <span className="label">{t("batchesPage.productNameEn")}</span>
                    <span className="value ltr-value" dir="ltr">
                      {linkedProduct.name_en || "—"}
                    </span>
                  </div>
                  <div className="batch-detail-item">
                    <span className="label">{t("batchesPage.barcode")}</span>
                    <span className="value ltr-value mono-cell" dir="ltr">
                      {linkedProduct.barcode || "—"}
                    </span>
                  </div>
                  <div className="batch-detail-item">
                    <span className="label">{t("batchesPage.sku")}</span>
                    <span className="value ltr-value mono-cell" dir="ltr">
                      {linkedProduct.sku || "—"}
                    </span>
                  </div>
                  <div className="batch-detail-item">
                    <span className="label">{t("batchesPage.sellingPrice")}</span>
                    <span className="value">
                      {formatMoney(linkedProduct.selling_price)}
                    </span>
                  </div>
                  <div className="batch-detail-item">
                    <span className="label">
                      {t("batchesPage.discountPercentage")}
                    </span>
                    <span className="value">
                      {linkedProduct.discount_percentage !== null &&
                      linkedProduct.discount_percentage !== undefined
                        ? `${Number(linkedProduct.discount_percentage)}%`
                        : "—"}
                    </span>
                  </div>
                  <div className="batch-detail-item">
                    <span className="label">{t("batchesPage.finalPrice")}</span>
                    <span className="value final-price-value">
                      <FiDollarSign size={14} />
                      <span>{formatMoney(linkedProduct.final_price)}</span>
                    </span>
                  </div>
                  <div className="batch-detail-item">
                    <span className="label">{t("batchesPage.productStatus")}</span>
                    <span
                      className={`status-badge ${productStatusMeta.badgeClass}`}
                    >
                      {productStatusMeta.label}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="batch-modal-footer">
          <button
            type="button"
            className="batch-modal-footer-close"
            onClick={onClose}
          >
            {t("batchesPage.close")}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
