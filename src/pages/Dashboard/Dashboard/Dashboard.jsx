import useTranslation from "../../../hooks/useTranslation";

export default function Dashboard() {
  const { t } = useTranslation();
  return (
    <div className="dashboard-subpage">
      <h1 className="dashboard-page-title">{t("dashboard.dashboard")}</h1>
      <p className="dashboard-page-subtitle">{t("dashboard.welcome")}</p>
    </div>
  );
}
