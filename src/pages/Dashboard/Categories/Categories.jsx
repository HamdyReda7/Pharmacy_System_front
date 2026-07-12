import useTranslation from "../../../hooks/useTranslation";

export default function Categories() {
  const { t } = useTranslation();
  return (
    <div className="dashboard-subpage">
      <h1 className="dashboard-page-title">{t("dashboard.categories")}</h1>
      <p className="dashboard-page-subtitle">{t("dashboard.categoriesSubtitle")}</p>
    </div>
  );
}
