import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiCalendar,
  FiDollarSign,
  FiLayers,
  FiPackage,
  FiX,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { pharmacistBatchesService } from "../../../../services/pharmacistBatchesService";
import {
  formatBatchDate,
  getBatchStatusMeta,
  getLocalizedProductName,
} from "../../admin/Batches/batchHelpers";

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
  const languageRef = useRef(language);
  const requestIdRef = useRef(0);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const batchId = batch?.id;

  const loadBatchDetails = useCallback(async () => {
    const reqId = ++requestIdRef.current;

    if (!batchId || !token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");

    try {
      const response = await pharmacistBatchesService.getBatchById(
        batchId,
        token,
        languageRef.current
      );
      if (reqId !== requestIdRef.current) return;

      const data = response?.data?.data || response?.data || response;
      setDetails(data);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      console.error("Error loading pharmacist batch details:", err);
      setError(
        err.response?.data?.message ||
          (languageRef.current === "ar"
            ? "تعذر تحميل تفاصيل الدفعة."
            : "Failed to load batch details.")
      );
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [batchId, token]);

  useEffect(() => {
    if (!isOpen) {
      requestIdRef.current += 1;
      setDetails(null);
      setError("");
      setLoading(false);
      return undefined;
    }

    setDetails(null);
    setError("");
    loadBatchDetails();

    return () => {
      requestIdRef.current += 1;
    };
  }, [isOpen, loadBatchDetails]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const timer = setTimeout(() => {
      modalRef.current?.querySelector(".batch-modal-close-btn")?.focus();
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

  if (!isOpen || !batch) return null;

  const current = details || batch;
  const linkedProduct = current.product || {};
  const statusMeta = getBatchStatusMeta(current.status, t);
  const productStatusMeta = getBatchStatusMeta(linkedProduct.status, t);
  const isExpired = current.is_expired === true;
  const isOutOfStock = Number(current.current_quantity) === 0;

  const formatMoney = (val) => {
    if (val === null || val === undefined || val === "") {
      return "—";
    }
    const num = Number(val);
    if (Number.isNaN(num)) return String(val);
    return `${num.toFixed(2)} ${t("orders.currency")}`;
  };

  return createPortal(
    <div
      className="batch-modal-backdrop"
      dir={isRTL ? "rtl" : "ltr"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="batch-modal-container"
        dir={isRTL ? "rtl" : "ltr"}
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pharmacist-batch-details-title"
      >
        <div className="batch-modal-header">
          <div className="batch-modal-title-group">
            <FiLayers size={20} className="batch-modal-title-icon" />
            <h2 id="pharmacist-batch-details-title">
              {t("pharmacistBatchesPage.detailsTitle")}
            </h2>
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
            aria-label={t("pharmacistBatchesPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        <div className="batch-modal-body">
          {loading ? (
            <div className="batch-modal-loading">
              <div className="batch-spinner" />
              <p>{t("pharmacistBatchesPage.loadingDetails")}</p>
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
                {t("pharmacistBatchesPage.retry")}
              </button>
            </div>
          ) : (
            <div className="batch-details-sections">
              {(isExpired || isOutOfStock) && (
                <div className="batch-modal-alerts">
                  {isExpired && (
                    <div className="batch-modal-alert-banner expired">
                      <FiAlertTriangle size={16} />
                      <span>{t("pharmacistBatchesPage.expiredBadge")}</span>
                    </div>
                  )}
                  {isOutOfStock && (
                    <div className="batch-modal-alert-banner out-of-stock">
                      <FiAlertTriangle size={16} />
                      <span>{t("pharmacistBatchesPage.outOfStockBadge")}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Product Info Section */}
              <div className="batch-details-section">
                <h3 className="batch-section-title">
                  <FiPackage size={16} />
                  <span>{t("pharmacistBatchesPage.productInfoSection")}</span>
                </h3>
                <div className="batch-details-grid">
                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistBatchesPage.productCol")}
                    </span>
                    <span className="value">
                      {getLocalizedProductName(linkedProduct, isRTL)}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistBatchesPage.barcodeCol")}
                    </span>
                    <span className="value ltr-value mono-cell" dir="ltr">
                      {linkedProduct.barcode || "—"}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistBatchesPage.sku")}
                    </span>
                    <span className="value ltr-value mono-cell" dir="ltr">
                      {linkedProduct.sku || "—"}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistBatchesPage.sellingPrice")}
                    </span>
                    <span className="value final-price-value">
                      <FiDollarSign size={14} />
                      <span>{formatMoney(linkedProduct.selling_price)}</span>
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistBatchesPage.productStatus")}
                    </span>
                    <span
                      className={`status-badge ${productStatusMeta.badgeClass}`}
                    >
                      {productStatusMeta.label}
                    </span>
                  </div>
                </div>
              </div>

              {/* Batch Info Section */}
              <div className="batch-details-section">
                <h3 className="batch-section-title">
                  <FiCalendar size={16} />
                  <span>{t("pharmacistBatchesPage.batchInfoSection")}</span>
                </h3>
                <div className="batch-details-grid">
                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistBatchesPage.batchNumberCol")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.batch_number || "—"}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistBatchesPage.productionDateCol")}
                    </span>
                    <span className="value">
                      {formatBatchDate(current.production_date, isRTL)}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistBatchesPage.expiryDateCol")}
                    </span>
                    <span className="value">
                      {formatBatchDate(current.expiry_date, isRTL)}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistBatchesPage.initialQuantityCol")}
                    </span>
                    <span className="value">
                      {current.initial_quantity ?? "—"}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistBatchesPage.currentQuantityCol")}
                    </span>
                    <span
                      className={`value ${isOutOfStock ? "qty-zero" : ""}`}
                    >
                      {current.current_quantity ?? "—"}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistBatchesPage.unitCost")}
                    </span>
                    <span className="value">
                      {formatMoney(current.unit_cost)}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistBatchesPage.statusCol")}
                    </span>
                    <span className={`status-badge ${statusMeta.badgeClass}`}>
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistBatchesPage.validityCol")}
                    </span>
                    <span
                      className={`batch-alert-badge ${
                        isExpired ? "expired" : "valid"
                      }`}
                    >
                      {isExpired
                        ? t("pharmacistBatchesPage.expiredBadge")
                        : t("pharmacistBatchesPage.validBadge")}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistBatchesPage.createdAtCol")}
                    </span>
                    <span className="value">
                      {formatBatchDate(current.created_at, isRTL, true)}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistBatchesPage.updatedAt")}
                    </span>
                    <span className="value">
                      {formatBatchDate(current.updated_at, isRTL, true)}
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
            {t("pharmacistBatchesPage.close")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
