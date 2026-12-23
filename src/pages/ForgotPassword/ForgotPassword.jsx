import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FiActivity,
  FiAlertCircle,
  FiCheckCircle,
  FiMail,
  FiSend,
} from "react-icons/fi";
import useTranslation from "../../hooks/useTranslation";
import { authService } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
import { getRoleRedirectPath } from "../../utils/roleRedirect";
import { clearResetToken } from "../../utils/authSession";
import AuthBrand from "../../components/AuthBrand/AuthBrand";
import "../Shop/Shop.css";
import "../Login/Login.css";

export default function ForgotPassword() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const isRTL = language === "ar";

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState(() =>
    location.state?.toastError
      ? { message: location.state.toastError, type: "error" }
      : null
  );
  const toastTimerRef = useRef(null);
  const redirectTimerRef = useRef(null);

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getRoleRedirectPath(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    if (location.state?.toastError) {
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 5000);
    }
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, [location.state?.toastError]);

  const showToastMessage = (message, type = "success") => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 5000);
  };

  const handleEmailChange = (val) => {
    setEmail(val);
    if (emailError) {
      setEmailError("");
    }
  };

  const validateForm = () => {
    const trimmed = email.trim();
    if (!trimmed) {
      setEmailError(t("forgotPassword.validation.emailRequired"));
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      setEmailError(t("forgotPassword.validation.emailInvalid"));
      return false;
    }
    setEmailError("");
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;

    setEmailError("");
    if (!validateForm()) {
      showToastMessage(t("forgotPassword.validation.fixErrors"), "error");
      return;
    }

    setIsLoading(true);
    try {
      const responseData = await authService.forgotPassword(
        email.trim(),
        language
      );

      if (responseData?.success === true) {
        clearResetToken();
        const successMsg =
          responseData.message || t("forgotPassword.unexpectedError");
        showToastMessage(successMsg, "success");
        redirectTimerRef.current = setTimeout(() => {
          navigate("/verify-otp", {
            state: { toastMessage: successMsg },
          });
        }, 1200);
      } else {
        showToastMessage(
          responseData?.message || t("forgotPassword.unexpectedError"),
          "error"
        );
      }
    } catch (error) {
      console.error("Forgot password error:", error);

      if (error.response) {
        const { status, data } = error.response;
        if (status === 422 && data?.errors?.email) {
          const fieldMsg = Array.isArray(data.errors.email)
            ? data.errors.email[0]
            : String(data.errors.email);
          setEmailError(fieldMsg);
          showToastMessage(
            data?.message || fieldMsg || t("forgotPassword.validation.invalidData"),
            "error"
          );
        } else {
          showToastMessage(
            data?.message || t("forgotPassword.unexpectedError"),
            "error"
          );
        }
      } else if (error.request) {
        showToastMessage(t("forgotPassword.networkError"), "error");
      } else {
        showToastMessage(
          error.message || t("forgotPassword.unexpectedError"),
          "error"
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page-container" dir={isRTL ? "rtl" : "ltr"}>
      {/* Left Side: Form Section (reuses exact Login layout & card) */}
      <div className="login-form-side">
        <div className="login-form-wrapper">
          {/* Card Panel */}
          <div className="login-card">
            <AuthBrand />
            {/* Premium Badge */}
            <div className="login-badge" role="status">
              <span>{t("forgotPassword.badge")}</span>
            </div>

            {/* Header Title */}
            <h1 className="login-title">{t("forgotPassword.title")}</h1>
            <p className="login-subtitle">{t("forgotPassword.subtitle")}</p>

            {/* Form submit handler */}
            <form className="login-form" onSubmit={handleSubmit} noValidate>
              {/* Email Field Group */}
              <div className="input-group">
                <label htmlFor="forgot-email-input" className="input-label">
                  {t("forgotPassword.email")}
                </label>
                <div className="input-box-wrapper">
                  <FiMail className="input-prefix-icon" size={18} />
                  <input
                    id="forgot-email-input"
                    type="email"
                    className="login-input"
                    value={email}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    placeholder={t("forgotPassword.emailPlaceholder")}
                    required
                    aria-required="true"
                    disabled={isLoading}
                  />
                </div>
                {emailError && (
                  <span
                    className="field-error-message"
                    style={{
                      color: "var(--danger)",
                      fontSize: "0.825rem",
                      marginTop: "4px",
                      display: "block",
                      fontWeight: "500",
                    }}
                  >
                    {emailError}
                  </span>
                )}
              </div>

              {/* Primary submit button */}
              <button
                type="submit"
                className="login-submit-btn"
                aria-label={t("forgotPassword.submitAria")}
                disabled={isLoading}
                style={isLoading ? { opacity: 0.7, cursor: "not-allowed" } : {}}
              >
                {isLoading ? (
                  <>
                    <FiActivity
                      size={18}
                      className="login-btn-icon animate-spin"
                    />
                    <span>{t("forgotPassword.sending")}</span>
                  </>
                ) : (
                  <>
                    <FiSend size={18} className="login-btn-icon" />
                    <span>{t("forgotPassword.submitButton")}</span>
                  </>
                )}
              </button>
            </form>

            {/* Divider line */}
            <div className="login-divider"></div>

            {/* Back to Sign In link */}
            <p className="no-account-text">
              {t("forgotPassword.rememberedPassword")}{" "}
              <Link to="/login" className="register-link">
                {t("forgotPassword.backToLogin")}
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Right Side: Visual Section (identical to Login) */}
      <div className="login-visual-side">
        <div className="visual-content">
          <div className="visual-status-card">
            <div className="visual-icon-wrapper">
              <FiActivity size={24} />
            </div>
            <div className="visual-status-info">
              <span className="visual-status-title">
                {t("login.visualBadgeTitle")}
              </span>
              <span className="visual-status-desc">
                {t("login.visualBadgeDesc")}
              </span>
            </div>
          </div>

          <h2 className="visual-heading">
            {t("login.visualTitleLine1")} <br />
            <span className="accent-text">{t("login.visualTitleLine2")}</span>
          </h2>

          <p className="visual-desc">{t("login.visualDesc")}</p>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`toast-notification ${toast.type} animate-toast-slide`}
          style={
            toast.type === "error"
              ? { borderInlineStartColor: "var(--danger)" }
              : {}
          }
          role="status"
          aria-live="polite"
        >
          <div className="toast-content">
            {toast.type === "success" ? (
              <FiCheckCircle
                className="toast-icon"
                style={{ color: "var(--success)" }}
              />
            ) : (
              <FiAlertCircle
                className="toast-icon"
                style={{ color: "var(--danger)" }}
              />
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
