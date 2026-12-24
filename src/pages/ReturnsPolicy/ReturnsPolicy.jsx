import { Link } from "react-router-dom";
import {
  FiCheckCircle,
  FiCreditCard,
  FiRefreshCw,
  FiShield,
  FiXCircle,
} from "react-icons/fi";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import InfoContactCard from "../InfoPages/InfoContactCard";
import useTranslation from "../../hooks/useTranslation";
import "../Shop/Shop.css";
import "../InfoPages/InfoPages.css";

export default function ReturnsPolicy() {
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  const rawConditions = t("returnsPage.conditions");
  const conditions = Array.isArray(rawConditions) ? rawConditions : [];

  const rawNonReturnable = t("returnsPage.nonReturnable");
  const nonReturnable = Array.isArray(rawNonReturnable) ? rawNonReturnable : [];

  const rawSteps = t("returnsPage.steps");
  const steps = Array.isArray(rawSteps) ? rawSteps : [];

  return (
    <div className="shop-page-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <Navbar />

      <section className="shop-hero-section">
        <div className="shop-hero-container">
          <div className="shop-hero-content">
            <span className="shop-hero-badge">
              <FiRefreshCw size={15} />
              <span>{t("returnsPage.badge")}</span>
            </span>
            <h1 className="shop-hero-title">{t("returnsPage.title")}</h1>
            <p className="shop-hero-description">{t("returnsPage.subtitle")}</p>

            <nav className="shop-hero-breadcrumb" aria-label="Breadcrumb">
              <Link to="/" className="breadcrumb-link">
                {t("infoPages.home")}
              </Link>
              <span className="breadcrumb-separator">/</span>
              <span className="breadcrumb-active" aria-current="page">
                {t("returnsPage.breadcrumb")}
              </span>
            </nav>
          </div>
        </div>
      </section>

      <main className="info-main-content">
        <div className="info-container info-stack">
          {/* Accepted vs Non-Returnable Grid */}
          <div className="info-cards-grid" style={{ marginBlockEnd: 0 }}>
            <section className="info-surface-card info-policy-card">
              <span className="info-icon-box is-success" aria-hidden="true">
                <FiShield size={22} />
              </span>
              <h2 className="info-card-title">
                {t("returnsPage.conditionsTitle")}
              </h2>
              <ul className="info-checklist" style={{ marginBlockStart: 4 }}>
                {conditions.map((item, idx) => (
                  <li key={idx} className="info-checklist-item">
                    <FiCheckCircle
                      size={18}
                      className="info-checklist-icon is-success"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="info-surface-card info-policy-card">
              <span className="info-icon-box is-danger" aria-hidden="true">
                <FiXCircle size={22} />
              </span>
              <h2 className="info-card-title">
                {t("returnsPage.nonReturnableTitle")}
              </h2>
              <p className="info-card-text">
                {t("returnsPage.nonReturnableDesc")}
              </p>
              <ul className="info-checklist" style={{ marginBlockStart: 0 }}>
                {nonReturnable.map((item, idx) => (
                  <li key={idx} className="info-checklist-item">
                    <FiXCircle
                      size={18}
                      className="info-checklist-icon is-danger"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Return Request Steps */}
          <section className="info-surface-card">
            <h2 className="info-section-heading">
              {t("returnsPage.stepsTitle")}
            </h2>
            <div className="info-steps-grid">
              {steps.map((step, idx) => (
                <div key={idx} className="info-step-card">
                  <span className="info-step-number">{idx + 1}</span>
                  <h3 className="info-step-title">{step.title}</h3>
                  <p className="info-step-desc">{step.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Refund Mechanism */}
          <section className="info-surface-card info-policy-card">
            <span className="info-icon-box is-teal" aria-hidden="true">
              <FiCreditCard size={22} />
            </span>
            <h2 className="info-card-title">{t("returnsPage.refundTitle")}</h2>
            <p className="info-card-text">{t("returnsPage.refundDesc")}</p>
          </section>

          <InfoContactCard showOrdersLink />
        </div>
      </main>

      <Footer />
    </div>
  );
}
