import useTranslation from "../../../hooks/useTranslation";

export default function Orders() {
  const { t } = useTranslation();
  return (
    <div className="dashboard-subpage">
      <h1 className="dashboard-page-title">{t("dashboard.orders")}</h1>
      <p className="dashboard-page-subtitle">{t("dashboard.ordersSubtitle")}</p>
    </div>
  );
}
