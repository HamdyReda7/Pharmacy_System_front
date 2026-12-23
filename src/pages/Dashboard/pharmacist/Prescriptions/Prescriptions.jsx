import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiActivity,
  FiAlertCircle,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiClipboard,
  FiRefreshCw,
  FiSearch,
} from "react-icons/fi";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import {
  extractPrescriptionsList,
  extractPrescriptionsPagination,
  pharmacistPrescriptionService,
} from "../../../../services/pharmacistPrescriptionService";
import {
  getPharmacistPrescriptionStatusMeta,
  VERIFIED_PRESCRIPTION_STATUSES,
} from "./pharmacistPrescriptionHelpers";
import PrescriptionCardMobile from "./PrescriptionCardMobile";
import PrescriptionDetailsModal from "./PrescriptionDetailsModal";
import PrescriptionsTable from "./PrescriptionsTable";
import UpdatePrescriptionStatusModal from "./UpdatePrescriptionStatusModal";
import "./Prescriptions.css";

export default function PharmacistPrescriptions() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";
  const languageRef = useRef(language);
  const tRef = useRef(t);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const [prescriptions, setPrescriptions] = useState([]);
  const [allPrescriptionsCache, setAllPrescriptionsCache] = useState(null);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0,
  });
  const [currentPage, setCurrentPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingAll, setIsLoadingAll] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchPage, setSearchPage] = useState(1);

  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const [reviewModalPrescription, setReviewModalPrescription] = useState(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const fetchPrescriptions = useCallback(
    async (page = currentPage, showRefreshSpinner = false) => {
      if (!token) {
        setPrescriptions([]);
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (showRefreshSpinner) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError("");

      try {
        const res = await pharmacistPrescriptionService.getPrescriptions(
          page,
          token,
          languageRef.current
        );
        const list = extractPrescriptionsList(res);
        const pag = extractPrescriptionsPagination(res, page, list.length);
        setPrescriptions(list);
        setPagination(pag);
      } catch (err) {
        console.error("Error fetching pharmacist prescriptions:", err);
        setError(
          err.response?.data?.message ||
            tRef.current("prescriptionsPage.loading")
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [token, currentPage]
  );

  useEffect(() => {
    let ignore = false;

    Promise.resolve().then(async () => {
      if (ignore) return;
      if (!token) {
        setPrescriptions([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const res = await pharmacistPrescriptionService.getPrescriptions(
          currentPage,
          token,
          languageRef.current
        );
        if (ignore) return;
        const list = extractPrescriptionsList(res);
        const pag = extractPrescriptionsPagination(
          res,
          currentPage,
          list.length
        );
        setPrescriptions(list);
        setPagination(pag);
      } catch (err) {
        if (ignore) return;
        console.error("Error fetching pharmacist prescriptions:", err);
        setError(
          err.response?.data?.message ||
            (languageRef.current === "ar"
              ? "تعذر تحميل قائمة الروشتات."
              : "Failed to load prescriptions.")
        );
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    });

    return () => {
      ignore = true;
    };
  }, [token, currentPage]);

  const hasActiveFilters =
    searchQuery.trim() !== "" || statusFilter !== "all";

  useEffect(() => {
    if (!hasActiveFilters || !token || allPrescriptionsCache !== null) {
      return undefined;
    }

    let ignore = false;
    Promise.resolve().then(async () => {
      if (ignore) return;
      setIsLoadingAll(true);
      try {
        const all = await pharmacistPrescriptionService.getAllPrescriptions(
          token,
          languageRef.current
        );
        if (!ignore) {
          setAllPrescriptionsCache(Array.isArray(all) ? all : []);
        }
      } catch (err) {
        console.error(
          "Error loading all prescriptions for cross-page search:",
          err
        );
        if (!ignore) {
          setAllPrescriptionsCache([]);
        }
      } finally {
        if (!ignore) {
          setIsLoadingAll(false);
        }
      }
    });

    return () => {
      ignore = true;
    };
  }, [hasActiveFilters, token, allPrescriptionsCache]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setSearchPage(1);
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (e) => {
    setStatusFilter(e.target.value);
    setSearchPage(1);
    setCurrentPage(1);
  };

  const handleRefresh = () => {
    setAllPrescriptionsCache(null);
    if (hasActiveFilters) {
      setSearchPage(1);
    }
    fetchPrescriptions(currentPage, true);
  };

  const handleUpdateSuccess = (updatedPrescription) => {
    setIsReviewModalOpen(false);
    setReviewModalPrescription(null);

    if (updatedPrescription?.id) {
      setPrescriptions((prev) =>
        prev.map((item) =>
          item.id === updatedPrescription.id
            ? { ...item, ...updatedPrescription }
            : item
        )
      );

      setAllPrescriptionsCache((prev) =>
        Array.isArray(prev)
          ? prev.map((item) =>
              item.id === updatedPrescription.id
                ? { ...item, ...updatedPrescription }
                : item
            )
          : prev
      );

      if (selectedPrescription?.id === updatedPrescription.id) {
        setSelectedPrescription((prev) =>
          prev ? { ...prev, ...updatedPrescription } : updatedPrescription
        );
      }
    }

    showToast(t("prescriptionsPage.updateSuccess"), "success");
  };

  const sourceList = useMemo(() => {
    if (hasActiveFilters && Array.isArray(allPrescriptionsCache)) {
      return allPrescriptionsCache;
    }
    return prescriptions;
  }, [hasActiveFilters, allPrescriptionsCache, prescriptions]);

  const availableStatuses = useMemo(() => {
    const set = new Set(VERIFIED_PRESCRIPTION_STATUSES);
    sourceList.forEach((item) => {
      if (item.status) {
        set.add(String(item.status).toLowerCase());
      }
    });
    return Array.from(set);
  }, [sourceList]);

  const filteredList = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sourceList.filter((item) => {
      const st = String(item.status || "").toLowerCase();
      if (statusFilter !== "all" && st !== statusFilter) return false;

      if (!query) return true;
      const fields = [
        item.prescription_number,
        item.customer_name,
        item.customer_phone,
        item.customer_address,
      ]
        .filter(Boolean)
        .map((v) => String(v).toLowerCase());
      return fields.some((field) => field.includes(query));
    });
  }, [sourceList, searchQuery, statusFilter]);

  const perPage = pagination.per_page || 10;
  const searchTotalPages = Math.max(
    1,
    Math.ceil(filteredList.length / perPage)
  );
  const safeSearchPage = Math.min(searchPage, searchTotalPages);

  const displayedList = useMemo(() => {
    if (!hasActiveFilters) return filteredList;
    const start = (safeSearchPage - 1) * perPage;
    return filteredList.slice(start, start + perPage);
  }, [hasActiveFilters, filteredList, safeSearchPage, perPage]);

  const handlePageChange = (newPage) => {
    if (hasActiveFilters) {
      if (
        newPage < 1 ||
        newPage > searchTotalPages ||
        newPage === safeSearchPage ||
        isLoadingAll ||
        isRefreshing
      ) {
        return;
      }
      setSearchPage(newPage);
      return;
    }

    if (
      newPage < 1 ||
      newPage > pagination.last_page ||
      newPage === pagination.current_page ||
      isLoading ||
      isRefreshing
    ) {
      return;
    }
    setCurrentPage(newPage);
  };

  return (
    <div className="prescriptions-container" dir={isRTL ? "rtl" : "ltr"}>
      {toast && (
        <div
          className={`toast-notification ${toast.type} animate-toast-slide`}
          role="status"
          aria-live="polite"
        >
          <div className="toast-content">
            {toast.type === "success" ? (
              <FiCheckCircle className="toast-icon" />
            ) : (
              <FiAlertCircle className="toast-icon" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="prescriptions-header">
        <div className="prescriptions-header-title-area">
          <h1 className="dashboard-page-title">
            {t("prescriptionsPage.title")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("prescriptionsPage.pharmacistSubtitle")}
          </p>
        </div>
      </div>

      {/* Unified Search & Filter Controls */}
      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
          <input
            type="text"
            className="search-input-field"
            placeholder={t("prescriptionsPage.searchPlaceholder")}
            value={searchQuery}
            onChange={handleSearchChange}
            aria-label={t("prescriptionsPage.searchPlaceholder")}
          />
        </div>

        <div className="prescriptions-filters-group">
          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={handleStatusFilterChange}
            aria-label={t("prescriptionsPage.filterByStatus")}
            disabled={isLoading || isRefreshing || isLoadingAll}
          >
            <option value="all">{t("prescriptionsPage.allStatuses")}</option>
            {availableStatuses.map((st) => (
              <option key={st} value={st}>
                {getPharmacistPrescriptionStatusMeta(st, t).label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            title={t("prescriptionsPage.refresh")}
            aria-label={t("prescriptionsPage.refresh")}
          >
            <FiRefreshCw
              size={15}
              className={isLoading || isRefreshing ? "animate-spin" : ""}
            />
            <span>{t("prescriptionsPage.refresh")}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      {isLoading || isRefreshing || (hasActiveFilters && isLoadingAll) ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("prescriptionsPage.loading")}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => fetchPrescriptions(currentPage, false)}
          >
            {t("prescriptionsPage.retry")}
          </button>
        </div>
      ) : sourceList.length === 0 ? (
        <div className="empty-state-card">
          <FiClipboard size={44} className="empty-icon-svg" />
          <h3>{t("prescriptionsPage.emptyTitle")}</h3>
          <p>{t("prescriptionsPage.emptySubtitle")}</p>
        </div>
      ) : displayedList.length === 0 ? (
        <div className="empty-state-card">
          <FiSearch size={44} className="empty-icon-svg" />
          <h3>{t("prescriptionsPage.noResultsTitle")}</h3>
          <p>{t("prescriptionsPage.noResultsSubtitle")}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
              setSearchPage(1);
              setCurrentPage(1);
            }}
          >
            {t("prescriptionsPage.clearFilters")}
          </button>
        </div>
      ) : (
        <>
          <PrescriptionsTable
            prescriptions={displayedList}
            onViewDetails={(rx) => {
              setSelectedPrescription(rx);
              setIsDetailsOpen(true);
            }}
            onReviewStatus={(rx) => {
              setReviewModalPrescription(rx);
              setIsReviewModalOpen(true);
            }}
            language={language}
          />

          <PrescriptionCardMobile
            prescriptions={displayedList}
            onViewDetails={(rx) => {
              setSelectedPrescription(rx);
              setIsDetailsOpen(true);
            }}
            onReviewStatus={(rx) => {
              setReviewModalPrescription(rx);
              setIsReviewModalOpen(true);
            }}
            language={language}
          />

          {hasActiveFilters ? (
            searchTotalPages > 1 ? (
              <div className="pagination-row">
                <button
                  type="button"
                  className="pagination-btn"
                  disabled={safeSearchPage <= 1}
                  onClick={() => handlePageChange(safeSearchPage - 1)}
                >
                  {isRTL ? <FiChevronRight /> : <FiChevronLeft />}
                  <span>{t("prescriptionsPage.prevPage")}</span>
                </button>

                <span className="pagination-info">
                  {t("prescriptionsPage.paginationInfo")
                    .replace("{current}", safeSearchPage)
                    .replace("{last}", searchTotalPages)
                    .replace("{total}", filteredList.length)}
                </span>

                <button
                  type="button"
                  className="pagination-btn"
                  disabled={safeSearchPage >= searchTotalPages}
                  onClick={() => handlePageChange(safeSearchPage + 1)}
                >
                  <span>{t("prescriptionsPage.nextPage")}</span>
                  {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
                </button>
              </div>
            ) : (
              <div className="pagination-row">
                <span className="pagination-info">
                  {t("prescriptionsPage.searchResultsInfo")
                    .replace("{count}", filteredList.length)
                    .replace("{total}", sourceList.length)}
                </span>
              </div>
            )
          ) : pagination.last_page > 1 ? (
            <div className="pagination-row">
              <button
                type="button"
                className="pagination-btn"
                disabled={pagination.current_page <= 1}
                onClick={() => handlePageChange(pagination.current_page - 1)}
              >
                {isRTL ? <FiChevronRight /> : <FiChevronLeft />}
                <span>{t("prescriptionsPage.prevPage")}</span>
              </button>

              <span className="pagination-info">
                {t("prescriptionsPage.paginationInfo")
                  .replace("{current}", pagination.current_page)
                  .replace("{last}", pagination.last_page)
                  .replace("{total}", pagination.total)}
              </span>

              <button
                type="button"
                className="pagination-btn"
                disabled={pagination.current_page >= pagination.last_page}
                onClick={() => handlePageChange(pagination.current_page + 1)}
              >
                <span>{t("prescriptionsPage.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          ) : (
            <div className="pagination-row">
              <span className="pagination-info">
                {t("prescriptionsPage.paginationInfo")
                  .replace("{current}", pagination.current_page)
                  .replace("{last}", pagination.last_page)
                  .replace("{total}", pagination.total)}
              </span>
            </div>
          )}
        </>
      )}

      {isDetailsOpen && selectedPrescription && (
        <PrescriptionDetailsModal
          key={selectedPrescription.id}
          prescription={selectedPrescription}
          isOpen={isDetailsOpen}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedPrescription(null);
          }}
          onOpenReview={(rx) => {
            setReviewModalPrescription(rx);
            setIsReviewModalOpen(true);
          }}
          token={token}
          language={language}
        />
      )}

      {isReviewModalOpen && reviewModalPrescription && (
        <UpdatePrescriptionStatusModal
          key={`review-rx-${reviewModalPrescription.id}-${reviewModalPrescription.status}-${reviewModalPrescription.updated_at || ""}`}
          prescription={reviewModalPrescription}
          isOpen={isReviewModalOpen}
          onClose={() => {
            setIsReviewModalOpen(false);
            setReviewModalPrescription(null);
          }}
          onSuccess={handleUpdateSuccess}
          token={token}
          language={language}
        />
      )}
    </div>
  );
}
