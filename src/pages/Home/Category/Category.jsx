import useTranslation from "../../../hooks/useTranslation";
import { Link } from "react-router-dom";
import { 
  FiPlusSquare, 
  FiSun, 
  FiDroplet, 
  FiHeart, 
  FiActivity, 
  FiZap, 
  FiPlus, 
  FiScissors, 
  FiSmile, 
  FiFeather 
} from "react-icons/fi";
import "./Category.css";

const CATEGORIES_DATA = [
  {
    id: 1,
    translationKey: "categories.medicine",
    icon: FiPlusSquare,
    link: "/categories/medicine"
  },
  {
    id: 2,
    translationKey: "categories.vitamins",
    icon: FiSun,
    link: "/categories/vitamins"
  },
  {
    id: 3,
    translationKey: "categories.skincare",
    icon: FiDroplet,
    link: "/categories/skincare"
  },
  {
    id: 4,
    translationKey: "categories.babyCare",
    icon: FiHeart,
    link: "/categories/baby"
  },
  {
    id: 5,
    translationKey: "categories.medicalDevices",
    icon: FiActivity,
    link: "/categories/devices"
  },
  {
    id: 6,
    translationKey: "categories.supplements",
    icon: FiZap,
    link: "/categories/supplements"
  },
  {
    id: 7,
    translationKey: "categories.firstAid",
    icon: FiPlus,
    link: "/categories/first-aid"
  },
  {
    id: 8,
    translationKey: "categories.personalCare",
    icon: FiScissors,
    link: "/categories/personal-care"
  },
  {
    id: 9,
    translationKey: "categories.dentalCare",
    icon: FiSmile,
    link: "/categories/dental"
  },
  {
    id: 10,
    translationKey: "categories.beauty",
    icon: FiFeather,
    link: "/categories/beauty"
  }
];

export default function Category() {
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  return (
    <section className="category-section" dir={isRTL ? "rtl" : "ltr"} aria-label="Product Categories Banner">
      <div className="category-container">
        
        {/* Header Row: Title, Subtitle, and View All CTA */}
        <div className="category-header">
          <div className="category-titles">
            <h2 className="category-title">{t("categories.title")}</h2>
            <p className="category-subtitle">{t("categories.subtitle")}</p>
          </div>
          
          <Link to="/categories" className="category-view-all" aria-label="View all product categories">
            <span>{t("categories.viewAll")}</span>
          </Link>
        </div>

        {/* Grid Layout of Categories */}
        <div className="category-grid">
          {CATEGORIES_DATA.map((category) => {
            const IconComponent = category.icon;
            return (
              <Link 
                key={category.id} 
                to={category.link} 
                className="category-card"
                aria-label={`Browse ${t(category.translationKey)}`}
              >
                <div className="category-icon-wrapper">
                  <IconComponent className="category-icon" size={24} />
                </div>
                <h3 className="category-name">{t(category.translationKey)}</h3>
              </Link>
            );
          })}
        </div>

      </div>
    </section>
  );
}
