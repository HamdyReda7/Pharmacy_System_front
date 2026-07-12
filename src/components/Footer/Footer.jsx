import useTranslation from "../../hooks/useTranslation";
import { Link } from "react-router-dom";
import { 
  FiFacebook, 
  FiInstagram, 
  FiLinkedin,
  FiPhone,
  FiArrowUpRight
} from "react-icons/fi";
import { FaSnapchat } from "react-icons/fa";
import "./Footer.css";

const QUICK_LINKS = [
  { id: 1, labelKey: "footer.brands", path: "/partners" },
  { id: 2, labelKey: "categories.medicine", path: "/categories/medicine" },
  { id: 3, labelKey: "categories.vitamins", path: "/categories/vitamins" },
  { id: 4, labelKey: "categories.skincare", path: "/categories/skincare" }
];

const SUPPORT_LINKS = [
  { id: 1, labelKey: "footer.faq", path: "/faq" },
  { id: 2, labelKey: "footer.shipping", path: "/shipping" },
  { id: 3, labelKey: "footer.returns", path: "/returns" },
  { id: 4, labelKey: "footer.blog", path: "/blog" }
];

const SOCIAL_LINKS = [
  { 
    id: 1, 
    icon: FiFacebook, 
    url: "https://www.facebook.com/profile.php?id=61590381353187&rdid=HLbqQc2VISHizjC3&share_url=https%3A%2F%2Fwww.facebook.com%2Fshare%2F1Dve3qagUi%2F", 
    label: "Facebook" 
  },
  { 
    id: 2, 
    icon: FiInstagram, 
    url: "https://www.instagram.com/snaabble?igsh=d2w1MWdzenh1bGdn", 
    label: "Instagram" 
  },
  { 
    id: 3, 
    icon: FiLinkedin, 
    url: "https://www.linkedin.com/company/snaabble", 
    label: "LinkedIn" 
  },
  { 
    id: 4, 
    icon: FaSnapchat, 
    url: "https://www.snapchat.com/@snaabble?share_id=HeQgfB_dCIA&locale=ar-AE", 
    label: "Snapchat" 
  }
];

export default function Footer() {
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="footer-section" dir={isRTL ? "rtl" : "ltr"} aria-label="Luxury Platform Footer">
      
      {/* Decorative premium background glow orbs */}
      <div className="footer-bg-glow glow-1"></div>
      <div className="footer-bg-glow glow-2"></div>
 
      <div className="footer-container">
        
        {/* Main Content Grid */}
        <div className="footer-grid">
          
          {/* Column 1: Brand details, online pharmacist status & Social links */}
          <div className="footer-column brand-column">
            
            {/* Live Indicator Status */}
            <div className="footer-status-badge">
              <span className="pulse-dot"></span>
              <span className="status-text">{t("footer.statusOnline")}</span>
            </div>

            <Link to="/" className="footer-logo" aria-label="Snaabble Home">
              <span className="logo-brand">Snaabble</span>
              <span className="logo-dot">.</span>
            </Link>
            
            <p className="footer-desc">
              {t("footer.description")}
            </p>
            
            <div className="footer-socials">
              {SOCIAL_LINKS.map((social) => {
                const IconComponent = social.icon;
                return (
                  <a 
                    key={social.id} 
                    href={social.url} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="social-btn"
                    aria-label={`Visit our ${social.label} page`}
                  >
                    <IconComponent size={18} />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Column 2: Quick Links Directory */}
          <div className="footer-column links-column">
            <h3 className="footer-column-title">{t("footer.quickLinks")}</h3>
            <ul className="footer-links-list">
              {QUICK_LINKS.map((link) => (
                <li key={link.id}>
                  <Link to={link.path} className="footer-link">
                    <span className="link-text">{t(link.labelKey)}</span>
                    <FiArrowUpRight className="link-arrow" size={14} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Support & Information */}
          <div className="footer-column links-column">
            <h3 className="footer-column-title">{t("footer.support")}</h3>
            <ul className="footer-links-list">
              {SUPPORT_LINKS.map((link) => (
                <li key={link.id}>
                  <Link to={link.path} className="footer-link">
                    <span className="link-text">{t(link.labelKey)}</span>
                    <FiArrowUpRight className="link-arrow" size={14} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Premium Contact Card */}
          <div className="footer-column contact-column">
            <h3 className="footer-column-title">{t("footer.contact")}</h3>
            <div className="contact-card-widget">
              
              <div className="contact-widget-item">
                <div className="contact-widget-icon">
                  <FiPhone size={16} />
                </div>
                <div className="contact-widget-info">
                  <a href={`tel:${t("footer.phone")}`} className="contact-widget-link">
                    {t("footer.phone")}
                  </a>
                </div>
              </div>

            </div>
          </div>

        </div>

        {/* Custom luxury dividing line */}
        <div className="footer-divider-container">
          <div className="divider-gradient-bar"></div>
        </div>

        {/* Footer Bottom Bar */}
        <div className="footer-bottom-bar">
          <p className="copyright-text">
            {t("footer.copyright")}
          </p>
          
          <div className="footer-policy-links">
            <Link to="/privacy" className="policy-link">{t("footer.privacy")}</Link>
            <span className="policy-dot">•</span>
            <Link to="/terms" className="policy-link">{t("footer.terms")}</Link>
          </div>

          {/* Back to Top button */}
          <button 
            onClick={handleScrollToTop} 
            className="back-to-top-btn" 
            aria-label="Scroll back to top of the page"
          >
            <span>Back to Top</span>
          </button>
        </div>

      </div>
    </footer>
  );
}
