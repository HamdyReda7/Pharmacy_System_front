import { useCallback, useEffect, useRef, useState } from "react";
import { FiAlertCircle, FiCheckCircle } from "react-icons/fi";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import MyOrders from "../../components/MyOrders/MyOrders";
import useTranslation from "../../hooks/useTranslation";
import { useAuth } from "../../context/AuthContext";
import "../Shop/Shop.css";
import "../Profile/Profile.css";
import "./MyOrdersPage.css";

export default function MyOrdersPage() {
  const { user } = useAuth();
  const { language } = useTranslation();
  const isRTL = language === "ar";

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToastMessage = useCallback((message, type = "success") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  if (!user) {
    return null; // ProtectedRoute redirects unauthenticated users to /login
  }

  return (
    <div
      className="profile-page-wrapper my-orders-page-wrapper"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <Navbar />

      <main className="profile-main-container my-orders-page-main">
        <MyOrders showToast={showToastMessage} />
      </main>

      {toast && (
        <div
          className={`toast-notification ${toast.type} animate-toast-slide`}
          style={
            toast.type === "error"
              ? { borderInlineStartColor: "var(--danger)" }
              : {}
          }
          role={toast.type === "error" ? "alert" : "status"}
        >
          <div className="toast-content">
            {toast.type === "success" ? (
              <FiCheckCircle
                className="toast-icon"
                style={{ color: "var(--success)" }}
              />
            ) : (
              <FiAlertCircle
                className="toast-icon"
                style={{ color: "var(--danger)" }}
              />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <style>{`
        @keyframes button-spin {
          to { transform: rotate(360deg); }
        }
        .animate-spin {
          animation: button-spin 1s linear infinite;
        }
      `}</style>

      <Footer />
    </div>
  );
}
