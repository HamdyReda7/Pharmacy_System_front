import {
  FiClock,
  FiFileText,
  FiPhoneCall,
  FiShoppingBag,
} from "react-icons/fi";
import useTranslation from "../../../hooks/useTranslation";
import "./WhyOurPharmacy.css";

const FEATURES = [
  {
    id: "available247",
    icon: FiClock,
    titleKey: "whyOurPharmacy.items.available247.title",
    descKey: "whyOurPharmacy.items.available247.desc",
  },
  {
    id: "easyBrowse",
    icon: FiShoppingBag,
    titleKey: "whyOurPharmacy.items.easyBrowse.title",
    descKey: "whyOurPharmacy.items.easyBrowse.desc",
  },
  {
    id: "onlinePrescription",
    icon: FiFileText,
    titleKey: "whyOurPharmacy.items.onlinePrescription.title",
    descKey: "whyOurPharmacy.items.onlinePrescription.desc",
  },
  {
    id: "easyContact",
    icon: FiPhoneCall,
    titleKey: "whyOurPharmacy.items.easyContact.title",
    descKey: "whyOurPharmacy.items.easyContact.desc",
  },
];

export default function WhyOurPharmacy() {
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  return (
    <section
      className="wop-section"
      dir={isRTL ? "rtl" : "ltr"}
      aria-labelledby="why-our-pharmacy-title"
    >
      <div className="wop-container">
        <div className="wop-header">
          <span className="wop-badge">{t("whyOurPharmacy.badge")}</span>
          <h2 id="why-our-pharmacy-title" className="wop-title">
            {t("whyOurPharmacy.title")}
          </h2>
          <p className="wop-subtitle">{t("whyOurPharmacy.subtitle")}</p>
        </div>

        <div className="wop-grid">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.id} className="wop-card">
                <div className="wop-icon-wrap" aria-hidden="true">
                  <Icon size={22} />
                </div>
                <div className="wop-card-content">
                  <h3 className="wop-card-title">{t(item.titleKey)}</h3>
                  <p className="wop-card-desc">{t(item.descKey)}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
