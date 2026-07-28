import React, { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "../../../context/AuthContext";
import useTranslation from "../../../hooks/useTranslation";
import { adminService } from "../../../services/adminService";
import AdminsTable from "./AdminsTable";
import AdminCardMobile from "./AdminCardMobile";
import AdminDetailsModal from "./AdminDetailsModal";
import AddAdminModal from "./AddAdminModal";
import DeleteConfirmModal from "./DeleteConfirmModal";
import { 
  FiActivity, 
  FiAlertCircle, 
  FiSearch, 
  FiChevronLeft, 
  FiChevronRight,
  FiShield,
  FiUserCheck,
  FiUserMinus
} from "react-icons/fi";
import "./Admins.css";

export default function Admins() {
  const { token, user } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  // Data States
  const [admins, setAdmins] = useState([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 10
  });

  // UI States
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal State
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [adminToEdit, setAdminToEdit] = useState(null);

  // Delete State
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [adminToDelete, setAdminToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const deleteTriggerRef = useRef(null);
  
  // Refs & Toast
  const addAdminBtnRef = useRef(null);
  const [toast, setToast] = useState(null);

  const handleOpenCreate = () => {
    setAdminToEdit(null);
    setModalMode("create");
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (admin) => {
    setAdminToEdit(admin);
    setModalMode("edit");
    setIsAddModalOpen(true);
  };

  const handleOpenDelete = (admin, triggerRef) => {
    setAdminToDelete(admin);
    setDeleteError("");
    setIsDeleting(false);
    deleteTriggerRef.current = triggerRef.current;
    setIsDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!adminToDelete || isDeleting) return;

    setIsDeleting(true);
    setDeleteError("");

    try {
      const response = await adminService.deleteAdmin(adminToDelete.id, token);
      if (response && response.success) {
        // Optimistic UI updates
        setAdmins((prev) => prev.filter((a) => a.id !== adminToDelete.id));
        
        showToastMessage(
          language === "ar" 
            ? "تم حذف حساب المشرف بنجاح!" 
            : "Administrator deleted successfully!",
          "success"
        );
        
        setIsDeleteOpen(false);

        // Pagination page adjust logic
        // If this admin is the last item on the page, and we are not on page 1, go to previous page
        if (admins.length === 1 && currentPage > 1) {
          setCurrentPage((prev) => prev - 1);
        } else {
          // Re-fetch remaining admins to synchronize state
          fetchAdmins();
        }
      } else {
        throw new Error(response.message || "Failed to delete admin.");
      }
    } catch (err) {
      console.error("API error deleting admin:", err);
      let errMsg = language === "ar" ? "فشل حذف حساب المشرف." : "Failed to delete administrator account.";
      if (err.response && err.response.data && err.response.data.message) {
        errMsg = err.response.data.message;
      }
      setDeleteError(errMsg);
    } finally {
      setIsDeleting(false);
    }
  };

  const showToastMessage = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Fetching admin list from backend
  const fetchAdmins = async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const responseData = await adminService.getAdmins(currentPage, token);
      if (responseData && responseData.success) {
        setAdmins(responseData.data || []);
        if (responseData.pagination) {
          setPagination(responseData.pagination);
        } else {
          setPagination({
            current_page: currentPage,
            last_page: 1,
            total: (responseData.data || []).length,
            per_page: 10
          });
        }
      } else {
        throw new Error(responseData.message || "Failed to load admins.");
      }
    } catch (err) {
      console.error("Error loading dashboard admins:", err);
      let errMsg = language === "ar" ? "فشل تحميل المدراء." : "Failed to load administrators.";
      if (err.response) {
        if (err.response.status === 401) {
          errMsg = language === "ar" ? "جلسة العمل منتهية. يرجى تسجيل الدخول." : "Session expired. Please log in.";
        } else if (err.response.status === 403) {
          errMsg = language === "ar" ? "غير مصرح لك بالوصول لهذه الصفحة." : "Access forbidden. Unauthorized role.";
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
    fetchAdmins();
  }, [currentPage, token]);

  // View Details Handler
  const handleOpenDetails = (admin) => {
    setSelectedAdmin(admin);
    setIsModalOpen(true);
  };

  const handleCloseDetails = () => {
    setSelectedAdmin(null);
    setIsModalOpen(false);
  };

  // Performance Optimization: Memoized search results
  const filteredAdmins = useMemo(() => {
    if (!searchQuery.trim()) return admins;
    const query = searchQuery.toLowerCase().trim();
    return admins.filter((admin) => {
      const matchesName = admin.name?.toLowerCase().includes(query);
      const matchesEmail = admin.email?.toLowerCase().includes(query);
      const matchesPhone = admin.phone?.toLowerCase().includes(query);
      return matchesName || matchesEmail || matchesPhone;
    });
  }, [admins, searchQuery]);

  // Performance Optimization: Memoized statistics cards based on loaded data
  const stats = useMemo(() => {
    const totals = {
      total: admins.length,
      active: 0,
      inactive: 0
    };
    admins.forEach((admin) => {
      const isActive = admin.status === 1 || admin.status === "active" || admin.status === true;
      if (isActive) totals.active++;
      else totals.inactive++;
    });
    return totals;
  }, [admins]);

  return (
    <div className="admins-management-container" dir={isRTL ? "rtl" : "ltr"}>
      
      {/* Page Header */}
      <div className="admins-header-row">
        <div>
          <h1 className="dashboard-page-title">{t("dashboard.admins")}</h1>
          <p className="dashboard-page-subtitle">{t("dashboard.adminsSubtitle")}</p>
        </div>
        <button
          ref={addAdminBtnRef}
          className="add-admin-primary-btn"
          onClick={handleOpenCreate}
        >
          {t("dashboard.addAdmin") || (language === "ar" ? "+ إضافة مشرف" : "+ Add Admin")}
        </button>
      </div>

      {/* Statistics Cards */}
      <div className="stats-cards-grid">
        <div className="stat-card">
          <div className="stat-icon-wrapper total">
            <FiShield />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.total}</span>
            <span className="stat-label">{language === "ar" ? "إجمالي المدراء" : "Total Admins"}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrapper active">
            <FiUserCheck />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.active}</span>
            <span className="stat-label">{language === "ar" ? "الحسابات النشطة" : "Active Admins"}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrapper inactive">
            <FiUserMinus />
          </div>
          <div className="stat-info">
            <span className="stat-value">{stats.inactive}</span>
            <span className="stat-label">{language === "ar" ? "الحسابات غير النشطة" : "Inactive Admins"}</span>
          </div>
        </div>
      </div>

      {/* Search Bar Row */}
      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
          <input
            type="text"
            className="search-input-field"
            placeholder={language === "ar" ? "بحث بالاسم، البريد الإلكتروني، الهاتف..." : "Search by name, email, phone..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{language === "ar" ? "جاري تحميل بيانات المدراء..." : "Loading administrators data..."}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button className="retry-action-btn" onClick={fetchAdmins}>
            {language === "ar" ? "إعادة المحاولة" : "Retry"}
          </button>
        </div>
      ) : filteredAdmins.length === 0 ? (
        <div className="empty-state-card">
          <span className="empty-icon" role="img" aria-label="empty-box">👥</span>
          <h3>{language === "ar" ? "لا توجد نتائج متطابقة" : "No matching admins found"}</h3>
          <p>{language === "ar" ? "جرب تعديل خيارات البحث أو كتابة كلمة أخرى." : "Try adjusting your search query or reset filters."}</p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <AdminsTable
            admins={filteredAdmins}
            onViewDetails={handleOpenDetails}
            onEdit={handleOpenEdit}
            onDelete={handleOpenDelete}
            user={user}
            language={language}
          />

          {/* Mobile Cards View */}
          <div className="mobile-view-wrapper">
            {filteredAdmins.map((admin) => (
              <AdminCardMobile
                key={admin.id}
                admin={admin}
                onViewDetails={handleOpenDetails}
                onEdit={handleOpenEdit}
                onDelete={handleOpenDelete}
                user={user}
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

      {/* Detail view Modal popup */}
      <AdminDetailsModal
        admin={selectedAdmin}
        isOpen={isModalOpen}
        onClose={handleCloseDetails}
        token={token}
        language={language}
        t={t}
      />

      {/* Add Admin Modal popup */}
      <AddAdminModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={(msg) => {
          showToastMessage(msg, "success");
          fetchAdmins(); // Refresh list preserving page and search query
        }}
        triggerRef={addAdminBtnRef}
        token={token}
        language={language}
        mode={modalMode}
        admin={adminToEdit}
      />

      {/* Delete Admin Modal popup */}
      <DeleteConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        admin={adminToDelete}
        user={user}
        isDeleting={isDeleting}
        error={deleteError}
        language={language}
        triggerRef={deleteTriggerRef}
      />

      {/* Toast notification */}
      {toast && (
        <div 
          className={`toast-notification ${toast.type} animate-toast-slide`}
          style={toast.type === "error" ? { borderInlineStartColor: "var(--danger)" } : {}}
        >
          <div className="toast-content">
            {toast.type === "success" ? (
              <FiUserCheck className="toast-icon" style={{ color: "var(--success)" }} />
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
