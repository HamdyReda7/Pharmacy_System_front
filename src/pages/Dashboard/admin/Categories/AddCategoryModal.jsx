import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  FiX,
  FiUploadCloud,
  FiAlertTriangle,
  FiRefreshCw,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { categoryService, resolveLocalizedMessage } from "../../../../services/categoryService";

export default function AddCategoryModal({
  isOpen,
  onClose,
  onSuccess,
  triggerRef,
  token,
  language,
  mode = "create",
  category,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);
  const fileInputRef = useRef(null);
  const wasOpenRef = useRef(isOpen);

  const [loadingDetails, setLoadingDetails] = useState(false);
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("1");
  const [status, setStatus] = useState("active");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const populateForm = useCallback((cat) => {
    setNameAr(cat?.name_ar || "");
    setNameEn(cat?.name_en || "");
    setDescription(cat?.description || "");
    setSortOrder(
      cat?.sort_order !== undefined && cat?.sort_order !== null
        ? String(cat.sort_order)
        : "1"
    );
    setStatus(
      cat?.status === "inactive" || cat?.is_active === false
        ? "inactive"
        : "active"
    );
    setImageFile(null);
    setImagePreview(cat?.image_url || null);
  }, []);

  // Reset / Pre-fill form when modal opens; fetch full details in edit mode
  useEffect(() => {
    let isMounted = true;

    if (isOpen) {
      setErrors({});
      setSubmitError("");
      setIsSubmitting(false);

      if (mode === "edit" && category?.id) {
        populateForm(category);
        setLoadingDetails(true);
        categoryService
          .getCategoryById(category.id, token, language)
          .then((fresh) => {
            if (isMounted && fresh) {
              populateForm(fresh);
            }
          })
          .catch((err) => {
            console.error("Error fetching category details for edit:", err);
          })
          .finally(() => {
            if (isMounted) setLoadingDetails(false);
          });
      } else {
        setLoadingDetails(false);
        setNameAr("");
        setNameEn("");
        setDescription("");
        setSortOrder("1");
        setStatus("active");
        setImageFile(null);
        setImagePreview(null);
      }

      setTimeout(() => {
        const firstInput = modalRef.current?.querySelector("input");
        if (firstInput) firstInput.focus();
      }, 50);
    }

    return () => {
      isMounted = false;
    };
  }, [isOpen, mode, category, token, populateForm]);

  // Focus restoration when closed
  useEffect(() => {
    if (wasOpenRef.current && !isOpen) {
      if (triggerRef && triggerRef.current) {
        triggerRef.current.focus();
      }
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, triggerRef]);

  // Escape key & focus trap
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
        return;
      }
      if (e.key === "Tab") {
        if (!modalRef.current) return;
        const focusable = modalRef.current.querySelectorAll(
          "input:not([disabled]), button:not([disabled]), select:not([disabled]), textarea:not([disabled])"
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first) {
            last.focus();
            e.preventDefault();
          }
        } else {
          if (document.activeElement === last) {
            first.focus();
            e.preventDefault();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, isSubmitting]);

  const handleImageChange = (file) => {
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.image;
      return next;
    });
  };

  const handleFileDrop = (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      handleImageChange(file);
    }
  };

  const handleRemoveSelectedImage = (e) => {
    e.stopPropagation();
    setImageFile(null);
    setImagePreview(mode === "edit" ? category?.image_url || null : null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const clearFieldError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validate = () => {
    const errs = {};
    if (!nameAr.trim()) {
      errs.name_ar = t("categoriesPage.nameArRequired");
    }
    if (!nameEn.trim()) {
      errs.name_en = t("categoriesPage.nameEnRequired");
    }
    if (sortOrder !== "") {
      const num = Number(sortOrder);
      if (Number.isNaN(num) || !Number.isInteger(num) || num < 0) {
        errs.sort_order = t("categoriesPage.sortOrderInvalid");
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError("");
    if (!validate()) return;

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("name_ar", nameAr.trim());
      formData.append("name_en", nameEn.trim());
      // Description is optional; send empty string if omitted
      formData.append("description", description.trim());
      formData.append("sort_order", sortOrder !== "" ? String(Number(sortOrder)) : "0");
      formData.append("status", status);

      // Only append image if user selected a new file
      if (imageFile) {
        formData.append("image", imageFile);
      }

      let response;
      if (mode === "edit" && category?.id) {
        response = await categoryService.updateCategory(
          category.id,
          formData,
          token,
          language
        );
      } else {
        response = await categoryService.createCategory(formData, token, language);
      }

      if (response && response.success === false) {
        throw new Error(
          resolveLocalizedMessage(
            response.message,
            t("categoriesPage.saveError"),
            language
          )
        );
      }

      if (onSuccess) {
        onSuccess(response, mode);
      }
      onClose();
    } catch (err) {
      console.error("Category submit error:", err);
      const apiErrors = err?.response?.data?.errors;
      if (apiErrors && typeof apiErrors === "object") {
        const mapped = {};
        Object.entries(apiErrors).forEach(([key, msgs]) => {
          const rawMsg = Array.isArray(msgs) ? msgs[0] : String(msgs);
          mapped[key] = resolveLocalizedMessage(
            rawMsg,
            t("categoriesPage.validationErrorFallback"),
            language
          );
        });
        setErrors(mapped);
      }

      const msg = resolveLocalizedMessage(
        err?.response?.data?.message || err?.message,
        t("categoriesPage.saveError"),
        language
      );
      setSubmitError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const isStatusOn = status === "active";

  return createPortal(
    <div
      className="category-modal-overlay"
      onClick={() => !isSubmitting && onClose()}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="category-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Header */}
        <div className="category-modal-header">
          <div>
            <h3>
              {mode === "edit"
                ? t("categoriesPage.editModalTitle")
                : t("categoriesPage.addModalTitle")}
            </h3>
          </div>
          <button
            type="button"
            className="category-modal-close-btn"
            onClick={() => !isSubmitting && onClose()}
            disabled={isSubmitting}
            aria-label={t("categoriesPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="category-modal-form" noValidate>
          <div className="category-modal-body">
            {submitError && (
              <div className="category-modal-alert error">
                <FiAlertTriangle size={16} />
                <span>{submitError}</span>
              </div>
            )}

            {loadingDetails && (
              <div className="category-loading-note">
                <FiRefreshCw size={14} className="animate-spin" />
                <span>{t("categoriesPage.loadingDetails")}</span>
              </div>
            )}

            <div className="category-form-grid">
              {/* Arabic Name */}
              <div className="category-form-group">
                <label className="category-form-label" htmlFor="cat-name-ar">
                  {t("categoriesPage.nameAr")} <span className="req">*</span>
                </label>
                <input
                  id="cat-name-ar"
                  type="text"
                  className={`category-form-input ${
                    errors.name_ar ? "is-invalid" : ""
                  }`}
                  value={nameAr}
                  onChange={(e) => {
                    setNameAr(e.target.value);
                    clearFieldError("name_ar");
                  }}
                  placeholder={t("categoriesPage.nameArPlaceholder")}
                  disabled={isSubmitting}
                />
                {errors.name_ar && (
                  <span className="category-field-error">{errors.name_ar}</span>
                )}
              </div>

              {/* English Name */}
              <div className="category-form-group">
                <label className="category-form-label" htmlFor="cat-name-en">
                  {t("categoriesPage.nameEn")} <span className="req">*</span>
                </label>
                <input
                  id="cat-name-en"
                  type="text"
                  className={`category-form-input ltr-cell ${
                    errors.name_en ? "is-invalid" : ""
                  }`}
                  value={nameEn}
                  onChange={(e) => {
                    setNameEn(e.target.value);
                    clearFieldError("name_en");
                  }}
                  placeholder={t("categoriesPage.nameEnPlaceholder")}
                  disabled={isSubmitting}
                />
                {errors.name_en && (
                  <span className="category-field-error">{errors.name_en}</span>
                )}
              </div>

              {/* Sort Order */}
              <div className="category-form-group">
                <label className="category-form-label" htmlFor="cat-sort-order">
                  {t("categoriesPage.sortOrder")}
                </label>
                <input
                  id="cat-sort-order"
                  type="number"
                  min="0"
                  step="1"
                  className={`category-form-input ltr-cell ${
                    errors.sort_order ? "is-invalid" : ""
                  }`}
                  value={sortOrder}
                  onChange={(e) => {
                    setSortOrder(e.target.value);
                    clearFieldError("sort_order");
                  }}
                  disabled={isSubmitting}
                />
                {errors.sort_order && (
                  <span className="category-field-error">
                    {errors.sort_order}
                  </span>
                )}
              </div>

              {/* Status Toggle Switch (ON / OFF) */}
              <div className="category-form-group">
                <span className="category-form-label">
                  {t("categoriesPage.status")}
                </span>
                <div className="category-form-toggle-box">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isStatusOn}
                    aria-label={t("categoriesPage.status")}
                    className={`category-toggle-switch ${
                      isStatusOn ? "is-on" : "is-off"
                    }`}
                    disabled={isSubmitting}
                    onClick={() => {
                      setStatus((prev) =>
                        prev === "active" ? "inactive" : "active"
                      );
                      clearFieldError("status");
                    }}
                  >
                    <span className="category-toggle-thumb" />
                  </button>
                  <span
                    className={`category-toggle-label ${
                      isStatusOn ? "active" : "inactive"
                    }`}
                  >
                    {isStatusOn
                      ? t("categoriesPage.active")
                      : t("categoriesPage.inactive")}
                  </span>
                </div>
                {errors.status && (
                  <span className="category-field-error">{errors.status}</span>
                )}
              </div>

              {/* Description (Optional, Full Width) */}
              <div className="category-form-group full-width">
                <label className="category-form-label" htmlFor="cat-desc">
                  {t("categoriesPage.description")}{" "}
                  <span className="category-optional-hint">
                    ({t("categoriesPage.optional")})
                  </span>
                </label>
                <textarea
                  id="cat-desc"
                  rows={3}
                  className={`category-form-input category-textarea ${
                    errors.description ? "is-invalid" : ""
                  }`}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    clearFieldError("description");
                  }}
                  placeholder={t("categoriesPage.descriptionPlaceholder")}
                  disabled={isSubmitting}
                />
                {errors.description && (
                  <span className="category-field-error">
                    {errors.description}
                  </span>
                )}
              </div>

              {/* Image Upload (Optional, Full Width) */}
              <div className="category-form-group full-width">
                <label className="category-form-label">
                  {t("categoriesPage.image")}{" "}
                  <span className="category-optional-hint">
                    ({t("categoriesPage.optional")})
                  </span>
                </label>

                <div
                  className={`category-image-dropzone ${
                    errors.image ? "is-invalid" : ""
                  }`}
                  onClick={() => !isSubmitting && fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleFileDrop}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="category-hidden-file-input"
                    onChange={(e) => handleImageChange(e.target.files?.[0])}
                    disabled={isSubmitting}
                  />

                  {imagePreview ? (
                    <div className="category-upload-preview-wrap">
                      <img
                        src={imagePreview}
                        alt={t("categoriesPage.image")}
                        className="category-upload-preview-img"
                      />
                      <div className="category-upload-preview-actions">
                        <span className="category-upload-change-text">
                          {t("categoriesPage.changeImageHint")}
                        </span>
                        {imageFile && (
                          <button
                            type="button"
                            className="category-remove-img-btn"
                            onClick={handleRemoveSelectedImage}
                          >
                            <FiX size={14} />
                            <span>{t("categoriesPage.removeSelectedImage")}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="category-upload-empty">
                      <FiUploadCloud size={30} />
                      <span>{t("categoriesPage.uploadPlaceholder")}</span>
                    </div>
                  )}
                </div>
                {errors.image && (
                  <span className="category-field-error">{errors.image}</span>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="category-modal-footer">
            <button
              type="button"
              className="category-btn-secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              {t("categoriesPage.cancel")}
            </button>

            <button
              type="submit"
              className="category-btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <FiRefreshCw size={15} className="animate-spin" />
                  <span>{t("categoriesPage.saving")}</span>
                </>
              ) : (
                <span>
                  {mode === "edit"
                    ? t("categoriesPage.saveChanges")
                    : t("categoriesPage.addCategory")}
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
