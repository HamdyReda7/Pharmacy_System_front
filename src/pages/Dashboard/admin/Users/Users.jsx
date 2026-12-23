
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { userService } from "../../../../services/userService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import UsersTable from "./UsersTable";
import UserCardMobile from "./UserCardMobile";
import UserDetailsModal from "./UserDetailsModal";
import UserStatusModal from "./UserStatusModal";
import DirectCustomersTable from "./DirectCustomersTable";
import DirectCustomerCardMobile from "./DirectCustomerCardMobile";
import DirectCustomerDetailsModal from "./DirectCustomerDetailsModal";
import {
  FiActivity,
  FiAlertCircle,
  FiSearch,
  FiChevronLeft,
  FiChevronRight,
  FiRefreshCw,
  FiCheckCircle,
  FiUser,
  FiUsers,
} from "react-icons/fi";
import "./Users.css";

export default function Users() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  // Active Tab: "store" | "direct"
  const [activeTab, setActiveTab] = useState("store");

  // Data States (Store Customers)
  const [users, setUsers] = useState([]);

  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 5,
  });

  // UI States
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Toast Notification State
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  // Details Modal State
  const [selectedUser, setSelectedUser] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Status Modal State
  const [selectedStatusUser, setSelectedStatusUser] = useState(null);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);

  // ========================
  // Direct Pharmacy Customers State (Independent)
  // ========================
  const [directCustomers, setDirectCustomers] = useState([]);
  const [allDirectCustomers, setAllDirectCustomers] = useState([]);
  const directAllLoadedRef = useRef(false);
  const [directPagination, setDirectPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 5,
  });
  const [directLoading, setDirectLoading] = useState(false);
  const [directRefreshing, setDirectRefreshing] = useState(false);
  const [directError, setDirectError] = useState(null);
  const [directPage, setDirectPage] = useState(1);
  const [directSearch, setDirectSearch] = useState("");
  const [selectedDirectCustomer, setSelectedDirectCustomer] = useState(null);
  const [isDirectModalOpen, setIsDirectModalOpen] = useState(false);

  // Filter users in memory based on statusFilter (all / active / inactive)
  const isUserActive = (u) => {
    if (!u) return false;
    if (u.is_active !== undefined && u.is_active !== null) {
      return (
        u.is_active === true ||
        u.is_active === 1 ||
        u.is_active === "1" ||
        u.is_active === "active"
      );
    }
    return (
      u.status === true ||
      u.status === 1 ||
      u.status === "1" ||
      u.status === "active"
    );
  };

  const filteredUsers = useMemo(() => {
    if (!users || !Array.isArray(users)) return [];
    if (statusFilter === "all") return users;

    return users.filter((u) => {
      const active = isUserActive(u);
      if (statusFilter === "active") return active;
      if (statusFilter === "inactive") return !active;
      return true;
    });
  }, [users, statusFilter]);

  // Fetch Users
  const fetchUsers = useCallback(async (isRefresh = false) => {
    if (!token) {
      setUsers([]);
      setIsLoading(false);
      setIsRefreshing(false);
      setError(t("customersPage.loginRequired"));
      return;
    }

    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
      setError(null);
    }

    try {
      const responseData = await userService.getUsers(
        currentPage,
        token,
        searchQuery.trim(),
        language
      );

      if (responseData?.success) {
        setUsers(responseData.data || []);
        setError(null);

        if (responseData.pagination) {
          setPagination(responseData.pagination);
        }
      } else {
        throw new Error(
          resolveLocalizedMessage(
            responseData?.message,
            t("customersPage.loadError"),
            language
          )
        );
      }
    } catch (err) {
      console.error("Error loading dashboard users:", err);

      let errMsg = t("customersPage.loadError");

      if (err.response) {
        if (err.response.status === 401) {
          errMsg = t("customersPage.sessionExpired");
        } else if (err.response.status === 403) {
          errMsg = t("customersPage.accessForbidden");
        } else {
          errMsg = resolveLocalizedMessage(
            err.response.data?.message,
            errMsg,
            language
          );
        }
      } else if (err.request) {
        errMsg = t("customersPage.networkError");
      }

      if (isRefresh) {
        showToast(errMsg, "error");
      } else {
        setError(errMsg);
        setUsers([]);
      }
    } finally {
      if (isRefresh) {
        setIsRefreshing(false);
      } else {
        setIsLoading(false);
      }
    }
  }, [token, currentPage, searchQuery, language, showToast]);

  // Reset page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  // Direct Pharmacy Customers Fetch & Filter
  const hasDirectSearch = directSearch.trim().length > 0;

  const fetchDirectCustomers = useCallback(
    async (isRefresh = false, forceReload = false) => {
      if (!token) {
        setDirectCustomers([]);
        setAllDirectCustomers([]);
        directAllLoadedRef.current = false;
        setDirectLoading(false);
        setDirectRefreshing(false);
        setDirectError(t("customersPage.loginRequired"));
        return;
      }

      if (isRefresh) {
        setDirectRefreshing(true);
      } else {
        setDirectLoading(true);
      }
      setDirectError(null);

      try {
        if (hasDirectSearch) {
          if (directAllLoadedRef.current && !forceReload && !isRefresh) {
            setDirectLoading(false);
            setDirectRefreshing(false);
            return;
          }

          const firstRes = await userService.getDirectCustomers(
            1,
            token,
            language
          );
          if (!firstRes?.success) {
            throw new Error(
              resolveLocalizedMessage(
                firstRes?.message,
                t("customersPage.loadError"),
                language
              )
            );
          }

          const firstItems = Array.isArray(firstRes.data) ? firstRes.data : [];
          const pag = firstRes.pagination || {
            current_page: 1,
            last_page: 1,
            total: firstItems.length,
            per_page: firstItems.length || 5,
          };

          let combined = [...firstItems];
          const lastPage = Math.max(1, Number(pag.last_page) || 1);
          if (lastPage > 1) {
            const promises = [];
            for (let p = 2; p <= lastPage; p += 1) {
              promises.push(userService.getDirectCustomers(p, token, language));
            }
            const rest = await Promise.all(promises);
            rest.forEach((r) => {
              if (Array.isArray(r?.data)) {
                combined = combined.concat(r.data);
              }
            });
          }

          setAllDirectCustomers(combined);
          setDirectPagination((prev) => ({
            ...prev,
            per_page: Math.max(1, Number(pag.per_page) || prev.per_page || 5),
          }));
          directAllLoadedRef.current = true;
        } else {
          if (isRefresh || forceReload) {
            directAllLoadedRef.current = false;
          }
          const res = await userService.getDirectCustomers(
            directPage,
            token,
            language
          );
          if (!res?.success) {
            throw new Error(
              resolveLocalizedMessage(
                res?.message,
                t("customersPage.loadError"),
                language
              )
            );
          }
          const list = Array.isArray(res.data) ? res.data : [];
          setDirectCustomers(list);
          setDirectPagination(
            res.pagination || {
              current_page: directPage,
              last_page: 1,
              total: list.length,
              per_page: 5,
            }
          );
        }
      } catch (err) {
        console.error("Error loading direct customers:", err);
        const errMsg = resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          t("customersPage.loadError"),
          language
        );
        if (isRefresh) {
          showToast(errMsg, "error");
        } else {
          setDirectError(errMsg);
        }
      } finally {
        setDirectLoading(false);
        setDirectRefreshing(false);
      }
    },
    [token, language, directPage, hasDirectSearch, showToast]
  );

  useEffect(() => {
    if (activeTab === "direct") {
      fetchDirectCustomers(false, false);
    }
  }, [activeTab, fetchDirectCustomers]);

  const directSource = hasDirectSearch ? allDirectCustomers : directCustomers;

  const filteredDirectCustomers = useMemo(() => {
    if (!hasDirectSearch) return directSource;
    const q = directSearch.trim().toLowerCase();
    return directSource.filter((c) => {
      const matchName = String(c.name || "").toLowerCase().includes(q);
      const matchPhone = String(c.phone || "").toLowerCase().includes(q);
      const matchAddress = String(c.address || "").toLowerCase().includes(q);
      return matchName || matchPhone || matchAddress;
    });
  }, [directSource, hasDirectSearch, directSearch]);

  const effectiveDirectPagination = useMemo(() => {
    if (!hasDirectSearch) return directPagination;
    const perPage = Math.max(1, Number(directPagination.per_page) || 5);
    const total = filteredDirectCustomers.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const current = Math.min(directPage, lastPage);
    return {
      current_page: current,
      last_page: lastPage,
      per_page: perPage,
      total,
    };
  }, [hasDirectSearch, directPagination, filteredDirectCustomers.length, directPage]);

  const displayedDirectCustomers = useMemo(() => {
    if (!hasDirectSearch) return filteredDirectCustomers;
    const start =
      (effectiveDirectPagination.current_page - 1) *
      effectiveDirectPagination.per_page;
    return filteredDirectCustomers.slice(
      start,
      start + effectiveDirectPagination.per_page
    );
  }, [hasDirectSearch, filteredDirectCustomers, effectiveDirectPagination]);

  // Fetch data
  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // User Details
  const handleOpenDetails = (user) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };

  const handleCloseDetails = () => {
    setSelectedUser(null);
    setIsModalOpen(false);
  };

  // User Status
  const handleOpenStatus = (user) => {
    setSelectedStatusUser(user);
    setIsStatusModalOpen(true);
  };

  const handleCloseStatus = () => {
    setSelectedStatusUser(null);
    setIsStatusModalOpen(false);
  };

  const handleStatusUpdated = (userId, newStatus, apiMessage) => {
    setUsers((prevUsers) =>
      prevUsers.map((u) => {
        if (u.id === userId) {
          return {
            ...u,
            status: newStatus,
            is_active: newStatus,
          };
        }
        return u;
      })
    );

    const fallback = newStatus
      ? t("customersPage.activateSuccess")
      : t("customersPage.deactivateSuccess");
    showToast(resolveLocalizedMessage(apiMessage, fallback, language), "success");
  };

  return (
    <div
      className="users-management-container"
      dir={isRTL ? "rtl" : "ltr"}
    >
      {/* Page Header */}
      <div className="users-header-row">
        <div>
          <h1 className="dashboard-page-title">
            {t("dashboard.customers")}
          </h1>

          <p className="dashboard-page-subtitle">
            {t("dashboard.customersSubtitle")}
          </p>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="customers-tabs-row">
        <div className="customers-tabs-bar" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "store"}
            className={`customers-tab-btn ${activeTab === "store" ? "active" : ""}`}
            onClick={() => setActiveTab("store")}
          >
            <FiUsers size={16} />
            <span>{t("customersPage.storeCustomersTab")}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "direct"}
            className={`customers-tab-btn ${activeTab === "direct" ? "active" : ""}`}
            onClick={() => setActiveTab("direct")}
          >
            <FiUser size={16} />
            <span>{t("customersPage.directCustomersTab")}</span>
          </button>
        </div>
      </div>

      {activeTab === "store" && (
        <>
      {/* Search Row */}
      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />

          <input
            type="text"
            className="search-input-field"
            placeholder={
              language === "ar"
                ? "بحث بالاسم، البريد الإلكتروني، الهاتف..."
                : "Search by name, email, phone..."
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filters-group" style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label={language === "ar" ? "فلترة حسب الحالة" : "Filter by status"}
          >
            <option value="all">{language === "ar" ? "الكل" : "All"}</option>
            <option value="active">{language === "ar" ? "نشط" : "Active"}</option>
            <option value="inactive">{language === "ar" ? "غير نشط" : "Inactive"}</option>
          </select>

          {/* Refresh Button */}
          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={() => fetchUsers(true)}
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

      {/* Main Content */}
      {isLoading || isRefreshing ? (
        <div className="dashboard-loading-overlay">
          <FiActivity
            size={48}
            className="loading-icon animate-spin"
          />

          <p>
            {language === "ar"
              ? "جاري تحميل بيانات المستخدمين..."
              : "Loading users data..."}
          </p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />

          <p>{error}</p>

          <button
            className="retry-action-btn"
            onClick={fetchUsers}
          >
            {language === "ar" ? "إعادة المحاولة" : "Retry"}
          </button>
        </div>
      ) : users.length === 0 && !searchQuery.trim() && statusFilter === "all" ? (
        <div className="empty-state-card">
          <FiUsers size={44} className="empty-icon-svg" />

          <h3>
            {language === "ar" ? "لا يوجد عملاء" : "No Customers Found"}
          </h3>

          <p>
            {language === "ar"
              ? "لم يتم تسجيل أي عملاء في المنصة بعد."
              : "No customers have been registered on the platform yet."}
          </p>
        </div>
      ) : filteredUsers.length === 0 ? (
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

          {(searchQuery.trim() !== "" || statusFilter !== "all") && (
            <button
              type="button"
              className="retry-action-btn"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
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
          {/* Desktop Table */}
          <UsersTable
            users={filteredUsers}
            onViewDetails={handleOpenDetails}
            onEditStatus={handleOpenStatus}
            language={language}
          />

          {/* Mobile Cards */}
          <div className="mobile-view-wrapper">
            {filteredUsers.map((user) => (
              <UserCardMobile
                key={user.id}
                user={user}
                onViewDetails={handleOpenDetails}
                onEditStatus={handleOpenStatus}
                language={language}
              />
            ))}
          </div>

          {/* Pagination Controls */}
          {filteredUsers.length > 0 && (
            <div className="pagination-row">
              <button
                type="button"
                className="pagination-btn"
                disabled={currentPage <= 1}
                onClick={() =>
                  setCurrentPage((prev) =>
                    Math.max(prev - 1, 1)
                  )
                }
              >
                {isRTL ? <FiChevronRight /> : <FiChevronLeft />}

                <span>
                  {language === "ar" ? "السابق" : "Previous"}
                </span>
              </button>

              <span className="pagination-info">
                {language === "ar"
                  ? `صفحة ${pagination.current_page} من ${pagination.last_page} (إجمالي ${pagination.total ?? users.length} عميلًا)`
                  : `Page ${pagination.current_page} of ${pagination.last_page} (Total: ${pagination.total ?? users.length} customers)`}
              </span>

              <button
                type="button"
                className="pagination-btn"
                disabled={
                  currentPage >= pagination.last_page
                }
                onClick={() =>
                  setCurrentPage((prev) =>
                    Math.min(
                      prev + 1,
                      pagination.last_page
                    )
                  )
                }
              >
                <span>
                  {language === "ar" ? "التالي" : "Next"}
                </span>

                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          )}
        </div>
      )}

      {/* User Details Modal */}
      <UserDetailsModal
        user={selectedUser}
        isOpen={isModalOpen}
        onClose={handleCloseDetails}
        token={token}
        language={language}
      />

      {/* User Status Modal */}
      {isStatusModalOpen && (
        <UserStatusModal
          key={selectedStatusUser?.id}
          user={selectedStatusUser}
          isOpen={isStatusModalOpen}
          onClose={handleCloseStatus}
          onStatusUpdated={handleStatusUpdated}
          token={token}
          language={language}
        />
      )}
        </>
      )}

      {/* ========================
          TAB 2: DIRECT PHARMACY CUSTOMERS
          ======================== */}
      {activeTab === "direct" && (
        <>
          <div className="controls-row">
            <div className="search-box-wrapper">
              <FiSearch className="search-icon-inside" size={18} />
              <input
                type="text"
                className="search-input-field"
                placeholder={t("customersPage.directSearchPlaceholder")}
                value={directSearch}
                onChange={(e) => {
                  setDirectSearch(e.target.value);
                  setDirectPage(1);
                }}
              />
            </div>

            <div className="filters-group">
              <button
                type="button"
                className="dashboard-refresh-btn"
                onClick={() => fetchDirectCustomers(true, true)}
                disabled={directRefreshing || directLoading}
                title={language === "ar" ? "إعادة تحميل البيانات" : "Refresh data"}
                aria-label={language === "ar" ? "إعادة تحميل البيانات" : "Refresh data"}
              >
                <FiRefreshCw
                  size={15}
                  className={directRefreshing || directLoading ? "animate-spin" : ""}
                />
                <span>
                  {directRefreshing
                    ? language === "ar"
                      ? "جاري التحديث..."
                      : "Refreshing..."
                    : language === "ar"
                    ? "تحديث"
                    : "Refresh"}
                </span>
              </button>
            </div>
          </div>

          {directLoading || directRefreshing ? (
            <div className="dashboard-loading-overlay">
              <FiActivity size={48} className="loading-icon animate-spin" />
              <p>{t("customersPage.loadingDirect")}</p>
            </div>
          ) : directError ? (
            <div className="dashboard-error-overlay">
              <FiAlertCircle size={48} className="error-icon" />
              <p>{directError}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={() => fetchDirectCustomers(false, true)}
              >
                {language === "ar" ? "إعادة المحاولة" : "Retry"}
              </button>
            </div>
          ) : directSource.length === 0 && !hasDirectSearch ? (
            <div className="empty-state-card">
              <FiUser size={44} className="empty-icon-svg" />
              <h3>{t("customersPage.emptyDirectTitle")}</h3>
              <p>{t("customersPage.emptyDirectSubtitle")}</p>
            </div>
          ) : displayedDirectCustomers.length === 0 ? (
            <div className="empty-state-card">
              <FiSearch size={44} className="empty-icon-svg" />
              <h3>{t("customersPage.noDirectResultsTitle")}</h3>
              <p>{t("customersPage.noDirectResultsSubtitle")}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={() => {
                  setDirectSearch("");
                  setDirectPage(1);
                }}
              >
                {t("customersPage.clearSearch")}
              </button>
            </div>
          ) : (
            <div className="users-data-container">
              <DirectCustomersTable
                customers={displayedDirectCustomers}
                onViewDetails={(cust) => {
                  setSelectedDirectCustomer(cust);
                  setIsDirectModalOpen(true);
                }}
                language={language}
              />

              <DirectCustomerCardMobile
                customers={displayedDirectCustomers}
                onViewDetails={(cust) => {
                  setSelectedDirectCustomer(cust);
                  setIsDirectModalOpen(true);
                }}
                language={language}
              />

              {effectiveDirectPagination.last_page > 1 && (
                <div className="pagination-row">
                  <button
                    type="button"
                    className="pagination-btn"
                    disabled={effectiveDirectPagination.current_page <= 1}
                    onClick={() =>
                      setDirectPage(effectiveDirectPagination.current_page - 1)
                    }
                  >
                    {isRTL ? <FiChevronRight /> : <FiChevronLeft />}
                    <span>{language === "ar" ? "السابق" : "Previous"}</span>
                  </button>

                  <span className="pagination-info">
                    {language === "ar"
                      ? `صفحة ${effectiveDirectPagination.current_page} من ${effectiveDirectPagination.last_page} (إجمالي ${effectiveDirectPagination.total} عميل)`
                      : `Page ${effectiveDirectPagination.current_page} of ${effectiveDirectPagination.last_page} (Total: ${effectiveDirectPagination.total} customers)`}
                  </span>

                  <button
                    type="button"
                    className="pagination-btn"
                    disabled={
                      effectiveDirectPagination.current_page >=
                      effectiveDirectPagination.last_page
                    }
                    onClick={() =>
                      setDirectPage(effectiveDirectPagination.current_page + 1)
                    }
                  >
                    <span>{language === "ar" ? "التالي" : "Next"}</span>
                    {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
                  </button>
                </div>
              )}
            </div>
          )}

          {isDirectModalOpen && selectedDirectCustomer && (
            <DirectCustomerDetailsModal
              customer={selectedDirectCustomer}
              isOpen={isDirectModalOpen}
              onClose={() => {
                setIsDirectModalOpen(false);
                setSelectedDirectCustomer(null);
              }}
              token={token}
              language={language}
            />
          )}
        </>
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