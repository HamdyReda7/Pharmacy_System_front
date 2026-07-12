import useTranslation from "../../../hooks/useTranslation";
import { FiShield, FiAward, FiTruck, FiPhoneCall } from "react-icons/fi";
import "./Why.css";

const WHY_CHOOSE_DATA = [
  {
    id: 1,
    icon: FiShield,
    titleKey: "why.licensed.title",
    descriptionKey: "why.licensed.description"
  },
  {
    id: 2,
    icon: FiAward,
    titleKey: "why.certified.title",
    descriptionKey: "why.certified.description"
  },
  {
    id: 3,
    icon: FiTruck,
    titleKey: "why.delivery.title",
    descriptionKey: "why.delivery.description"
  },
  {
    id: 4,
    icon: FiPhoneCall,
    titleKey: "why.support.title",
    descriptionKey: "why.support.description"
  }
];

export default function Why() {
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  return (
    <section className="why-section" dir={isRTL ? "rtl" : "ltr"} aria-label="Why Choose Us Banner">
      <div className="why-container">
        
        {/* Header Block: Centered Title & Subtitle */}
        <div className="why-header">
          <h2 className="why-title">{t("why.title")}</h2>
          <p className="why-subtitle">{t("why.subtitle")}</p>
        </div>

        {/* Features Cards Grid */}
        <div className="why-grid">
          {WHY_CHOOSE_DATA.map((item) => {
            const IconComponent = item.icon;
            return (
              <article key={item.id} className="why-card">
                <div className="why-icon-wrapper">
                  <IconComponent className="why-card-icon" size={24} />
                </div>
                <h3 className="why-card-title">{t(item.titleKey)}</h3>
                <p className="why-card-description">{t(item.descriptionKey)}</p>
              </article>
            );
          })}
        </div>

      </div>
    </section>
  );
}
