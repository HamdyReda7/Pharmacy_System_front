import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiCheck,
  FiLoader,
  FiUploadCloud,
  FiX,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { pharmacistProductService } from "../../../../services/pharmacistProductService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";

export default function EditProductModal({
  isOpen,
  product,
  onClose,
  onSuccess,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);
  const fileInputRef = useRef(null);

  const [loadingDetails, setLoadingDetails] = useState(false);
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [descriptionAr, setDescriptionAr] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [discountPercentage, setDiscountPercentage] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [existingImages, setExistingImages] = useState([]);
  const [selectedImages, setSelectedImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const populateFromProduct = (prod) => {
    if (!prod) return;
    setNameAr(prod.name_ar || "");
    setNameEn(prod.name_en || "");
    setDescriptionAr(prod.description_ar || "");
    setDescriptionEn(prod.description_en || "");
    setSellingPrice(
      prod.selling_price !== null && prod.selling_price !== undefined
        ? String(prod.selling_price)
        : ""
    );
    setDiscountPercentage(
      prod.discount_percentage !== null && prod.discount_percentage !== undefined
        ? String(prod.discount_percentage)
        : "0"
    );
    setIsActive(prod.status === "active" || prod.is_active === true);

    const rawImgs = Array.isArray(prod.images)
      ? prod.images.filter((img) => img?.image_url)
      : [];
    const imgs =
      rawImgs.length > 0
        ? rawImgs
        : prod.primary_image?.image_url
        ? [prod.primary_image]
        : [];
    setExistingImages(
      imgs.map((img, idx) => ({
        id: img.id ?? null,
        image_url: img.image_url,
        image_path: img.image_path || "",
        filename: img.image_url
          ? img.image_url.substring(img.image_url.lastIndexOf("/") + 1)
          : String(img.id ?? idx),
        isDeleted: false,
      }))
    );
  };

  useEffect(() => {
    let active = true;
    if (isOpen && product) {
      populateFromProduct(product);
      setSelectedImages([]);
      setImagePreviews([]);
      setFieldErrors({});
      setError("");
      setIsSubmitting(false);

      if (token && product.id) {
        setLoadingDetails(true);
        pharmacistProductService
          .getProductById(product.id, token, language)
          .then((res) => {
            if (active && res?.product) {
              populateFromProduct(res.product);
            }
          })
          .catch(() => {
            // Keep pre-populated table values
          })
          .finally(() => {
            if (active) setLoadingDetails(false);
          });
      }
    } else {
      imagePreviews.forEach((p) => URL.revokeObjectURL(p.url));
    }
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, product?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isSubmitting) onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !product) return null;

  const displayName = isRTL
    ? product.name_ar || product.name_en || product.name || "—"
    : product.name_en || product.name_ar || product.name || "—";

  const initials = (displayName !== "—" ? displayName : "PR")
    .trim()
    .slice(0, 2)
    .toUpperCase();

  const thumbUrl =
    existingImages.find((img) => !img.isDeleted)?.image_url ||
    existingImages[0]?.image_url ||
    product.primary_image?.image_url;

  const handleMarkExistingDeleted = (targetKey) => {
    setExistingImages((prev) =>
      prev.map((img, idx) =>
        (img.id ?? img.filename ?? idx) === targetKey
          ? { ...img, isDeleted: true }
          : img
      )
    );
  };

  const handleRestoreExistingImage = (targetKey) => {
    setExistingImages((prev) =>
      prev.map((img, idx) =>
        (img.id ?? img.filename ?? idx) === targetKey
          ? { ...img, isDeleted: false }
          : img
      )
    );
  };

  const handleFilesSelected = (filesList) => {
    const validFiles = Array.from(filesList || []).filter((f) =>
      f.type.startsWith("image/")
    );
    if (validFiles.length === 0) return;

    const newPreviews = validFiles.map((file, index) => ({
      id: `${Date.now()}-${index}-${file.name}`,
      url: URL.createObjectURL(file),
    }));

    setSelectedImages((prev) => [...prev, ...validFiles]);
    setImagePreviews((prev) => [...prev, ...newPreviews]);
  };

  const handleRemovePreview = (index) => {
    URL.revokeObjectURL(imagePreviews[index]?.url);
    setSelectedImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const validate = () => {
    const errors = {};
    if (!nameAr.trim()) {
      errors.name_ar = t("pharmacistProductsPage.validation.nameArRequired");
    }
    if (!nameEn.trim()) {
      errors.name_en = t("pharmacistProductsPage.validation.nameEnRequired");
    }
    const priceNum = Number(sellingPrice);
    if (sellingPrice === "" || Number.isNaN(priceNum) || priceNum < 0) {
      errors.selling_price = t("pharmacistProductsPage.validation.priceRequired");
    }
    if (discountPercentage !== "") {
      const disc = Number(discountPercentage);
      if (Number.isNaN(disc) || disc < 0 || disc > 100) {
        errors.discount_percentage = t(
          "pharmacistProductsPage.validation.discountInvalid"
        );
      }
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    if (isSubmitting || !token) return;

    setIsSubmitting(true);
    setError("");

    try {
      const fd = new FormData();
      fd.append("name_ar", nameAr.trim());
      fd.append("name_en", nameEn.trim());
      fd.append("description_ar", descriptionAr.trim());
      fd.append("description_en", descriptionEn.trim());
      fd.append("selling_price", String(sellingPrice));
      fd.append(
        "discount_percentage",
        discountPercentage === "" ? "0" : String(discountPercentage)
      );
      fd.append("status", isActive ? "active" : "inactive");

      selectedImages.forEach((file) => {
        fd.append("images[]", file);
      });

      existingImages
        .filter((img) => img.isDeleted)
        .forEach((img) => {
          fd.append(
            "delete_images[]",
            img.id !== null && img.id !== undefined ? String(img.id) : img.filename
          );
        });

      const response = await pharmacistProductService.updateProduct(
        product.id,
        fd,
        token,
        language
      );

      onSuccess?.(
        resolveLocalizedMessage(
          response?.message,
          t("pharmacistProductsPage.updateSuccess"),
          language
        )
      );
    } catch (err) {
      console.error("Error updating pharmacist product:", err);
      const resData = err?.response?.data;
      if (err?.response?.status === 422 && resData?.errors) {
        const mapped = {};
        Object.entries(resData.errors).forEach(([key, val]) => {
          const cleanKey = key.startsWith("images") ? "images" : key;
          mapped[cleanKey] = Array.isArray(val) ? val[0] : val;
        });
        setFieldErrors(mapped);
      }
      setError(
        resolveLocalizedMessage(
          resData?.message || err?.message,
          t("pharmacistProductsPage.saveError"),
          language
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeExistingImages = existingImages.filter((img) => !img.isDeleted);
  const deletedExistingImages = existingImages.filter((img) => img.isDeleted);

  return createPortal(
    <div
      className="admin-modal-overlay"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
      role="dialog"
      aria-modal="true"
      style={{ display: "flex", zIndex: 10500 }}
    >
      <div
        className="admin-modal-content employee-edit-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Modal Header (matching EmployeeEditModal) */}
        <div className="admin-modal-header">
          <div>
            <h3>{t("pharmacistProductsPage.editProduct")}</h3>
            <span
              style={{
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
                marginTop: "2px",
                display: "inline-block",
              }}
            >
              #{product.id} • {displayName}
            </span>
          </div>
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={t("pharmacistProductsPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Modal Body Form (matching EmployeeEditModal) */}
        <form
          onSubmit={handleSubmit}
          className="employee-edit-form"
          dir={isRTL ? "rtl" : "ltr"}
          noValidate
        >
          {/* Identity Summary Card (matching EmployeeEditModal) */}
          <div
            className="details-section-card"
            style={{
              padding: "0.85rem 1rem",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              backgroundColor: "var(--background)",
              width: "100%",
              boxSizing: "border-box",
            }}
          >
            {thumbUrl ? (
              <img
                src={thumbUrl}
                alt={displayName}
                className="product-thumb-img"
                style={{ width: "42px", height: "42px", flexShrink: 0 }}
              />
            ) : (
              <div
                className="product-thumb-placeholder"
                style={{ width: "42px", height: "42px", flexShrink: 0 }}
              >
                {initials}
              </div>
            )}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "2px",
                flex: 1,
                minWidth: 0,
                textAlign: isRTL ? "right" : "left",
              }}
            >
              <span
                style={{
                  fontWeight: "700",
                  color: "var(--text-primary)",
                }}
              >
                {displayName}
              </span>
              <span
                style={{
                  fontSize: "0.75rem",
                  color: "var(--text-secondary)",
                }}
              >
                <bdi>{product.barcode || "—"}</bdi> •{" "}
                <bdi>{product.sku || "—"}</bdi>
              </span>
            </div>
          </div>

          {loadingDetails && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "0.82rem",
                color: "var(--text-secondary)",
              }}
            >
              <FiLoader className="spin" size={14} />
              <span>{t("pharmacistProductsPage.loadingDetails")}</span>
            </div>
          )}

          {error && (
            <div className="form-alert-container error">
              <FiAlertTriangle size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {/* Form Fields Grid */}
          <div className="form-grid-two-columns">
            {/* 1. Name AR */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="ph-edit-name-ar">
                {t("pharmacistProductsPage.nameAr")}
                <span className="req">*</span>
              </label>
              <input
                id="ph-edit-name-ar"
                type="text"
                className={`admin-form-input ${
                  fieldErrors.name_ar ? "has-error" : ""
                }`}
                value={nameAr}
                onChange={(e) => {
                  setNameAr(e.target.value);
                  if (fieldErrors.name_ar)
                    setFieldErrors((prev) => ({ ...prev, name_ar: null }));
                }}
                disabled={isSubmitting}
              />
              {fieldErrors.name_ar && (
                <span className="form-field-error">{fieldErrors.name_ar}</span>
              )}
            </div>

            {/* 2. Name EN */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="ph-edit-name-en">
                {t("pharmacistProductsPage.nameEn")}
                <span className="req">*</span>
              </label>
              <input
                id="ph-edit-name-en"
                type="text"
                dir="ltr"
                className={`admin-form-input ${
                  fieldErrors.name_en ? "has-error" : ""
                }`}
                value={nameEn}
                onChange={(e) => {
                  setNameEn(e.target.value);
                  if (fieldErrors.name_en)
                    setFieldErrors((prev) => ({ ...prev, name_en: null }));
                }}
                disabled={isSubmitting}
              />
              {fieldErrors.name_en && (
                <span className="form-field-error">{fieldErrors.name_en}</span>
              )}
            </div>

            {/* 3. Selling Price */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="ph-edit-price">
                {t("pharmacistProductsPage.sellingPrice")}
                <span className="req">*</span>
              </label>
              <input
                id="ph-edit-price"
                type="number"
                step="0.01"
                min="0"
                dir="ltr"
                className={`admin-form-input ${
                  fieldErrors.selling_price ? "has-error" : ""
                }`}
                value={sellingPrice}
                onChange={(e) => {
                  setSellingPrice(e.target.value);
                  if (fieldErrors.selling_price)
                    setFieldErrors((prev) => ({ ...prev, selling_price: null }));
                }}
                disabled={isSubmitting}
              />
              {fieldErrors.selling_price && (
                <span className="form-field-error">
                  {fieldErrors.selling_price}
                </span>
              )}
            </div>

            {/* 4. Discount % */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="ph-edit-discount">
                {t("pharmacistProductsPage.discountPercentage")}
              </label>
              <input
                id="ph-edit-discount"
                type="number"
                step="0.01"
                min="0"
                max="100"
                dir="ltr"
                className={`admin-form-input ${
                  fieldErrors.discount_percentage ? "has-error" : ""
                }`}
                value={discountPercentage}
                onChange={(e) => {
                  setDiscountPercentage(e.target.value);
                  if (fieldErrors.discount_percentage)
                    setFieldErrors((prev) => ({
                      ...prev,
                      discount_percentage: null,
                    }));
                }}
                disabled={isSubmitting}
              />
              {fieldErrors.discount_percentage && (
                <span className="form-field-error">
                  {fieldErrors.discount_percentage}
                </span>
              )}
            </div>
          </div>

          {/* Description AR */}
          <div className="admin-form-group">
            <label className="admin-form-label" htmlFor="ph-edit-desc-ar">
              {t("pharmacistProductsPage.descriptionAr")}
              <span className="pharmacist-optional-hint">
                {t("pharmacistProductsPage.optional")}
              </span>
            </label>
            <textarea
              id="ph-edit-desc-ar"
              rows={2}
              className="admin-form-input"
              value={descriptionAr}
              onChange={(e) => setDescriptionAr(e.target.value)}
              disabled={isSubmitting}
              style={{ resize: "vertical" }}
            />
          </div>

          {/* Description EN */}
          <div className="admin-form-group">
            <label className="admin-form-label" htmlFor="ph-edit-desc-en">
              {t("pharmacistProductsPage.descriptionEn")}
              <span className="pharmacist-optional-hint">
                {t("pharmacistProductsPage.optional")}
              </span>
            </label>
            <textarea
              id="ph-edit-desc-en"
              rows={2}
              dir="ltr"
              className="admin-form-input"
              value={descriptionEn}
              onChange={(e) => setDescriptionEn(e.target.value)}
              disabled={isSubmitting}
              style={{ resize: "vertical" }}
            />
          </div>

          {/* 5. Status Toggle Card (matching EmployeeEditModal) */}
          <div className="status-toggle-card">
            <div>
              <span
                style={{
                  display: "block",
                  fontWeight: "700",
                  fontSize: "0.9rem",
                  color: "var(--text-primary)",
                }}
              >
                {t("pharmacistProductsPage.status")}
              </span>
              <span
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  color: "var(--text-secondary)",
                  marginTop: "2px",
                }}
              >
                {isActive
                  ? t("pharmacistProductsPage.active")
                  : t("pharmacistProductsPage.inactive")}
              </span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              disabled={isSubmitting}
              onClick={() => setIsActive(!isActive)}
              className={`status-switch-btn ${isActive ? "active" : "inactive"}`}
            >
              <span className="status-switch-knob" />
              <span className="status-switch-label">
                {isActive
                  ? language === "ar"
                    ? "نشط"
                    : "ON"
                  : language === "ar"
                  ? "معطل"
                  : "OFF"}
              </span>
            </button>
          </div>

          {/* Existing Active Images with Remove X button */}
          {activeExistingImages.length > 0 && (
            <div className="admin-form-group">
              <label className="admin-form-label">
                {t("pharmacistProductsPage.currentImages")}
              </label>
              <div className="pharmacist-previews-grid">
                {activeExistingImages.map((img, idx) => {
                  const key = img.id ?? img.filename ?? idx;
                  return (
                    <div key={key} className="pharmacist-preview-item">
                      <img
                        src={img.image_url}
                        alt={`Current ${idx + 1}`}
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                      <button
                        type="button"
                        className="pharmacist-preview-remove"
                        onClick={() => handleMarkExistingDeleted(key)}
                        disabled={isSubmitting}
                        aria-label="Remove existing image"
                      >
                        <FiX size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Soft-removed Existing Images with Undo/Restore (matching Admin AddProductModal) */}
          {deletedExistingImages.length > 0 && (
            <div className="admin-form-group">
              <label className="admin-form-label">
                {t("pharmacistProductsPage.removedImagesHint")}
              </label>
              <div className="pharmacist-previews-grid">
                {deletedExistingImages.map((img, idx) => {
                  const key = img.id ?? img.filename ?? idx;
                  return (
                    <div
                      key={key}
                      className="pharmacist-preview-item is-deleted"
                      onClick={() =>
                        !isSubmitting && handleRestoreExistingImage(key)
                      }
                      title={t("pharmacistProductsPage.restoreImage")}
                    >
                      <img src={img.image_url} alt={`Deleted ${idx + 1}`} />
                      <div className="pharmacist-restore-overlay">
                        {t("pharmacistProductsPage.restoreImage")}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Add New Images */}
          <div className="admin-form-group">
            <label className="admin-form-label">
              {t("pharmacistProductsPage.addNewImages")}
              <span className="pharmacist-optional-hint">
                {t("pharmacistProductsPage.optional")}
              </span>
            </label>
            <div
              className="pharmacist-upload-dropzone"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (!isSubmitting) handleFilesSelected(e.dataTransfer.files);
              }}
            >
              <FiUploadCloud size={24} />
              <span>{t("pharmacistProductsPage.uploadImagesHint")}</span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                style={{ display: "none" }}
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>
            {fieldErrors.images && (
              <span className="form-field-error">{fieldErrors.images}</span>
            )}

            {imagePreviews.length > 0 && (
              <div className="pharmacist-previews-grid">
                {imagePreviews.map((p, idx) => (
                  <div key={p.id} className="pharmacist-preview-item">
                    <img src={p.url} alt={`New preview ${idx + 1}`} />
                    <button
                      type="button"
                      className="pharmacist-preview-remove"
                      onClick={() => handleRemovePreview(idx)}
                      disabled={isSubmitting}
                      aria-label="Remove image"
                    >
                      <FiX size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Modal Footer Buttons (matching EmployeeEditModal) */}
          <div className="employee-edit-footer">
            <button
              type="button"
              className="form-cancel-btn"
              onClick={onClose}
              disabled={isSubmitting}
            >
              {t("pharmacistProductsPage.cancel")}
            </button>

            <button
              type="submit"
              className="form-submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <FiLoader className="spin" size={16} />
                  <span>{t("pharmacistProductsPage.saving")}</span>
                </>
              ) : (
                <>
                  <FiCheck size={16} />
                  <span>{t("pharmacistProductsPage.saveChanges")}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
