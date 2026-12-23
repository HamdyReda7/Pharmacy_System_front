import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiClipboard,
  FiEdit,
  FiFileText,
  FiImage,
  FiMaximize2,
  FiUser,
  FiUserCheck,
  FiX,
  FiZoomIn,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { pharmacistPrescriptionService } from "../../../../services/pharmacistPrescriptionService";
import {
  formatPrescriptionDate,
  getPharmacistPrescriptionStatusMeta,
} from "./pharmacistPrescriptionHelpers";
import PrescriptionImageLightbox from "./PrescriptionImageLightbox";

export default function PrescriptionDetailsModal({
  prescription,
  isOpen,
  onClose,
  onOpenReview,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);
  const languageRef = useRef(language);
  const tRef = useRef(t);
  const requestIdRef = useRef(0);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loadedImageUrl, setLoadedImageUrl] = useState(null);
  const [failedImageUrl, setFailedImageUrl] = useState(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const prescriptionId = prescription?.id;

  const fetchDetails = useCallback(async () => {
    const reqId = ++requestIdRef.current;

    if (!prescriptionId || !token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response =
        await pharmacistPrescriptionService.getPrescriptionById(
          prescriptionId,
          token,
          languageRef.current
        );
      if (reqId !== requestIdRef.current) return;
      const data = response?.data?.data || response?.data || response;
      setDetails(data);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      console.error("Error loading pharmacist prescription details:", err);
      setError(
        err.response?.data?.message ||
          tRef.current("prescriptionsPage.loadingDetails")
      );
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [prescriptionId, token]);

  useEffect(() => {
    if (!isOpen || !prescriptionId || !token) return undefined;

    let cancelled = false;
    const reqId = ++requestIdRef.current;

    Promise.resolve().then(async () => {
      if (cancelled) return;
      setDetails(null);
      setError("");
      setLoading(true);

      try {
        const response =
          await pharmacistPrescriptionService.getPrescriptionById(
            prescriptionId,
            token,
            languageRef.current
          );
        if (cancelled || reqId !== requestIdRef.current) return;
        const data = response?.data?.data || response?.data || response;
        setDetails(data);
      } catch (err) {
        if (cancelled || reqId !== requestIdRef.current) return;
        console.error("Error loading pharmacist prescription details:", err);
        setError(
          err.response?.data?.message ||
            (languageRef.current === "ar"
              ? "فشل تحميل تفاصيل الروشتة."
              : "Failed to load prescription details.")
        );
      } finally {
        if (!cancelled && reqId === requestIdRef.current) {
          setLoading(false);
        }
      }
    });

    return () => {
      cancelled = true;
      requestIdRef.current += 1;
    };
  }, [isOpen, prescriptionId, token]);

  const effectiveDetails =
    details && prescription && details.id === prescription.id
      ? {
          ...details,
          ...prescription,
          reviewer: prescription.reviewer ?? details.reviewer,
          reviewed_at: prescription.reviewed_at ?? details.reviewed_at,
          pharmacist_notes:
            prescription.pharmacist_notes !== undefined
              ? prescription.pharmacist_notes
              : details.pharmacist_notes,
        }
      : details || prescription;

  useEffect(() => {
    if (!isOpen) return undefined;

    const timer = setTimeout(() => {
      modalRef.current?.querySelector(".prescription-modal-close-btn")?.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isLightboxOpen) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isLightboxOpen, onClose]);

  if (!isOpen || !prescription) return null;

  const current = effectiveDetails || {};
  const statusMeta = getPharmacistPrescriptionStatusMeta(current.status, t);
  const imageUrl = current.prescription_image || null;
  const imgLoading = Boolean(
    imageUrl && loadedImageUrl !== imageUrl && failedImageUrl !== imageUrl
  );
  const imgError = Boolean(imageUrl && failedImageUrl === imageUrl);

  const hasReviewInfo = Boolean(
    current.reviewed_at ||
      (current.pharmacist_notes !== null &&
        current.pharmacist_notes !== undefined &&
        String(current.pharmacist_notes).trim() !== "")
  );

  return (
    <>
      {createPortal(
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
            aria-labelledby="pharmacist-prescription-details-title"
          >
            {/* Header */}
            <div className="prescription-modal-header">
              <div className="prescription-modal-title-group">
                <FiClipboard
                  size={20}
                  className="prescription-modal-title-icon"
                />
                <h2 id="pharmacist-prescription-details-title">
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
                    onClick={fetchDetails}
                  >
                    {t("prescriptionsPage.retry")}
                  </button>
                </div>
              ) : (
                <div className="prescription-details-sections">
                  {/* 1. Prescription Image (Clickable -> Opens Fullscreen Zoom Lightbox) */}
                  <div className="prescription-details-section">
                    <div className="prescription-image-header">
                      <h3 className="prescription-section-title">
                        <FiImage size={16} />
                        <span>{t("prescriptionsPage.imageSection")}</span>
                      </h3>
                      {imageUrl && !imgError && (
                        <button
                          type="button"
                          className="prescription-open-image-btn"
                          onClick={() => setIsLightboxOpen(true)}
                        >
                          <FiMaximize2 size={14} />
                          <span>{t("prescriptionsPage.openFullImage")}</span>
                        </button>
                      )}
                    </div>

                    {imageUrl ? (
                      imgError ? (
                        <div className="prescription-preview-box">
                          <div className="prescription-image-state-box error">
                            <FiAlertTriangle size={24} />
                            <span>
                              {t("prescriptionsPage.imageLoadError")}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="prescription-preview-box is-clickable">
                          {imgLoading && (
                            <div className="prescription-image-state-box">
                              <div className="prescription-spinner" />
                              <span>{t("prescriptionsPage.imageLoading")}</span>
                            </div>
                          )}
                          <button
                            type="button"
                            className="prescription-preview-trigger"
                            onClick={() => setIsLightboxOpen(true)}
                            style={{ display: imgLoading ? "none" : "inline-flex" }}
                            aria-label={t("prescriptionsPage.openFullImage")}
                          >
                            <img
                              src={imageUrl}
                              alt={
                                current.prescription_number || "Prescription"
                              }
                              className="prescription-preview-img"
                              onLoad={() => setLoadedImageUrl(imageUrl)}
                              onError={() => setFailedImageUrl(imageUrl)}
                            />
                          </button>
                          {!imgLoading && (
                            <span className="prescription-zoom-hint">
                              <FiZoomIn size={14} />
                              <span>{t("prescriptionsPage.zoomImageHint")}</span>
                            </span>
                          )}
                        </div>
                      )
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
                      <span>
                        {t("prescriptionsPage.prescriptionInfoSection")}
                      </span>
                    </h3>
                    <div className="prescription-details-grid">
                      <div className="prescription-detail-item">
                        <span className="label">
                          {t("prescriptionsPage.prescriptionNumber")}
                        </span>
                        <span className="value ltr-value" dir="ltr">
                          {current.prescription_number || `#${current.id}`}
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
                          {formatPrescriptionDate(
                            current.created_at,
                            isRTL,
                            true
                          )}
                        </span>
                      </div>

                      <div className="prescription-detail-item">
                        <span className="label">
                          {t("prescriptionsPage.updatedAt")}
                        </span>
                        <span className="value">
                          {formatPrescriptionDate(
                            current.updated_at,
                            isRTL,
                            true
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 3. Customer Info & Notes */}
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
                        <span className="value">
                          {current.customer_name || "—"}
                        </span>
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

                      <div className="prescription-detail-item prescription-detail-full">
                        <span className="label">
                          {t("prescriptionsPage.customerNotes")}
                        </span>
                        <span className="value">
                          {current.customer_notes &&
                          String(current.customer_notes).trim()
                            ? current.customer_notes
                            : "—"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 4. Pharmacist Review Info (when available) */}
                  {hasReviewInfo && (
                    <div className="prescription-details-section">
                      <h3 className="prescription-section-title">
                        <FiUserCheck size={16} />
                        <span>{t("prescriptionsPage.reviewInfoSection")}</span>
                      </h3>
                      <div className="prescription-details-grid">
                        <div className="prescription-detail-item prescription-detail-full">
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

                        <div className="prescription-detail-item prescription-detail-full">
                          <span className="label">
                            {t("prescriptionsPage.pharmacistNotes")}
                          </span>
                          <span className="value">
                            {current.pharmacist_notes &&
                            String(current.pharmacist_notes).trim()
                              ? current.pharmacist_notes
                              : "—"}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="prescription-modal-footer">
              {!loading && !error && onOpenReview && (
                <button
                  type="button"
                  className="prescription-modal-footer-update-btn"
                  onClick={() => onOpenReview(current)}
                >
                  <FiEdit size={14} />
                  <span>{t("prescriptionsPage.reviewPrescription")}</span>
                </button>
              )}

              <button
                type="button"
                className="prescription-modal-footer-close"
                onClick={onClose}
              >
                {t("prescriptionsPage.close")}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {isLightboxOpen && imageUrl && (
        <PrescriptionImageLightbox
          key={imageUrl}
          imageUrl={imageUrl}
          title={
            current.prescription_number
              ? `${t("prescriptionsPage.imageSection")} — ${current.prescription_number}`
              : t("prescriptionsPage.imageSection")
          }
          isOpen={isLightboxOpen}
          onClose={() => setIsLightboxOpen(false)}
          language={language}
        />
      )}
    </>
  );
}
