import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "../../../context/AuthContext";
import useTranslation from "../../../hooks/useTranslation";
import { userService } from "../../../services/userService";
import UsersTable from "./UsersTable";
import UserCardMobile from "./UserCardMobile";
import UserDetailsModal from "./UserDetailsModal";
import { 
  FiActivity, 
  FiAlertCircle, 
  FiSearch, 
  FiChevronLeft, 
  FiChevronRight
} from "react-icons/fi";
import "./Users.css";

export default function Users() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  // Data States
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 5
  });

  // UI States
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal State
  const [selectedUser, setSelectedUser] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchUsers = async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const responseData = await userService.getUsers(currentPage, token);
      if (responseData && responseData.status) {
        setUsers(responseData.data || []);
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
        throw new Error(responseData.message || "Failed to load users.");
      }
    } catch (err) {
      console.error("Error loading dashboard users:", err);
      let errMsg = language === "ar" ? "فشل تحميل المستخدمين." : "Failed to load users.";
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
    fetchUsers();
  }, [currentPage, token]);

  const handleOpenDetails = (user) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };

  const handleCloseDetails = () => {
    setSelectedUser(null);
    setIsModalOpen(false);
  };

  // Memoized Search Filter
  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return users;
    const query = searchQuery.toLowerCase().trim();
    return users.filter((user) => {
      const matchesName = (user.name || "").toLowerCase().includes(query);
      const matchesEmail = (user.email || "").toLowerCase().includes(query);
      const matchesPhone = (user.phone || "").toLowerCase().includes(query);
      return matchesName || matchesEmail || matchesPhone;
    });
  }, [users, searchQuery]);

  return (
    <div className="users-management-container" dir={isRTL ? "rtl" : "ltr"}>
      {/* Page Header */}
      <div className="users-header-row">
        <div>
          <h1 className="dashboard-page-title">{t("dashboard.customers")}</h1>
          <p className="dashboard-page-subtitle">{t("dashboard.customersSubtitle")}</p>
        </div>
      </div>

      {/* Search Row */}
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
          <p>{language === "ar" ? "جاري تحميل بيانات المستخدمين..." : "Loading users data..."}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button className="retry-action-btn" onClick={fetchUsers}>
            {language === "ar" ? "إعادة المحاولة" : "Retry"}
          </button>
        </div>
      ) : users.length === 0 ? (
        <div className="empty-state-card">
          <span className="empty-icon" role="img" aria-label="empty-box">👥</span>
          <h3>{language === "ar" ? "لا يوجد مستخدمون" : "No users found"}</h3>
          <p>{language === "ar" ? "لم يتم تسجيل أي مستخدمين في المنصة بعد." : "No users have been registered on the platform yet."}</p>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="empty-state-card">
          <span className="empty-icon" role="img" aria-label="empty-box">👥</span>
          <h3>{language === "ar" ? "لا توجد نتائج متطابقة" : "No matching users found"}</h3>
          <p>{language === "ar" ? "جرب تعديل خيارات البحث أو كتابة كلمة أخرى." : "Try adjusting your search query or reset filters."}</p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <UsersTable
            users={filteredUsers}
            onViewDetails={handleOpenDetails}
            language={language}
          />

          {/* Mobile Cards View */}
          <div className="mobile-view-wrapper">
            {filteredUsers.map((user) => (
              <UserCardMobile
                key={user.id}
                user={user}
                onViewDetails={handleOpenDetails}
                language={language}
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
      <UserDetailsModal
        user={selectedUser}
        isOpen={isModalOpen}
        onClose={handleCloseDetails}
        token={token}
        language={language}
      />
    </div>
  );
}
