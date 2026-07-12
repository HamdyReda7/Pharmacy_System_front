import useTranslation from "../../../hooks/useTranslation";
import {
  FiUpload,
  FiSun,
  FiActivity,
  FiDroplet,
  FiHeart,
  FiTruck,
  FiMessageCircle
} from "react-icons/fi";
import headerImg from "../../../assets/images/header.jpg";
import "./Header.css";
import { Link } from "react-router-dom";

export default function Header() {
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  return (
    <section className="hero-section" dir={isRTL ? "rtl" : "ltr"} aria-label="Welcome Hero Banner">
      <div className="hero-bento-grid">

        {/* Card 1: Brand Introduction (Spans 2 columns) */}
        <article className="bento-card bento-brand">
          <div className="bento-badge" role="status">
            <span>{t("hero.badge")}</span>
          </div>

          <h1 className="hero-heading">
            {t("hero.titleNormal")}{" "}
            <span className="hero-title-accent">{t("hero.titleAccent")}</span>
          </h1>

          <p className="hero-description">
            {t("hero.description")}
          </p>

          <Link to="/shop" className="hero-btn-primary" >
            {t("hero.btnShop")}
          </Link>
        </article>

        {/* Card 2: Interactive Uploader (Spans 1 column, 2 rows vertically) */}
        <article className="bento-card bento-upload">
          <div className="upload-icon-wrapper">
            <FiUpload className="upload-icon" size={28} />
          </div>

          <h2 className="bento-card-title">{t("hero.prescriptionTitle")}</h2>
          <p className="bento-card-desc">{t("hero.prescriptionDesc")}</p>

          <div className="bento-upload-dropzone">
            <span className="upload-pill">{t("hero.btnPrescription")}</span>
          </div>
        </article>

        {/* Card 3: 3D Illustration Showcase (Spans 1 column) */}
        <article className="bento-card bento-image-card">
          <img
            src={headerImg}
            alt="3D Pharmacy Character and Medical Cabinet Illustration"
            className="bento-hero-image"
            loading="eager"
          />
          <div className="image-overlay-pill">
            <FiActivity size={14} className="pulse-icon" />
            <span>Premium Care</span>
          </div>
        </article>

        {/* Card 4: Quick Category Links (Spans 1 column) */}
        <article className="bento-card bento-categories">
          <h2 className="bento-card-title">{t("hero.categoriesTitle")}</h2>

          <div className="category-quick-links">
            <div className="cat-pill">
              <FiSun size={16} />
              <span>{t("hero.categoryVitamins")}</span>
            </div>
            <div className="cat-pill">
              <FiActivity size={16} />
              <span>{t("hero.categoryMeds")}</span>
            </div>
            <div className="cat-pill">
              <FiDroplet size={16} />
              <span>{t("hero.categorySkincare")}</span>
            </div>
            <div className="cat-pill">
              <FiHeart size={16} />
              <span>{t("hero.categoryBaby")}</span>
            </div>
          </div>
        </article>

        {/* Card 5: Express Delivery Stat (Spans 1 column) */}
        <article className="bento-card bento-delivery">
          <div className="delivery-icon-wrapper">
            <FiTruck size={24} />
          </div>

          <h2 className="bento-card-title">{t("hero.deliveryTitle")}</h2>
          <p className="bento-card-desc">{t("hero.deliveryDesc")}</p>
        </article>

        {/* Card 6: Pharmacist Online Support (Spans 2 columns) */}
        <article className="bento-card bento-support">
          <div className="bento-support-content">
            <h2 className="bento-card-title">{t("hero.supportTitle")}</h2>
            <p className="bento-card-desc">{t("hero.supportDesc")}</p>
          </div>

          <button className="bento-consult-btn" aria-label="Start consultation with pharmacist">
            <FiMessageCircle size={18} />
            <span>Chat Now</span>
          </button>
        </article>

      </div>
    </section>
  );
}
