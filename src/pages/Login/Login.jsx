import { useState } from "react";
import useTranslation from "../../hooks/useTranslation";
import { Link } from "react-router-dom";
import { 
  FiMail, 
  FiLock, 
  FiEye, 
  FiEyeOff, 
  FiArrowLeft, 
  FiLogIn, 
  FiActivity 
} from "react-icons/fi";
import "./Login.css";

export default function Login() {
  const { t, language } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const isRTL = language === "ar";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email || !password) return;
    
    // Future API integrations anchor
    console.log("Signing in:", { email, password, rememberMe });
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
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t("login.emailPlaceholder")}
                    required
                    aria-required="true"
                  />
                </div>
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
                    onChange={(e) => setPassword(e.target.value)}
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
              <button type="submit" className="login-submit-btn" aria-label={t("login.submitAria")}>
                <FiLogIn size={18} className="login-btn-icon" />
                <span>{t("login.loginButton")}</span>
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

    </div>
  );
}
