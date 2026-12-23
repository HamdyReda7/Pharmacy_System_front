import { useState, useEffect, useCallback, useMemo } from "react";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { employeeService } from "../../../../services/employeeService";
import EmployeesTable from "./EmployeesTable";
import EmployeeCardMobile from "./EmployeeCardMobile";
import EmployeeDetailsModal from "./EmployeeDetailsModal";
import EmployeeEditModal from "./EmployeeEditModal";
import EmployeeCreateModal from "./EmployeeCreateModal";
import {
  FiActivity,
  FiAlertCircle,
  FiSearch,
  FiChevronLeft,
  FiChevronRight,
  FiCheckCircle,
  FiPlus,
  FiRefreshCw,
  FiUsers,
} from "react-icons/fi";
import "./Employees.css";

export default function Employees() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  // Data States
  const [employees, setEmployees] = useState([]);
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
  const [employmentStatusFilter, setEmploymentStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");

  // Modal States
  const [selectedDetailsEmployee, setSelectedDetailsEmployee] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  const [selectedEditEmployee, setSelectedEditEmployee] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Toast Notification State
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  // Fetch Employees from API
  const fetchEmployees = useCallback(async (isRefresh = false) => {
    if (!token) {
      setEmployees([]);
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
      const responseData = await employeeService.getEmployees(
        currentPage,
        token,
        searchQuery.trim()
      );

      if (responseData?.success) {
        setEmployees(responseData.data || []);
        setError(null);
        if (responseData.pagination) {
          setPagination(responseData.pagination);
        }
      } else {
        throw new Error(
          responseData?.message ||
            (language === "ar"
              ? "فشل تحميل بيانات الموظفين."
              : "Failed to load employees.")
        );
      }
    } catch (err) {
      console.error("Error loading dashboard employees:", err);

      let errMsg =
        language === "ar"
          ? "فشل تحميل بيانات الموظفين."
          : "Failed to load employees.";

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
        setEmployees([]);
      }
    } finally {
      if (isRefresh) {
        setIsRefreshing(false);
      } else {
        setIsLoading(false);
      }
    }
  }, [token, currentPage, searchQuery, language, showToast]);

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore) {
        fetchEmployees();
      }
    });
    return () => {
      ignore = true;
    };
  }, [fetchEmployees]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  // Employee Details Modal handlers
  const handleOpenDetails = (employee) => {
    setSelectedDetailsEmployee(employee);
    setIsDetailsModalOpen(true);
  };

  const handleCloseDetails = () => {
    setSelectedDetailsEmployee(null);
    setIsDetailsModalOpen(false);
  };

  // Employee Edit Modal handlers
  const handleOpenEdit = (employee) => {
    setSelectedEditEmployee(employee);
    setIsEditModalOpen(true);
  };

  const handleCloseEdit = () => {
    setSelectedEditEmployee(null);
    setIsEditModalOpen(false);
  };

  const handleEmployeeCreated = (newEmployee, successMsg) => {
    fetchEmployees();
    showToast(
      successMsg ||
        (language === "ar"
          ? "تمت إضافة الموظف الجديد بنجاح!"
          : "Employee added successfully!"),
      "success"
    );
  };

  const handleEmployeeUpdated = (employeeId, updatedFields, successMsg) => {
    // Immediately reflect updated values in table & cards without reloading
    setEmployees((prev) =>
      prev.map((emp) => {
        if (emp.id === employeeId) {
          return {
            ...emp,
            ...updatedFields,
          };
        }
        return emp;
      })
    );

    showToast(
      successMsg ||
        (language === "ar"
          ? "تم تحديث بيانات الموظف بنجاح!"
          : "Employee updated successfully!"),
      "success"
    );
  };

  // Filter employees in memory (search, employment_status, and role)
  const filteredEmployees = useMemo(() => {
    if (!employees || !Array.isArray(employees)) return [];

    return employees.filter((emp) => {
      // 1. Search Query (Name, Email, Phone, Employee Number)
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        const nameMatch = emp.name ? String(emp.name).toLowerCase().includes(query) : false;
        const emailMatch = emp.email ? String(emp.email).toLowerCase().includes(query) : false;
        const phoneMatch = emp.phone ? String(emp.phone).toLowerCase().includes(query) : false;
        const numberMatch = emp.employee_number ? String(emp.employee_number).toLowerCase().includes(query) : false;
        if (!nameMatch && !emailMatch && !phoneMatch && !numberMatch) {
          return false;
        }
      }

      // 2. Employment Status filter
      if (employmentStatusFilter !== "all") {
        const status = emp.employment_status ? String(emp.employment_status).toLowerCase() : "";
        if (status !== employmentStatusFilter.toLowerCase()) {
          return false;
        }
      }

      // 3. Role filter
      if (roleFilter !== "all") {
        const role = emp.role ? String(emp.role).toLowerCase() : "";
        if (role !== roleFilter.toLowerCase()) {
          return false;
        }
      }

      return true;
    });
  }, [employees, searchQuery, employmentStatusFilter, roleFilter]);

  const hasActiveFilters = searchQuery.trim() !== "" || employmentStatusFilter !== "all" || roleFilter !== "all";

  return (
    <div
      className="employees-management-container"
      dir={isRTL ? "rtl" : "ltr"}
    >
      {/* Page Header */}
      <div className="employees-header-row">
        <div>
          <h1 className="dashboard-page-title">
            {t("dashboard.employees")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("dashboard.employeesSubtitle")}
          </p>
        </div>

        <button
          type="button"
          className="add-employee-primary-btn"
          onClick={() => setIsCreateModalOpen(true)}
        >
          <FiPlus size={16} />
          <span>
            {t("dashboard.addEmployee") ||
              (language === "ar" ? "إضافة موظف" : "Add Employee")}
          </span>
        </button>
      </div>

      {/* Controls Row: Search & Filters */}
      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
          <input
            type="text"
            className="search-input-field"
            placeholder={
              language === "ar"
                ? "بحث بالاسم، البريد الإلكتروني، الهاتف، الرقم..."
                : "Search by name, email, phone, number..."
            }
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>

        <div className="filters-group">
          {/* Employment Status Filter */}
          <select
            className="status-filter-select"
            value={employmentStatusFilter}
            onChange={(e) => setEmploymentStatusFilter(e.target.value)}
            aria-label={language === "ar" ? "فلترة حسب حالة العمل" : "Filter by employment status"}
          >
            <option value="all">{language === "ar" ? "كل الحالات" : "All Statuses"}</option>
            <option value="active">{language === "ar" ? "نشط" : "Active"}</option>
            <option value="on_leave">{language === "ar" ? "في إجازة" : "On Leave"}</option>
            <option value="suspended">{language === "ar" ? "معلّق" : "Suspended"}</option>
            <option value="terminated">{language === "ar" ? "منتهي الخدمة" : "Terminated"}</option>
            <option value="probation">{language === "ar" ? "تحت التجربة" : "Probation"}</option>
          </select>

          {/* Role Filter */}
          <select
            className="status-filter-select"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label={language === "ar" ? "فلترة حسب الدور" : "Filter by role"}
          >
            <option value="all">{language === "ar" ? "كل الأدوار" : "All Roles"}</option>
            <option value="pharmacist">{language === "ar" ? "صيدلي" : "Pharmacist"}</option>
            <option value="cashier">{language === "ar" ? "كاشير" : "Cashier"}</option>
          </select>

          {/* Refresh Button */}
          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={() => fetchEmployees(true)}
            disabled={isRefreshing || isLoading}
            title={language === "ar" ? "إعادة تحميل البيانات" : "Refresh data"}
            aria-label={language === "ar" ? "إعادة تحميل البيانات" : "Refresh data"}
          >
            <FiRefreshCw
              size={15}
              className={isRefreshing ? "animate-spin" : ""}
            />
            <span>
              {isRefreshing
                ? (language === "ar" ? "جاري التحديث..." : "Refreshing...")
                : (language === "ar" ? "تحديث" : "Refresh")}
            </span>
          </button>
        </div>
      </div>

      {/* Total Employees Count Bar */}
      {!isLoading && !isRefreshing && !error && employees.length > 0 && (
        <div className="employees-meta-bar">
          <div className="employees-total-count">
            <span className="count-label">
              {language === "ar" ? "إجمالي الموظفين:" : "Total Employees:"}
            </span>
            <span className="count-badge">
              {pagination.total ?? employees.length}{" "}
              {language === "ar" ? "موظفًا" : "employees"}
            </span>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {isLoading || isRefreshing ? (
        <div className="dashboard-loading-overlay">
          <FiActivity
            size={48}
            className="loading-icon animate-spin"
          />
          <p>
            {language === "ar"
              ? "جاري تحميل بيانات الموظفين..."
              : "Loading employees data..."}
          </p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={fetchEmployees}
          >
            {language === "ar" ? "إعادة المحاولة" : "Retry"}
          </button>
        </div>
      ) : employees.length === 0 && !hasActiveFilters ? (
        <div className="empty-state-card">
          <FiUsers size={44} className="empty-icon-svg" />

          <h3>
            {language === "ar" ? "لا يوجد موظفون" : "No Employees Found"}
          </h3>

          <p>
            {language === "ar"
              ? "لم يتم تسجيل أي موظفين في المنصة بعد."
              : "No employees have been registered on the platform yet."}
          </p>
        </div>
      ) : filteredEmployees.length === 0 ? (
        <div className="empty-state-card">
          <FiSearch size={44} className="empty-icon-svg" />

          <h3>
            {language === "ar" ? "لا توجد نتائج مطابقة" : "No Matching Results"}
          </h3>

          <p>
            {language === "ar"
              ? "جرب تعديل كلمات البحث أو الفلاتر."
              : "Try adjusting your search query or filters."}
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              className="retry-action-btn"
              onClick={() => {
                setSearchQuery("");
                setEmploymentStatusFilter("all");
                setRoleFilter("all");
                setCurrentPage(1);
              }}
            >
              {language === "ar"
                ? "إعادة ضبط البحث والفلاتر"
                : "Clear Search & Filters"}
            </button>
          )}
        </div>
      ) : (
        <div style={{ opacity: isRefreshing ? 0.65 : 1, transition: "opacity 0.2s ease" }}>
          {/* Desktop Table View */}
          <EmployeesTable
            employees={filteredEmployees}
            onViewDetails={handleOpenDetails}
            onEdit={handleOpenEdit}
            language={language}
          />

          {/* Mobile Cards View */}
          <div className="mobile-view-wrapper">
            {filteredEmployees.map((emp) => (
              <EmployeeCardMobile
                key={emp.id}
                employee={emp}
                onViewDetails={handleOpenDetails}
                onEdit={handleOpenEdit}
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
                <span>{language === "ar" ? "السابق" : "Previous"}</span>
              </button>

              <span className="pagination-info">
                {language === "ar"
                  ? `صفحة ${pagination.current_page} من ${pagination.last_page} (إجمالي ${pagination.total ?? employees.length} موظفًا)`
                  : `Page ${pagination.current_page} of ${pagination.last_page} (Total: ${pagination.total ?? employees.length})`}
              </span>

              <button
                type="button"
                className="pagination-btn"
                disabled={currentPage >= pagination.last_page}
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, pagination.last_page))}
              >
                <span>{language === "ar" ? "التالي" : "Next"}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Employee Details Modal */}
      {isDetailsModalOpen && (
        <EmployeeDetailsModal
          key={selectedDetailsEmployee?.id}
          employee={selectedDetailsEmployee}
          isOpen={isDetailsModalOpen}
          onClose={handleCloseDetails}
          token={token}
          language={language}
        />
      )}

      {/* Employee Edit Modal */}
      {isEditModalOpen && (
        <EmployeeEditModal
          key={selectedEditEmployee?.id}
          employee={selectedEditEmployee}
          isOpen={isEditModalOpen}
          onClose={handleCloseEdit}
          onEmployeeUpdated={handleEmployeeUpdated}
          token={token}
          language={language}
        />
      )}

      {/* Employee Create Modal */}
      {isCreateModalOpen && (
        <EmployeeCreateModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onEmployeeCreated={handleEmployeeCreated}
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

      {/* Scoped Styles for Refresh Button & Animation */}
      <style>{`
        .dashboard-refresh-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          padding: 0.65rem 1rem;
          background-color: var(--surface, #ffffff);
          border: 1px solid var(--border-light, #e2e8f0);
          border-radius: var(--radius-md, 8px);
          color: var(--text-primary, #1e293b);
          font-size: 0.9rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          outline: none;
          white-space: nowrap;
          user-select: none;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
        }
        .dashboard-refresh-btn:hover:not(:disabled) {
          background-color: var(--background, #f8fafc);
          border-color: var(--brand-purple, #6558d3);
          color: var(--brand-purple, #6558d3);
          transform: translateY(-1px);
          box-shadow: 0 2px 6px rgba(101, 88, 211, 0.15);
        }
        .dashboard-refresh-btn:active:not(:disabled) {
          transform: translateY(0);
        }
        .dashboard-refresh-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
          transform: none;
        }
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        .animate-spin {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
}
