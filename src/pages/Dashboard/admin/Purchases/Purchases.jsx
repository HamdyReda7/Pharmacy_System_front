import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { purchaseService } from "../../../../services/purchaseService";
import { batchService } from "../../../../services/batchService";
import PurchasesTable from "./PurchasesTable";
import PurchaseCardMobile from "./PurchaseCardMobile";
import PurchaseDetailsModal from "./PurchaseDetailsModal";
import PurchaseConfirmModal from "./PurchaseConfirmModal";
import {
  FiActivity,
  FiAlertCircle,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiFileText,
  FiRefreshCw,
  FiSearch,
} from "react-icons/fi";
import "./Purchases.css";

export default function Purchases() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  // Data States
  const [purchases, setPurchases] = useState([]);
  const [allPurchasesCache, setAllPurchasesCache] = useState(null);
  const allPurchasesCacheRef = useRef(null);
  const requestSeqRef = useRef(0);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 15,
  });

  // UI States
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "confirmed" | "unconfirmed"

  // Modal States
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [detailsRefreshKey, setDetailsRefreshKey] = useState(0);

  const [selectedConfirmPurchase, setSelectedConfirmPurchase] = useState(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

  // Toast State
  const [toast, setToast] = useState(null);
  const toastTimeoutRef = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  useEffect(() => {
    return () => clearTimeout(toastTimeoutRef.current);
  }, []);

  // Extract pagination safely from various API structures
  const extractPagination = (responseData) => {
    const pag =
      responseData?.pagination ||
      responseData?.meta ||
      responseData?.data?.pagination ||
      responseData?.data?.meta ||
      (responseData?.current_page !== undefined
        ? {
            current_page: responseData.current_page,
            last_page: responseData.last_page,
            total: responseData.total,
            per_page: responseData.per_page,
          }
        : null);

    if (pag) {
      return {
        current_page: Number(pag.current_page) || 1,
        last_page: Number(pag.last_page) || 1,
        total: Number(pag.total) || 0,
        per_page: Number(pag.per_page) || 15,
      };
    }
    return null;
  };

  const extractList = (responseData) => {
    if (Array.isArray(responseData?.data)) return responseData.data;
    if (Array.isArray(responseData?.data?.data)) return responseData.data.data;
    return [];
  };

  // Fetch Purchases from API (single page when unfiltered, or all pages when status filter is active)
  const fetchPurchases = useCallback(
    async (isRefresh = false, forceReloadAll = false) => {
      if (!token) {
        allPurchasesCacheRef.current = null;
        setPurchases([]);
        setAllPurchasesCache(null);
        setIsLoading(false);
        setIsRefreshing(false);
        setError(
          language === "ar"
            ? "يرجى تسجيل الدخول أولاً."
            : "Please log in first."
        );
        return;
      }

      const needsAllPages = statusFilter !== "all";

      // If filtering by confirmation status and all pages are already cached, no duplicate API call needed
      if (needsAllPages && allPurchasesCacheRef.current !== null && !isRefresh && !forceReloadAll) {
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      const seq = ++requestSeqRef.current;

      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
        setError(null);
      }

      try {
        if (needsAllPages) {
          const firstPageRes = await purchaseService.getPurchases({ page: 1 }, token);
          if (seq !== requestSeqRef.current) return;
          if (!firstPageRes || firstPageRes.success === false) {
            throw new Error(
              firstPageRes?.message ||
                (language === "ar"
                  ? "فشل تحميل فواتير المشتريات."
                  : "Failed to load purchase invoices.")
            );
          }

          const firstList = extractList(firstPageRes);
          const firstPag = extractPagination(firstPageRes);
          const lastPage = firstPag?.last_page || 1;

          let combined = [...firstList];
          if (lastPage > 1) {
            const pagePromises = [];
            for (let p = 2; p <= lastPage; p += 1) {
              pagePromises.push(purchaseService.getPurchases({ page: p }, token));
            }
            const restResponses = await Promise.all(pagePromises);
            if (seq !== requestSeqRef.current) return;
            restResponses.forEach((res) => {
              if (res && res.success !== false) {
                combined = combined.concat(extractList(res));
              }
            });
          }

          allPurchasesCacheRef.current = combined;
          setAllPurchasesCache(combined);
          if (firstPag) {
            setPagination((prev) => ({
              ...prev,
              per_page: firstPag.per_page || prev.per_page,
            }));
          }
          setError(null);
        } else {
          const responseData = await purchaseService.getPurchases(
            { page: currentPage },
            token
          );
          if (seq !== requestSeqRef.current) return;

          if (responseData && responseData.success !== false) {
            const list = extractList(responseData);
            setPurchases(list);
            setError(null);

            const extractedPag = extractPagination(responseData);
            if (extractedPag) {
              setPagination(extractedPag);
              // If everything fits on 1 page, cache it so switching filter needs zero extra calls
              if (extractedPag.last_page <= 1) {
                allPurchasesCacheRef.current = list;
                setAllPurchasesCache(list);
              } else if (isRefresh) {
                allPurchasesCacheRef.current = null;
                setAllPurchasesCache(null);
              }
            }
          } else {
            throw new Error(
              responseData?.message ||
                (language === "ar"
                  ? "فشل تحميل فواتير المشتريات."
                  : "Failed to load purchase invoices.")
            );
          }
        }
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        console.error("Error loading purchases:", err);
        setError(
          err?.response?.data?.message ||
            err?.message ||
            (language === "ar"
              ? "فشل تحميل فواتير المشتريات."
              : "Failed to load purchase invoices.")
        );
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [token, currentPage, statusFilter, language]
  );

  useEffect(() => {
    fetchPurchases(false);
  }, [fetchPurchases]);

  const handleRefresh = () => {
    if (isLoading || isRefreshing) return;
    fetchPurchases(true, true);
  };

  const handleStatusFilterChange = (e) => {
    setStatusFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const handleOpenDetails = (purchase) => {
    setSelectedPurchase(purchase);
    setIsDetailsModalOpen(true);
  };

  const handleCloseDetails = () => {
    setIsDetailsModalOpen(false);
    setSelectedPurchase(null);
  };

  const handleOpenConfirm = (purchase) => {
    setSelectedConfirmPurchase(purchase);
    setIsConfirmModalOpen(true);
  };

  const handleCloseConfirm = () => {
    setIsConfirmModalOpen(false);
    setSelectedConfirmPurchase(null);
  };

  const handlePurchaseConfirmed = async (updatedPurchase) => {
    const confirmedId =
      updatedPurchase?.id ??
      updatedPurchase?.purchase_id ??
      selectedConfirmPurchase?.id ??
      selectedConfirmPurchase?.purchase_id;

    allPurchasesCacheRef.current = null;
    setAllPurchasesCache(null);

    if (confirmedId && token) {
      try {
        const freshRes = await purchaseService.getPurchaseById(confirmedId, token);
        const raw = freshRes?.data?.data || freshRes?.data || freshRes;
        const freshPurchase = raw?.purchase
          ? { ...raw.purchase, items: raw.items ?? raw.purchase.items ?? [] }
          : raw;
        if (freshPurchase?.id) {
          setPurchases((prev) =>
            prev.map((item) =>
              item.id === freshPurchase.id ? { ...item, ...freshPurchase } : item
            )
          );
          setSelectedPurchase((prev) =>
            prev && prev.id === freshPurchase.id
              ? { ...prev, ...freshPurchase }
              : prev
          );
          setDetailsRefreshKey((k) => k + 1);
        }
      } catch (err) {
        console.warn("Background purchase refetch after confirm:", err);
      }

      batchService.getAdminBatches(1, token, language).catch((err) => {
        console.warn("Background batches refetch after confirm:", err);
      });
    }

    fetchPurchases(true, true);
    showToast(t("purchases.confirmSuccess"), "success");
  };

  // Source list: all cached purchases when statusFilter is active, otherwise current API page
  const sourcePurchases =
    statusFilter !== "all" && Array.isArray(allPurchasesCache)
      ? allPurchasesCache
      : purchases;

  // Apply confirmation status filter & search filter together
  const trimmedSearch = searchQuery.toLowerCase().trim();
  const hasSearchQuery = trimmedSearch.length > 0;
  const hasActiveFilter = statusFilter !== "all";

  const filteredPurchases = useMemo(() => {
    return sourcePurchases.filter((purchase) => {
      if (statusFilter === "confirmed" && purchase.status !== "confirmed") {
        return false;
      }
      if (statusFilter === "unconfirmed" && purchase.status === "confirmed") {
        return false;
      }

      if (!trimmedSearch) return true;
      const invoiceNumber = String(
        purchase.purchase_number || `#${purchase.id}`
      ).toLowerCase();
      const supplierName = String(purchase.supplier?.name || "").toLowerCase();
      return (
        invoiceNumber.includes(trimmedSearch) ||
        supplierName.includes(trimmedSearch)
      );
    });
  }, [sourcePurchases, statusFilter, trimmedSearch]);

  // Pagination calculation: when status filter is active, paginate filteredPurchases across all pages
  const perPage = pagination.per_page || 15;
  const effectivePagination = useMemo(() => {
    if (!hasActiveFilter) {
      return pagination;
    }
    const total = filteredPurchases.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const safeCurrent = Math.min(currentPage, lastPage);
    return {
      current_page: safeCurrent,
      last_page: lastPage,
      total,
      per_page: perPage,
    };
  }, [hasActiveFilter, pagination, filteredPurchases.length, perPage, currentPage]);

  const displayedPurchases = useMemo(() => {
    if (!hasActiveFilter) return filteredPurchases;
    const startIdx = (effectivePagination.current_page - 1) * perPage;
    return filteredPurchases.slice(startIdx, startIdx + perPage);
  }, [hasActiveFilter, filteredPurchases, effectivePagination.current_page, perPage]);

  const handlePageChange = (newPage) => {
    if (
      newPage < 1 ||
      newPage > effectivePagination.last_page ||
      isLoading ||
      isRefreshing
    ) {
      return;
    }
    setCurrentPage(newPage);
  };

  return (
    <div className="purchases-management-container" dir={isRTL ? "rtl" : "ltr"}>
      {/* Toast Notification Banner (Global UI System) */}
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
      <div className="purchases-header-row">
        <div>
          <h1 className="dashboard-page-title">{t("dashboard.purchases")}</h1>
          <p className="dashboard-page-subtitle">{t("dashboard.purchasesSubtitle")}</p>
        </div>
      </div>

      {/* Controls Row: Search, Status Filter & Refresh */}
      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
          <input
            type="text"
            className="search-input-field"
            placeholder={t("purchases.searchPlaceholder")}
            value={searchQuery}
            onChange={handleSearchChange}
            aria-label={t("purchases.searchPlaceholder")}
          />
        </div>

        <div className="purchases-filters-group">
          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={handleStatusFilterChange}
            aria-label={t("purchases.filterByStatus")}
            disabled={isLoading || isRefreshing}
          >
            <option value="all">{t("purchases.filterAll")}</option>
            <option value="confirmed">{t("purchases.filterConfirmed")}</option>
            <option value="unconfirmed">{t("purchases.filterUnconfirmed")}</option>
          </select>

          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            title={t("purchases.refresh")}
            aria-label={t("purchases.refresh")}
          >
            <FiRefreshCw
              size={15}
              className={isLoading || isRefreshing ? "animate-spin" : ""}
            />
            <span>{t("purchases.refresh")}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      {isLoading || isRefreshing ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("purchases.loading")}</p>
        </div>
      ) : error ? (
        <div className="purchases-state-card">
          <FiAlertCircle size={44} className="purchases-state-icon error" />
          <p className="purchases-state-text error">{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => fetchPurchases(false)}
          >
            {t("purchases.retry")}
          </button>
        </div>
      ) : sourcePurchases.length === 0 ? (
        <div className="purchases-state-card">
          <FiFileText size={44} className="purchases-state-icon empty" />
          <h3 className="purchases-state-title">{t("purchases.emptyTitle")}</h3>
          <p className="purchases-state-text">{t("purchases.emptySubtitle")}</p>
        </div>
      ) : displayedPurchases.length === 0 ? (
        <div className="purchases-state-card">
          <FiSearch size={44} className="purchases-state-icon empty" />
          <h3 className="purchases-state-title">{t("purchases.noSearchResultsTitle")}</h3>
          <p className="purchases-state-text">{t("purchases.noSearchResultsSubtitle")}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
              setCurrentPage(1);
            }}
          >
            {t("purchases.clearSearch")}
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <PurchasesTable
            purchases={displayedPurchases}
            onViewDetails={handleOpenDetails}
            onConfirmPurchase={handleOpenConfirm}
            language={language}
          />

          {/* Mobile Cards */}
          <PurchaseCardMobile
            purchases={displayedPurchases}
            onViewDetails={handleOpenDetails}
            onConfirmPurchase={handleOpenConfirm}
            language={language}
          />

          {/* Pagination / Search Count */}
          {hasSearchQuery && !hasActiveFilter ? (
            <div className="pagination-row">
              <span className="pagination-info">
                {t("purchases.searchResultsInfo")
                  .replace("{count}", displayedPurchases.length)
                  .replace("{page}", effectivePagination.current_page)}
              </span>
            </div>
          ) : effectivePagination.last_page > 1 ? (
            <div className="pagination-row">
              <button
                type="button"
                className="pagination-btn"
                onClick={() => handlePageChange(effectivePagination.current_page - 1)}
                disabled={effectivePagination.current_page <= 1}
              >
                {isRTL ? <FiChevronRight /> : <FiChevronLeft />}
                <span>{t("purchases.prevPage")}</span>
              </button>

              <span className="pagination-info">
                {t("purchases.paginationInfo")
                  .replace("{current}", effectivePagination.current_page)
                  .replace("{last}", effectivePagination.last_page)
                  .replace("{total}", effectivePagination.total)}
              </span>

              <button
                type="button"
                className="pagination-btn"
                onClick={() => handlePageChange(effectivePagination.current_page + 1)}
                disabled={effectivePagination.current_page >= effectivePagination.last_page}
              >
                <span>{t("purchases.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          ) : null}
        </>
      )}

      {/* Purchase Details Modal */}
      {isDetailsModalOpen && selectedPurchase && (
        <PurchaseDetailsModal
          purchase={selectedPurchase}
          isOpen={isDetailsModalOpen}
          refreshKey={detailsRefreshKey}
          onClose={handleCloseDetails}
          token={token}
          language={language}
        />
      )}

      {/* Purchase Confirm Costs Modal */}
      {isConfirmModalOpen && selectedConfirmPurchase && (
        <PurchaseConfirmModal
          purchase={selectedConfirmPurchase}
          isOpen={isConfirmModalOpen}
          onClose={handleCloseConfirm}
          onConfirmed={handlePurchaseConfirmed}
          token={token}
          language={language}
        />
      )}
    </div>
  );
}

