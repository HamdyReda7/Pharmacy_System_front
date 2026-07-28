import React, { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext";
import useTranslation from "../../../hooks/useTranslation";
import { dashboardService } from "../../../services/dashboardService";
import { 
  FiPackage, 
  FiFolder, 
  FiUsers, 
  FiShield, 
  FiShoppingBag 
} from "react-icons/fi";
import "../Dashboard.css";

export default function Dashboard() {
  const { token, user } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  const [stats, setStats] = useState({
    products: "--",
    categories: "--",
    users: "--",
    admins: "--",
    orders: "--"
  });
  const [loading, setLoading] = useState(true);

  const isManager = user?.role === "manager";

  useEffect(() => {
    const loadStats = async () => {
      if (!token) return;
      setLoading(true);
      try {
        const statsData = await dashboardService.getDashboardStatistics(token, user?.role);
        setStats(statsData);
      } catch (err) {
        console.error("Failed to load dashboard stats:", err);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, [token, user?.role]);

  const skeletonCard = (icon, iconClass) => (
    <div className="stat-card">
      <div className={`stat-icon-wrapper ${iconClass}`}>
        {icon}
      </div>
      <div className="stat-info">
        <div className="skeleton-stat-value skeleton-pulse" />
        <div className="skeleton-stat-label skeleton-pulse" />
      </div>
    </div>
  );

  const statCard = (icon, iconClass, value, label) => (
    <div className="stat-card">
      <div className={`stat-icon-wrapper ${iconClass}`}>
        {icon}
      </div>
      <div className="stat-info">
        <span className="stat-value">{value}</span>
        <span className="stat-label">{label}</span>
      </div>
    </div>
  );

  return (
    <div className="dashboard-subpage">
      <h1 className="dashboard-page-title">{t("dashboard.dashboard")}</h1>
      <p className="dashboard-page-subtitle">{t("dashboard.welcome")}</p>

      <div className="stats-cards-grid">
        {loading ? (
          <>
            {skeletonCard(<FiPackage />, "products")}
            {skeletonCard(<FiFolder />, "categories")}
            {skeletonCard(<FiUsers />, "users")}
            {isManager && skeletonCard(<FiShield />, "admins")}
            {skeletonCard(<FiShoppingBag />, "orders")}
          </>
        ) : (
          <>
            {statCard(
              <FiPackage />, 
              "products", 
              stats.products, 
              isRTL ? "إجمالي المنتجات" : "Total Products"
            )}
            {statCard(
              <FiFolder />, 
              "categories", 
              stats.categories, 
              isRTL ? "إجمالي الفئات" : "Total Categories"
            )}
            {statCard(
              <FiUsers />, 
              "users", 
              stats.users, 
              isRTL ? "إجمالي العملاء" : "Total Users"
            )}
            {isManager && statCard(
              <FiShield />, 
              "admins", 
              stats.admins, 
              isRTL ? "إجمالي المشرفين" : "Total Admins"
            )}
            {statCard(
              <FiShoppingBag />, 
              "orders", 
              stats.orders, 
              isRTL ? "إجمالي الطلبات" : "Total Orders"
            )}
          </>
        )}
      </div>
    </div>
  );
}
