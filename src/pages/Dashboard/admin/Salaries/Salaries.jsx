import { useState, useEffect, useCallback, useMemo } from "react";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { salaryService } from "../../../../services/salaryService";
import { employeeService } from "../../../../services/employeeService";
import SalariesTable from "./SalariesTable";
import SalaryCardMobile from "./SalaryCardMobile";
import SalaryDetailsModal from "./SalaryDetailsModal";
import SalaryCreateModal from "./SalaryCreateModal";
import SalaryEditModal from "./SalaryEditModal";
import SalaryPaymentModal from "./SalaryPaymentModal";
import { formatCurrency } from "./salaryUtils";
import {
  FiActivity,
  FiDollarSign,
  FiPlus,
  FiChevronLeft,
  FiChevronRight,
  FiCheckCircle,
  FiAlertCircle,
  FiTrendingUp,
  FiCreditCard,
  FiRotateCcw,
} from "react-icons/fi";
import "./Salaries.css";

export default function Salaries() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  // Data States
  const [salaries, setSalaries] = useState([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 10,
  });

  // UI & Filter States
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [employeeIdFilter, setEmployeeIdFilter] = useState("");
  const [salaryMonthFilter, setSalaryMonthFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Employees List for filter dropdown if available
  const [employeesList, setEmployeesList] = useState([]);

  // Modal States
  const [selectedDetailsSalary, setSelectedDetailsSalary] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  const [selectedEditSalary, setSelectedEditSalary] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [selectedPaymentSalary, setSelectedPaymentSalary] = useState(null);
  const [paymentModalMode, setPaymentModalMode] = useState("record_payment");
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Toast Notification State
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Load employees list for filter dropdown if possible
  useEffect(() => {
    if (!token) return;
    let ignore = false;
    const fetchEmployees = async () => {
      try {
        const res = await employeeService.getEmployees(1, token);
        if (!ignore && res?.data) {
          setEmployeesList(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.warn("Could not load employees list for salary filters:", err);
      }
    };
    fetchEmployees();
    return () => {
      ignore = true;
    };
  }, [token]);

  // Fetch Salaries from API using Query Parameters
  const fetchSalaries = useCallback(async () => {
    if (!token) {
      setSalaries([]);
      setIsLoading(false);
      setError(
        language === "ar"
          ? "يرجى تسجيل الدخول أولاً."
          : "Please log in first."
      );
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const params = {
        page: currentPage,
        employee_id: employeeIdFilter,
        salary_month: salaryMonthFilter,
        status: statusFilter,
      };

      const responseData = await salaryService.getSalaries(params, token);

      if (responseData?.success !== false) {
        setSalaries(responseData.data || []);
        if (responseData.pagination) {
          setPagination(responseData.pagination);
        }
      } else {
        throw new Error(
          responseData?.message ||
          (language === "ar"
            ? "فشل تحميل سجلات المرتبات."
            : "Failed to load salary records.")
        );
      }
    } catch (err) {
      console.error("Error loading dashboard salaries:", err);
      const msg =
        err.response?.data?.message ||
        err.message ||
        (language === "ar"
          ? "فشل الاتصال بالخادم لجلب سجلات المرتبات."
          : "Failed to fetch salary records.");
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [
    token,
    currentPage,
    employeeIdFilter,
    salaryMonthFilter,
    statusFilter,
    language,
  ]);

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore) {
        fetchSalaries();
      }
    });
    return () => {
      ignore = true;
    };
  }, [fetchSalaries]);

  // Reset to page 1 whenever filters change
  const handleFilterChange = (setter) => (e) => {
    setter(e.target.value);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setEmployeeIdFilter("");
    setSalaryMonthFilter("");
    setStatusFilter("all");
    setCurrentPage(1);
  };

  // Accurate Stats Calculation:
  // Total records is strictly from pagination.total.
  // Net, paid, and remaining are summed from current view and clearly labeled with scope!
  const stats = useMemo(() => {
    const totalRecords = pagination.total || salaries.length;
    let pageNet = 0;
    let pagePaid = 0;
    let pageRemaining = 0;

    salaries.forEach((s) => {
      pageNet += Number(s.net_salary || 0);
      pagePaid += Number(s.paid_amount || 0);
      pageRemaining += Number(s.remaining_amount || 0);
    });

    return {
      totalRecords,
      pageNet,
      pagePaid,
      pageRemaining,
    };
  }, [pagination.total, salaries]);

  // Modal Handlers
  const handleOpenDetails = (salary) => {
    setSelectedDetailsSalary(salary);
    setIsDetailsModalOpen(true);
  };

  const handleOpenEdit = (salary) => {
    setSelectedEditSalary(salary);
    setIsEditModalOpen(true);
  };

  const handleOpenRecordPayment = (salary) => {
    setSelectedPaymentSalary(salary);
    setPaymentModalMode("record_payment");
    setIsPaymentModalOpen(true);
  };

  const handleOpenDirectPay = (salary) => {
    setSelectedPaymentSalary(salary);
    setPaymentModalMode("direct_pay");
    setIsPaymentModalOpen(true);
  };

  const handleSalaryCreated = (newRecord, successMsg) => {
    fetchSalaries();
    showToast(
      successMsg ||
      (language === "ar"
        ? "تم إنشاء سجل المرتب بنجاح!"
        : "Salary record created successfully!")
    );
  };

  const handleSalaryUpdated = (salaryId, updatedData, successMsg) => {
    fetchSalaries();
    showToast(
      successMsg ||
      (language === "ar"
        ? "تم تحديث سجل المرتب بنجاح!"
        : "Salary record updated successfully!")
    );
  };

  const handlePaymentSuccess = (salaryId, paymentData, successMsg) => {
    fetchSalaries();
    showToast(
      successMsg ||
      (language === "ar"
        ? "تمت عملية الدفع بنجاح!"
        : "Payment processed successfully!")
    );
  };

  return (
    <div
      className="salaries-management-container"
      dir={isRTL ? "rtl" : "ltr"}
    >
      {/* Toast Notification */}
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

      {/* Page Header */}
      <div className="salaries-header-row">
        <div>
          <h1 className="dashboard-page-title">
            {t("dashboard.salaries") || (language === "ar" ? "إدارة المرتبات" : "Salaries Management")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("dashboard.salariesSubtitle") ||
              (language === "ar"
                ? "عرض وإدارة استحقاقات وسجلات ودفعات مرتبات الموظفين."
                : "View and manage employee salary entitlements, records, and payments.")}
          </p>
        </div>

        <button
          type="button"
          className="add-salary-primary-btn"
          onClick={() => setIsCreateModalOpen(true)}
        >
          <FiPlus size={18} />
          <span>
            {t("dashboard.addSalary") || (language === "ar" ? "إضافة سجل مرتب" : "Add Salary Record")}
          </span>
        </button>
      </div>

      {/* Stats Cards Grid */}
      <div className="salary-stats-grid">
        {/* Card 1: Total Records */}
        <div className="salary-stat-card">
          <div className="salary-stat-icon-wrapper total">
            <FiDollarSign />
          </div>
          <div className="salary-stat-info">
            <span className="salary-stat-title">
              {language === "ar" ? "إجمالي السجلات" : "Total Salary Records"}
            </span>
            <span className="salary-stat-value">{stats.totalRecords}</span>
            <span className="salary-stat-scope-note">
              {language === "ar" ? "على مستوى النظام" : "System-wide count"}
            </span>
          </div>
        </div>

        {/* Card 2: Total Net Salary (Current View) */}
        <div className="salary-stat-card">
          <div className="salary-stat-icon-wrapper net">
            <FiTrendingUp />
          </div>
          <div className="salary-stat-info">
            <span className="salary-stat-title">
              {language === "ar" ? "صافي المرتبات" : "Net Salaries"}
            </span>
            <span className="salary-stat-value" style={{ color: "var(--brand-purple, #6558d3)" }}>
              {formatCurrency(stats.pageNet, language)}
            </span>
            <span className="salary-stat-scope-note">
              {language === "ar" ? "بيانات الصفحة الحالية" : "Current page view"}
            </span>
          </div>
        </div>

        {/* Card 3: Total Paid Amount (Current View) */}
        <div className="salary-stat-card">
          <div className="salary-stat-icon-wrapper paid">
            <FiCheckCircle />
          </div>
          <div className="salary-stat-info">
            <span className="salary-stat-title">
              {language === "ar" ? "إجمالي المدفوع" : "Total Paid"}
            </span>
            <span className="salary-stat-value" style={{ color: "#059669" }}>
              {formatCurrency(stats.pagePaid, language)}
            </span>
            <span className="salary-stat-scope-note">
              {language === "ar" ? "بيانات الصفحة الحالية" : "Current page view"}
            </span>
          </div>
        </div>

        {/* Card 4: Total Remaining Balance (Current View) */}
        <div className="salary-stat-card">
          <div className="salary-stat-icon-wrapper remaining">
            <FiCreditCard />
          </div>
          <div className="salary-stat-info">
            <span className="salary-stat-title">
              {language === "ar" ? "إجمالي المتبقي" : "Total Remaining"}
            </span>
            <span className="salary-stat-value" style={{ color: stats.pageRemaining > 0 ? "#dc2626" : "#059669" }}>
              {formatCurrency(stats.pageRemaining, language)}
            </span>
            <span className="salary-stat-scope-note">
              {language === "ar" ? "بيانات الصفحة الحالية" : "Current page view"}
            </span>
          </div>
        </div>
      </div>

      {/* Query Filters Card */}
      <div className="salaries-filters-card">
        <div className="salaries-filters-row">
          {/* Filter 1: Employee */}
          <div className="salary-filter-field">
            <label className="salary-filter-label" htmlFor="salary-filter-emp">
              {language === "ar" ? "الموظف" : "Employee"}
            </label>
            {employeesList.length > 0 ? (
              <select
                id="salary-filter-emp"
                className="salary-filter-select"
                value={employeeIdFilter}
                onChange={handleFilterChange(setEmployeeIdFilter)}
              >
                <option value="">{language === "ar" ? "جميع الموظفين" : "All Employees"}</option>
                {employeesList.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.employee_number || `#${emp.id}`})
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="salary-filter-emp"
                type="number"
                className="salary-filter-input"
                placeholder={language === "ar" ? "معرّف الموظف (ID)..." : "Employee ID..."}
                value={employeeIdFilter}
                onChange={handleFilterChange(setEmployeeIdFilter)}
              />
            )}
          </div>

          {/* Filter 2: Status */}
          <div className="salary-filter-field">
            <label className="salary-filter-label" htmlFor="salary-filter-status">
              {language === "ar" ? "حالة المرتب" : "Payment Status"}
            </label>
            <select
              id="salary-filter-status"
              className="salary-filter-select"
              value={statusFilter}
              onChange={handleFilterChange(setStatusFilter)}
            >
              <option value="all">{language === "ar" ? "جميع الحالات" : "All Statuses"}</option>
              <option value="pending">{language === "ar" ? "معلق (Pending)" : "Pending"}</option>
              <option value="partially_paid">{language === "ar" ? "مدفوع جزئياً (Partially Paid)" : "Partially Paid"}</option>
              <option value="paid">{language === "ar" ? "مدفوع بالكامل (Paid)" : "Paid"}</option>
            </select>
          </div>

          {/* Filter 3: Salary Month */}
          <div className="salary-filter-field">
            <label className="salary-filter-label" htmlFor="salary-filter-month">
              {language === "ar" ? "شهر المرتب" : "Salary Month"}
            </label>
            <input
              id="salary-filter-month"
              type="month"
              className="salary-filter-input"
              dir={isRTL ? "rtl" : "ltr"}
              value={salaryMonthFilter}
              onChange={handleFilterChange(setSalaryMonthFilter)}
            />
          </div>

          {/* Reset Filters Button */}
          <button
            type="button"
            className="reset-filters-btn"
            onClick={handleResetFilters}
            title={language === "ar" ? "إعادة تعيين الفلاتر" : "Reset Filters"}
          >
            <FiRotateCcw size={14} />
            <span>{language === "ar" ? "إعادة ضبط" : "Reset"}</span>
          </button>
        </div>
      </div>

      {/* Main Content: Loading, Error, Empty, or Data Table */}
      {isLoading ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>
            {language === "ar"
              ? "جاري تحميل سجلات المرتبات..."
              : "Loading salary records..."}
          </p>
        </div>
      ) : error ? (
        <div
          className="details-section-card"
          style={{ textAlign: "center", padding: "3rem 1.5rem" }}
        >
          <FiAlertCircle size={44} style={{ color: "var(--danger)", marginBottom: "1rem" }} />
          <h3 style={{ color: "var(--danger)", marginBottom: "0.5rem", fontSize: "1.1rem" }}>
            {language === "ar" ? "حدث خطأ أثناء جلب سجلات المرتبات" : "Failed to load salary records"}
          </h3>
          <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem", fontSize: "0.9rem" }}>
            {error}
          </p>
          <button
            type="button"
            className="add-salary-primary-btn"
            onClick={fetchSalaries}
            style={{ margin: "0 auto" }}
          >
            {language === "ar" ? "إعادة المحاولة" : "Retry"}
          </button>
        </div>
      ) : salaries.length === 0 ? (
        <div
          className="details-section-card"
          style={{ textAlign: "center", padding: "4rem 1.5rem" }}
        >
          <div className="empty-icon-wrapper" style={{ margin: "0 auto 1.25rem auto" }}>
            <FiDollarSign size={32} />
          </div>
          <h3 style={{ color: "var(--text-primary)", marginBottom: "0.5rem", fontWeight: "700" }}>
            {language === "ar" ? "لا توجد سجلات مرتبات مطابقة" : "No salary records found"}
          </h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", maxWidth: "420px", margin: "0 auto 1.5rem auto" }}>
            {language === "ar"
              ? "لم يتم العثور على أي سجلات مرتبات بناءً على الفلاتر المحددة، أو لم يتم إنشاء مرتبات بعد."
              : "No salary records found matching current query parameters, or no records have been added yet."}
          </p>
          <button
            type="button"
            className="add-salary-primary-btn"
            onClick={() => setIsCreateModalOpen(true)}
            style={{ margin: "0 auto" }}
          >
            <FiPlus size={16} />
            <span>{language === "ar" ? "إضافة أول سجل مرتب" : "Add First Salary Record"}</span>
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <SalariesTable
            salaries={salaries}
            onViewDetails={handleOpenDetails}
            onEdit={handleOpenEdit}
            onRecordPayment={handleOpenRecordPayment}
            onDirectPay={handleOpenDirectPay}
            language={language}
          />

          {/* Mobile Cards View */}
          <div className="mobile-view-wrapper">
            {salaries.map((salary) => (
              <SalaryCardMobile
                key={salary.id}
                salary={salary}
                onViewDetails={handleOpenDetails}
                onEdit={handleOpenEdit}
                onRecordPayment={handleOpenRecordPayment}
                onDirectPay={handleOpenDirectPay}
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
                  ? `صفحة ${pagination.current_page} من ${pagination.last_page} (الإجمالي: ${pagination.total})`
                  : `Page ${pagination.current_page} of ${pagination.last_page} (Total: ${pagination.total})`}
              </span>

              <button
                type="button"
                className="pagination-btn"
                disabled={currentPage >= pagination.last_page}
                onClick={() =>
                  setCurrentPage((prev) => Math.min(prev + 1, pagination.last_page))
                }
              >
                <span>{language === "ar" ? "التالي" : "Next"}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      {isDetailsModalOpen && (
        <SalaryDetailsModal
          key={selectedDetailsSalary?.id}
          salary={selectedDetailsSalary}
          isOpen={isDetailsModalOpen}
          onClose={() => setIsDetailsModalOpen(false)}
          onOpenRecordPayment={handleOpenRecordPayment}
          onOpenDirectPay={handleOpenDirectPay}
          token={token}
          language={language}
        />
      )}

      {isCreateModalOpen && (
        <SalaryCreateModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSalaryCreated={handleSalaryCreated}
          token={token}
          language={language}
        />
      )}

      {isEditModalOpen && (
        <SalaryEditModal
          key={selectedEditSalary?.id}
          salary={selectedEditSalary}
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onSalaryUpdated={handleSalaryUpdated}
          token={token}
          language={language}
        />
      )}

      {isPaymentModalOpen && (
        <SalaryPaymentModal
          key={`${selectedPaymentSalary?.id}-${paymentModalMode}`}
          salary={selectedPaymentSalary}
          initialMode={paymentModalMode}
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          onPaymentSuccess={handlePaymentSuccess}
          token={token}
          language={language}
        />
      )}
    </div>
  );
}
