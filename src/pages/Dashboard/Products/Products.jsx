import useTranslation from "../../../hooks/useTranslation";

export default function Products() {
  const { t } = useTranslation();
  return (
    <div className="dashboard-subpage">
      <h1 className="dashboard-page-title">{t("dashboard.products")}</h1>
      <p className="dashboard-page-subtitle">{t("dashboard.productsSubtitle")}</p>
    </div>
  );
}
