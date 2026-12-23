import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  FiX,
  FiAlertTriangle,
  FiClipboard,
  FiExternalLink,
  FiFileText,
  FiImage,
  FiUser,
  FiUserCheck,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { prescriptionService } from "../../../../services/prescriptionService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import {
  formatPrescriptionDate,
  getPrescriptionStatusMeta,
} from "./prescriptionHelpers";

export default function PrescriptionDetailsModal({
  prescription,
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
  const [imgError, setImgError] = useState(false);

  const loadPrescriptionDetails = useCallback(async () => {
    if (!prescription?.id || !token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    setImgError(false);

    try {
      const response = await prescriptionService.getAdminPrescriptionById(
        prescription.id,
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
              ? "فشل تحميل تفاصيل الروشتة."
              : "Failed to load prescription details.",
            language
          )
        );
      }
    } catch (err) {
      console.error("Error loading prescription details:", err);
      setError(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          language === "ar"
            ? "فشل تحميل تفاصيل الروشتة."
            : "Failed to load prescription details.",
          language
        )
      );
    } finally {
      setLoading(false);
    }
  }, [prescription?.id, token, language]);

  useEffect(() => {
    if (isOpen) {
      loadPrescriptionDetails();
    }
  }, [isOpen, loadPrescriptionDetails]);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      const closeBtn = modalRef.current?.querySelector(
        ".prescription-modal-close-btn"
      );
      if (closeBtn) closeBtn.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const current = details || prescription || {};
  const statusMeta = getPrescriptionStatusMeta(current.status, t);
  const hasReviewer = Boolean(
    current.reviewer || current.reviewed_at || current.pharmacist_notes
  );

  const modalContent = (
    <div
      className="prescription-modal-backdrop"
      dir={isRTL ? "rtl" : "ltr"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="prescription-modal-container"
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="prescription-details-title"
      >
        {/* Header */}
        <div className="prescription-modal-header">
          <div className="prescription-modal-title-group">
            <FiClipboard size={20} className="prescription-modal-title-icon" />
            <h2 id="prescription-details-title">
              {t("prescriptionsPage.detailsTitle")}
            </h2>
            {current.prescription_number && (
              <span className="prescription-number-chip" dir="ltr">
                {current.prescription_number}
              </span>
            )}
          </div>
          <button
            type="button"
            className="prescription-modal-close-btn"
            onClick={onClose}
            aria-label={t("prescriptionsPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="prescription-modal-body">
          {loading ? (
            <div className="prescription-modal-loading">
              <div className="prescription-spinner" />
              <p>{t("prescriptionsPage.loadingDetails")}</p>
            </div>
          ) : error ? (
            <div className="prescription-modal-error">
              <FiAlertTriangle size={28} />
              <p>{error}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={loadPrescriptionDetails}
              >
                {t("prescriptionsPage.retry")}
              </button>
            </div>
          ) : (
            <div className="prescription-details-sections">
              {/* 1. Prescription Image */}
              <div className="prescription-details-section">
                <div className="prescription-image-header">
                  <h3 className="prescription-section-title">
                    <FiImage size={16} />
                    <span>{t("prescriptionsPage.imageSection")}</span>
                  </h3>
                  {current.prescription_image && (
                    <a
                      href={current.prescription_image}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="prescription-open-image-link"
                    >
                      <FiExternalLink size={14} />
                      <span>{t("prescriptionsPage.openFullImage")}</span>
                    </a>
                  )}
                </div>

                {current.prescription_image && !imgError ? (
                  <div className="prescription-preview-box">
                    <img
                      src={current.prescription_image}
                      alt={current.prescription_number || "Prescription"}
                      className="prescription-preview-img"
                      onError={() => setImgError(true)}
                    />
                  </div>
                ) : (
                  <p className="prescription-no-image">
                    {t("prescriptionsPage.noImage")}
                  </p>
                )}
              </div>

              {/* 2. Prescription Info */}
              <div className="prescription-details-section">
                <h3 className="prescription-section-title">
                  <FiFileText size={16} />
                  <span>{t("prescriptionsPage.prescriptionInfoSection")}</span>
                </h3>
                <div className="prescription-details-grid">
                  <div className="prescription-detail-item">
                    <span className="label">
                      {t("prescriptionsPage.prescriptionNumber")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.prescription_number || "—"}
                    </span>
                  </div>
                  <div className="prescription-detail-item">
                    <span className="label">
                      {t("prescriptionsPage.status")}
                    </span>
                    <span
                      className={`prescription-status-badge ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>
                  <div className="prescription-detail-item">
                    <span className="label">
                      {t("prescriptionsPage.createdAt")}
                    </span>
                    <span className="value">
                      {formatPrescriptionDate(current.created_at, isRTL, true)}
                    </span>
                  </div>
                  <div className="prescription-detail-item">
                    <span className="label">
                      {t("prescriptionsPage.updatedAt")}
                    </span>
                    <span className="value">
                      {formatPrescriptionDate(current.updated_at, isRTL, true)}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Customer Info */}
              <div className="prescription-details-section">
                <h3 className="prescription-section-title">
                  <FiUser size={16} />
                  <span>{t("prescriptionsPage.customerInfoSection")}</span>
                </h3>
                <div className="prescription-details-grid">
                  <div className="prescription-detail-item">
                    <span className="label">
                      {t("prescriptionsPage.customerName")}
                    </span>
                    <span className="value">{current.customer_name || "—"}</span>
                  </div>
                  <div className="prescription-detail-item">
                    <span className="label">
                      {t("prescriptionsPage.customerPhone")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.customer_phone || "—"}
                    </span>
                  </div>
                  <div className="prescription-detail-item prescription-detail-full">
                    <span className="label">
                      {t("prescriptionsPage.customerAddress")}
                    </span>
                    <span className="value">
                      {current.customer_address || "—"}
                    </span>
                  </div>
                  {current.customer_notes && (
                    <div className="prescription-detail-item prescription-detail-full">
                      <span className="label">
                        {t("prescriptionsPage.customerNotes")}
                      </span>
                      <span className="value">{current.customer_notes}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* 4. Pharmacist Review Info */}
              {hasReviewer && (
                <div className="prescription-details-section">
                  <h3 className="prescription-section-title">
                    <FiUserCheck size={16} />
                    <span>{t("prescriptionsPage.reviewInfoSection")}</span>
                  </h3>
                  <div className="prescription-details-grid">
                    <div className="prescription-detail-item">
                      <span className="label">
                        {t("prescriptionsPage.reviewerName")}
                      </span>
                      <span className="value">
                        {current.reviewer?.name || "—"}
                      </span>
                    </div>
                    <div className="prescription-detail-item">
                      <span className="label">
                        {t("prescriptionsPage.reviewerEmail")}
                      </span>
                      <span className="value ltr-value" dir="ltr">
                        {current.reviewer?.email || "—"}
                      </span>
                    </div>
                    <div className="prescription-detail-item">
                      <span className="label">
                        {t("prescriptionsPage.reviewedAt")}
                      </span>
                      <span className="value">
                        {formatPrescriptionDate(
                          current.reviewed_at,
                          isRTL,
                          true
                        )}
                      </span>
                    </div>
                    {current.pharmacist_notes && (
                      <div className="prescription-detail-item prescription-detail-full">
                        <span className="label">
                          {t("prescriptionsPage.pharmacistNotes")}
                        </span>
                        <span className="value">{current.pharmacist_notes}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="prescription-modal-footer">
          <button
            type="button"
            className="prescription-modal-footer-close"
            onClick={onClose}
          >
            {t("prescriptionsPage.close")}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
