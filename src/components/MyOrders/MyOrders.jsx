import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import useTranslation from "../../hooks/useTranslation";
import { orderService } from "../../services/orderService";
import OrderCard from "./OrderCard";
import { FiActivity, FiAlertCircle } from "react-icons/fi";
import "./MyOrders.css";

export default function MyOrders() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOrders = async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await orderService.getMyOrders(token);
      setOrders(data);
    } catch (err) {
      console.error("Error fetching my orders:", err);
      let errMsg = t("orders.errorLoading");
      if (err.response) {
        if (err.response.status === 401) {
          errMsg = isRTL 
            ? "جلسة العمل منتهية. يرجى تسجيل الدخول مجدداً." 
            : "Session expired. Please log in again.";
        } else if (err.response.status === 404) {
          errMsg = isRTL 
            ? "تعذر العثور على الطلبات." 
            : "Orders endpoint not found (404).";
        } else if (err.response.status === 500) {
          errMsg = isRTL 
            ? "حدث خطأ في الخادم. يرجى المحاولة لاحقاً." 
            : "Server error (500). Please try again later.";
        } else {
          errMsg = err.response.data?.message || errMsg;
        }
      } else if (err.request) {
        errMsg = isRTL 
          ? "خطأ في الشبكة. يرجى التحقق من الاتصال." 
          : "Network error. Please check your internet connection.";
      } else {
        errMsg = err.message || errMsg;
      }
      setError(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [token]);

  return (
    <div className="my-orders-section" dir={isRTL ? "rtl" : "ltr"}>
      <h2 className="my-orders-title">{t("orders.title")}</h2>

      {isLoading && (
        <div className="orders-loading-card">
          <FiActivity size={48} className="animate-spin loading-icon" />
          <p>{t("orders.loading")}</p>
        </div>
      )}

      {!isLoading && error && (
        <div className="orders-error-card">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button className="orders-retry-btn" onClick={fetchOrders}>
            {t("orders.retry")}
          </button>
        </div>
      )}

      {!isLoading && !error && orders.length === 0 && (
        <div className="orders-empty-state">
          <span className="empty-state-icon" role="img" aria-label="package">📦</span>
          <h3 className="empty-state-title">{t("orders.noOrdersYet")}</h3>
          <Link to="/shop" className="orders-start-shopping-btn">
            {t("orders.startShopping")}
          </Link>
        </div>
      )}

      {!isLoading && !error && orders.length > 0 && (
        <div className="my-orders-list">
          {orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              language={language}
              t={t}
            />
          ))}
        </div>
      )}
    </div>
  );
}
