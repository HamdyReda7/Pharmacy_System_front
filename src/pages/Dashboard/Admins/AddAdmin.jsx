import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import useTranslation from "../../../hooks/useTranslation";
import { adminService } from "../../../services/adminService";
import { FiArrowLeft, FiArrowRight, FiCamera, FiCheckCircle, FiAlertCircle, FiLoader } from "react-icons/fi";
import "./Admins.css";

export default function AddAdmin() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const isRTL = language === "ar";

  // Form Fields State
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    password_confirmation: "",
    role: "admin",
  });
  
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const fileInputRef = useRef(null);

  // Status States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear validation error when user types
    if (validationErrors[name]) {
      setValidationErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Check size limit (e.g. 2MB)
    if (file.size > 2 * 1024 * 1024) {
      const errorMsg = language === "ar" 
        ? "حجم الصورة يجب أن لا يتجاوز 2 ميجابايت." 
        : "Image size must not exceed 2MB.";
      showToast(errorMsg, "error");
      return;
    }

    setImageFile(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const triggerFileSelect = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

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

    if (!formData.password) {
      errors.password = language === "ar" ? "كلمة المرور مطلوبة." : "Password is required.";
    } else if (formData.password.length < 6) {
      errors.password = language === "ar" ? "كلمة المرور يجب أن لا تقل عن 6 أحرف." : "Password must be at least 6 characters.";
    }

    if (!formData.password_confirmation) {
      errors.password_confirmation = language === "ar" ? "تأكيد كلمة المرور مطلوب." : "Password confirmation is required.";
    } else if (formData.password !== formData.password_confirmation) {
      errors.password_confirmation = language === "ar" ? "كلمات المرور غير متطابقة." : "Passwords do not match.";
    }

    if (!formData.role) {
      errors.role = language === "ar" ? "تحديد الدور مطلوب." : "Role selection is required.";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    const data = new FormData();
    data.append("name", formData.name);
    data.append("email", formData.email);
    if (formData.phone) {
      data.append("phone", formData.phone);
    }
    data.append("password", formData.password);
    data.append("password_confirmation", formData.password_confirmation);
    data.append("role", formData.role);
    if (imageFile) {
      data.append("image", imageFile);
    }

    try {
      const response = await adminService.addAdmin(data, token);
      if (response && response.success) {
        showToast(
          language === "ar" ? "تم إضافة المدير بنجاح!" : "Administrator added successfully!",
          "success"
        );
        // Navigate back to the admin list after a brief delay for toast visibility
        setTimeout(() => {
          navigate("/dashboard/admins");
        }, 1500);
      } else {
        throw new Error(response.message || "Failed to add admin.");
      }
    } catch (err) {
      console.error("Error creating admin:", err);
      let errMsg = language === "ar" ? "فشل إنشاء الحساب." : "Failed to create administrator account.";
      if (err.response && err.response.data) {
        if (err.response.status === 422) {
          const apiErrors = err.response.data.errors || {};
          const mappedErrors = {};
          Object.keys(apiErrors).forEach((key) => {
            const val = apiErrors[key];
            mappedErrors[key] = Array.isArray(val) ? val[0] : val;
          });
          setValidationErrors(mappedErrors);
          errMsg = language === "ar" ? "يرجى تصحيح الأخطاء أدناه." : "Please correct validation errors below.";
        } else {
          errMsg = err.response.data.message || errMsg;
        }
      }
      showToast(errMsg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="admins-management-container" dir={isRTL ? "rtl" : "ltr"}>
      
      {/* Page Header */}
      <div className="form-header-row">
        <button 
          onClick={() => navigate("/dashboard/admins")}
          className="back-nav-btn"
          aria-label="Back to Admins"
        >
          {isRTL ? <FiArrowRight size={18} /> : <FiArrowLeft size={18} />}
          <span>{language === "ar" ? "العودة للقائمة" : "Back to List"}</span>
        </button>
        
        <div>
          <h1 className="dashboard-page-title">{t("dashboard.addAdmin")}</h1>
          <p className="dashboard-page-subtitle">
            {language === "ar" ? "قم بتعبئة النموذج لإنشاء حساب إشرافي جديد." : "Fill out the form below to create a new administrator account."}
          </p>
        </div>
      </div>

      {/* Main Form Card */}
      <div className="admin-form-card">
        <form onSubmit={handleSubmit} noValidate>
          
          {/* Avatar Image Upload Section */}
          <div className="avatar-upload-container">
            <div className="image-preview-wrapper" onClick={triggerFileSelect}>
              {imagePreview ? (
                <img src={imagePreview} alt="Preview" className="avatar-preview-img" />
              ) : (
                <div className="avatar-preview-placeholder">
                  <span>{language === "ar" ? "اختر صورة" : "Upload"}</span>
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
              style={{ display: "none" }}
            />
            <span className="upload-tip-text">
              {language === "ar" ? "تنسيقات مدعومة: JPG, PNG. أقصى حجم: 2 ميجابايت" : "Supported formats: JPG, PNG. Max: 2MB"}
            </span>
          </div>

          {/* Form Inputs Grid */}
          <div className="admin-form-grid">
            
            {/* Full Name */}
            <div className="admin-form-group">
              <label htmlFor="name" className="admin-form-label">
                {language === "ar" ? "الاسم الكامل" : "Full Name"} <span className="req">*</span>
              </label>
              <input
                id="name"
                name="name"
                type="text"
                className={`admin-form-input ${validationErrors.name ? "has-error" : ""}`}
                value={formData.name}
                onChange={handleInputChange}
                disabled={isSubmitting}
                placeholder={language === "ar" ? "أدخل الاسم بالكامل" : "Enter full name"}
                required
              />
              {validationErrors.name && (
                <span className="form-field-error">{validationErrors.name}</span>
              )}
            </div>

            {/* Email Address */}
            <div className="admin-form-group">
              <label htmlFor="email" className="admin-form-label">
                {language === "ar" ? "البريد الإلكتروني" : "Email Address"} <span className="req">*</span>
              </label>
              <input
                id="email"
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

            {/* Phone Number */}
            <div className="admin-form-group">
              <label htmlFor="phone" className="admin-form-label">
                {language === "ar" ? "رقم الهاتف" : "Phone Number"}
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                className={`admin-form-input ${validationErrors.phone ? "has-error" : ""}`}
                value={formData.phone}
                onChange={handleInputChange}
                disabled={isSubmitting}
                placeholder={language === "ar" ? "مثال: 01012345678" : "e.g., 01012345678"}
              />
              {validationErrors.phone && (
                <span className="form-field-error">{validationErrors.phone}</span>
              )}
            </div>

            {/* Role Select */}
            <div className="admin-form-group">
              <label htmlFor="role" className="admin-form-label">
                {language === "ar" ? "الدور الوظيفي" : "Role"} <span className="req">*</span>
              </label>
              <select
                id="role"
                name="role"
                className={`admin-form-input select ${validationErrors.role ? "has-error" : ""}`}
                value={formData.role}
                onChange={handleInputChange}
                disabled={isSubmitting}
                required
              >
                <option value="admin">{language === "ar" ? "مشرف (Admin)" : "Admin"}</option>
                <option value="manager">{language === "ar" ? "مدير عام (Manager)" : "Manager"}</option>
              </select>
              {validationErrors.role && (
                <span className="form-field-error">{validationErrors.role}</span>
              )}
            </div>

            {/* Password */}
            <div className="admin-form-group">
              <label htmlFor="password" className="admin-form-label">
                {language === "ar" ? "كلمة المرور" : "Password"} <span className="req">*</span>
              </label>
              <input
                id="password"
                name="password"
                type="password"
                className={`admin-form-input ${validationErrors.password ? "has-error" : ""}`}
                value={formData.password}
                onChange={handleInputChange}
                disabled={isSubmitting}
                placeholder="••••••"
                required
              />
              {validationErrors.password && (
                <span className="form-field-error">{validationErrors.password}</span>
              )}
            </div>

            {/* Password Confirmation */}
            <div className="admin-form-group">
              <label htmlFor="password_confirmation" className="admin-form-label">
                {language === "ar" ? "تأكيد كلمة المرور" : "Confirm Password"} <span className="req">*</span>
              </label>
              <input
                id="password_confirmation"
                name="password_confirmation"
                type="password"
                className={`admin-form-input ${validationErrors.password_confirmation ? "has-error" : ""}`}
                value={formData.password_confirmation}
                onChange={handleInputChange}
                disabled={isSubmitting}
                placeholder="••••••"
                required
              />
              {validationErrors.password_confirmation && (
                <span className="form-field-error">{validationErrors.password_confirmation}</span>
              )}
            </div>

          </div>

          {/* Form Action Buttons */}
          <div className="form-actions-row">
            <button 
              type="button" 
              className="form-cancel-btn"
              onClick={() => navigate("/dashboard/admins")}
              disabled={isSubmitting}
            >
              {language === "ar" ? "إلغاء" : "Cancel"}
            </button>
            <button 
              type="submit" 
              className="form-submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <FiLoader size={16} className="animate-spin" />
                  <span>{language === "ar" ? "جاري الحفظ..." : "Saving..."}</span>
                </>
              ) : (
                <span>{language === "ar" ? "حفظ البيانات" : "Save Admin"}</span>
              )}
            </button>
          </div>

        </form>
      </div>

      {/* Success/Error Toast notification */}
      {toast && (
        <div 
          className={`toast-notification ${toast.type} animate-toast-slide`}
          style={toast.type === "error" ? { borderInlineStartColor: "var(--danger)" } : {}}
        >
          <div className="toast-content">
            {toast.type === "success" ? (
              <FiCheckCircle className="toast-icon" style={{ color: "var(--success)" }} />
            ) : (
              <FiAlertCircle className="toast-icon" style={{ color: "var(--danger)" }} />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

    </div>
  );
}
