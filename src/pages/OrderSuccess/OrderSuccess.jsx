import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import useTranslation from "../../hooks/useTranslation";
import { usePublicPharmacy } from "../../context/PublicPharmacyContext";
import { FiCheckCircle, FiShoppingBag, FiHome } from "react-icons/fi";
import "../Shop/Shop.css";
import "./OrderSuccess.css";

const localTranslations = {
  en: {
    heroTitle: "Order Success",
    title: "Order Submitted Successfully 🎉",
    description: "Your order has been sent successfully. Our team will contact you shortly to confirm your order.",
    thankYouWithName: "Thank you for shopping with {name}!",
    thankYou: "Thank you for shopping with us!",
    orderNumber: "Order #{id}",
    continueShopping: "Continue Shopping",
    backToHome: "Back to Home"
  },
  ar: {
    heroTitle: "نجاح الطلب",
    title: "تم تقديم الطلب بنجاح 🎉",
    description: "تم إرسال طلبك بنجاح. سيتصل بك فريقنا قريبًا لتأكيد طلبك.",
    thankYouWithName: "شكراً لتسوقك مع {name}!",
    thankYou: "شكراً لتسوقك معنا!",
    orderNumber: "طلب رقم #{id}",
    continueShopping: "الاستمرار في التسوق",
    backToHome: "العودة للرئيسية"
  }
};

export default function OrderSuccess() {
  const { language } = useTranslation();
  const { pharmacyName } = usePublicPharmacy();
  const location = useLocation();

  const isRTL = useMemo(() => {
    return language === "ar" || document.documentElement.dir === "rtl";
  }, [language]);

  const t = (key, params = {}) => {
    let text = localTranslations[language]?.[key] || localTranslations["en"][key] || key;
    Object.keys(params).forEach(pKey => {
      text = text.replace(`{${pKey}}`, params[pKey]);
    });
    return text;
  };

  // Prepare component to handle optional order number and toast message from router state
  const orderId = location.state?.orderId || null;
  const [toastMessage, setToastMessage] = useState(
    () => location.state?.toastMessage || null
  );

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(null), 5000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  return (
    <div className="order-success-page" dir={isRTL ? "rtl" : "ltr"}>
      <Navbar />

      <section className="success-hero-section">
        <div className="success-hero-container">
          <div className="success-hero-content">
            <h1 className="success-hero-title">{t("heroTitle")}</h1>
          </div>
        </div>
      </section>

      <main className="success-main-content">
        <div className="success-card">
          <div className="success-icon-wrapper animate-bounce-subtle">
            <FiCheckCircle className="success-icon" size={64} />
          </div>

          <h2 className="success-title">{t("title")}</h2>
          
          {orderId && (
            <div className="success-order-badge">
              <span>{t("orderNumber", { id: orderId })}</span>
            </div>
          )}

          <p className="success-description">{t("description")}</p>
          <p className="success-thankyou-text">
            {pharmacyName
              ? t("thankYouWithName", { name: pharmacyName })
              : t("thankYou")}
          </p>

          <div className="success-actions-container">
            <Link to="/shop" className="success-action-btn primary-btn">
              <FiShoppingBag />
              <span>{t("continueShopping")}</span>
            </Link>
            
            <Link to="/" className="success-action-btn secondary-btn">
              <FiHome />
              <span>{t("backToHome")}</span>
            </Link>
          </div>
        </div>
      </main>

      <Footer />

      {toastMessage && (
        <div className="toast-notification success animate-toast-slide" role="status">
          <div className="toast-content">
            <FiCheckCircle className="toast-icon" style={{ color: "var(--success)" }} />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
}
