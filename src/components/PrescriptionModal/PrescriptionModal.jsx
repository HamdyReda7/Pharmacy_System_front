import { useEffect, useRef, useState } from "react";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiFileText,
  FiLoader,
  FiMapPin,
  FiMessageSquare,
  FiPhone,
  FiSend,
  FiTrash2,
  FiUploadCloud,
  FiUser,
  FiX,
} from "react-icons/fi";
import useTranslation from "../../hooks/useTranslation";
import { useAuth } from "../../context/AuthContext";
import { prescriptionService } from "../../services/prescriptionService";
import "./PrescriptionModal.css";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "pdf"]);
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileExtension(name = "") {
  const idx = String(name).lastIndexOf(".");
  return idx >= 0 ? String(name).slice(idx + 1).toLowerCase() : "";
}

function isPdfFile(file) {
  if (!file) return false;
  return (
    file.type === "application/pdf" || getFileExtension(file.name) === "pdf"
  );
}

const INITIAL_FORM = {
  customer_name: "",
  customer_phone: "",
  customer_address: "",
  customer_notes: "",
};

export default function PrescriptionModal({ isOpen, onClose, onSuccess }) {
  const { t, language } = useTranslation();
  const { token } = useAuth();
  const isRTL = language === "ar";

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);

  const fileInputRef = useRef(null);
  const submittingRef = useRef(false);
  const previewUrlRef = useRef(null);

  const revokePreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      revokePreview();
    };
  }, []);

  // Lock body scroll and close on Escape when open (unless actively uploading)
  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !submittingRef.current) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resetFormState = () => {
    revokePreview();
    setFormData(INITIAL_FORM);
    setSelectedFile(null);
    setPreviewUrl(null);
    setIsDragging(false);
    setErrors({});
    setApiError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleClose = () => {
    if (submittingRef.current) return;
    if (submittedResult) {
      setSubmittedResult(null);
      resetFormState();
    }
    onClose();
  };

  const handleSendAnother = () => {
    setSubmittedResult(null);
    resetFormState();
  };

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
    if (apiError) setApiError("");
  };

  const validateAndSetFile = (file) => {
    if (!file) return;
    const ext = getFileExtension(file.name);
    const mimeValid = !file.type || ALLOWED_MIME_TYPES.has(file.type.toLowerCase());
    const extValid = ALLOWED_EXTENSIONS.has(ext);

    if (!extValid || !mimeValid) {
      setErrors((prev) => ({
        ...prev,
        prescription_file: t("prescriptionSubmission.validation.fileType"),
      }));
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        prescription_file: t("prescriptionSubmission.validation.fileSize"),
      }));
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    revokePreview();
    let nextPreview = null;
    if (!isPdfFile(file)) {
      nextPreview = URL.createObjectURL(file);
      previewUrlRef.current = nextPreview;
    }

    setSelectedFile(file);
    setPreviewUrl(nextPreview);
    setErrors((prev) => ({ ...prev, prescription_file: "" }));
    setApiError("");
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    validateAndSetFile(file);
  };

  const handleRemoveFile = () => {
    revokePreview();
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isSubmitting) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (isSubmitting) return;
    const file = e.dataTransfer?.files?.[0];
    validateAndSetFile(file);
  };

  const validateForm = () => {
    const nextErrors = {};
    const name = formData.customer_name.trim();
    const phone = formData.customer_phone.trim();
    const address = formData.customer_address.trim();

    if (!name) {
      nextErrors.customer_name = t(
        "prescriptionSubmission.validation.nameRequired"
      );
    }

    if (!phone) {
      nextErrors.customer_phone = t(
        "prescriptionSubmission.validation.phoneRequired"
      );
    } else {
      const digitsOnly = phone.replace(/\D/g, "");
      const validChars = /^[0-9+\-\s()]+$/.test(phone);
      if (!validChars || digitsOnly.length < 7) {
        nextErrors.customer_phone = t(
          "prescriptionSubmission.validation.phoneInvalid"
        );
      }
    }

    if (!address) {
      nextErrors.customer_address = t(
        "prescriptionSubmission.validation.addressRequired"
      );
    }

    if (!selectedFile) {
      nextErrors.prescription_file = t(
        "prescriptionSubmission.validation.fileRequired"
      );
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || submittingRef.current) return;

    setApiError("");
    if (!validateForm()) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const payload = new FormData();
      payload.append("customer_name", formData.customer_name.trim());
      payload.append("customer_phone", formData.customer_phone.trim());
      payload.append("customer_address", formData.customer_address.trim());
      const trimmedNotes = formData.customer_notes.trim();
      if (trimmedNotes) {
        payload.append("customer_notes", trimmedNotes);
      }
      payload.append("prescription_file", selectedFile);

      // Token is attached only when logged in; guests submit without Authorization header
      // Never sends `user_id`
      const response = await prescriptionService.submitPrescription(
        payload,
        token || null,
        language
      );

      const data = response?.data || {};
      const message =
        response?.message || t("prescriptionSubmission.successTitle");

      resetFormState();
      setSubmittedResult({
        prescriptionNumber: data.prescription_number || "",
        message,
      });
      if (typeof onSuccess === "function") {
        onSuccess(message);
      }
    } catch (err) {
      const resData = err?.response?.data;
      const laravelErrors = resData?.errors;
      if (laravelErrors && typeof laravelErrors === "object") {
        const mapped = {};
        for (const [key, val] of Object.entries(laravelErrors)) {
          mapped[key] = Array.isArray(val) ? val[0] : String(val);
        }
        setErrors((prev) => ({ ...prev, ...mapped }));
      }
      const fallbackMsg = t("prescriptionSubmission.submitError");
      setApiError(resData?.message || fallbackMsg);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const isPdf = isPdfFile(selectedFile);

  return (
    <div
      className="rx-modal-overlay"
      dir={isRTL ? "rtl" : "ltr"}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rx-modal-title"
    >
      <div
        className="rx-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rx-modal-header">
          <div className="rx-modal-header-text">
            <h2 id="rx-modal-title" className="rx-modal-title">
              {t("prescriptionSubmission.modalTitle")}
            </h2>
            {!submittedResult && (
              <p className="rx-modal-subtitle">
                {t("prescriptionSubmission.modalSubtitle")}
              </p>
            )}
          </div>
          <button
            type="button"
            className="rx-modal-close-btn"
            onClick={handleClose}
            disabled={isSubmitting}
            aria-label={t("prescriptionSubmission.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        <div className="rx-modal-body">
          {submittedResult ? (
            <div className="rx-success-state">
              <div className="rx-success-icon-wrap">
                <FiCheckCircle size={40} />
              </div>
              <h3 className="rx-success-title">
                {submittedResult.message ||
                  t("prescriptionSubmission.successTitle")}
              </h3>
              <p className="rx-success-desc">
                {t("prescriptionSubmission.successDesc")}
              </p>

              {submittedResult.prescriptionNumber && (
                <div className="rx-number-box">
                  <span className="rx-number-label">
                    {t("prescriptionSubmission.prescriptionNumberLabel")}
                  </span>
                  <strong className="rx-number-value" dir="ltr">
                    {submittedResult.prescriptionNumber}
                  </strong>
                </div>
              )}

              <div className="rx-success-actions">
                <button
                  type="button"
                  className="rx-btn-primary"
                  onClick={handleSendAnother}
                >
                  <FiUploadCloud size={18} />
                  <span>{t("prescriptionSubmission.sendAnother")}</span>
                </button>
                <button
                  type="button"
                  className="rx-btn-secondary"
                  onClick={handleClose}
                >
                  <span>{t("prescriptionSubmission.done")}</span>
                </button>
              </div>
            </div>
          ) : (
            <form
              className="rx-form"
              onSubmit={handleSubmit}
              noValidate
            >
              {apiError && (
                <div className="rx-api-error-banner" role="alert">
                  <FiAlertCircle size={18} />
                  <span>{apiError}</span>
                </div>
              )}

              <div className="rx-form-grid">
                {/* Customer Name */}
                <div className="rx-field">
                  <label htmlFor="rx-customer-name" className="rx-label">
                    <FiUser size={15} />
                    <span>{t("prescriptionSubmission.customerName")}</span>
                    <span className="rx-required">*</span>
                  </label>
                  <input
                    id="rx-customer-name"
                    type="text"
                    className={`rx-input ${
                      errors.customer_name ? "has-error" : ""
                    }`}
                    value={formData.customer_name}
                    onChange={(e) =>
                      handleFieldChange("customer_name", e.target.value)
                    }
                    placeholder={t(
                      "prescriptionSubmission.customerNamePlaceholder"
                    )}
                    disabled={isSubmitting}
                    required
                  />
                  {errors.customer_name && (
                    <span className="rx-field-error">
                      {errors.customer_name}
                    </span>
                  )}
                </div>

                {/* Customer Phone */}
                <div className="rx-field">
                  <label htmlFor="rx-customer-phone" className="rx-label">
                    <FiPhone size={15} />
                    <span>{t("prescriptionSubmission.customerPhone")}</span>
                    <span className="rx-required">*</span>
                  </label>
                  <input
                    id="rx-customer-phone"
                    type="tel"
                    dir="ltr"
                    className={`rx-input rx-input-phone ${
                      errors.customer_phone ? "has-error" : ""
                    }`}
                    value={formData.customer_phone}
                    onChange={(e) =>
                      handleFieldChange("customer_phone", e.target.value)
                    }
                    placeholder={t(
                      "prescriptionSubmission.customerPhonePlaceholder"
                    )}
                    disabled={isSubmitting}
                    required
                  />
                  {errors.customer_phone && (
                    <span className="rx-field-error">
                      {errors.customer_phone}
                    </span>
                  )}
                </div>
              </div>

              {/* Customer Address */}
              <div className="rx-field">
                <label htmlFor="rx-customer-address" className="rx-label">
                  <FiMapPin size={15} />
                  <span>{t("prescriptionSubmission.customerAddress")}</span>
                  <span className="rx-required">*</span>
                </label>
                <input
                  id="rx-customer-address"
                  type="text"
                  className={`rx-input ${
                    errors.customer_address ? "has-error" : ""
                  }`}
                  value={formData.customer_address}
                  onChange={(e) =>
                    handleFieldChange("customer_address", e.target.value)
                  }
                  placeholder={t(
                    "prescriptionSubmission.customerAddressPlaceholder"
                  )}
                  disabled={isSubmitting}
                  required
                />
                {errors.customer_address && (
                  <span className="rx-field-error">
                    {errors.customer_address}
                  </span>
                )}
              </div>

              {/* Prescription File Upload */}
              <div className="rx-field">
                <label htmlFor="rx-file-input" className="rx-label">
                  <FiUploadCloud size={15} />
                  <span>{t("prescriptionSubmission.fileLabel")}</span>
                  <span className="rx-required">*</span>
                </label>

                <input
                  ref={fileInputRef}
                  id="rx-file-input"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  className="rx-file-input-hidden"
                  onChange={handleFileInputChange}
                  disabled={isSubmitting}
                />

                {!selectedFile ? (
                  <div
                    className={`rx-dropzone ${isDragging ? "is-dragging" : ""} ${
                      errors.prescription_file ? "has-error" : ""
                    }`}
                    onClick={() => !isSubmitting && fileInputRef.current?.click()}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (
                        (e.key === "Enter" || e.key === " ") &&
                        !isSubmitting
                      ) {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                  >
                    <div className="rx-dropzone-icon">
                      <FiUploadCloud size={26} />
                    </div>
                    <p className="rx-dropzone-title">
                      {t("prescriptionSubmission.uploadTitle")}
                    </p>
                    <p className="rx-dropzone-hint">
                      {t("prescriptionSubmission.uploadHint")}
                    </p>
                    <span className="rx-dropzone-btn">
                      {t("prescriptionSubmission.chooseFile")}
                    </span>
                  </div>
                ) : (
                  <div className="rx-file-preview-card">
                    <div className="rx-file-thumb">
                      {isPdf ? (
                        <div className="rx-pdf-icon-box">
                          <FiFileText size={28} />
                          <span>PDF</span>
                        </div>
                      ) : (
                        <img
                          src={previewUrl}
                          alt={selectedFile.name}
                          className="rx-preview-img"
                        />
                      )}
                    </div>

                    <div className="rx-file-meta">
                      <span className="rx-file-name" title={selectedFile.name}>
                        {selectedFile.name}
                      </span>
                      <span className="rx-file-size" dir="ltr">
                        {formatFileSize(selectedFile.size)}
                      </span>
                      <div className="rx-file-actions">
                        <button
                          type="button"
                          className="rx-file-change-btn"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isSubmitting}
                        >
                          {t("prescriptionSubmission.changeFile")}
                        </button>
                        <button
                          type="button"
                          className="rx-file-remove-btn"
                          onClick={handleRemoveFile}
                          disabled={isSubmitting}
                        >
                          <FiTrash2 size={14} />
                          <span>{t("prescriptionSubmission.removeFile")}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {errors.prescription_file && (
                  <span className="rx-field-error">
                    {errors.prescription_file}
                  </span>
                )}
              </div>

              {/* Customer Notes (Optional) */}
              <div className="rx-field">
                <label htmlFor="rx-customer-notes" className="rx-label">
                  <FiMessageSquare size={15} />
                  <span>{t("prescriptionSubmission.customerNotes")}</span>
                </label>
                <textarea
                  id="rx-customer-notes"
                  rows={3}
                  className="rx-textarea"
                  value={formData.customer_notes}
                  onChange={(e) =>
                    handleFieldChange("customer_notes", e.target.value)
                  }
                  placeholder={t(
                    "prescriptionSubmission.customerNotesPlaceholder"
                  )}
                  disabled={isSubmitting}
                />
              </div>

              {/* Actions */}
              <div className="rx-form-actions">
                <button
                  type="submit"
                  className="rx-btn-primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <FiLoader size={18} className="rx-spinner" />
                      <span>{t("prescriptionSubmission.submitting")}</span>
                    </>
                  ) : (
                    <>
                      <FiSend size={17} />
                      <span>{t("prescriptionSubmission.submit")}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="rx-btn-secondary"
                  onClick={handleClose}
                  disabled={isSubmitting}
                >
                  <span>{t("prescriptionSubmission.close")}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
