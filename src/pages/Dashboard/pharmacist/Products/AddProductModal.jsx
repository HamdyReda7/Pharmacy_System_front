import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiLoader,
  FiPlus,
  FiUploadCloud,
  FiX,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { pharmacistProductService } from "../../../../services/pharmacistProductService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";

const INITIAL_FORM = {
  category_id: "",
  name_ar: "",
  name_en: "",
  description_ar: "",
  description_en: "",
  barcode: "",
  sku: "",
  manufacturer: "",
  strength: "",
  selling_price: "",
  discount_percentage: "0",
  min_stock_level: "0",
  requires_prescription: false,
  status: "active",
};

export default function AddProductModal({
  isOpen,
  onClose,
  onSuccess,
  categories = [],
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState(INITIAL_FORM);
  const [availableCategories, setAvailableCategories] = useState(categories);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [selectedImages, setSelectedImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    if (isOpen) {
      setForm({
        ...INITIAL_FORM,
        category_id: categories[0]?.id ? String(categories[0].id) : "",
      });
      setAvailableCategories(categories);
      setSelectedImages([]);
      setImagePreviews([]);
      setFieldErrors({});
      setError("");
      setIsSubmitting(false);

      if (token) {
        setLoadingCategories(true);
        pharmacistProductService
          .getCategories(token, language)
          .then((fetched) => {
            if (!active) return;
            if (Array.isArray(fetched) && fetched.length > 0) {
              // Merge fetched categories with any categories already known from products
              const map = new Map();
              fetched.forEach((c) => {
                if (c?.id) map.set(c.id, c);
              });
              categories.forEach((c) => {
                if (c?.id && !map.has(c.id)) map.set(c.id, c);
              });
              const merged = Array.from(map.values());
              setAvailableCategories(merged);
              setForm((prev) => ({
                ...prev,
                category_id: prev.category_id || (merged[0]?.id ? String(merged[0].id) : ""),
              }));
            }
          })
          .finally(() => {
            if (active) setLoadingCategories(false);
          });
      }
    } else {
      imagePreviews.forEach((p) => URL.revokeObjectURL(p.url));
    }
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isSubmitting) onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: null }));
    }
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
    if (!String(form.category_id).trim()) {
      errors.category_id = t("pharmacistProductsPage.validation.categoryRequired");
    }
    if (!form.name_ar.trim()) {
      errors.name_ar = t("pharmacistProductsPage.validation.nameArRequired");
    }
    if (!form.name_en.trim()) {
      errors.name_en = t("pharmacistProductsPage.validation.nameEnRequired");
    }
    if (!form.barcode.trim()) {
      errors.barcode = t("pharmacistProductsPage.validation.barcodeRequired");
    }
    const priceNum = Number(form.selling_price);
    if (form.selling_price === "" || Number.isNaN(priceNum) || priceNum < 0) {
      errors.selling_price = t("pharmacistProductsPage.validation.priceRequired");
    }
    if (form.discount_percentage !== "") {
      const disc = Number(form.discount_percentage);
      if (Number.isNaN(disc) || disc < 0 || disc > 100) {
        errors.discount_percentage = t(
          "pharmacistProductsPage.validation.discountInvalid"
        );
      }
    }
    if (form.min_stock_level !== "") {
      const stock = Number(form.min_stock_level);
      if (Number.isNaN(stock) || !Number.isInteger(stock) || stock < 0) {
        errors.min_stock_level = t(
          "pharmacistProductsPage.validation.minStockInvalid"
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
      fd.append("category_id", String(form.category_id).trim());
      fd.append("name_ar", form.name_ar.trim());
      fd.append("name_en", form.name_en.trim());
      if (form.description_ar.trim()) {
        fd.append("description_ar", form.description_ar.trim());
      }
      if (form.description_en.trim()) {
        fd.append("description_en", form.description_en.trim());
      }
      fd.append("barcode", form.barcode.trim());
      if (form.sku.trim()) {
        fd.append("sku", form.sku.trim());
      }
      if (form.manufacturer.trim()) {
        fd.append("manufacturer", form.manufacturer.trim());
      }
      if (form.strength.trim()) {
        fd.append("strength", form.strength.trim());
      }
      fd.append("selling_price", String(form.selling_price));
      fd.append(
        "discount_percentage",
        form.discount_percentage === "" ? "0" : String(form.discount_percentage)
      );
      fd.append(
        "min_stock_level",
        form.min_stock_level === "" ? "0" : String(form.min_stock_level)
      );
      fd.append("requires_prescription", form.requires_prescription ? "1" : "0");
      fd.append("status", form.status);

      selectedImages.forEach((file) => {
        fd.append("images[]", file);
      });

      const response = await pharmacistProductService.createProduct(
        fd,
        token,
        language
      );

      onSuccess?.(
        resolveLocalizedMessage(
          response?.message,
          t("pharmacistProductsPage.createSuccess"),
          language
        )
      );
    } catch (err) {
      console.error("Error creating pharmacist product:", err);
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
        className="admin-modal-content employee-create-modal-content pharmacist-add-product-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Modal Header (matching EmployeeCreateModal) */}
        <div className="admin-modal-header">
          <div>
            <h3>{t("pharmacistProductsPage.addProduct")}</h3>
            <span
              style={{
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
                marginTop: "2px",
                display: "inline-block",
              }}
            >
              {t("pharmacistProductsPage.subtitle")}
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

        {/* Modal Body Form (matching EmployeeCreateModal) */}
        <form
          onSubmit={handleSubmit}
          className="employee-create-form"
          dir={isRTL ? "rtl" : "ltr"}
          noValidate
        >
          {error && (
            <div className="form-alert-container error">
              <FiAlertTriangle size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {/* Form Fields Grid */}
          <div className="form-grid-two-columns">
            {/* 1. Category */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="ph-add-category">
                {t("pharmacistProductsPage.categoryId")}
                <span className="req">*</span>
              </label>
              {availableCategories.length > 0 ? (
                <select
                  id="ph-add-category"
                  className={`admin-form-input ${
                    fieldErrors.category_id ? "has-error" : ""
                  }`}
                  value={form.category_id}
                  onChange={(e) => updateField("category_id", e.target.value)}
                  disabled={isSubmitting || loadingCategories}
                >
                  <option value="">
                    {loadingCategories
                      ? language === "ar"
                        ? "جاري تحميل الأقسام..."
                        : "Loading categories..."
                      : t("pharmacistProductsPage.selectCategory")}
                  </option>
                  {availableCategories.map((cat) => (
                    <option key={cat.id} value={String(cat.id)}>
                      {isRTL
                        ? cat.name_ar || cat.name || cat.name_en
                        : cat.name_en || cat.name || cat.name_ar}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="ph-add-category"
                  type="number"
                  min="1"
                  className={`admin-form-input ${
                    fieldErrors.category_id ? "has-error" : ""
                  }`}
                  placeholder={t("pharmacistProductsPage.categoryManualHint")}
                  value={form.category_id}
                  onChange={(e) => updateField("category_id", e.target.value)}
                  disabled={isSubmitting}
                />
              )}
              {fieldErrors.category_id && (
                <span className="form-field-error">{fieldErrors.category_id}</span>
              )}
            </div>

            {/* 2. Name AR */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="ph-add-name-ar">
                {t("pharmacistProductsPage.nameAr")}
                <span className="req">*</span>
              </label>
              <input
                id="ph-add-name-ar"
                type="text"
                className={`admin-form-input ${
                  fieldErrors.name_ar ? "has-error" : ""
                }`}
                value={form.name_ar}
                onChange={(e) => updateField("name_ar", e.target.value)}
                disabled={isSubmitting}
              />
              {fieldErrors.name_ar && (
                <span className="form-field-error">{fieldErrors.name_ar}</span>
              )}
            </div>

            {/* 4. Name EN */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="ph-add-name-en">
                {t("pharmacistProductsPage.nameEn")}
                <span className="req">*</span>
              </label>
              <input
                id="ph-add-name-en"
                type="text"
                dir="ltr"
                className={`admin-form-input ${
                  fieldErrors.name_en ? "has-error" : ""
                }`}
                value={form.name_en}
                onChange={(e) => updateField("name_en", e.target.value)}
                disabled={isSubmitting}
              />
              {fieldErrors.name_en && (
                <span className="form-field-error">{fieldErrors.name_en}</span>
              )}
            </div>

            {/* 5. Barcode (Manual - Required) */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="ph-add-barcode">
                {t("pharmacistProductsPage.barcode")}
                <span className="req">*</span>
              </label>
              <input
                id="ph-add-barcode"
                type="text"
                dir="ltr"
                className={`admin-form-input ${
                  fieldErrors.barcode ? "has-error" : ""
                }`}
                value={form.barcode}
                onChange={(e) => updateField("barcode", e.target.value)}
                disabled={isSubmitting}
              />
              {fieldErrors.barcode && (
                <span className="form-field-error">{fieldErrors.barcode}</span>
              )}
            </div>

            {/* 6. SKU (Optional) */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="ph-add-sku">
                {t("pharmacistProductsPage.sku")}
                <span className="pharmacist-optional-hint">
                  {t("pharmacistProductsPage.optional")}
                </span>
              </label>
              <input
                id="ph-add-sku"
                type="text"
                dir="ltr"
                className={`admin-form-input ${fieldErrors.sku ? "has-error" : ""}`}
                value={form.sku}
                onChange={(e) => updateField("sku", e.target.value)}
                disabled={isSubmitting}
              />
              {fieldErrors.sku && (
                <span className="form-field-error">{fieldErrors.sku}</span>
              )}
            </div>

            {/* 7. Manufacturer (Optional) */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="ph-add-manufacturer">
                {t("pharmacistProductsPage.manufacturer")}
                <span className="pharmacist-optional-hint">
                  {t("pharmacistProductsPage.optional")}
                </span>
              </label>
              <input
                id="ph-add-manufacturer"
                type="text"
                className="admin-form-input"
                value={form.manufacturer}
                onChange={(e) => updateField("manufacturer", e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            {/* 8. Strength (Optional) */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="ph-add-strength">
                {t("pharmacistProductsPage.strength")}
                <span className="pharmacist-optional-hint">
                  {t("pharmacistProductsPage.optional")}
                </span>
              </label>
              <input
                id="ph-add-strength"
                type="text"
                dir="ltr"
                className="admin-form-input"
                value={form.strength}
                onChange={(e) => updateField("strength", e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            {/* 9. Selling Price */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="ph-add-price">
                {t("pharmacistProductsPage.sellingPrice")}
                <span className="req">*</span>
              </label>
              <input
                id="ph-add-price"
                type="number"
                step="0.01"
                min="0"
                dir="ltr"
                className={`admin-form-input ${
                  fieldErrors.selling_price ? "has-error" : ""
                }`}
                value={form.selling_price}
                onChange={(e) => updateField("selling_price", e.target.value)}
                disabled={isSubmitting}
              />
              {fieldErrors.selling_price && (
                <span className="form-field-error">
                  {fieldErrors.selling_price}
                </span>
              )}
            </div>

            {/* 10. Discount % */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="ph-add-discount">
                {t("pharmacistProductsPage.discountPercentage")}
              </label>
              <input
                id="ph-add-discount"
                type="number"
                step="0.01"
                min="0"
                max="100"
                dir="ltr"
                className={`admin-form-input ${
                  fieldErrors.discount_percentage ? "has-error" : ""
                }`}
                value={form.discount_percentage}
                onChange={(e) =>
                  updateField("discount_percentage", e.target.value)
                }
                disabled={isSubmitting}
              />
              {fieldErrors.discount_percentage && (
                <span className="form-field-error">
                  {fieldErrors.discount_percentage}
                </span>
              )}
            </div>

            {/* 11. Min Stock Level */}
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="ph-add-min-stock">
                {t("pharmacistProductsPage.minStockLevel")}
              </label>
              <input
                id="ph-add-min-stock"
                type="number"
                min="0"
                dir="ltr"
                className={`admin-form-input ${
                  fieldErrors.min_stock_level ? "has-error" : ""
                }`}
                value={form.min_stock_level}
                onChange={(e) => updateField("min_stock_level", e.target.value)}
                disabled={isSubmitting}
              />
              {fieldErrors.min_stock_level && (
                <span className="form-field-error">
                  {fieldErrors.min_stock_level}
                </span>
              )}
            </div>
          </div>

          {/* Requires Prescription */}
          <div className="admin-form-group">
            <label className="pharmacist-checkbox-row">
              <input
                type="checkbox"
                checked={form.requires_prescription}
                onChange={(e) =>
                  updateField("requires_prescription", e.target.checked)
                }
                disabled={isSubmitting}
              />
              <span>{t("pharmacistProductsPage.requiresPrescription")}</span>
            </label>
          </div>

          {/* Full-width Description AR (Optional) */}
          <div className="admin-form-group">
            <label className="admin-form-label" htmlFor="ph-add-desc-ar">
              {t("pharmacistProductsPage.descriptionAr")}
              <span className="pharmacist-optional-hint">
                {t("pharmacistProductsPage.optional")}
              </span>
            </label>
            <textarea
              id="ph-add-desc-ar"
              rows={2}
              className="admin-form-input"
              value={form.description_ar}
              onChange={(e) => updateField("description_ar", e.target.value)}
              disabled={isSubmitting}
              style={{ resize: "vertical" }}
            />
          </div>

          {/* Full-width Description EN (Optional) */}
          <div className="admin-form-group">
            <label className="admin-form-label" htmlFor="ph-add-desc-en">
              {t("pharmacistProductsPage.descriptionEn")}
              <span className="pharmacist-optional-hint">
                {t("pharmacistProductsPage.optional")}
              </span>
            </label>
            <textarea
              id="ph-add-desc-en"
              rows={2}
              dir="ltr"
              className="admin-form-input"
              value={form.description_en}
              onChange={(e) => updateField("description_en", e.target.value)}
              disabled={isSubmitting}
              style={{ resize: "vertical" }}
            />
          </div>

          {/* Status Toggle Card (matching EditProductModal) */}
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
                {form.status === "active"
                  ? t("pharmacistProductsPage.active")
                  : t("pharmacistProductsPage.inactive")}
              </span>
            </div>

            <button
              id="ph-add-status"
              type="button"
              role="switch"
              aria-checked={form.status === "active"}
              aria-label={t("pharmacistProductsPage.status")}
              disabled={isSubmitting}
              onClick={() =>
                updateField(
                  "status",
                  form.status === "active" ? "inactive" : "active"
                )
              }
              className={`status-switch-btn ${
                form.status === "active" ? "active" : "inactive"
              }`}
            >
              <span className="status-switch-knob" />
              <span className="status-switch-label">
                {form.status === "active"
                  ? language === "ar"
                    ? "نشط"
                    : "ON"
                  : language === "ar"
                  ? "غير نشط"
                  : "OFF"}
              </span>
            </button>
          </div>

          {/* Multi-Image Upload (Optional) */}
          <div className="admin-form-group">
            <label className="admin-form-label">
              {t("pharmacistProductsPage.images")}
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
              <FiUploadCloud size={26} />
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
                    <img src={p.url} alt={`Preview ${idx + 1}`} />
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

          {/* Modal Footer Buttons (matching EmployeeCreateModal) */}
          <div className="employee-create-footer">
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
                  <FiPlus size={16} />
                  <span>{t("pharmacistProductsPage.save")}</span>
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
