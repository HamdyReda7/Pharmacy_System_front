import { Link } from "react-router-dom";
import {
  FiAlertTriangle,
  FiCheckSquare,
  FiDollarSign,
  FiFileText,
  FiInfo,
  FiRefreshCw,
  FiShoppingBag,
  FiTag,
  FiTruck,
  FiUserCheck,
} from "react-icons/fi";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import InfoContactCard from "../InfoPages/InfoContactCard";
import useTranslation from "../../hooks/useTranslation";
import "../Shop/Shop.css";
import "../InfoPages/InfoPages.css";

const SECTION_ICONS = {
  acceptance: { icon: FiCheckSquare, variant: "" },
  account: { icon: FiUserCheck, variant: "is-teal" },
  ordering: { icon: FiShoppingBag, variant: "" },
  "pricing-availability": { icon: FiTag, variant: "is-amber" },
  payment: { icon: FiDollarSign, variant: "is-success" },
  delivery: { icon: FiTruck, variant: "is-teal" },
  "cancellations-returns": { icon: FiRefreshCw, variant: "is-amber" },
  "acceptable-use-liability": { icon: FiAlertTriangle, variant: "is-danger" },
  "updates-contact": { icon: FiFileText, variant: "" },
};

export default function TermsOfService() {
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  const rawSections = t("termsPage.sections");
  const sections = Array.isArray(rawSections) ? rawSections : [];

  return (
    <div className="shop-page-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <Navbar />

      <section className="shop-hero-section">
        <div className="shop-hero-container">
          <div className="shop-hero-content">
            <span className="shop-hero-badge">
              <FiFileText size={15} />
              <span>{t("termsPage.badge")}</span>
            </span>
            <h1 className="shop-hero-title">{t("termsPage.title")}</h1>
            <p className="shop-hero-description">{t("termsPage.subtitle")}</p>

            <nav className="shop-hero-breadcrumb" aria-label="Breadcrumb">
              <Link to="/" className="breadcrumb-link">
                {t("infoPages.home")}
              </Link>
              <span className="breadcrumb-separator">/</span>
              <span className="breadcrumb-active" aria-current="page">
                {t("termsPage.breadcrumb")}
              </span>
            </nav>
          </div>
        </div>
      </section>

      <main className="info-main-content">
        <div className="info-container info-narrow-container">
          <div className="blog-disclaimer-box" style={{ marginBlockStart: 0, marginBlockEnd: 24 }} role="note">
            <FiInfo size={18} aria-hidden="true" />
            <span>{t("termsPage.lastUpdatedNote")}</span>
          </div>

          <div className="info-stack">
            {sections.map((section) => {
              const meta = SECTION_ICONS[section.id] || {
                icon: FiFileText,
                variant: "",
              };
              const Icon = meta.icon;

              return (
                <section
                  key={section.id}
                  className="info-surface-card info-policy-card"
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <span className={`info-icon-box ${meta.variant}`} aria-hidden="true">
                      <Icon size={21} />
                    </span>
                    <h2 className="info-card-title" style={{ margin: 0 }}>
                      {section.title}
                    </h2>
                  </div>

                  <p className="info-card-text">{section.description}</p>
                </section>
              );
            })}

            {/* Related Policy Links */}
            <section className="info-surface-card">
              <h2 className="info-section-heading">
                {t("termsPage.relatedLinksTitle")}
              </h2>
              <div className="info-contact-actions" style={{ marginBlockStart: 12 }}>
                <Link to="/shipping" className="info-action-btn is-secondary">
                  <FiTruck size={16} aria-hidden="true" />
                  <span>{t("termsPage.shippingLinkLabel")}</span>
                </Link>
                <Link to="/returns" className="info-action-btn is-secondary">
                  <FiRefreshCw size={16} aria-hidden="true" />
                  <span>{t("termsPage.returnsLinkLabel")}</span>
                </Link>
                <Link to="/privacy" className="info-action-btn is-secondary">
                  <FiFileText size={16} aria-hidden="true" />
                  <span>{t("termsPage.privacyLinkLabel")}</span>
                </Link>
              </div>
            </section>
          </div>

          <InfoContactCard showOrdersLink />
        </div>
      </main>

      <Footer />
    </div>
  );
}
