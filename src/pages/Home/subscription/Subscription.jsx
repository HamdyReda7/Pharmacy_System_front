import { useState } from "react";
import useTranslation from "../../../hooks/useTranslation";
import { FiMail } from "react-icons/fi";
import "./subscription.css";

export default function Subscription() {
  const { t, language } = useTranslation();
  const [email, setEmail] = useState("");
  const isRTL = language === "ar";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email) return;
    
    // Future backend integration anchor
    console.log("Subscribing email:", email);
    
    // Clear state
    setEmail("");
  };

  return (
    <section className="subscription-section" dir={isRTL ? "rtl" : "ltr"} aria-label="Newsletter Subscription">
      <div className="subscription-container">
        
        <div className="subscription-card">
          {/* Circular Icon Wrapper */}
          <div className="subscription-icon-wrapper">
            <FiMail size={28} />
          </div>

          {/* Heading and Subtitle */}
          <h2 className="subscription-title">{t("subscription.title")}</h2>
          <p className="subscription-subtitle">{t("subscription.subtitle")}</p>

          {/* Subscription controlled Form */}
          <form className="subscription-form" onSubmit={handleSubmit}>
            <div className="input-field-wrapper">
              <input 
                type="email" 
                className="subscription-input" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("subscription.placeholder")} 
                required 
                aria-label="Email address for subscription"
              />
            </div>
            
            <button type="submit" className="subscription-btn" aria-label="Subscribe to newsletter">
              <span>{t("subscription.button")}</span>
            </button>
          </form>

          {/* Privacy Note */}
          <p className="subscription-privacy">{t("subscription.privacy")}</p>
        </div>

      </div>
    </section>
  );
}
