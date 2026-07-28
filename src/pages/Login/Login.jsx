import { useState, useEffect } from "react";
import useTranslation from "../../hooks/useTranslation";
import { Link, useNavigate } from "react-router-dom";
import { 
  FiMail, 
  FiLock, 
  FiEye, 
  FiEyeOff, 
  FiArrowLeft, 
  FiLogIn, 
  FiActivity,
  FiAlertCircle,
  FiCheckCircle
} from "react-icons/fi";
import { authService } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
import { getRoleRedirectPath } from "../../utils/roleRedirect";
import "../Shop/Shop.css";
import "./Login.css";

export default function Login() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const { login, isAuthenticated, user } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const isRTL = language === "ar";

  useEffect(() => {
    if (isAuthenticated && user) {
      const redirectPath = getRoleRedirectPath(user.role);
      navigate(redirectPath, { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [errors, setErrors] = useState({
    email: "",
    password: ""
  });

  const showToastMessage = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const handleEmailChange = (val) => {
    setEmail(val);
    if (errors.email) setErrors(prev => ({ ...prev, email: "" }));
  };

  const handlePasswordChange = (val) => {
    setPassword(val);
    if (errors.password) setErrors(prev => ({ ...prev, password: "" }));
  };

  const validateForm = () => {
    let isValid = true;
    const newErrors = {
      email: "",
      password: ""
    };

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

    if (!password) {
      newErrors.password = language === "ar" ? "الرجاء إدخال كلمة المرور." : "Password is required.";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({ email: "", password: "" });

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
      const responseData = await authService.login({ email, password });

      if (responseData.success) {
        // Save to AuthContext which handles state & localStorage sync
        login(responseData.data, responseData.token);

        showToastMessage(
          language === "ar" ? "تم تسجيل الدخول بنجاح!" : "Login successful!",
          "success"
        );

        // Determine redirection route based on user role and navigate immediately
        const userRole = responseData.data?.role;
        const redirectPath = getRoleRedirectPath(userRole);
        navigate(redirectPath);
      } else {
        showToastMessage(responseData.message || (language === "ar" ? "فشل تسجيل الدخول." : "Login failed."), "error");
      }
    } catch (error) {
      console.error("Login error:", error);

      if (error.response && error.response.status === 422) {
        const laravelErrors = error.response.data.errors || {};
        const mappedErrors = { email: "", password: "" };

        if (laravelErrors.email) {
          mappedErrors.email = Array.isArray(laravelErrors.email) ? laravelErrors.email[0] : laravelErrors.email;
        }
        if (laravelErrors.password) {
          mappedErrors.password = Array.isArray(laravelErrors.password) ? laravelErrors.password[0] : laravelErrors.password;
        }

        setErrors(mappedErrors);
        showToastMessage(
          language === "ar" ? "البيانات المدخلة غير صحيحة." : "Invalid credentials.",
          "error"
        );
      } else if (error.response && error.response.status === 401) {
        showToastMessage(
          error.response.data.message || (language === "ar" ? "البريد الإلكتروني أو كلمة المرور غير صحيحة." : "Unauthorized. Incorrect email or password."),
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
    <div className="login-page-container" dir={isRTL ? "rtl" : "ltr"}>
      
      {/* Left Side: Form Section */}
      <div className="login-form-side">
        <div className="login-form-wrapper">
          
          {/* Back to Home Link */}
          <Link to="/" className="login-back-btn" aria-label={t("login.backHome")}>
            <FiArrowLeft className="back-arrow-icon" size={16} />
            <span>{t("login.backHome")}</span>
          </Link>

          {/* Login Card Panel */}
          <div className="login-card">
            
            {/* Premium Badge */}
            <div className="login-badge" role="status">
              <span>{t("login.badge")}</span>
            </div>

            {/* Header Title */}
            <h1 className="login-title">{t("login.title")}</h1>
            <p className="login-subtitle">{t("login.subtitle")}</p>

            {/* Form submit handler */}
            <form className="login-form" onSubmit={handleSubmit}>
              
              {/* Email Field Group */}
              <div className="input-group">
                <label htmlFor="login-email-input" className="input-label">
                  {t("login.email")}
                </label>
                <div className="input-box-wrapper">
                  <FiMail className="input-prefix-icon" size={18} />
                  <input 
                    id="login-email-input"
                    type="email" 
                    className="login-input" 
                    value={email}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    placeholder={t("login.emailPlaceholder")}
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

              {/* Password Field Group */}
              <div className="input-group">
                <label htmlFor="login-password-input" className="input-label">
                  {t("login.password")}
                </label>
                <div className="input-box-wrapper">
                  <FiLock className="input-prefix-icon" size={18} />
                  <input 
                    id="login-password-input"
                    type={showPassword ? "text" : "password"} 
                    className="login-input password-input-field" 
                    value={password}
                    onChange={(e) => handlePasswordChange(e.target.value)}
                    placeholder={t("login.passwordPlaceholder")}
                    required
                    aria-required="true"
                  />
                  <button 
                    type="button" 
                    className="password-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? t("login.hidePassword") : t("login.showPassword")}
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

              {/* Extra row: Remember me & Forgot Password */}
              <div className="form-options-row">
                <label className="remember-checkbox-label">
                  <input 
                    type="checkbox" 
                    className="remember-checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span className="checkbox-text">{t("login.remember")}</span>
                </label>

                <Link to="/forgot-password" className="forgot-password-link">
                  {t("login.forgotPassword")}
                </Link>
              </div>

              {/* Primary login button */}
              <button 
                type="submit" 
                className="login-submit-btn" 
                aria-label={t("login.submitAria")}
                disabled={isLoading}
                style={isLoading ? { opacity: 0.7, cursor: "not-allowed" } : {}}
              >
                {isLoading ? (
                  <>
                    <FiActivity size={18} className="login-btn-icon animate-spin" />
                    <span>{language === "ar" ? "جاري تسجيل الدخول..." : "Signing In..."}</span>
                  </>
                ) : (
                  <>
                    <FiLogIn size={18} className="login-btn-icon" />
                    <span>{t("login.loginButton")}</span>
                  </>
                )}
              </button>

            </form>

            {/* Divider line */}
            <div className="login-divider"></div>

            {/* Create Account link */}
            <p className="no-account-text">
              {t("login.noAccount")}{" "}
              <Link to="/CreateAccount" className="register-link">
                {t("login.createAccount")}
              </Link>
            </p>

          </div>
        </div>
      </div>

      {/* Right Side: Visual Section */}
      <div className="login-visual-side">
        <div className="visual-content">
          <div className="visual-status-card">
            <div className="visual-icon-wrapper">
              <FiActivity size={24} />
            </div>
            <div className="visual-status-info">
              <span className="visual-status-title">{t("login.visualBadgeTitle")}</span>
              <span className="visual-status-desc">{t("login.visualBadgeDesc")}</span>
            </div>
          </div>
          
          <h2 className="visual-heading">
            {t("login.visualTitleLine1")} <br />
            <span className="accent-text">{t("login.visualTitleLine2")}</span>
          </h2>
          
          <p className="visual-desc">
            {t("login.visualDesc")}
          </p>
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
