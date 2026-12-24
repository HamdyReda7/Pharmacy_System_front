import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowLeft,
  FiArrowRight,
  FiBookOpen,
  FiCalendar,
  FiClock,
  FiInfo,
  FiX,
} from "react-icons/fi";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import InfoContactCard from "../InfoPages/InfoContactCard";
import BlogArt from "./BlogArt";
import useTranslation from "../../hooks/useTranslation";
import "../Shop/Shop.css";
import "../InfoPages/InfoPages.css";

export default function Blog() {
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  const rawCategories = t("blogPage.categories");
  const categories =
    rawCategories && typeof rawCategories === "object" ? rawCategories : {};

  const rawArticles = t("blogPage.articles");
  const articles = useMemo(
    () => (Array.isArray(rawArticles) ? rawArticles : []),
    [rawArticles]
  );

  const [activeCategory, setActiveCategory] = useState("all");
  const [selectedArticleId, setSelectedArticleId] = useState(null);

  const filteredArticles = useMemo(() => {
    if (activeCategory === "all") return articles;
    return articles.filter((a) => a.category === activeCategory);
  }, [articles, activeCategory]);

  // Derive selected article from current locale list so language toggles update the open modal immediately
  const selectedArticle = useMemo(() => {
    if (!selectedArticleId) return null;
    return articles.find((a) => a.id === selectedArticleId) || null;
  }, [articles, selectedArticleId]);

  useEffect(() => {
    if (!selectedArticleId) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e) => {
      if (e.key === "Escape") setSelectedArticleId(null);
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [selectedArticleId]);

  const formatDate = (dateStr) => {
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString(isRTL ? "ar-EG" : "en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="shop-page-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <Navbar />

      <section className="shop-hero-section">
        <div className="shop-hero-container">
          <div className="shop-hero-content">
            <span className="shop-hero-badge">
              <FiBookOpen size={15} />
              <span>{t("blogPage.badge")}</span>
            </span>
            <h1 className="shop-hero-title">{t("blogPage.title")}</h1>
            <p className="shop-hero-description">{t("blogPage.subtitle")}</p>

            <nav className="shop-hero-breadcrumb" aria-label="Breadcrumb">
              <Link to="/" className="breadcrumb-link">
                {t("infoPages.home")}
              </Link>
              <span className="breadcrumb-separator">/</span>
              <span className="breadcrumb-active" aria-current="page">
                {t("blogPage.breadcrumb")}
              </span>
            </nav>
          </div>
        </div>
      </section>

      <main className="info-main-content">
        <div className="info-container">
          {/* Category Filter Chips */}
          <div
            className="blog-filter-bar"
            role="tablist"
            aria-label={t("blogPage.title")}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === "all"}
              className={`blog-filter-chip ${
                activeCategory === "all" ? "is-active" : ""
              }`}
              onClick={() => setActiveCategory("all")}
            >
              {t("blogPage.allCategories")}
            </button>
            {Object.entries(categories).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={activeCategory === key}
                className={`blog-filter-chip ${
                  activeCategory === key ? "is-active" : ""
                }`}
                onClick={() => setActiveCategory(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Articles Grid */}
          <div className="blog-grid">
            {filteredArticles.map((article) => (
              <article key={article.id} className="blog-card">
                <div className="blog-card-cover">
                  <BlogArt articleId={article.id} />
                  {categories[article.category] && (
                    <span className="blog-category-pill">
                      {categories[article.category]}
                    </span>
                  )}
                </div>

                <div className="blog-card-body">
                  <div className="blog-card-meta">
                    <span className="blog-meta-item">
                      <FiCalendar size={14} aria-hidden="true" />
                      <span>{formatDate(article.date)}</span>
                    </span>
                    <span className="blog-meta-item">
                      <FiClock size={14} aria-hidden="true" />
                      <span>
                        {article.readTime} {t("blogPage.minRead")}
                      </span>
                    </span>
                  </div>

                  <h2 className="blog-card-title">{article.title}</h2>
                  <p className="blog-card-summary">{article.summary}</p>

                  <button
                    type="button"
                    className="blog-read-more-btn"
                    onClick={() => setSelectedArticleId(article.id)}
                  >
                    <span>{t("blogPage.readMore")}</span>
                    {isRTL ? (
                      <FiArrowLeft size={16} aria-hidden="true" />
                    ) : (
                      <FiArrowRight size={16} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Medical Awareness Disclaimer */}
          <div className="blog-disclaimer-box" role="note">
            <FiInfo size={20} aria-hidden="true" />
            <span>{t("blogPage.disclaimer")}</span>
          </div>

          <InfoContactCard showShopLink />
        </div>
      </main>

      {/* Article Details Modal */}
      {selectedArticle && (
        <div
          className="blog-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="blog-modal-heading"
          dir={isRTL ? "rtl" : "ltr"}
          onClick={() => setSelectedArticleId(null)}
        >
          <article
            className="blog-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="blog-modal-header">
              <button
                type="button"
                className="blog-modal-close"
                onClick={() => setSelectedArticleId(null)}
                aria-label={t("blogPage.closeModal")}
              >
                <FiX size={20} />
              </button>

              <div className="blog-modal-cover">
                <BlogArt articleId={selectedArticle.id} />
              </div>
            </div>

            <div className="blog-modal-content">
              <div className="blog-card-meta">
                {categories[selectedArticle.category] && (
                  <span
                    className="shop-hero-badge"
                    style={{ marginBlockEnd: 0 }}
                  >
                    {categories[selectedArticle.category]}
                  </span>
                )}
                <span className="blog-meta-item">
                  <FiCalendar size={14} aria-hidden="true" />
                  <span>{formatDate(selectedArticle.date)}</span>
                </span>
                <span className="blog-meta-item">
                  <FiClock size={14} aria-hidden="true" />
                  <span>
                    {selectedArticle.readTime} {t("blogPage.minRead")}
                  </span>
                </span>
              </div>

              <h2 id="blog-modal-heading" className="blog-modal-title">
                {selectedArticle.title}
              </h2>

              {Array.isArray(selectedArticle.content) &&
                selectedArticle.content.map((para, idx) => (
                  <p key={idx} className="blog-modal-paragraph">
                    {para}
                  </p>
                ))}

              <div className="blog-disclaimer-box" role="note">
                <FiInfo size={18} aria-hidden="true" />
                <span>{t("blogPage.disclaimer")}</span>
              </div>
            </div>
          </article>
        </div>
      )}

      <Footer />
    </div>
  );
}
