import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import useTranslation from "../../hooks/useTranslation";
import { clearSession } from "../../utils/authSession";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import { FiUser, FiMail, FiPhone, FiCalendar, FiShield, FiToggleLeft, FiLogOut, FiCamera, FiCheckCircle, FiAlertCircle, FiActivity } from "react-icons/fi";
import { authService } from "../../services/authService";
import MyOrders from "../../components/MyOrders/MyOrders";
import "../../pages/Shop/Shop.css";
import "./Profile.css";

export default function UserProfile() {
  const { user, token, updateUser, logout, isLoggingOut } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(user?.image || null);

  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [errors, setErrors] = useState({ name: "", email: "", phone: "" });
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  // Sync state with user data from context when it updates (only when not editing)
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (user && !isEditing) {
      setName(user.name || "");
      setEmail(user.email || "");
      setPhone(user.phone || "");
      setImagePreview(user.image || null);
    }
  }, [user, isEditing]);
  /* eslint-enable react-hooks/set-state-in-effect */

  if (!user) {
    return null; // ProtectedRoute will redirect to /login
  }

  const showToastMessage = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const handleLogout = () => {
    logout();
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditClick = () => {
    setTimeout(() => {
      setIsEditing(true);
    }, 100);
  };

  const handleDeleteAccount = async () => {
    setIsDeletingAccount(true);
    try {
      const responseData = await authService.deleteAccount(token);
      
      if (responseData.success) {
        // Clear AuthContext immediately
        logout();
        
        // Remove sessionStorage keys (though logout already does it, let's explicitly make sure)
        clearSession();
        
        // Show success toast on homepage or redirect
        showToastMessage(isRTL ? "تم حذف الحساب بنجاح." : "Account deleted successfully.", "success");
        
        // Redirect to /login
        setTimeout(() => {
          window.location.href = "/login";
        }, 1500);
      } else {
        showToastMessage(responseData.message || (isRTL ? "فشل حذف الحساب." : "Failed to delete account."), "error");
      }
    } catch (error) {
      console.error("Delete account error:", error);
      
      if (error.response && error.response.status === 401) {
        showToastMessage(isRTL ? "جلسة العمل منتهية. يرجى تسجيل الدخول مجدداً." : "Session expired. Please log in again.", "error");
      } else {
        const errorMsg = error.response?.data?.message || error.message;
        showToastMessage(errorMsg || (isRTL ? "حدث خطأ أثناء حذف الحساب." : "An error occurred while deleting your account."), "error");
      }
    } finally {
      setIsDeletingAccount(false);
      setIsConfirmModalOpen(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setName(user.name || "");
    setEmail(user.email || "");
    setPhone(user.phone || "");
    setImageFile(null);
    setImagePreview(user.image || null);
    setErrors({ name: "", email: "", phone: "" });
  };

  const validateFields = () => {
    let isValid = true;
    const newErrors = { name: "", email: "", phone: "" };

    if (!name.trim()) {
      newErrors.name = isRTL ? "الاسم مطلوب." : "Name is required.";
      isValid = false;
    }
    if (!email.trim()) {
      newErrors.email = isRTL ? "البريد الإلكتروني مطلوب." : "Email is required.";
      isValid = false;
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        newErrors.email = isRTL ? "البريد الإلكتروني غير صالح." : "Invalid email address.";
        isValid = false;
      }
    }
    if (!phone.trim()) {
      newErrors.phone = isRTL ? "رقم الهاتف مطلوب." : "Phone number is required.";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSave = async (e) => {
    if (e) {
      e.preventDefault();
    }

    if (!validateFields()) {
      showToastMessage(isRTL ? "الرجاء تصحيح الأخطاء في النموذج." : "Please correct the errors in the form.", "error");
      return;
    }

    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("email", email);
      formData.append("phone", phone);
      if (imageFile) {
        formData.append("image", imageFile);
      }

      const response = await authService.updateProfile(formData, token);

      if (response.data && response.data.success) {
        const updatedUser = response.data.data;
        
        // Immediately update AuthContext
        updateUser(updatedUser);
        
        setIsEditing(false);
        setImageFile(null);
        showToastMessage(isRTL ? "تم تحديث الملف الشخصي بنجاح!" : "Profile updated successfully!", "success");
      } else {
        showToastMessage(response.data?.message || (isRTL ? "حدث خطأ ما." : "Something went wrong."), "error");
      }
    } catch (error) {
      console.error("Profile update error:", error);

      if (error.response && error.response.status === 422) {
        const laravelErrors = error.response.data.errors || {};
        const mappedErrors = { name: "", email: "", phone: "" };

        if (laravelErrors.name) {
          mappedErrors.name = Array.isArray(laravelErrors.name) ? laravelErrors.name[0] : laravelErrors.name;
        }
        if (laravelErrors.email) {
          mappedErrors.email = Array.isArray(laravelErrors.email) ? laravelErrors.email[0] : laravelErrors.email;
        }
        if (laravelErrors.phone) {
          mappedErrors.phone = Array.isArray(laravelErrors.phone) ? laravelErrors.phone[0] : laravelErrors.phone;
        }

        setErrors(mappedErrors);
        showToastMessage(isRTL ? "الرجاء التحقق من البيانات المدخلة." : "Please verify the entered data.", "error");
      } else if (error.response && error.response.status === 401) {
        showToastMessage(isRTL ? "جلسة العمل منتهية. يرجى تسجيل الدخول مجدداً." : "Session expired. Please log in again.", "error");
      } else {
        const errorMsg = error.response?.data?.message || error.message;
        showToastMessage(errorMsg || (isRTL ? "فشل تحديث الملف الشخصي." : "Failed to update profile."), "error");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Get Initials for Avatar Placeholder
  const getInitials = (nameVal) => {
    if (!nameVal) return "U";
    return nameVal
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  return (
    <div className="profile-page-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <Navbar />

      <div className="profile-main-container">
        <form onSubmit={handleSave} className="profile-card">
          <div className="profile-header-banner"></div>
          
          <div className="profile-avatar-section">
            <div style={{ position: "relative" }}>
              {imagePreview ? (
                <img src={imagePreview} alt={user.name} className="profile-avatar-img" />
              ) : (
                <div className="profile-avatar-placeholder">
                  <span>{getInitials(name)}</span>
                </div>
              )}
              {isEditing && (
                <label 
                  htmlFor="profile-image-upload" 
                  style={{
                    position: "absolute",
                    bottom: 0,
                    right: isRTL ? "auto" : 0,
                    left: isRTL ? 0 : "auto",
                    backgroundColor: "var(--primary)",
                    color: "var(--text-white)",
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    boxShadow: "var(--shadow-sm)",
                    border: "2px solid var(--surface)"
                  }}
                  title={isRTL ? "تحميل صورة" : "Upload Image"}
                >
                  <FiCamera size={16} />
                  <input 
                    type="file" 
                    id="profile-image-upload" 
                    accept="image/*" 
                    onChange={handleImageChange}
                    style={{ display: "none" }} 
                  />
                </label>
              )}
            </div>
            <h1 className="profile-user-name">{user.name}</h1>
            <span className="profile-user-badge">{user.role || "user"}</span>
          </div>

          <div className="profile-info-grid">
            
            {/* Full Name */}
            <div className="profile-info-item">
              <div className="info-icon-wrapper">
                <FiUser size={18} />
              </div>
              <div className="info-text-wrapper" style={{ width: "100%" }}>
                <span className="info-label">{t("createAccount.fullName") || (isRTL ? "الاسم الكامل" : "Full Name")}</span>
                {isEditing ? (
                  <input
                    type="text"
                    className="profile-input"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors(prev => ({ ...prev, name: "" }));
                    }}
                    required
                  />
                ) : (
                  <span className="info-value">{user.name}</span>
                )}
                {errors.name && (
                  <span className="field-error-message" style={{ color: "var(--danger)", fontSize: "0.825rem", marginTop: "4px", display: "block", fontWeight: "500" }}>
                    {errors.name}
                  </span>
                )}
              </div>
            </div>

            {/* Email Address */}
            <div className="profile-info-item">
              <div className="info-icon-wrapper">
                <FiMail size={18} />
              </div>
              <div className="info-text-wrapper" style={{ width: "100%" }}>
                <span className="info-label">{t("createAccount.email") || (isRTL ? "البريد الإلكتروني" : "Email Address")}</span>
                {isEditing ? (
                  <input
                    type="email"
                    className="profile-input"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors(prev => ({ ...prev, email: "" }));
                    }}
                    required
                  />
                ) : (
                  <span className="info-value">{user.email}</span>
                )}
                {errors.email && (
                  <span className="field-error-message" style={{ color: "var(--danger)", fontSize: "0.825rem", marginTop: "4px", display: "block", fontWeight: "500" }}>
                    {errors.email}
                  </span>
                )}
              </div>
            </div>

            {/* Phone Number */}
            <div className="profile-info-item">
              <div className="info-icon-wrapper">
                <FiPhone size={18} />
              </div>
              <div className="info-text-wrapper" style={{ width: "100%" }}>
                <span className="info-label">{t("createAccount.phone") || (isRTL ? "رقم الهاتف" : "Phone Number")}</span>
                {isEditing ? (
                  <input
                    type="tel"
                    className="profile-input"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.phone) setErrors(prev => ({ ...prev, phone: "" }));
                    }}
                    required
                  />
                ) : (
                  <span className="info-value">{user.phone || (isRTL ? "غير متوفر" : "N/A")}</span>
                )}
                {errors.phone && (
                  <span className="field-error-message" style={{ color: "var(--danger)", fontSize: "0.825rem", marginTop: "4px", display: "block", fontWeight: "500" }}>
                    {errors.phone}
                  </span>
                )}
              </div>
            </div>

            {/* Role */}
            <div className="profile-info-item">
              <div className="info-icon-wrapper">
                <FiShield size={18} />
              </div>
              <div className="info-text-wrapper">
                <span className="info-label">{isRTL ? "الدور" : "Role"}</span>
                <span className="info-value capitalize">{user.role}</span>
              </div>
            </div>

            {/* Status */}
            <div className="profile-info-item">
              <div className="info-icon-wrapper">
                <FiToggleLeft size={18} />
              </div>
              <div className="info-text-wrapper">
                <span className="info-label">{isRTL ? "الحالة" : "Status"}</span>
                <span className={`status-badge-value ${user.status ? "active" : "inactive"}`}>
                  {user.status 
                    ? (isRTL ? "نشط" : "Active") 
                    : (isRTL ? "غير نشط" : "Inactive")}
                </span>
              </div>
            </div>

            {/* Created At */}
            <div className="profile-info-item">
              <div className="info-icon-wrapper">
                <FiCalendar size={18} />
              </div>
              <div className="info-text-wrapper">
                <span className="info-label">{isRTL ? "تاريخ الإنشاء" : "Created At"}</span>
                <span className="info-value">{user.created_at || (isRTL ? "غير متوفر" : "N/A")}</span>
              </div>
            </div>

          </div>

          {isEditing ? (
            <div className="profile-actions-section" style={{ display: "flex", gap: "1rem" }}>
              <button 
                type="submit"
                className="profile-save-btn" 
                onClick={handleSave} 
                disabled={isLoading}
                style={{
                  backgroundColor: "var(--primary)",
                  color: "var(--text-white)",
                  border: "none",
                  fontWeight: "700",
                  padding: "0.75rem 2rem",
                  borderRadius: "var(--radius-md)",
                  cursor: isLoading ? "not-allowed" : "pointer",
                  opacity: isLoading ? 0.7 : 1,
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}
              >
                {isLoading && <FiActivity size={18} className="animate-spin" />}
                <span>{isLoading ? (isRTL ? "جاري الحفظ..." : "Saving...") : (isRTL ? "حفظ التغييرات" : "Save Changes")}</span>
              </button>
              <button 
                type="button"
                className="profile-cancel-btn" 
                onClick={handleCancel} 
                disabled={isLoading}
                style={{
                  backgroundColor: "var(--surface)",
                  border: "1px solid var(--border)",
                  color: "var(--text-secondary)",
                  fontWeight: "700",
                  padding: "0.75rem 2rem",
                  borderRadius: "var(--radius-md)",
                  cursor: isLoading ? "not-allowed" : "pointer"
                }}
              >
                <span>{isRTL ? "إلغاء" : "Cancel"}</span>
              </button>
            </div>
          ) : (
            <div className="profile-actions-section" style={{ display: "flex", gap: "1rem" }}>
              <button type="button" className="profile-edit-btn" onClick={handleEditClick}>
                <span>{isRTL ? "تعديل الملف" : "Edit Profile"}</span>
              </button>
              <button 
                type="button"
                className="profile-logout-btn" 
                onClick={handleLogout}
                disabled={isLoggingOut}
                style={isLoggingOut ? { opacity: 0.6, cursor: "not-allowed" } : {}}
              >
                <FiLogOut size={18} />
                <span>{isLoggingOut ? (isRTL ? "جاري تسجيل الخروج..." : "Signing Out...") : (t("dashboard.logout") || (isRTL ? "تسجيل الخروج" : "Sign Out"))}</span>
              </button>
            </div>
          )}

        </form>

        {/* Danger Zone Section */}
        <div className="profile-danger-zone">
          <h2 className="danger-zone-title">{isRTL ? "منطقة الخطر" : "Danger Zone"}</h2>
          <div className="danger-zone-content">
            <p className="danger-zone-description">
              {isRTL 
                ? "بمجرد حذف حسابك، لا يمكن التراجع عن هذا الإجراء. يرجى توخي الحذر." 
                : "Once you delete your account, there is no going back. Please be certain."}
            </p>
            <button 
              type="button" 
              className="danger-zone-btn"
              onClick={() => setIsConfirmModalOpen(true)}
            >
              {isRTL ? "حذف الحساب" : "Delete Account"}
            </button>
          </div>
        </div>

        {/* My Orders Section */}
        <MyOrders />
      </div>

      {/* Confirmation Modal */}
      {isConfirmModalOpen && (
        <div className="modal-overlay" onClick={() => !isDeletingAccount && setIsConfirmModalOpen(false)}>
          <div className="modal-content danger-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{isRTL ? "حذف الحساب" : "Delete Account"}</h3>
            </div>
            <div className="modal-body">
              <p>
                {isRTL 
                  ? "هل أنت متأكد من أنك تريد حذف حسابك نهائياً؟ لا يمكن التراجع عن هذا الإجراء."
                  : "Are you sure you want to permanently delete your account? This action cannot be undone."}
              </p>
            </div>
            <div className="modal-footer">
              <button 
                type="button"
                className="modal-cancel-btn" 
                onClick={() => setIsConfirmModalOpen(false)}
                disabled={isDeletingAccount}
              >
                {isRTL ? "إلغاء" : "Cancel"}
              </button>
              <button 
                type="button"
                className="modal-delete-btn" 
                onClick={handleDeleteAccount}
                disabled={isDeletingAccount}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}
              >
                {isDeletingAccount && <FiActivity size={16} className="animate-spin" />}
                <span>{isDeletingAccount ? (isRTL ? "جاري الحذف..." : "Deleting...") : (isRTL ? "حذف الحساب" : "Delete Account")}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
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

      <style>{`
        @keyframes button-spin {
          to { transform: rotate(360deg); }
        }
        .animate-spin {
          animation: button-spin 1s linear infinite;
        }
      `}</style>

      <Footer />
    </div>
  );
}
