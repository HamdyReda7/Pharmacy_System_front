import { useState } from "react";
import { Link } from "react-router-dom";
import { FiChevronDown, FiHelpCircle } from "react-icons/fi";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import InfoContactCard from "../InfoPages/InfoContactCard";
import useTranslation from "../../hooks/useTranslation";
import "../Shop/Shop.css";
import "../InfoPages/InfoPages.css";

export default function FAQ() {
  const { t, language } = useTranslation();
  const isRTL = language === "ar";
  const rawItems = t("faqPage.items");
  const items = Array.isArray(rawItems) ? rawItems : [];

  const [openId, setOpenId] = useState(items[0]?.id || "create-account");

  const toggleItem = (id) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="shop-page-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <Navbar />

      <section className="shop-hero-section">
        <div className="shop-hero-container">
          <div className="shop-hero-content">
            <span className="shop-hero-badge">
              <FiHelpCircle size={15} />
              <span>{t("faqPage.badge")}</span>
            </span>
            <h1 className="shop-hero-title">{t("faqPage.title")}</h1>
            <p className="shop-hero-description">{t("faqPage.subtitle")}</p>

            <nav className="shop-hero-breadcrumb" aria-label="Breadcrumb">
              <Link to="/" className="breadcrumb-link">
                {t("infoPages.home")}
              </Link>
              <span className="breadcrumb-separator">/</span>
              <span className="breadcrumb-active" aria-current="page">
                {t("faqPage.breadcrumb")}
              </span>
            </nav>
          </div>
        </div>
      </section>

      <main className="info-main-content">
        <div className="info-container info-narrow-container">
          <div className="faq-list" role="region" aria-label={t("faqPage.title")}>
            {items.map((item) => {
              const isOpen = openId === item.id;
              const panelId = `faq-panel-${item.id}`;
              const triggerId = `faq-trigger-${item.id}`;
              return (
                <article
                  key={item.id}
                  className={`faq-item ${isOpen ? "is-open" : ""}`}
                >
                  <button
                    id={triggerId}
                    type="button"
                    className="faq-trigger"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(item.id)}
                  >
                    <span className="faq-question-text">{item.question}</span>
                    <span className="faq-chevron" aria-hidden="true">
                      <FiChevronDown size={18} />
                    </span>
                  </button>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className="faq-panel"
                  >
                    <div className="faq-panel-inner">
                      <p className="faq-answer-text">{item.answer}</p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <InfoContactCard showShopLink />
        </div>
      </main>

      <Footer />
    </div>
  );
}
