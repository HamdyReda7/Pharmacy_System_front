import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { FiX, FiCamera, FiEye, FiEyeOff, FiLoader, FiTrash2, FiAlertCircle } from "react-icons/fi";
import { adminService } from "../../../services/adminService";

export default function AddAdminModal({ 
  isOpen, 
  onClose, 
  onSuccess, 
  triggerRef, 
  token, 
  language,
  mode = "create",
  admin = null
}) {
  const isRTL = language === "ar";
  const modalRef = useRef(null);
  const fileInputRef = useRef(null);

  // Form Fields State
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    password_confirmation: "",
    status: 1
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  
  // UI States
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  
  // Errors States
  const [validationErrors, setValidationErrors] = useState({});
  const [apiError, setApiError] = useState("");

  // Track modal openness for restoring focus
  const wasOpenRef = useRef(isOpen);

  // Focus restoration hook
  useEffect(() => {
    if (wasOpenRef.current && !isOpen) {
      if (triggerRef && triggerRef.current) {
        triggerRef.current.focus();
      }
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, triggerRef]);

  // Form state reset & pre-filling handler
  useEffect(() => {
    if (isOpen) {
      if (mode === "edit" && admin) {
        const isAdminActive = admin.status === 1 || admin.status === "active" || admin.status === true;
        setFormData({
          name: admin.name || "",
          email: admin.email || "",
          phone: admin.phone || "",
          password: "",
          password_confirmation: "",
          status: isAdminActive ? 1 : 0
        });
        if (admin.image) {
          setImagePreview(admin.image);
        } else {
          setImagePreview("");
        }
        setImageFile(null);
      } else {
        // Create Mode
        setFormData({
          name: "",
          email: "",
          phone: "",
          password: "",
          password_confirmation: "",
          status: 1
        });
        setImagePreview("");
        setImageFile(null);
      }
      setValidationErrors({});
      setApiError("");
      setShowPassword(false);
      setShowConfirmPassword(false);
    }
  }, [isOpen, mode, admin]);

  // Focus Trapping & Escape Key Listener
  useEffect(() => {
    if (!isOpen) return;

    // Focus first input automatically on open
    const timer = setTimeout(() => {
      const firstInput = modalRef.current?.querySelector("input");
      if (firstInput) firstInput.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }

      if (e.key === "Tab") {
        if (!modalRef.current) return;
        
        // Query focusable elements
        const focusableElements = modalRef.current.querySelectorAll(
          'input:not([disabled]), select:not([disabled]), button:not([disabled]), [tabindex="0"]'
        );
        
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          // Shift + Tab (backward tab)
          if (document.activeElement === firstElement) {
            lastElement.focus();
            e.preventDefault();
          }
        } else {
          // Tab (forward tab)
          if (document.activeElement === lastElement) {
            firstElement.focus();
            e.preventDefault();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Handle outside click closure
  const handleOverlayClick = (e) => {
    if (modalRef.current && !modalRef.current.contains(e.target)) {
      onClose();
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    
    // Clear validation error for this field
    if (validationErrors[name]) {
      setValidationErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  // Image upload handlers
  const processFile = (file) => {
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setApiError(
        language === "ar" 
          ? "حجم الصورة يجب أن لا يتجاوز 2 ميجابايت." 
          : "Image size must not exceed 2MB."
      );
      return;
    }

    setApiError("");
    setImageFile(file);

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    processFile(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    processFile(file);
  };

  const removeSelectedImage = (e) => {
    e.stopPropagation();
    setImageFile(null);
    setImagePreview("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const triggerFileSelect = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Client-side validations
  const validateForm = () => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = language === "ar" ? "الاسم الكامل مطلوب." : "Full name is required.";
    }

    if (!formData.email.trim()) {
      errors.email = language === "ar" ? "البريد الإلكتروني مطلوب." : "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = language === "ar" ? "البريد الإلكتروني غير صالح." : "Invalid email format.";
    }

    if (formData.phone && !/^[0-9+()#&.\s\-]{7,20}$/.test(formData.phone)) {
      errors.phone = language === "ar" ? "رقم الهاتف غير صالح." : "Invalid phone number.";
    }

    // Password is only required in create mode, or if the user typed something in edit mode
    const isPasswordRequired = mode === "create" || formData.password;

    if (isPasswordRequired) {
      if (!formData.password) {
        errors.password = language === "ar" ? "كلمة المرور مطلوبة." : "Password is required.";
      } else if (formData.password.length < 6) {
        errors.password = language === "ar" ? "يجب أن تكون كلمة المرور 6 أحرف على الأقل." : "Password must be at least 6 characters.";
      }

      if (!formData.password_confirmation) {
        errors.password_confirmation = language === "ar" ? "تأكيد كلمة المرور مطلوب." : "Password confirmation is required.";
      } else if (formData.password !== formData.password_confirmation) {
        errors.password_confirmation = language === "ar" ? "كلمات المرور غير متطابقة." : "Passwords do not match.";
      }
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    
    if (!validateForm()) return;

    setIsSubmitting(true);
    const data = new FormData();
    data.append("name", formData.name);
    data.append("email", formData.email);
    data.append("phone", formData.phone || "");
    data.append("role", "admin"); // Always send role = "admin"

    if (mode === "edit") {
      data.append("status", String(formData.status));
      if (formData.password) {
        data.append("password", formData.password);
        data.append("password_confirmation", formData.password_confirmation);
      }
      if (imageFile) {
        data.append("image", imageFile);
      }
    } else {
      data.append("password", formData.password);
      data.append("password_confirmation", formData.password_confirmation);
      if (imageFile) {
        data.append("image", imageFile);
      }
    }

    try {
      let response;
      if (mode === "edit") {
        response = await adminService.updateAdmin(admin.id, data, token);
      } else {
        response = await adminService.addAdmin(data, token);
      }

      if (response && response.success) {
        const successMsg = mode === "edit"
          ? (language === "ar" ? "تم تحديث بيانات المشرف بنجاح!" : "Administrator updated successfully!")
          : (language === "ar" ? "تم إضافة المشرف بنجاح!" : "Administrator added successfully!");
        onSuccess(successMsg);
        onClose();
      } else {
        throw new Error(response.message || "Failed to save admin.");
      }
    } catch (err) {
      console.error("API error saving admin:", err);
      let errMsg = mode === "edit"
        ? (language === "ar" ? "فشل تحديث حساب المشرف." : "Failed to update administrator account.")
        : (language === "ar" ? "فشل إنشاء حساب المشرف." : "Failed to create administrator account.");
      
      if (err.response && err.response.data) {
        if (err.response.status === 422) {
          const apiErrors = err.response.data.errors || {};
          const mappedErrors = {};
          Object.keys(apiErrors).forEach((key) => {
            const val = apiErrors[key];
            mappedErrors[key] = Array.isArray(val) ? val[0] : val;
          });
          setValidationErrors(mappedErrors);
          errMsg = language === "ar" ? "يرجى تصحيح الأخطاء الموضحة أدناه." : "Please correct validation errors below.";
        } else {
          errMsg = err.response.data.message || errMsg;
        }
      }
      setApiError(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div 
      className="admin-modal-overlay" 
      onClick={handleOverlayClick} 
      style={{ display: "flex", zIndex: 10500 }}
    >
      <div 
        ref={modalRef} 
        className="admin-modal-content add-admin-modal-width"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Modal Header */}
        <div className="admin-modal-header">
          <h3>{language === "ar" ? (mode === "edit" ? "تعديل بيانات المشرف" : "إضافة مشرف جديد") : (mode === "edit" ? "Edit Admin" : "Add New Admin")}</h3>
          <button 
            type="button" 
            className="admin-modal-close-btn" 
            onClick={onClose} 
            disabled={isSubmitting}
            aria-label="Close modal"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="admin-modal-body modal-scrollable-body">
            
            {/* General API error alerts */}
            {apiError && (
              <div className="form-alert-container error">
                <FiAlertCircle size={16} />
                <span>{apiError}</span>
              </div>
            )}

            {/* Drag & Drop Avatar Circle Preview */}
            <div className="avatar-upload-container">
              <div 
                className={`image-preview-wrapper ${isDragOver ? "drag-over" : ""}`}
                onClick={triggerFileSelect}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                style={{ cursor: isSubmitting ? "not-allowed" : "pointer" }}
              >
                {imagePreview ? (
                  <>
                    <img src={imagePreview} alt="Avatar Preview" className="avatar-preview-img" />
                    <button 
                      type="button" 
                      className="remove-avatar-btn" 
                      onClick={removeSelectedImage}
                      disabled={isSubmitting}
                      aria-label="Remove Image"
                    >
                      <FiTrash2 size={12} />
                    </button>
                  </>
                ) : (
                  <div className="avatar-preview-placeholder">
                    <span>{language === "ar" ? "اسحب صورتك هنا" : "Drag & Drop"}</span>
                  </div>
                )}
                <div className="camera-badge">
                  <FiCamera size={16} />
                </div>
              </div>
              <input 
                type="file"
                ref={fileInputRef}
                onChange={handleImageChange}
                accept="image/*"
                disabled={isSubmitting}
                style={{ display: "none" }}
              />
              <span className="upload-tip-text">
                {language === "ar" ? "انقر أو اسحب لرفع صورة (حجم أقصى 2 ميجابايت)" : "Click or drag image here (Max 2MB)"}
              </span>
            </div>

            {/* Modal Input Form Controls */}
            <div className="admin-form-grid">
              
              {/* Full Name */}
              <div className="admin-form-group">
                <label className="admin-form-label">
                  {language === "ar" ? "الاسم الكامل" : "Full Name"} <span className="req">*</span>
                </label>
                <input
                  name="name"
                  type="text"
                  className={`admin-form-input ${validationErrors.name ? "has-error" : ""}`}
                  value={formData.name}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  placeholder={language === "ar" ? "الاسم بالكامل" : "Full name"}
                  required
                />
                {validationErrors.name && (
                  <span className="form-field-error">{validationErrors.name}</span>
                )}
              </div>

              {/* Email */}
              <div className="admin-form-group">
                <label className="admin-form-label">
                  {language === "ar" ? "البريد الإلكتروني" : "Email Address"} <span className="req">*</span>
                </label>
                <input
                  name="email"
                  type="email"
                  className={`admin-form-input ${validationErrors.email ? "has-error" : ""}`}
                  value={formData.email}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  placeholder="example@mail.com"
                  required
                />
                {validationErrors.email && (
                  <span className="form-field-error">{validationErrors.email}</span>
                )}
              </div>

              {/* Phone */}
              <div className="admin-form-group">
                <label className="admin-form-label">
                  {language === "ar" ? "رقم الهاتف" : "Phone Number"}
                </label>
                <input
                  name="phone"
                  type="tel"
                  className={`admin-form-input ${validationErrors.phone ? "has-error" : ""}`}
                  value={formData.phone}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  placeholder="01xxxxxxxxx"
                />
                {validationErrors.phone && (
                  <span className="form-field-error">{validationErrors.phone}</span>
                )}
              </div>

              {/* Status Select (Edit Mode Only) */}
              {mode === "edit" && (
                <div className="admin-form-group">
                  <label className="admin-form-label">
                    {language === "ar" ? "الحالة" : "Status"} <span className="req">*</span>
                  </label>
                  <select
                    name="status"
                    className={`admin-form-input ${validationErrors.status ? "has-error" : ""}`}
                    value={formData.status}
                    onChange={handleInputChange}
                    disabled={isSubmitting}
                    required
                  >
                    <option value={1}>{language === "ar" ? "نشط" : "Active"}</option>
                    <option value={0}>{language === "ar" ? "غير نشط" : "Inactive"}</option>
                  </select>
                  {validationErrors.status && (
                    <span className="form-field-error">{validationErrors.status}</span>
                  )}
                </div>
              )}

              {/* Password */}
              <div className="admin-form-group">
                <label className="admin-form-label">
                  {language === "ar" ? "كلمة المرور" : "Password"} {mode !== "edit" && <span className="req">*</span>}
                </label>
                <div className="password-input-container">
                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    className={`admin-form-input ${validationErrors.password ? "has-error" : ""}`}
                    value={formData.password}
                    onChange={handleInputChange}
                    disabled={isSubmitting}
                    placeholder="••••••"
                  />
                  <button 
                    type="button" 
                    className="password-toggle-trigger"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isSubmitting}
                    tabIndex="-1"
                  >
                    {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                  </button>
                </div>
                {validationErrors.password && (
                  <span className="form-field-error">{validationErrors.password}</span>
                )}
              </div>

              {/* Confirm Password */}
              <div className="admin-form-group">
                <label className="admin-form-label">
                  {language === "ar" ? "تأكيد كلمة المرور" : "Confirm Password"} {mode !== "edit" && <span className="req">*</span>}
                </label>
                <div className="password-input-container">
                  <input
                    name="password_confirmation"
                    type={showConfirmPassword ? "text" : "password"}
                    className={`admin-form-input ${validationErrors.password_confirmation ? "has-error" : ""}`}
                    value={formData.password_confirmation}
                    onChange={handleInputChange}
                    disabled={isSubmitting}
                    placeholder="••••••"
                  />
                  <button 
                    type="button" 
                    className="password-toggle-trigger"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    disabled={isSubmitting}
                    tabIndex="-1"
                  >
                    {showConfirmPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                  </button>
                </div>
                {validationErrors.password_confirmation && (
                  <span className="form-field-error">{validationErrors.password_confirmation}</span>
                )}
              </div>

            </div>
          </div>

          {/* Modal Actions Footer */}
          <div className="admin-modal-header" style={{ borderTop: "1px solid var(--border-light)", borderBottom: "none", justifyContent: "flex-end", gap: "10px" }}>
            <button 
              type="button" 
              className="form-cancel-btn" 
              onClick={onClose}
              disabled={isSubmitting}
              style={{ margin: 0 }}
            >
              {language === "ar" ? "إلغاء" : "Cancel"}
            </button>
            <button 
              type="submit" 
              className="form-submit-btn" 
              disabled={isSubmitting}
              style={{ margin: 0 }}
            >
              {isSubmitting ? (
                <>
                  <FiLoader size={16} className="animate-spin" />
                  <span>{language === "ar" ? (mode === "edit" ? "جاري التعديل..." : "جاري الإنشاء...") : (mode === "edit" ? "Updating..." : "Creating...")}</span>
                </>
              ) : (
                <span>{language === "ar" ? (mode === "edit" ? "حفظ التغييرات" : "إنشاء الحساب") : (mode === "edit" ? "Save Changes" : "Create Admin")}</span>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>,
    document.body
  );
}
