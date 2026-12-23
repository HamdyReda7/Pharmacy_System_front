import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiLoader, FiX } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { pharmacistPrescriptionService } from "../../../../services/pharmacistPrescriptionService";
import {
  buildPrescriptionStatusPayload,
  getPharmacistPrescriptionStatusMeta,
  isVerifiedPrescriptionStatus,
  mergeUpdatedPrescription,
  normalizePrescriptionStatus,
  VERIFIED_PRESCRIPTION_STATUSES,
} from "./pharmacistPrescriptionHelpers";

export default function UpdatePrescriptionStatusModal({
  prescription,
  isOpen,
  onClose,
  onSuccess,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);

  const [status, setStatus] = useState("");
  const [pharmacistNotes, setPharmacistNotes] = useState(
    () => prescription?.pharmacist_notes || ""
  );
  const [errors, setErrors] = useState({});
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

  const currentStatus = prescription?.status;

  if (!isOpen || !prescription) return null;

  const currentStatusMeta = getPharmacistPrescriptionStatusMeta(currentStatus, t);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setErrors({});
    setSubmitError("");

    const normalized = normalizePrescriptionStatus(status);
    if (!normalized || !isVerifiedPrescriptionStatus(normalized)) {
      setErrors({ status: t("prescriptionsPage.statusRequired") });
      return;
    }

    const payload = buildPrescriptionStatusPayload({
      status: normalized,
      pharmacistNotes,
    });

    setSubmitting(true);
    try {
      const res =
        await pharmacistPrescriptionService.updatePrescriptionStatus(
          prescription.id,
          payload,
          token,
          language
        );
      const apiUpdated = res?.data?.data || res?.data || res;
      const merged = mergeUpdatedPrescription(prescription, apiUpdated, payload);
      onSuccess(merged);
    } catch (err) {
      console.error("Error updating pharmacist prescription status:", err);
      const apiErrors = err.response?.data?.errors;
      if (apiErrors && typeof apiErrors === "object") {
        const mapped = {};
        Object.entries(apiErrors).forEach(([key, msgs]) => {
          mapped[key] = Array.isArray(msgs) ? msgs[0] : String(msgs);
        });
        setErrors(mapped);
      }
      setSubmitError(
        err.response?.data?.message || t("prescriptionsPage.updateError")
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
        className="admin-modal-content prescription-status-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        <div className="admin-modal-header">
          <div>
            <h3>{t("prescriptionsPage.updateStatusTitle")}</h3>
            <span className="admin-modal-subtitle">
              {prescription.prescription_number || `#${prescription.id}`} —{" "}
              {t("prescriptionsPage.updateStatusSubtitle")}
            </span>
          </div>
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label={t("prescriptionsPage.close")}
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

            <div className="prescription-current-summary-box">
              <span className="prescription-current-summary-label">
                {t("prescriptionsPage.currentStatus")}
              </span>
              <span
                className={`prescription-status-badge ${currentStatusMeta.badgeClass}`}
              >
                {currentStatusMeta.label}
              </span>
            </div>

            <div className="admin-form-group">
              <label
                className="admin-form-label"
                htmlFor="prescription-status-select"
              >
                {t("prescriptionsPage.newStatusLabel")}{" "}
                <span className="req">*</span>
              </label>
              <select
                id="prescription-status-select"
                className={`admin-form-input ${
                  errors.status ? "has-error" : ""
                }`}
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setErrors((prev) => {
                    const next = { ...prev };
                    delete next.status;
                    return next;
                  });
                }}
                disabled={submitting}
              >
                <option value="">
                  {t("prescriptionsPage.selectStatusPlaceholder")}
                </option>
                {VERIFIED_PRESCRIPTION_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {getPharmacistPrescriptionStatusMeta(st, t).label}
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
                htmlFor="prescription-pharmacist-notes"
              >
                {t("prescriptionsPage.pharmacistNotes")}
              </label>
              <textarea
                id="prescription-pharmacist-notes"
                className={`admin-form-input ${
                  errors.pharmacist_notes ? "has-error" : ""
                }`}
                placeholder={t("prescriptionsPage.pharmacistNotesPlaceholder")}
                value={pharmacistNotes}
                onChange={(e) => {
                  setPharmacistNotes(e.target.value);
                  setErrors((prev) => {
                    const next = { ...prev };
                    delete next.pharmacist_notes;
                    return next;
                  });
                }}
                disabled={submitting}
              />
              {errors.pharmacist_notes && (
                <span className="form-field-error">
                  {errors.pharmacist_notes}
                </span>
              )}
            </div>
          </div>

          <div className="admin-modal-footer">
            <button
              type="button"
              className="form-cancel-btn"
              onClick={onClose}
              disabled={submitting}
            >
              {t("prescriptionsPage.cancel")}
            </button>
            <button
              type="submit"
              className="form-submit-btn"
              disabled={submitting}
            >
              {submitting && <FiLoader className="animate-spin" size={15} />}
              <span>
                {submitting
                  ? t("prescriptionsPage.savingChanges")
                  : t("prescriptionsPage.saveChanges")}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
