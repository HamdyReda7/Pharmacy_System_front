import useTranslation from "../../../hooks/useTranslation";

export default function Profile() {
  const { t } = useTranslation();
  return (
    <div className="dashboard-subpage">
      <h1 className="dashboard-page-title">{t("dashboard.profile")}</h1>
      <p className="dashboard-page-subtitle">{t("dashboard.profileSubtitle")}</p>
    </div>
  );
}
