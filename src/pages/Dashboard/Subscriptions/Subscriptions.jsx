import useTranslation from "../../../hooks/useTranslation";

export default function Subscriptions() {
  const { t } = useTranslation();
  return (
    <div className="dashboard-subpage">
      <h1 className="dashboard-page-title">{t("dashboard.subscriptions")}</h1>
      <p className="dashboard-page-subtitle">{t("dashboard.subscriptionsSubtitle")}</p>
    </div>
  );
}
