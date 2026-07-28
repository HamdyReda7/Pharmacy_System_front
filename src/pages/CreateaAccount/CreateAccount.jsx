import { useState } from "react";
import useTranslation from "../../hooks/useTranslation";
import { Link, useNavigate } from "react-router-dom";
import { saveSession } from "../../utils/authSession";
import { 
  FiUser, 
  FiMail, 
  FiPhone, 
  FiLock, 
  FiEye, 
  FiEyeOff, 
  FiArrowLeft, 
  FiUserPlus, 
  FiActivity,
  FiAlertCircle,
  FiCheckCircle
} from "react-icons/fi";
import { authService } from "../../services/authService";
import "../Shop/Shop.css";
import "./CreateAccount.css";

export default function CreateAccount() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const isRTL = language === "ar";

  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [errors, setErrors] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    acceptTerms: ""
  });

  const showToastMessage = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const handleNameChange = (val) => {
    setFullName(val);
    if (errors.name) setErrors(prev => ({ ...prev, name: "" }));
  };

  const handleEmailChange = (val) => {
    setEmail(val);
    if (errors.email) setErrors(prev => ({ ...prev, email: "" }));
  };

  const handlePhoneChange = (val) => {
    setPhone(val);
    if (errors.phone) setErrors(prev => ({ ...prev, phone: "" }));
  };

  const handlePasswordChange = (val) => {
    setPassword(val);
    if (errors.password) setErrors(prev => ({ ...prev, password: "" }));
  };

  const handleConfirmPasswordChange = (val) => {
    setConfirmPassword(val);
    if (errors.confirmPassword) setErrors(prev => ({ ...prev, confirmPassword: "" }));
  };

  const handleAcceptTermsChange = (val) => {
    setAcceptTerms(val);
    if (errors.acceptTerms) setErrors(prev => ({ ...prev, acceptTerms: "" }));
  };

  const validateForm = () => {
    let isValid = true;
    const newErrors = {
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      acceptTerms: ""
    };

    if (!fullName.trim()) {
      newErrors.name = language === "ar" ? "الرجاء إدخال الاسم الكامل." : "Full Name is required.";
      isValid = false;
    }

    if (!email.trim()) {
      newErrors.email = language === "ar" ? "الرجاء إدخال البريد الإلكتروني." : "Email is required.";
      isValid = false;
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        newErrors.email = language === "ar" ? "الرجاء إدخال بريد إلكتروني صالح." : "Please enter a valid email address.";
        isValid = false;
      }
    }

    if (!phone.trim()) {
      newErrors.phone = language === "ar" ? "الرجاء إدخال رقم الهاتف." : "Phone number is required.";
      isValid = false;
    }

    if (!password) {
      newErrors.password = language === "ar" ? "الرجاء إدخال كلمة المرور." : "Password is required.";
      isValid = false;
    } else if (password.length < 6) {
      newErrors.password = language === "ar" ? "يجب أن تكون كلمة المرور 6 أحرف على الأقل." : "Password must be at least 6 characters.";
      isValid = false;
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = language === "ar" ? "الرجاء تأكيد كلمة المرور." : "Confirm password is required.";
      isValid = false;
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = language === "ar" ? "كلمة المرور وتأكيد كلمة المرور غير متطابقين." : "Passwords do not match.";
      isValid = false;
    }

    if (!acceptTerms) {
      newErrors.acceptTerms = language === "ar" ? "يجب قبول الشروط والأحكام للاستمرار." : "You must accept the terms & conditions.";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setErrors({
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      acceptTerms: ""
    });

    if (!validateForm()) {
      showToastMessage(
        language === "ar" 
          ? "الرجاء تصحيح الأخطاء في النموذج." 
          : "Please correct the errors in the form.", 
        "error"
      );
      return;
    }

    setIsLoading(true);

    try {
      const responseData = await authService.register({
        name: fullName,
        email,
        phone,
        password,
        password_confirmation: confirmPassword
      });

      if (responseData.success) {
        saveSession(responseData.data, responseData.token);

        showToastMessage(
          language === "ar" 
            ? "تم تسجيل الحساب بنجاح! جاري تحويلك..." 
            : "Account created successfully! Redirecting...", 
          "success"
        );

        setTimeout(() => {
          navigate("/login");
        }, 2000);
      } else {
        showToastMessage(responseData.message || (language === "ar" ? "حدث خطأ ما." : "Something went wrong."), "error");
      }
    } catch (error) {
      console.error("Registration error:", error);

      if (error.response && error.response.status === 422) {
        const laravelErrors = error.response.data.errors || {};
        const mappedErrors = {
          name: "",
          email: "",
          phone: "",
          password: "",
          confirmPassword: "",
          acceptTerms: ""
        };

        if (laravelErrors.name) {
          mappedErrors.name = Array.isArray(laravelErrors.name) ? laravelErrors.name[0] : laravelErrors.name;
        }
        if (laravelErrors.email) {
          mappedErrors.email = Array.isArray(laravelErrors.email) ? laravelErrors.email[0] : laravelErrors.email;
        }
        if (laravelErrors.phone) {
          mappedErrors.phone = Array.isArray(laravelErrors.phone) ? laravelErrors.phone[0] : laravelErrors.phone;
        }
        if (laravelErrors.password) {
          mappedErrors.password = Array.isArray(laravelErrors.password) ? laravelErrors.password[0] : laravelErrors.password;
        }

        setErrors(mappedErrors);
        showToastMessage(
          language === "ar" 
            ? "الرجاء التحقق من البيانات المدخلة." 
            : "Please verify the entered data.", 
          "error"
        );
      } else if (error.request) {
        showToastMessage(
          language === "ar" 
            ? "خطأ في الاتصال بالشبكة. يرجى التحقق من اتصالك بالإنترنت." 
            : "Network connection error. Please check your internet connection.", 
          "error"
        );
      } else {
        const errorMsg = error.response?.data?.message || error.message;
        showToastMessage(
          errorMsg || (language === "ar" ? "حدث خطأ غير متوقع. يرجى المحاولة لاحقاً." : "An unexpected error occurred. Please try again later."),
          "error"
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="register-page-container" dir={isRTL ? "rtl" : "ltr"}>
      
      {/* Left Side: Visual Section */}
      <div className="register-visual-side">
        <div className="visual-content">
          <div className="visual-status-card">
            <div className="visual-icon-wrapper">
              <FiActivity size={24} />
            </div>
            <div className="visual-status-info">
              <span className="visual-status-title">{t("createAccount.visualBadgeTitle")}</span>
              <span className="visual-status-desc">{t("createAccount.visualBadgeDesc")}</span>
            </div>
          </div>
          
          <h2 className="visual-heading">
            {t("createAccount.visualTitleLine1")} <br />
            <span className="accent-text">{t("createAccount.visualTitleLine2")}</span>
          </h2>
          
          <p className="visual-desc">
            {t("createAccount.visualDesc")}
          </p>
        </div>
      </div>

      {/* Right Side: Form Section */}
      <div className="register-form-side">
        <div className="register-form-wrapper">
          
          {/* Back to Home Link */}
          <Link to="/" className="register-back-btn" aria-label={t("createAccount.backHome")}>
            <FiArrowLeft className="back-arrow-icon" size={16} />
            <span>{t("createAccount.backHome")}</span>
          </Link>

          {/* Register Card Panel */}
          <div className="register-card">
            
            {/* Premium Badge */}
            <div className="register-badge" role="status">
              <span>{t("createAccount.badge")}</span>
            </div>

            {/* Header Title */}
            <h1 className="register-title">{t("createAccount.title")}</h1>
            <p className="register-subtitle">{t("createAccount.subtitle")}</p>

            {/* Form submit handler */}
            <form className="register-form" onSubmit={handleSubmit}>
              
              {/* Full Name Field Group */}
              <div className="input-group">
                <label htmlFor="register-name-input" className="input-label">
                  {t("createAccount.fullName")}
                </label>
                <div className="input-box-wrapper">
                  <FiUser className="input-prefix-icon" size={18} />
                  <input 
                    id="register-name-input"
                    type="text" 
                    className="register-input" 
                    value={fullName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder={t("createAccount.namePlaceholder")}
                    required
                    aria-required="true"
                  />
                </div>
                {errors.name && (
                  <span className="field-error-message" style={{ color: "var(--danger)", fontSize: "0.825rem", marginTop: "4px", display: "block", fontWeight: "500" }}>
                    {errors.name}
                  </span>
                )}
              </div>

              {/* Email Field Group */}
              <div className="input-group">
                <label htmlFor="register-email-input" className="input-label">
                  {t("createAccount.email")}
                </label>
                <div className="input-box-wrapper">
                  <FiMail className="input-prefix-icon" size={18} />
                  <input 
                    id="register-email-input"
                    type="email" 
                    className="register-input" 
                    value={email}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    placeholder={t("createAccount.emailPlaceholder")}
                    required
                    aria-required="true"
                  />
                </div>
                {errors.email && (
                  <span className="field-error-message" style={{ color: "var(--danger)", fontSize: "0.825rem", marginTop: "4px", display: "block", fontWeight: "500" }}>
                    {errors.email}
                  </span>
                )}
              </div>

              {/* Phone Number Field Group */}
              <div className="input-group">
                <label htmlFor="register-phone-input" className="input-label">
                  {t("createAccount.phone")}
                </label>
                <div className="input-box-wrapper">
                  <FiPhone className="input-prefix-icon" size={18} />
                  <input 
                    id="register-phone-input"
                    type="tel" 
                    className="register-input" 
                    value={phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder={t("createAccount.phonePlaceholder")}
                    required
                    aria-required="true"
                  />
                </div>
                {errors.phone && (
                  <span className="field-error-message" style={{ color: "var(--danger)", fontSize: "0.825rem", marginTop: "4px", display: "block", fontWeight: "500" }}>
                    {errors.phone}
                  </span>
                )}
              </div>

              {/* Password Field Group */}
              <div className="input-group">
                <label htmlFor="register-password-input" className="input-label">
                  {t("createAccount.password")}
                </label>
                <div className="input-box-wrapper">
                  <FiLock className="input-prefix-icon" size={18} />
                  <input 
                    id="register-password-input"
                    type={showPassword ? "text" : "password"} 
                    className="register-input password-input-field" 
                    value={password}
                    onChange={(e) => handlePasswordChange(e.target.value)}
                    placeholder={t("createAccount.passwordPlaceholder")}
                    required
                    aria-required="true"
                  />
                  <button 
                    type="button" 
                    className="password-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? t("createAccount.hidePassword") : t("createAccount.showPassword")}
                  >
                    {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                  </button>
                </div>
                {errors.password && (
                  <span className="field-error-message" style={{ color: "var(--danger)", fontSize: "0.825rem", marginTop: "4px", display: "block", fontWeight: "500" }}>
                    {errors.password}
                  </span>
                )}
              </div>

              {/* Confirm Password Field Group */}
              <div className="input-group">
                <label htmlFor="register-confirm-input" className="input-label">
                  {t("createAccount.confirmPassword")}
                </label>
                <div className="input-box-wrapper">
                  <FiLock className="input-prefix-icon" size={18} />
                  <input 
                    id="register-confirm-input"
                    type={showConfirmPassword ? "text" : "password"} 
                    className="register-input password-input-field" 
                    value={confirmPassword}
                    onChange={(e) => handleConfirmPasswordChange(e.target.value)}
                    placeholder={t("createAccount.passwordPlaceholder")}
                    required
                    aria-required="true"
                  />
                  <button 
                    type="button" 
                    className="password-toggle-btn"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? t("createAccount.hideConfirmPassword") : t("createAccount.showConfirmPassword")}
                  >
                    {showConfirmPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <span className="field-error-message" style={{ color: "var(--danger)", fontSize: "0.825rem", marginTop: "4px", display: "block", fontWeight: "500" }}>
                    {errors.confirmPassword}
                  </span>
                )}
              </div>

              {/* Accept Terms Checkbox */}
              <div className="form-options-row">
                <label className="remember-checkbox-label">
                  <input 
                    type="checkbox" 
                    className="remember-checkbox"
                    checked={acceptTerms}
                    onChange={(e) => handleAcceptTermsChange(e.target.checked)}
                    required
                  />
                  <span className="checkbox-text">
                    {t("createAccount.acceptTerms")}{" "}
                    <Link to="/terms" className="terms-link-span">
                      {t("createAccount.terms")}
                    </Link>
                  </span>
                </label>
              </div>
              {errors.acceptTerms && (
                <span className="field-error-message" style={{ color: "var(--danger)", fontSize: "0.825rem", marginTop: "-8px", marginBottom: "4px", display: "block", fontWeight: "500" }}>
                  {errors.acceptTerms}
                </span>
              )}

              {/* Primary register submit button */}
              <button 
                type="submit" 
                className="register-submit-btn" 
                aria-label={t("createAccount.submitAria")}
                disabled={isLoading}
                style={isLoading ? { opacity: 0.7, cursor: "not-allowed" } : {}}
              >
                {isLoading ? (
                  <>
                    <FiActivity size={18} className="register-btn-icon animate-spin" />
                    <span>{language === "ar" ? "جاري إنشاء الحساب..." : "Creating Account..."}</span>
                  </>
                ) : (
                  <>
                    <FiUserPlus size={18} className="register-btn-icon" />
                    <span>{t("createAccount.createButton")}</span>
                  </>
                )}
              </button>

            </form>

            {/* Divider line */}
            <div className="register-divider"></div>

            {/* Already have an account link */}
            <p className="no-account-text">
              {t("createAccount.haveAccount")}{" "}
              <Link to="/login" className="register-link">
                {t("createAccount.login")}
              </Link>
            </p>

          </div>
        </div>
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

    </div>
  );
}
