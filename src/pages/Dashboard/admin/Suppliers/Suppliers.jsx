import { useState, useEffect, useCallback, useMemo } from "react";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { supplierService } from "../../../../services/supplierService";
import SuppliersTable from "./SuppliersTable";
import SupplierCardMobile from "./SupplierCardMobile";
import SupplierDetailsModal from "./SupplierDetailsModal";
import SupplierModal from "./SupplierModal";
import {
  FiActivity,
  FiAlertCircle,
  FiSearch,
  FiChevronLeft,
  FiChevronRight,
  FiCheckCircle,
  FiPlus,
  FiRefreshCw,
  FiTruck,
  FiUserCheck,
  FiUserX,
} from "react-icons/fi";
import "./Suppliers.css";

export default function Suppliers() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  // Data States
  const [suppliers, setSuppliers] = useState([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 10,
  });

  // UI & Filter States
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "active" | "inactive"

  // Modal States
  const [selectedDetailsSupplier, setSelectedDetailsSupplier] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  const [selectedEditSupplier, setSelectedEditSupplier] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create"); // "create" | "edit"

  // Toast State
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  // Fetch Suppliers from API
  const fetchSuppliers = useCallback(
    async (isRefresh = false) => {
      if (!token) {
        setSuppliers([]);
        setIsLoading(false);
        setIsRefreshing(false);
        setError(
          language === "ar"
            ? "يرجى تسجيل الدخول أولاً."
            : "Please log in first."
        );
        return;
      }

      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
        setError(null);
      }

      try {
        const params = {
          page: currentPage,
        };

        if (searchQuery.trim()) {
          params.search = searchQuery.trim();
        }

        if (statusFilter !== "all") {
          params.status = statusFilter;
        }

        const responseData = await supplierService.getSuppliers(params, token);

        if (responseData && responseData.success !== false) {
          const list = Array.isArray(responseData.data)
            ? responseData.data
            : responseData.data?.data || [];

          setSuppliers(list);
          setError(null);

          if (responseData.pagination) {
            setPagination(responseData.pagination);
          } else if (responseData.data?.pagination) {
            setPagination(responseData.data.pagination);
          }
        } else {
          throw new Error(
            responseData?.message ||
              (language === "ar"
                ? "فشل تحميل بيانات الموردين."
                : "Failed to load suppliers.")
          );
        }
      } catch (err) {
        console.error("Error loading suppliers:", err);

        let errMsg =
          language === "ar"
            ? "فشل تحميل بيانات الموردين."
            : "Failed to load suppliers.";

        if (err.response) {
          if (err.response.status === 401) {
            errMsg =
              language === "ar"
                ? "جلسة العمل منتهية. يرجى تسجيل الدخول."
                : "Session expired. Please log in.";
          } else if (err.response.status === 403) {
            errMsg =
              language === "ar"
                ? "غير مصرح لك بالوصول لهذه الصفحة."
                : "Access forbidden. Unauthorized role.";
          } else {
            errMsg = err.response.data?.message || errMsg;
          }
        } else if (err.request) {
          errMsg =
            language === "ar"
              ? "خطأ في الاتصال بالشبكة."
              : "Network connection error.";
        }

        if (isRefresh) {
          showToast(errMsg, "error");
        } else {
          setError(errMsg);
          setSuppliers([]);
        }
      } finally {
        if (isRefresh) {
          setIsRefreshing(false);
        } else {
          setIsLoading(false);
        }
      }
    },
    [token, currentPage, searchQuery, statusFilter, language, showToast]
  );

  // Fetch when page, search or status filter changes
  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore) {
        fetchSuppliers();
      }
    });
    return () => {
      ignore = true;
    };
  }, [fetchSuppliers]);

  // Handlers for Filters
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (e) => {
    setStatusFilter(e.target.value);
    setCurrentPage(1);
  };

  // Handlers for Details Modal
  const handleOpenDetails = (supplier) => {
    setSelectedDetailsSupplier(supplier);
    setIsDetailsModalOpen(true);
  };

  const handleCloseDetails = () => {
    setSelectedDetailsSupplier(null);
    setIsDetailsModalOpen(false);
  };

  // Handlers for Create/Edit Modal
  const handleOpenCreate = () => {
    setSelectedEditSupplier(null);
    setModalMode("create");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (supplier) => {
    setSelectedEditSupplier(supplier);
    setModalMode("edit");
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setSelectedEditSupplier(null);
    setIsModalOpen(false);
  };

  const handleSupplierSaved = (savedData, successMsg) => {
    if (modalMode === "create") {
      fetchSuppliers();
    } else {
      // Update locally immediately
      setSuppliers((prev) =>
        prev.map((s) => (s.id === savedData.id ? { ...s, ...savedData } : s))
      );
      if (selectedDetailsSupplier?.id === savedData.id) {
        setSelectedDetailsSupplier((prev) => ({ ...prev, ...savedData }));
      }
    }
    showToast(successMsg, "success");
  };

  // Handler for direct Status Toggle via PUT /admin/suppliers/{id}
  const handleToggleStatus = async (supplier) => {
    const isCurrentlyActive = Boolean(
      supplier.is_active === true ||
      supplier.is_active === 1 ||
      supplier.is_active === "1" ||
      supplier.is_active === "active" ||
      supplier.status === true ||
      supplier.status === 1 ||
      supplier.status === "1" ||
      supplier.status === "active"
    );

    const newActiveState = !isCurrentlyActive;

    try {
      const res = await supplierService.updateSupplierStatus(
        supplier.id,
        newActiveState,
        token
      );

      if (res && res.success !== false) {
        // Update local list
        setSuppliers((prev) =>
          prev.map((s) =>
            s.id === supplier.id
              ? {
                  ...s,
                  is_active: newActiveState,
                  status: newActiveState ? "active" : "inactive",
                }
              : s
          )
        );

        if (selectedDetailsSupplier?.id === supplier.id) {
          setSelectedDetailsSupplier((prev) => ({
            ...prev,
            is_active: newActiveState,
            status: newActiveState ? "active" : "inactive",
          }));
        }

        const msg = isRTL
          ? newActiveState
            ? "تم تفعيل المورد بنجاح!"
            : "تم تعطيل المورد بنجاح!"
          : newActiveState
          ? "Supplier activated successfully!"
          : "Supplier deactivated successfully!";
        showToast(msg, "success");
      } else {
        throw new Error(
          res?.message ||
            (isRTL ? "فشل تغيير حالة المورد." : "Failed to change supplier status.")
        );
      }
    } catch (err) {
      console.error("Error toggling supplier status:", err);
      const errMsg =
        err.response?.data?.message ||
        (isRTL
          ? "حدث خطأ أثناء تغيير حالة المورد."
          : "An error occurred while changing supplier status.");
      showToast(errMsg, "error");
    }
  };

  // Compute accurate active and inactive counts from current loaded list
  const activeCount = useMemo(() => {
    return suppliers.filter(
      (s) =>
        s.is_active === true ||
        s.is_active === 1 ||
        s.is_active === "active" ||
        s.status === true ||
        s.status === 1 ||
        s.status === "active"
    ).length;
  }, [suppliers]);

  const inactiveCount = useMemo(() => {
    return suppliers.length - activeCount;
  }, [suppliers, activeCount]);

  const hasActiveFilters = searchQuery.trim() !== "" || statusFilter !== "all";

  return (
    <div
      className="suppliers-management-container"
      dir={isRTL ? "rtl" : "ltr"}
    >
      {/* Page Header */}
      <div className="suppliers-header-row">
        <div>
          <h1 className="dashboard-page-title">
            {t("dashboard.suppliers") || (isRTL ? "الموردون" : "Suppliers")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("dashboard.suppliersSubtitle") ||
              (isRTL
                ? "عرض وإدارة موردي الأدوية والمستلزمات الطبية والبيانات المالية."
                : "View and manage medical supplies and pharmaceutical vendors.")}
          </p>
        </div>

        <button
          type="button"
          className="add-supplier-primary-btn"
          onClick={handleOpenCreate}
        >
          <FiPlus size={16} />
          <span>
            {t("dashboard.addSupplier") ||
              (isRTL ? "إضافة مورد" : "Add Supplier")}
          </span>
        </button>
      </div>

      {/* Statistics Bar */}
      <div className="suppliers-stats-bar">
        {/* Total Suppliers */}
        <button
          type="button"
          className={`supplier-stat-card ${
            statusFilter === "all" ? "is-active" : ""
          }`}
          onClick={() => {
            setStatusFilter("all");
            setCurrentPage(1);
          }}
        >
          <div className="stat-icon-wrapper total">
            <FiTruck size={22} />
          </div>
          <div className="stat-info">
            <span className="stat-label">
              {isRTL ? "إجمالي الموردين" : "Total Suppliers"}
            </span>
            {isLoading || isRefreshing ? (
              <div className="skeleton-pulse skeleton-stat-val" />
            ) : (
              <span className="stat-value">
                {pagination.total ?? suppliers.length}
              </span>
            )}
          </div>
        </button>

        {/* Active Suppliers */}
        <button
          type="button"
          className={`supplier-stat-card ${
            statusFilter === "active" ? "is-active" : ""
          }`}
          onClick={() => {
            setStatusFilter("active");
            setCurrentPage(1);
          }}
        >
          <div className="stat-icon-wrapper active">
            <FiUserCheck size={22} />
          </div>
          <div className="stat-info">
            <span className="stat-label">
              {isRTL ? "الموردون النشطون (الصفحة)" : "Active (This Page)"}
            </span>
            {isLoading || isRefreshing ? (
              <div className="skeleton-pulse skeleton-stat-val" />
            ) : (
              <span className="stat-value">{activeCount}</span>
            )}
          </div>
        </button>

        {/* Inactive Suppliers */}
        <button
          type="button"
          className={`supplier-stat-card ${
            statusFilter === "inactive" ? "is-active" : ""
          }`}
          onClick={() => {
            setStatusFilter("inactive");
            setCurrentPage(1);
          }}
        >
          <div className="stat-icon-wrapper inactive">
            <FiUserX size={22} />
          </div>
          <div className="stat-info">
            <span className="stat-label">
              {isRTL ? "الموردون غير النشطين (الصفحة)" : "Inactive (This Page)"}
            </span>
            {isLoading || isRefreshing ? (
              <div className="skeleton-pulse skeleton-stat-val" />
            ) : (
              <span className="stat-value">{inactiveCount}</span>
            )}
          </div>
        </button>
      </div>

      {/* Controls Row: Search & Filters */}
      <div className="controls-row">
        {/* Search Field */}
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
          <input
            type="text"
            className="search-input-field"
            placeholder={
              isRTL
                ? "بحث باسم المورد، الهاتف..."
                : "Search by supplier name, phone..."
            }
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>

        {/* Filters Group */}
        <div className="suppliers-filters-group">
          {/* Status Filter */}
          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={handleStatusFilterChange}
            aria-label={isRTL ? "فلترة حسب الحالة" : "Filter by status"}
          >
            <option value="all">{isRTL ? "كل الحالات" : "All Statuses"}</option>
            <option value="active">{isRTL ? "نشط" : "Active"}</option>
            <option value="inactive">{isRTL ? "غير نشط" : "Inactive"}</option>
          </select>

          {/* Refresh Button */}
          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={() => fetchSuppliers(true)}
            disabled={isRefreshing || isLoading}
            title={isRTL ? "إعادة تحميل البيانات" : "Refresh data"}
            aria-label={isRTL ? "إعادة تحميل البيانات" : "Refresh data"}
          >
            <FiRefreshCw
              size={15}
              className={isRefreshing ? "animate-spin" : ""}
            />
            <span>
              {isRefreshing
                ? isRTL
                  ? "جاري التحديث..."
                  : "Refreshing..."
                : isRTL
                ? "تحديث"
                : "Refresh"}
            </span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading || isRefreshing ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>
            {isRTL
              ? "جاري تحميل بيانات الموردين..."
              : "Loading suppliers data..."}
          </p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => fetchSuppliers(false)}
          >
            {isRTL ? "إعادة المحاولة" : "Retry"}
          </button>
        </div>
      ) : suppliers.length === 0 && !hasActiveFilters ? (
        <div className="empty-state-card">
          <FiTruck size={44} className="empty-icon-svg" />
          <h3>{isRTL ? "لا يوجد موردون" : "No Suppliers Found"}</h3>
          <p>
            {isRTL
              ? "لم يتم تسجيل أي موردين في النظام بعد. ابدأ بإضافة موردك الأول."
              : "No suppliers registered yet. Start by adding your first supplier."}
          </p>
        </div>
      ) : suppliers.length === 0 ? (
        <div className="empty-state-card">
          <FiSearch size={44} className="empty-icon-svg" />
          <h3>{isRTL ? "لا توجد نتائج مطابقة" : "No Matching Results"}</h3>
          <p>
            {isRTL
              ? "جرب تعديل كلمات البحث أو الفلاتر."
              : "Try adjusting your search query or filters."}
          </p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
              setCurrentPage(1);
            }}
          >
            {isRTL ? "إعادة ضبط البحث والفلاتر" : "Clear Search & Filters"}
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <SuppliersTable
            suppliers={suppliers}
            onViewDetails={handleOpenDetails}
            onEdit={handleOpenEdit}
            onToggleStatus={handleToggleStatus}
            language={language}
          />

          {/* Mobile Cards View */}
          <div className="suppliers-mobile-view">
            {suppliers.map((supplier) => (
              <SupplierCardMobile
                key={supplier.id}
                supplier={supplier}
                onViewDetails={handleOpenDetails}
                onEdit={handleOpenEdit}
                onToggleStatus={handleToggleStatus}
                language={language}
              />
            ))}
          </div>

          {/* Pagination Controls */}
          {pagination.last_page > 1 && (
            <div className="pagination-row">
              <button
                type="button"
                className="pagination-btn"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              >
                {isRTL ? <FiChevronRight /> : <FiChevronLeft />}
                <span>{isRTL ? "السابق" : "Previous"}</span>
              </button>

              <span className="pagination-info">
                {isRTL
                  ? `صفحة ${pagination.current_page} من ${pagination.last_page} (إجمالي ${pagination.total ?? suppliers.length} موردًا)`
                  : `Page ${pagination.current_page} of ${pagination.last_page} (Total: ${pagination.total ?? suppliers.length})`}
              </span>

              <button
                type="button"
                className="pagination-btn"
                disabled={currentPage >= pagination.last_page}
                onClick={() =>
                  setCurrentPage((prev) =>
                    Math.min(prev + 1, pagination.last_page)
                  )
                }
              >
                <span>{isRTL ? "التالي" : "Next"}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          )}
        </>
      )}

      {/* Supplier Details Modal */}
      {isDetailsModalOpen && (
        <SupplierDetailsModal
          key={selectedDetailsSupplier?.id}
          supplier={selectedDetailsSupplier}
          isOpen={isDetailsModalOpen}
          onClose={handleCloseDetails}
          onEdit={handleOpenEdit}
          onToggleStatus={handleToggleStatus}
          token={token}
          language={language}
        />
      )}

      {/* Supplier Create/Edit Modal */}
      {isModalOpen && (
        <SupplierModal
          key={selectedEditSupplier ? `edit-${selectedEditSupplier.id}` : "create"}
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          mode={modalMode}
          supplier={selectedEditSupplier}
          onSupplierSaved={handleSupplierSaved}
          token={token}
          language={language}
        />
      )}

      {/* Toast Notification Banner */}
      {toast && (
        <div
          className={`toast-notification ${toast.type} animate-toast-slide`}
          role="status"
          aria-live="polite"
        >
          <div className="toast-content">
            {toast.type === "success" ? (
              <FiCheckCircle className="toast-icon" style={{ color: "#10b981" }} />
            ) : (
              <FiAlertCircle className="toast-icon" style={{ color: "#ef4444" }} />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}

