import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import useTranslation from "../../hooks/useTranslation";
import { getRoleRedirectPath, normalizeRole } from "../../utils/roleRedirect";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import { FiUser, FiMail, FiPhone, FiCalendar, FiShield, FiToggleLeft, FiLogOut, FiCamera, FiCheckCircle, FiAlertCircle, FiActivity, FiGrid, FiLock, FiEye, FiEyeOff, FiChevronDown } from "react-icons/fi";
import { authService } from "../../services/authService";
import { resolveLocalizedMessage } from "../../services/categoryService";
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
  const toastTimerRef = useRef(null);

  // Change Password State (hidden by default; shown only via toggle inside Edit Profile mode)
  const [isPasswordSectionOpen, setIsPasswordSectionOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({
    current_password: "",
    password: "",
    password_confirmation: "",
  });
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const passwordSubmittingRef = useRef(false);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToastMessage = useCallback((message, type = "success") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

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

  const resetPasswordState = () => {
    setIsPasswordSectionOpen(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setPasswordErrors({
      current_password: "",
      password: "",
      password_confirmation: "",
    });
  };

  const handleCancel = () => {
    setIsEditing(false);
    setName(user.name || "");
    setEmail(user.email || "");
    setPhone(user.phone || "");
    setImageFile(null);
    setImagePreview(user.image || null);
    setErrors({ name: "", email: "", phone: "" });
    resetPasswordState();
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
        resetPasswordState();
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

  const DASHBOARD_ROLES = new Set(["admin", "pharmacist", "cashier"]);
  const normalizedRole = normalizeRole(user.role);
  const canAccessDashboard = DASHBOARD_ROLES.has(normalizedRole);
  const dashboardPath = canAccessDashboard ? getRoleRedirectPath(normalizedRole) : null;

  const getProfileRoleLabel = (roleValue) => {
    const key = normalizeRole(roleValue);
    if (key === "user" || key === "admin" || key === "pharmacist" || key === "cashier") {
      return t(`profilePage.roles.${key}`);
    }
    return roleValue ? String(roleValue).replace(/_/g, " ") : "—";
  };

  const getUserStatusMeta = (statusValue) => {
    if (statusValue === true || statusValue === 1) {
      return { className: "active", label: t("profilePage.statusActive") };
    }
    if (statusValue === false || statusValue === 0) {
      return { className: "inactive", label: t("profilePage.statusInactive") };
    }
    const normalized = String(statusValue ?? "").trim().toLowerCase();
    if (normalized === "active" || normalized === "1" || normalized === "true") {
      return { className: "active", label: t("profilePage.statusActive") };
    }
    if (normalized === "inactive" || normalized === "0" || normalized === "false") {
      return { className: "inactive", label: t("profilePage.statusInactive") };
    }
    return { className: "unknown", label: t("profilePage.statusUnknown") };
  };

  const roleDisplayLabel = getProfileRoleLabel(user.role);
  const statusMeta = getUserStatusMeta(user.status);

  const handlePasswordSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!token || passwordSubmittingRef.current || isUpdatingPassword) return;
    if (!isPasswordSectionOpen) return;

    // Do not send request if user opened the panel and left all fields empty
    if (!currentPassword && !newPassword && !confirmPassword) {
      return;
    }

    const nextErrors = {
      current_password: "",
      password: "",
      password_confirmation: "",
    };
    let valid = true;

    if (!currentPassword) {
      nextErrors.current_password = isRTL
        ? "كلمة المرور الحالية مطلوبة."
        : "Current password is required.";
      valid = false;
    }

    if (!newPassword) {
      nextErrors.password = isRTL
        ? "كلمة المرور الجديدة مطلوبة."
        : "New password is required.";
      valid = false;
    } else if (newPassword.length < 8) {
      nextErrors.password = isRTL
        ? "يجب أن تكون كلمة المرور الجديدة 8 أحرف على الأقل."
        : "New password must be at least 8 characters.";
      valid = false;
    }

    if (!confirmPassword) {
      nextErrors.password_confirmation = isRTL
        ? "تأكيد كلمة المرور الجديدة مطلوب."
        : "Please confirm your new password.";
      valid = false;
    } else if (newPassword !== confirmPassword) {
      nextErrors.password_confirmation = t("adminProfilePage.passwordMismatch");
      valid = false;
    }

    setPasswordErrors(nextErrors);
    if (!valid) {
      showToastMessage(
        isRTL
          ? "يرجى تصحيح أخطاء حقول كلمة المرور."
          : "Please fix the password field errors.",
        "error"
      );
      return;
    }

    passwordSubmittingRef.current = true;
    setIsUpdatingPassword(true);

    try {
      const resData = await authService.changePassword(
        {
          current_password: currentPassword,
          password: newPassword,
          password_confirmation: confirmPassword,
        },
        token,
        language
      );

      if (resData && resData.success === true) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setShowCurrentPassword(false);
        setShowNewPassword(false);
        setShowConfirmPassword(false);
        setPasswordErrors({
          current_password: "",
          password: "",
          password_confirmation: "",
        });
        showToastMessage(
          resolveLocalizedMessage(
            resData.message,
            t("adminProfilePage.passwordSuccess"),
            language
          ),
          "success"
        );
      } else {
        throw new Error(
          resolveLocalizedMessage(
            resData?.message,
            t("adminProfilePage.passwordError"),
            language
          )
        );
      }
    } catch (err) {
      console.error("Error changing password:", err);
      const apiErrors = err?.response?.data?.errors;
      if (apiErrors && typeof apiErrors === "object") {
        const mapped = {
          current_password: "",
          password: "",
          password_confirmation: "",
        };
        Object.keys(mapped).forEach((key) => {
          if (apiErrors[key]) {
            mapped[key] = Array.isArray(apiErrors[key])
              ? apiErrors[key][0]
              : String(apiErrors[key]);
          }
        });
        setPasswordErrors(mapped);
      }
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        t("adminProfilePage.passwordError");
      showToastMessage(
        resolveLocalizedMessage(
          msg,
          t("adminProfilePage.passwordError"),
          language
        ),
        "error"
      );
    } finally {
      passwordSubmittingRef.current = false;
      setIsUpdatingPassword(false);
    }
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
            <span className="profile-user-badge">{roleDisplayLabel}</span>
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
                <span className="info-label">{t("profilePage.roleLabel")}</span>
                <span className="info-value">{roleDisplayLabel}</span>
              </div>
            </div>

            {/* Status */}
            <div className="profile-info-item">
              <div className="info-icon-wrapper">
                <FiToggleLeft size={18} />
              </div>
              <div className="info-text-wrapper">
                <span className="info-label">{t("profilePage.statusLabel")}</span>
                <span className={`status-badge-value ${statusMeta.className}`}>
                  <span className="status-badge-dot" aria-hidden="true" />
                  <span>{statusMeta.label}</span>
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

          {isEditing && (
            <div className="profile-password-section">
              <button
                type="button"
                className={`profile-password-toggle-bar ${
                  isPasswordSectionOpen ? "is-open" : ""
                }`}
                aria-expanded={isPasswordSectionOpen}
                aria-controls="profile-password-panel"
                onClick={() => {
                  setIsPasswordSectionOpen((prev) => {
                    const next = !prev;
                    if (!next) {
                      resetPasswordState();
                    }
                    return next;
                  });
                }}
              >
                <span className="profile-password-toggle-main">
                  <span className="profile-password-toggle-icon" aria-hidden="true">
                    <FiLock size={18} />
                  </span>
                  <span className="profile-password-toggle-text">
                    <span className="profile-password-toggle-title">
                      {t("adminProfilePage.updatePasswordBtn")}
                    </span>
                    <span className="profile-password-toggle-hint">
                      {isRTL
                        ? "اضغط هنا إذا كنت ترغب في تغيير كلمة المرور الخاصة بحسابك"
                        : "Click here if you want to change your account password"}
                    </span>
                  </span>
                </span>
                <FiChevronDown
                  size={18}
                  className={`profile-password-chevron ${
                    isPasswordSectionOpen ? "is-open" : ""
                  }`}
                />
              </button>

              <div
                id="profile-password-panel"
                className={`profile-password-collapse ${
                  isPasswordSectionOpen ? "is-open" : ""
                }`}
                aria-hidden={!isPasswordSectionOpen}
              >
                <div className="profile-password-collapse-inner">
                  <div className="profile-password-panel-body">
                    <div className="profile-password-grid">
                      {/* Current Password */}
                      <div className="profile-password-field profile-password-field-full">
                        <label
                          htmlFor="profile-current-password"
                          className="info-label"
                        >
                          {t("adminProfilePage.currentPassword")}
                        </label>
                        <div className="password-input-wrap">
                          <input
                            id="profile-current-password"
                            name="current_password_manual"
                            type={showCurrentPassword ? "text" : "password"}
                            className={`profile-input password-field-input ${
                              passwordErrors.current_password ? "has-error" : ""
                            }`}
                            dir="ltr"
                            value={currentPassword}
                            placeholder={
                              isRTL
                                ? "أدخل كلمة المرور الحالية"
                                : "Enter current password"
                            }
                            tabIndex={isPasswordSectionOpen ? 0 : -1}
                            onChange={(e) => {
                              setCurrentPassword(e.target.value);
                              if (passwordErrors.current_password) {
                                setPasswordErrors((prev) => ({
                                  ...prev,
                                  current_password: "",
                                }));
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handlePasswordSubmit();
                              }
                            }}
                            autoComplete="off"
                            data-lpignore="true"
                            data-1p-ignore="true"
                            disabled={isUpdatingPassword}
                          />
                          <button
                            type="button"
                            className="profile-password-toggle"
                            tabIndex={isPasswordSectionOpen ? 0 : -1}
                            onClick={() => setShowCurrentPassword((prev) => !prev)}
                            aria-label={
                              showCurrentPassword
                                ? isRTL
                                  ? "إخفاء كلمة المرور الحالية"
                                  : "Hide current password"
                                : isRTL
                                ? "إظهار كلمة المرور الحالية"
                                : "Show current password"
                            }
                          >
                            {showCurrentPassword ? (
                              <FiEyeOff size={18} />
                            ) : (
                              <FiEye size={18} />
                            )}
                          </button>
                        </div>
                        {passwordErrors.current_password && (
                          <span className="profile-field-error">
                            {passwordErrors.current_password}
                          </span>
                        )}
                      </div>

                      {/* New Password */}
                      <div className="profile-password-field">
                        <label htmlFor="profile-new-password" className="info-label">
                          {t("adminProfilePage.newPassword")}
                        </label>
                        <div className="password-input-wrap">
                          <input
                            id="profile-new-password"
                            type={showNewPassword ? "text" : "password"}
                            className={`profile-input password-field-input ${
                              passwordErrors.password ? "has-error" : ""
                            }`}
                            dir="ltr"
                            value={newPassword}
                            tabIndex={isPasswordSectionOpen ? 0 : -1}
                            onChange={(e) => {
                              setNewPassword(e.target.value);
                              if (passwordErrors.password) {
                                setPasswordErrors((prev) => ({
                                  ...prev,
                                  password: "",
                                }));
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handlePasswordSubmit();
                              }
                            }}
                            autoComplete="new-password"
                            disabled={isUpdatingPassword}
                          />
                          <button
                            type="button"
                            className="profile-password-toggle"
                            tabIndex={isPasswordSectionOpen ? 0 : -1}
                            onClick={() => setShowNewPassword((prev) => !prev)}
                            aria-label={
                              showNewPassword
                                ? isRTL
                                  ? "إخفاء كلمة المرور الجديدة"
                                  : "Hide new password"
                                : isRTL
                                ? "إظهار كلمة المرور الجديدة"
                                : "Show new password"
                            }
                          >
                            {showNewPassword ? (
                              <FiEyeOff size={18} />
                            ) : (
                              <FiEye size={18} />
                            )}
                          </button>
                        </div>
                        {passwordErrors.password && (
                          <span className="profile-field-error">
                            {passwordErrors.password}
                          </span>
                        )}
                      </div>

                      {/* Confirm Password */}
                      <div className="profile-password-field">
                        <label
                          htmlFor="profile-confirm-password"
                          className="info-label"
                        >
                          {t("adminProfilePage.confirmPassword")}
                        </label>
                        <div className="password-input-wrap">
                          <input
                            id="profile-confirm-password"
                            type={showConfirmPassword ? "text" : "password"}
                            className={`profile-input password-field-input ${
                              passwordErrors.password_confirmation ? "has-error" : ""
                            }`}
                            dir="ltr"
                            value={confirmPassword}
                            tabIndex={isPasswordSectionOpen ? 0 : -1}
                            onChange={(e) => {
                              setConfirmPassword(e.target.value);
                              if (passwordErrors.password_confirmation) {
                                setPasswordErrors((prev) => ({
                                  ...prev,
                                  password_confirmation: "",
                                }));
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handlePasswordSubmit();
                              }
                            }}
                            autoComplete="new-password"
                            disabled={isUpdatingPassword}
                          />
                          <button
                            type="button"
                            className="profile-password-toggle"
                            tabIndex={isPasswordSectionOpen ? 0 : -1}
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            aria-label={
                              showConfirmPassword
                                ? isRTL
                                  ? "إخفاء تأكيد كلمة المرور"
                                  : "Hide confirm password"
                                : isRTL
                                ? "إظهار تأكيد كلمة المرور"
                                : "Show confirm password"
                            }
                          >
                            {showConfirmPassword ? (
                              <FiEyeOff size={18} />
                            ) : (
                              <FiEye size={18} />
                            )}
                          </button>
                        </div>
                        {passwordErrors.password_confirmation && (
                          <span className="profile-field-error">
                            {passwordErrors.password_confirmation}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="profile-password-actions">
                      <button
                        type="button"
                        className="profile-dashboard-btn profile-password-submit-btn"
                        tabIndex={isPasswordSectionOpen ? 0 : -1}
                        onClick={handlePasswordSubmit}
                        disabled={isUpdatingPassword}
                      >
                        {isUpdatingPassword ? (
                          <FiActivity size={18} className="animate-spin" />
                        ) : (
                          <FiLock size={17} />
                        )}
                        <span>
                          {isUpdatingPassword
                            ? t("adminProfilePage.updatingPassword")
                            : t("adminProfilePage.updatePasswordBtn")}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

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
            <div className="profile-actions-section" style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
              {canAccessDashboard && dashboardPath && (
                <Link to={dashboardPath} className="profile-dashboard-btn">
                  <FiGrid size={18} />
                  <span>{t("profilePage.goToDashboard")}</span>
                </Link>
              )}
              <button type="button" className="profile-edit-btn" onClick={handleEditClick}>
                <span>{t("adminProfilePage.editProfileTitle")}</span>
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

        {/* My Orders Section */}
        <MyOrders showToast={showToastMessage} />
      </div>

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
