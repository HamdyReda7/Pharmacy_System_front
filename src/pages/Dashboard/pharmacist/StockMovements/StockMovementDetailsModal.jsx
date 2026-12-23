import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiPackage,
  FiRepeat,
  FiX,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { pharmacistBatchesService } from "../../../../services/pharmacistBatchesService";
import {
  formatBatchDate,
  getLocalizedProductName,
  getMovementTypeMeta,
} from "../../admin/Batches/batchHelpers";

const extractUserName = (value) => {
  if (!value) return null;
  if (typeof value === "object") {
    if (value.name) return String(value.name).trim();
    if (value.full_name) return String(value.full_name).trim();
    const combined = [value.first_name, value.last_name]
      .filter(Boolean)
      .join(" ")
      .trim();
    return combined || null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed || /^\d+$/.test(trimmed)) return null;
    return trimmed;
  }
  return null;
};

export default function StockMovementDetailsModal({
  movement,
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

  const movementId = movement?.id;

  const loadMovementDetails = useCallback(async () => {
    const reqId = ++requestIdRef.current;

    if (!movementId || !token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await pharmacistBatchesService.getStockMovementById(
        movementId,
        token,
        languageRef.current
      );
      if (reqId !== requestIdRef.current) return;

      const data = response?.data?.data || response?.data || response;
      setDetails(data);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      console.error("Error loading stock movement details:", err);
      setError(
        err.response?.data?.message ||
          (languageRef.current === "ar"
            ? "تعذر تحميل تفاصيل حركة المخزون."
            : "Failed to load stock movement details.")
      );
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [movementId, token]);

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
    loadMovementDetails();

    return () => {
      requestIdRef.current += 1;
    };
  }, [isOpen, loadMovementDetails]);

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

  if (!isOpen || !movement) return null;

  const current = details || movement;
  const linkedProduct = current.product || current.batch?.product || {};
  const batchNumber =
    current.batch_number || current.batch?.batch_number || "—";
  const typeMeta = getMovementTypeMeta(current.movement_type, t);
  const qtyChange = Number(current.quantity_change);
  const isPositive = !Number.isNaN(qtyChange) && qtyChange > 0;
  const isNegative = !Number.isNaN(qtyChange) && qtyChange < 0;

  const creatorName =
    extractUserName(current.creator) ||
    extractUserName(current.created_by_user) ||
    extractUserName(current.created_by_name) ||
    extractUserName(current.created_by);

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
        aria-labelledby="stock-movement-details-title"
      >
        <div className="batch-modal-header">
          <div className="batch-modal-title-group">
            <FiRepeat size={20} className="batch-modal-title-icon" />
            <h2 id="stock-movement-details-title">
              {t("pharmacistStockMovementsPage.detailsTitle")}
            </h2>
            {current.id && (
              <span className="batch-number-chip" dir="ltr">
                #{current.id}
              </span>
            )}
          </div>
          <button
            type="button"
            className="batch-modal-close-btn"
            onClick={onClose}
            aria-label={t("pharmacistStockMovementsPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        <div className="batch-modal-body">
          {loading ? (
            <div className="batch-modal-loading">
              <div className="batch-spinner" />
              <p>{t("pharmacistStockMovementsPage.loadingDetails")}</p>
            </div>
          ) : error ? (
            <div className="batch-modal-error">
              <FiAlertTriangle size={28} />
              <p>{error}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={loadMovementDetails}
              >
                {t("pharmacistStockMovementsPage.retry")}
              </button>
            </div>
          ) : (
            <div className="batch-details-sections">
              {/* Product Info Section */}
              <div className="batch-details-section">
                <h3 className="batch-section-title">
                  <FiPackage size={16} />
                  <span>
                    {t("pharmacistStockMovementsPage.productInfoSection")}
                  </span>
                </h3>
                <div className="batch-details-grid">
                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistStockMovementsPage.productCol")}
                    </span>
                    <span className="value">
                      {getLocalizedProductName(linkedProduct, isRTL)}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistStockMovementsPage.barcodeCol")}
                    </span>
                    <span className="value ltr-value mono-cell" dir="ltr">
                      {linkedProduct.barcode || "—"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Movement Info Section */}
              <div className="batch-details-section">
                <h3 className="batch-section-title">
                  <FiRepeat size={16} />
                  <span>
                    {t("pharmacistStockMovementsPage.movementInfoSection")}
                  </span>
                </h3>
                <div className="batch-details-grid">
                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistStockMovementsPage.movementId")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      #{current.id ?? "—"}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistStockMovementsPage.batchNumberCol")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {batchNumber}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistStockMovementsPage.movementTypeCol")}
                    </span>
                    <span className={`movement-type-badge ${typeMeta.badgeClass}`}>
                      {typeMeta.label}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistStockMovementsPage.quantityChangeCol")}
                    </span>
                    <span
                      className={`qty-change-pill ${
                        isPositive
                          ? "positive"
                          : isNegative
                          ? "negative"
                          : "neutral"
                      }`}
                      dir="ltr"
                    >
                      {current.quantity_change !== null &&
                      current.quantity_change !== undefined
                        ? current.quantity_change
                        : "—"}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistStockMovementsPage.quantityBeforeCol")}
                    </span>
                    <span className="value">
                      {current.quantity_before ?? "—"}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistStockMovementsPage.quantityAfterCol")}
                    </span>
                    <span className="value">
                      {current.quantity_after ?? "—"}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistStockMovementsPage.referenceType")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.reference_type
                        ? String(current.reference_type).replace(/_/g, " ")
                        : "—"}
                    </span>
                  </div>

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistStockMovementsPage.referenceId")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.reference_id !== null &&
                      current.reference_id !== undefined
                        ? `#${current.reference_id}`
                        : "—"}
                    </span>
                  </div>

                  {creatorName && (
                    <div className="batch-detail-item">
                      <span className="label">
                        {t("pharmacistStockMovementsPage.createdBy")}
                      </span>
                      <span className="value">{creatorName}</span>
                    </div>
                  )}

                  <div className="batch-detail-item">
                    <span className="label">
                      {t("pharmacistStockMovementsPage.createdAtCol")}
                    </span>
                    <span className="value">
                      {formatBatchDate(current.created_at, isRTL, true)}
                    </span>
                  </div>
                </div>

                <div className="movement-notes-box" style={{ marginTop: "12px" }}>
                  <span className="movement-notes-label">
                    {t("pharmacistStockMovementsPage.notesCol")}
                  </span>
                  <p className="movement-notes-text">
                    {current.notes || "—"}
                  </p>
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
            {t("pharmacistStockMovementsPage.close")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
