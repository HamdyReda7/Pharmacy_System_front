import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "../../../context/AuthContext";
import useTranslation from "../../../hooks/useTranslation";
import { orderService } from "../../../services/orderService";
import OrdersTable from "./OrdersTable";
import OrderCardMobile from "./OrderCardMobile";
import OrderDetailsModal from "./OrderDetailsModal";
import { 
  FiActivity, 
  FiAlertCircle, 
  FiSearch, 
  FiChevronLeft, 
  FiChevronRight,
  FiShoppingBag,
  FiClock,
  FiTrendingUp,
  FiCheckCircle
} from "react-icons/fi";
import "../../Shop/Shop.css";
import "./Orders.css";

export default function Orders() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  // Data State
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 10
  });

  // UI State
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  
  // Modal State
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  // Status updating states
  const [updatingOrders, setUpdatingOrders] = useState({});
  const [toast, setToast] = useState(null);

  const showToastMessage = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Fetching orders
  const fetchOrders = async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const responseData = await orderService.getAllOrders(currentPage, token);
      setOrders(responseData.orders);
      setPagination(responseData.pagination);
    } catch (err) {
      console.error("Error loading dashboard orders:", err);
      let errMsg = language === "ar" ? "فشل تحميل الطلبات." : "Failed to load orders.";
      if (err.response) {
        if (err.response.status === 401) {
          errMsg = language === "ar" ? "جلسة العمل منتهية. يرجى تسجيل الدخول." : "Session expired. Please log in.";
        } else if (err.response.status === 403) {
          errMsg = language === "ar" ? "غير مصرح لك بالوصول لهذه الصفحة." : "Access forbidden. Unauthorized role.";
        } else if (err.response.status === 500) {
          errMsg = language === "ar" ? "خطأ في خادم النظام." : "Server error (500). Please try again later.";
        } else {
          errMsg = err.response.data?.message || errMsg;
        }
      } else if (err.request) {
        errMsg = language === "ar" ? "خطأ في الاتصال بالشبكة." : "Network connection error.";
      }
      setError(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [currentPage, token]);

  // Handle status update
  const handleStatusChange = async (orderId, newStatus) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;

    // Prevent duplicate request
    if (order.status.toLowerCase() === newStatus.toLowerCase()) {
      return;
    }

    // Confirmation Dialog
    const confirmMsg = language === "ar"
      ? `هل تريد تغيير حالة الطلب إلى "${t(`orders.status${newStatus.charAt(0).toUpperCase() + newStatus.slice(1)}`)}"؟`
      : `Change order status to "${t(`orders.status${newStatus.charAt(0).toUpperCase() + newStatus.slice(1)}`)}"?`;
    
    if (!window.confirm(confirmMsg)) {
      // Force React status reset in dropdowns by triggering state update
      setOrders(prev => [...prev]);
      return;
    }

    const previousStatus = order.status;

    // Optimistic UI Update in local orders list and active selectedOrder details modal
    setOrders((prevOrders) =>
      prevOrders.map((ord) =>
        ord.id === orderId ? { ...ord, status: newStatus } : ord
      )
    );
    setSelectedOrder((prevSelected) =>
      prevSelected && prevSelected.id === orderId
        ? { ...prevSelected, status: newStatus }
        : prevSelected
    );

    // Disable target row dropdown by setting updating flag
    setUpdatingOrders((prev) => ({ ...prev, [orderId]: true }));

    try {
      await orderService.updateOrderStatus(orderId, newStatus, token);
      showToastMessage(
        language === "ar"
          ? "تم تحديث حالة الطلب بنجاح!"
          : "Order status updated successfully!",
        "success"
      );
      fetchOrders();
    } catch (err) {
      console.error("Failed to update status on backend:", err);

      // Rollback to previous status in state
      setOrders((prevOrders) =>
        prevOrders.map((ord) =>
          ord.id === orderId ? { ...ord, status: previousStatus } : ord
        )
      );
      setSelectedOrder((prevSelected) =>
        prevSelected && prevSelected.id === orderId
          ? { ...prevSelected, status: previousStatus }
          : prevSelected
      );

      // Parse validation error message or default message
      let errMsg = language === "ar" ? "فشل تحديث حالة الطلب." : "Failed to update order status.";
      if (err.response && err.response.data && err.response.data.message) {
        errMsg = err.response.data.message;
      } else if (err.message) {
        errMsg = err.message;
      }
      showToastMessage(errMsg, "error");
    } finally {
      // Re-enable row dropdown by removing updating flag
      setUpdatingOrders((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
    }
  };

  // Open / Close Modal Handlers
  const handleOpenDetails = (order) => {
    setSelectedOrder(order);
    setIsDetailsModalOpen(true);
  };

  const handleCloseDetails = () => {
    setSelectedOrder(null);
    setIsDetailsModalOpen(false);
  };

  // 1. Memoized filtering and searching over loaded data
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "all" ||
        order.status.toLowerCase() === statusFilter.toLowerCase();

      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        order.orderNumber.toLowerCase().includes(query) ||
        order.customerName.toLowerCase().includes(query) ||
        order.customerPhone.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [orders, statusFilter, searchQuery]);

  // 2. Memoized summary stats calculations
  const stats = useMemo(() => {
    const totals = {
      total: orders.length,
      pending: 0,
      processing: 0,
      completed: 0
    };
    orders.forEach((order) => {
      const s = order.status.toLowerCase();
      if (s === "pending") totals.pending++;
      else if (s === "processing") totals.processing++;
      else if (s === "completed") totals.completed++;
    });
    return totals;
  }, [orders]);

  return (
    <div className="orders-management-container" dir={isRTL ? "rtl" : "ltr"}>
      
      {/* Statistics Cards */}
      <div className="stats-cards-grid">
        <div className="stat-card">
          <div className="stat-icon-wrapper total">
            <FiShoppingBag />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.total}</span>
            <span className="stat-label">{language === "ar" ? "إجمالي الطلبات" : "Total Orders"}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrapper pending">
            <FiClock />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.pending}</span>
            <span className="stat-label">{t("orders.statusPending")}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrapper processing">
            <FiTrendingUp />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.processing}</span>
            <span className="stat-label">{t("orders.statusProcessing")}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrapper completed">
            <FiCheckCircle />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.completed}</span>
            <span className="stat-label">{t("orders.statusCompleted")}</span>
          </div>
        </div>
      </div>

      {/* Search and Filters Controls */}
      <div className="controls-row">
        {/* Search */}
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
          <input
            type="text"
            className="search-input-field"
            placeholder={language === "ar" ? "بحث برقم الطلب، اسم العميل، الهاتف..." : "Search by order no, customer, phone..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Filter Tabs */}
        <div className="filter-tabs-wrapper">
          <button
            className={`filter-tab-btn ${statusFilter === "all" ? "active" : ""}`}
            onClick={() => setStatusFilter("all")}
          >
            {language === "ar" ? "الكل" : "All"}
          </button>
          <button
            className={`filter-tab-btn ${statusFilter === "pending" ? "active" : ""}`}
            onClick={() => setStatusFilter("pending")}
          >
            {t("orders.statusPending")}
          </button>
          <button
            className={`filter-tab-btn ${statusFilter === "processing" ? "active" : ""}`}
            onClick={() => setStatusFilter("processing")}
          >
            {t("orders.statusProcessing")}
          </button>
          <button
            className={`filter-tab-btn ${statusFilter === "completed" ? "active" : ""}`}
            onClick={() => setStatusFilter("completed")}
          >
            {t("orders.statusCompleted")}
          </button>
          <button
            className={`filter-tab-btn ${statusFilter === "cancelled" ? "active" : ""}`}
            onClick={() => setStatusFilter("cancelled")}
          >
            {t("orders.statusCancelled")}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon" />
          <p>{t("orders.loading")}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button className="retry-action-btn" onClick={fetchOrders}>
            {t("orders.retry")}
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="empty-state-card">
          <span className="empty-icon" role="img" aria-label="empty-box">📦</span>
          <h3>{language === "ar" ? "لا توجد طلبات" : "No orders found."}</h3>
          <p>{language === "ar" ? "لم يتم استلام أي طلبات في النظام بعد." : "No orders have been received in the system yet."}</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="empty-state-card">
          <span className="empty-icon" role="img" aria-label="empty-box">📦</span>
          <h3>{language === "ar" ? "لا توجد نتائج متطابقة" : "No matching orders found"}</h3>
          <p>{language === "ar" ? "جرب تعديل خيارات البحث أو التصفية." : "Try adjusting your search query or status filter."}</p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <OrdersTable
            orders={filteredOrders}
            onViewDetails={handleOpenDetails}
            onStatusChange={handleStatusChange}
            updatingOrders={updatingOrders}
            language={language}
            t={t}
          />

          {/* Mobile Cards View */}
          <div className="mobile-view-wrapper">
            {filteredOrders.map((order) => (
              <OrderCardMobile
                key={order.id}
                order={order}
                onViewDetails={handleOpenDetails}
                onStatusChange={handleStatusChange}
                isUpdating={!!updatingOrders[order.id]}
                language={language}
                t={t}
              />
            ))}
          </div>

          {/* Pagination Controls */}
          {pagination.last_page > 1 && (
            <div className="pagination-row">
              <button
                className="pagination-btn"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              >
                {isRTL ? <FiChevronRight /> : <FiChevronLeft />}
                <span>{language === "ar" ? "السابق" : "Previous"}</span>
              </button>
              <span className="pagination-info">
                {language === "ar" 
                  ? `صفحة ${currentPage} من ${pagination.last_page}` 
                  : `Page ${currentPage} of ${pagination.last_page}`}
              </span>
              <button
                className="pagination-btn"
                disabled={currentPage >= pagination.last_page}
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, pagination.last_page))}
              >
                <span>{language === "ar" ? "التالي" : "Next"}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          )}
        </>
      )}

      {/* Details Dialog */}
      <OrderDetailsModal
        order={selectedOrder}
        isOpen={isDetailsModalOpen}
        onClose={handleCloseDetails}
        language={language}
        t={t}
      />

      {/* Toast Notification */}
      {toast && (
        <div 
          className={`toast-notification ${toast.type} animate-toast-slide`}
          style={toast.type === "error" ? { borderInlineStartColor: "var(--danger)" } : {}}
        >
          <div className="toast-content">
            {toast.type === "success" ? (
              <FiCheckCircle className="toast-icon" style={{ color: "var(--success)" }} />
            ) : (
              <FiAlertCircle className="toast-icon" style={{ color: "var(--danger)" }} />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
