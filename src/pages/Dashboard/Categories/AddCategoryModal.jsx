import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { FiX, FiUploadCloud } from "react-icons/fi";
import { categoryService } from "../../../services/categoryService";

export default function AddCategoryModal({ 
  isOpen, 
  onClose, 
  onSuccess, 
  triggerRef, 
  token, 
  language,
  mode = "create",
  category
}) {
  const modalRef = useRef(null);
  const fileInputRef = useRef(null);

  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  // Error States
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const isRTL = language === "ar";
  const wasOpenRef = useRef(isOpen);

  // Reset/Pre-fill form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      if (mode === "edit" && category) {
        setNameAr(category.nameAr || "");
        setNameEn(category.nameEn || "");
        setImageFile(null);
        setImagePreview(category.image || null);
      } else {
        setNameAr("");
        setNameEn("");
        setImageFile(null);
        setImagePreview(null);
      }
      setErrors({});
      setSubmitError("");
      setIsSubmitting(false);

      // Automatically focus first input
      setTimeout(() => {
        const firstInput = modalRef.current?.querySelector("input");
        if (firstInput) firstInput.focus();
      }, 50);
    } else {
      setNameAr("");
      setNameEn("");
      setImageFile(null);
      setImagePreview(null);
      setErrors({});
      setSubmitError("");
      setIsSubmitting(false);
    }
  }, [isOpen, mode, category]);

  // Focus restoration when closed
  useEffect(() => {
    if (wasOpenRef.current && !isOpen) {
      if (triggerRef && triggerRef.current) {
        triggerRef.current.focus();
      }
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, triggerRef]);

  // Keyboard accessibility: Escape key & Focus trap
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab") {
        if (!modalRef.current) return;
        const focusable = modalRef.current.querySelectorAll("input, button, select, textarea");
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
  }, [isOpen, onClose]);

  // Handle Image Change
  const handleImageChange = (file) => {
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
    // Clear validation error for image
    setErrors(prev => {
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

  const validate = () => {
    const errs = {};
    if (!nameAr.trim()) {
      errs.nameAr = language === "ar" ? "الاسم بالعربية مطلوب" : "Arabic name is required";
    }
    if (!nameEn.trim()) {
      errs.nameEn = language === "ar" ? "الاسم بالإنجليزية مطلوب" : "English name is required";
    }
    // Image is only required on create
    if (mode === "create" && !imageFile) {
      errs.image = language === "ar" ? "صورة الفئة مطلوبة" : "Category image is required";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitError("");

    const formData = new FormData();
    formData.append("name_ar", nameAr.trim());
    formData.append("name_en", nameEn.trim());
    
    // Only append image if it changed
    if (imageFile) {
      formData.append("image", imageFile);
    }

    try {
      let response;
      if (mode === "edit" && category) {
        response = await categoryService.updateCategory(category.id, formData, token);
      } else {
        response = await categoryService.createCategory(formData, token);
      }

      if (response && response.status) {
        onSuccess(
          mode === "edit"
            ? (language === "ar" ? "تم تحديث الفئة بنجاح!" : "Category updated successfully!")
            : (language === "ar" ? "تم إنشاء الفئة بنجاح!" : "Category created successfully!")
        );
        onClose();
      } else {
        throw new Error(response?.message || "Operation failed.");
      }
    } catch (err) {
      console.error("Error saving category:", err);
      let errMsg = language === "ar" ? "فشل حفظ الفئة. يرجى المحاولة مرة أخرى." : "Failed to save category. Please try again.";
      
      if (err.response && err.response.data) {
        const data = err.response.data;
        if (data.errors && typeof data.errors === "object") {
          // Map backend field errors to frontend error state
          const fieldErrors = {};
          if (data.errors.name_ar) {
            fieldErrors.nameAr = data.errors.name_ar[0];
          }
          if (data.errors.name_en) {
            fieldErrors.nameEn = data.errors.name_en[0];
          }
          if (data.errors.image) {
            fieldErrors.image = data.errors.image[0];
          }
          setErrors(fieldErrors);
          
          // Use generic backend validation warning or fallback
          errMsg = data.message || (language === "ar" ? "البيانات المدخلة غير صالحة." : "The given data was invalid.");
        } else if (data.message) {
          errMsg = data.message;
        }
      }
      setSubmitError(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div 
      className="admin-modal-overlay" 
      onClick={onClose} 
      role="dialog" 
      aria-modal="true"
      style={{ display: "flex", zIndex: 10500 }}
    >
      <div 
        className="admin-modal-content" 
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "500px" }}
      >
        
        {/* Modal Header */}
        <div className="admin-modal-header">
          <h3>
            {mode === "edit"
              ? (language === "ar" ? "تعديل الفئة" : "Edit Category")
              : (language === "ar" ? "إضافة فئة جديدة" : "Add New Category")}
          </h3>
          <button 
            className="admin-modal-close-btn" 
            onClick={onClose} 
            aria-label="Close modal"
            disabled={isSubmitting}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="admin-modal-body">
          {submitError && (
            <div style={{ color: "var(--danger)", backgroundColor: "rgba(239, 68, 68, 0.05)", border: "1px solid var(--danger)", borderRadius: "var(--radius-sm)", padding: "0.75rem", fontSize: "0.85rem", marginBottom: "1rem", fontWeight: "600" }}>
              {submitError}
            </div>
          )}

          {/* Image Drag & Drop Upload */}
          <div className="category-form-avatar-section">
            <label className="form-input-label" style={{ alignSelf: "flex-start", marginBottom: "8px" }}>
              {language === "ar" ? "صورة الفئة" : "Category Image"}
            </label>
            
            {imagePreview ? (
              <div className="category-preview-container">
                <img src={imagePreview} alt="Preview" className="category-preview-image" />
                <button 
                  type="button" 
                  className="category-preview-remove-btn"
                  onClick={() => {
                    setImageFile(null);
                    setImagePreview(null);
                  }}
                  disabled={isSubmitting}
                  title="Remove image"
                >
                  <FiX size={14} />
                </button>
              </div>
            ) : (
              <div 
                className="category-dropzone"
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleFileDrop}
                onClick={() => !isSubmitting && fileInputRef.current?.click()}
              >
                <input 
                  type="file"
                  ref={fileInputRef}
                  style={{ display: "none" }}
                  accept="image/*"
                  onChange={(e) => handleImageChange(e.target.files?.[0])}
                  disabled={isSubmitting}
                />
                <div className="category-dropzone-inner">
                  <FiUploadCloud size={32} className="category-dropzone-icon" />
                  <span style={{ fontSize: "0.85rem", fontWeight: "600", color: "var(--text-primary)" }}>
                    {language === "ar" ? "اضغط لرفع الصورة أو اسحبها هنا" : "Click to upload image or drag & drop"}
                  </span>
                  <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                    PNG, JPG, JPEG
                  </span>
                </div>
              </div>
            )}
            
            {errors.image && (
              <span className="validation-error-label" style={{ alignSelf: "flex-start", marginTop: "4px" }}>{errors.image}</span>
            )}
          </div>

          {/* Arabic Name */}
          <div className="form-group-wrapper" style={{ marginBottom: "1rem" }}>
            <label className="form-input-label" htmlFor="name_ar">
              {language === "ar" ? "الاسم بالعربية" : "Arabic Name"}
            </label>
            <input 
              id="name_ar"
              type="text" 
              className={`form-input-field ${errors.nameAr ? "error" : ""}`}
              placeholder={language === "ar" ? "أدخل اسم الفئة بالعربية..." : "Enter category name in Arabic..."}
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              disabled={isSubmitting}
              dir="rtl"
            />
            {errors.nameAr && (
              <span className="validation-error-label">{errors.nameAr}</span>
            )}
          </div>

          {/* English Name */}
          <div className="form-group-wrapper" style={{ marginBottom: "1.5rem" }}>
            <label className="form-input-label" htmlFor="name_en">
              {language === "ar" ? "الاسم بالإنجليزية" : "English Name"}
            </label>
            <input 
              id="name_en"
              type="text" 
              className={`form-input-field ${errors.nameEn ? "error" : ""}`}
              placeholder={language === "ar" ? "أدخل اسم الفئة بالإنجليزية..." : "Enter category name in English..."}
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              disabled={isSubmitting}
              dir="ltr"
            />
            {errors.nameEn && (
              <span className="validation-error-label">{errors.nameEn}</span>
            )}
          </div>

          {/* Submit / Cancel Buttons */}
          <div className="form-actions-row">
            <button 
              type="button" 
              className="form-cancel-btn" 
              onClick={onClose}
              disabled={isSubmitting}
            >
              {language === "ar" ? "إلغاء" : "Cancel"}
            </button>
            
            <button 
              type="submit" 
              className="form-submit-btn" 
              disabled={isSubmitting}
            >
              {isSubmitting 
                ? (language === "ar" ? "جاري الحفظ..." : "Saving...") 
                : (language === "ar" ? "حفظ" : "Save")}
            </button>
          </div>

        </form>

      </div>
    </div>,
    document.body
  );
}
