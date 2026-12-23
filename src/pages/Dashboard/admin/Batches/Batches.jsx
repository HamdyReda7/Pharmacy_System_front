import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { batchService } from "../../../../services/batchService";
import { stockMovementService } from "../../../../services/stockMovementService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import BatchesTable from "./BatchesTable";
import BatchCardMobile from "./BatchCardMobile";
import BatchDetailsModal from "./BatchDetailsModal";
import StockMovementsTable from "./StockMovementsTable";
import StockMovementCardMobile from "./StockMovementCardMobile";
import { getMovementTypeMeta } from "./batchHelpers";
import {
  FiActivity,
  FiAlertCircle,
  FiCalendar,
  FiChevronLeft,
  FiChevronRight,
  FiLayers,
  FiRefreshCw,
  FiRepeat,
  FiSearch,
  FiX,
} from "react-icons/fi";
import "./Batches.css";

async function fetchAllPaginated(fetchPageFn, listKey, token, language) {
  const firstRes = await fetchPageFn(1, token, language);
  const firstItems = Array.isArray(firstRes[listKey]) ? firstRes[listKey] : [];
  const pag = firstRes.pagination || {
    current_page: 1,
    last_page: 1,
    total: firstItems.length,
    per_page: firstItems.length || 10,
  };

  let combined = [...firstItems];
  const lastPage = Math.max(1, Number(pag.last_page) || 1);

  if (lastPage > 1) {
    const pagePromises = [];
    for (let p = 2; p <= lastPage; p++) {
      pagePromises.push(fetchPageFn(p, token, language));
    }
    const restResults = await Promise.all(pagePromises);
    for (const r of restResults) {
      if (Array.isArray(r[listKey])) {
        combined = combined.concat(r[listKey]);
      }
    }
  }

  return { items: combined, pagination: pag };
}

function parseDateBoundary(dateStr, isEndOfDay = false) {
  if (!dateStr) return null;
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [y, m, d] = parts;
  return isEndOfDay
    ? new Date(y, m - 1, d, 23, 59, 59, 999).getTime()
    : new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
}

export default function Batches() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  // Active Tab: "batches" | "movements"
  const [activeTab, setActiveTab] = useState("batches");

  // ========================
  // Batches State (Independent)
  // ========================
  const [batches, setBatches] = useState([]);
  const [allBatches, setAllBatches] = useState([]);
  const allBatchesLoadedRef = useRef(false);
  const [batchesPagination, setBatchesPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 10,
  });
  const [batchesLoading, setBatchesLoading] = useState(true);
  const [batchesRefreshing, setBatchesRefreshing] = useState(false);
  const [batchesError, setBatchesError] = useState(null);
  const [batchesPage, setBatchesPage] = useState(1);
  const [batchesSearch, setBatchesSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Batch Details Modal State
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // ========================
  // Stock Movements State (Independent)
  // ========================
  const [movements, setMovements] = useState([]);
  const [allMovements, setAllMovements] = useState([]);
  const allMovementsLoadedRef = useRef(false);
  const movementsInitializedRef = useRef(false);
  const [movementsPagination, setMovementsPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 10,
  });
  const [movementsLoading, setMovementsLoading] = useState(false);
  const [movementsRefreshing, setMovementsRefreshing] = useState(false);
  const [movementsError, setMovementsError] = useState(null);
  const [movementsPage, setMovementsPage] = useState(1);
  const [movementsSearch, setMovementsSearch] = useState("");
  const [movementTypeFilter, setMovementTypeFilter] = useState("all");

  // Date Filter State for Stock Movements
  const [draftFromDate, setDraftFromDate] = useState("");
  const [draftToDate, setDraftToDate] = useState("");
  const [appliedFromDate, setAppliedFromDate] = useState("");
  const [appliedToDate, setAppliedToDate] = useState("");

  const hasBatchesFilter =
    batchesSearch.trim().length > 0 || statusFilter !== "all";

  const hasAppliedDateFilter =
    Boolean(appliedFromDate) || Boolean(appliedToDate);

  const hasMovementsFilter =
    movementsSearch.trim().length > 0 ||
    movementTypeFilter !== "all" ||
    hasAppliedDateFilter;

  // Fetch Batches
  const fetchBatches = useCallback(
    async (isRefresh = false, forceReload = false) => {
      if (!token) {
        setBatches([]);
        setAllBatches([]);
        allBatchesLoadedRef.current = false;
        setBatchesLoading(false);
        setBatchesRefreshing(false);
        setBatchesError(
          language === "ar"
            ? "يرجى تسجيل الدخول أولاً."
            : "Please log in first."
        );
        return;
      }

      if (isRefresh) {
        setBatchesRefreshing(true);
      } else {
        setBatchesLoading(true);
      }
      setBatchesError(null);

      try {
        if (hasBatchesFilter) {
          if (allBatchesLoadedRef.current && !forceReload && !isRefresh) {
            setBatchesLoading(false);
            setBatchesRefreshing(false);
            return;
          }
          const { items, pagination } = await fetchAllPaginated(
            batchService.getAdminBatches,
            "batches",
            token,
            language
          );
          setAllBatches(items);
          setBatchesPagination((prev) => ({
            ...prev,
            per_page: pagination.per_page || prev.per_page || 10,
          }));
          allBatchesLoadedRef.current = true;
        } else {
          if (isRefresh || forceReload) {
            allBatchesLoadedRef.current = false;
          }
          const res = await batchService.getAdminBatches(
            batchesPage,
            token,
            language
          );
          setBatches(res.batches || []);
          setBatchesPagination(
            res.pagination || {
              current_page: batchesPage,
              last_page: 1,
              total: (res.batches || []).length,
              per_page: 10,
            }
          );
        }
      } catch (err) {
        console.error("Error fetching batches:", err);
        setBatchesError(
          resolveLocalizedMessage(
            err?.response?.data?.message || err?.message,
            language === "ar"
              ? "حدث خطأ أثناء تحميل الدفعات."
              : "Failed to load batches.",
            language
          )
        );
      } finally {
        setBatchesLoading(false);
        setBatchesRefreshing(false);
      }
    },
    [token, language, batchesPage, hasBatchesFilter]
  );

  // Fetch Stock Movements
  const fetchMovements = useCallback(
    async (isRefresh = false, forceReload = false) => {
      if (!token) {
        setMovements([]);
        setAllMovements([]);
        allMovementsLoadedRef.current = false;
        setMovementsLoading(false);
        setMovementsRefreshing(false);
        setMovementsError(
          language === "ar"
            ? "يرجى تسجيل الدخول أولاً."
            : "Please log in first."
        );
        return;
      }

      if (isRefresh) {
        setMovementsRefreshing(true);
      } else {
        setMovementsLoading(true);
      }
      setMovementsError(null);

      try {
        if (hasMovementsFilter) {
          if (allMovementsLoadedRef.current && !forceReload && !isRefresh) {
            setMovementsLoading(false);
            setMovementsRefreshing(false);
            return;
          }
          const { items, pagination } = await fetchAllPaginated(
            stockMovementService.getAdminStockMovements,
            "movements",
            token,
            language
          );
          setAllMovements(items);
          setMovementsPagination((prev) => ({
            ...prev,
            per_page: pagination.per_page || prev.per_page || 10,
          }));
          allMovementsLoadedRef.current = true;
        } else {
          if (isRefresh || forceReload) {
            allMovementsLoadedRef.current = false;
          }
          const res = await stockMovementService.getAdminStockMovements(
            movementsPage,
            token,
            language
          );
          setMovements(res.movements || []);
          setMovementsPagination(
            res.pagination || {
              current_page: movementsPage,
              last_page: 1,
              total: (res.movements || []).length,
              per_page: 10,
            }
          );
        }
      } catch (err) {
        console.error("Error fetching stock movements:", err);
        setMovementsError(
          resolveLocalizedMessage(
            err?.response?.data?.message || err?.message,
            language === "ar"
              ? "حدث خطأ أثناء تحميل حركات المخزون."
              : "Failed to load stock movements.",
            language
          )
        );
      } finally {
        setMovementsLoading(false);
        setMovementsRefreshing(false);
      }
    },
    [token, language, movementsPage, hasMovementsFilter]
  );

  // Load Batches on mount & page/filter change
  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  // Lazy-load Stock Movements when tab becomes active or its page/filter changes
  useEffect(() => {
    if (activeTab === "movements") {
      movementsInitializedRef.current = true;
      fetchMovements();
    } else if (movementsInitializedRef.current && hasMovementsFilter) {
      // Keep inactive tab undisturbed
    }
  }, [activeTab, fetchMovements, hasMovementsFilter]);

  // Dynamic Movement Type options derived from actual API values + common types
  const movementTypeOptions = useMemo(() => {
    const source = allMovementsLoadedRef.current ? allMovements : movements;
    const set = new Set(["purchase", "sale", "return"]);
    source.forEach((m) => {
      if (m.movement_type) set.add(String(m.movement_type));
    });
    return Array.from(set);
  }, [movements, allMovements]);

  // Filtered Batches & Effective Pagination
  const batchesSource = hasBatchesFilter ? allBatches : batches;

  const filteredBatches = useMemo(() => {
    if (!hasBatchesFilter) return batchesSource;
    const q = batchesSearch.trim().toLowerCase();

    return batchesSource.filter((b) => {
      if (
        statusFilter !== "all" &&
        String(b.status || "").toLowerCase() !== statusFilter
      ) {
        return false;
      }
      if (q) {
        const matchBatch = String(b.batch_number || "")
          .toLowerCase()
          .includes(q);
        const matchNameAr = String(b.product?.name_ar || "")
          .toLowerCase()
          .includes(q);
        const matchNameEn = String(b.product?.name_en || "")
          .toLowerCase()
          .includes(q);
        const matchBarcode = String(b.product?.barcode || "")
          .toLowerCase()
          .includes(q);
        if (!matchBatch && !matchNameAr && !matchNameEn && !matchBarcode) {
          return false;
        }
      }
      return true;
    });
  }, [batchesSource, hasBatchesFilter, batchesSearch, statusFilter]);

  const effectiveBatchesPagination = useMemo(() => {
    if (!hasBatchesFilter) return batchesPagination;
    const perPage = Math.max(1, Number(batchesPagination.per_page) || 10);
    const total = filteredBatches.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const current = Math.min(batchesPage, lastPage);
    return {
      current_page: current,
      last_page: lastPage,
      per_page: perPage,
      total,
    };
  }, [hasBatchesFilter, batchesPagination, filteredBatches.length, batchesPage]);

  const displayedBatches = useMemo(() => {
    if (!hasBatchesFilter) return filteredBatches;
    const start =
      (effectiveBatchesPagination.current_page - 1) *
      effectiveBatchesPagination.per_page;
    return filteredBatches.slice(
      start,
      start + effectiveBatchesPagination.per_page
    );
  }, [hasBatchesFilter, filteredBatches, effectiveBatchesPagination]);

  // Filtered Stock Movements & Effective Pagination
  const movementsSource = hasMovementsFilter ? allMovements : movements;

  const filteredMovements = useMemo(() => {
    if (!hasMovementsFilter) return movementsSource;
    const q = movementsSearch.trim().toLowerCase();
    const fromTime = parseDateBoundary(appliedFromDate, false);
    const toTime = parseDateBoundary(appliedToDate, true);

    return movementsSource.filter((m) => {
      if (
        movementTypeFilter !== "all" &&
        String(m.movement_type || "").toLowerCase() !==
          movementTypeFilter.toLowerCase()
      ) {
        return false;
      }

      if (fromTime !== null || toTime !== null) {
        const createdTime = m.created_at ? new Date(m.created_at).getTime() : NaN;
        if (Number.isNaN(createdTime)) return false;
        if (fromTime !== null && createdTime < fromTime) return false;
        if (toTime !== null && createdTime > toTime) return false;
      }

      if (q) {
        const prod = m.product || m.batch?.product;
        const matchBatch = String(
          m.batch_number || m.batch?.batch_number || ""
        )
          .toLowerCase()
          .includes(q);
        const matchNameAr = String(prod?.name_ar || "")
          .toLowerCase()
          .includes(q);
        const matchNameEn = String(prod?.name_en || "")
          .toLowerCase()
          .includes(q);
        const matchNotes = String(m.notes || "").toLowerCase().includes(q);
        if (!matchBatch && !matchNameAr && !matchNameEn && !matchNotes) {
          return false;
        }
      }
      return true;
    });
  }, [
    movementsSource,
    hasMovementsFilter,
    movementsSearch,
    movementTypeFilter,
    appliedFromDate,
    appliedToDate,
  ]);

  const effectiveMovementsPagination = useMemo(() => {
    if (!hasMovementsFilter) return movementsPagination;
    const perPage = Math.max(1, Number(movementsPagination.per_page) || 10);
    const total = filteredMovements.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const current = Math.min(movementsPage, lastPage);
    return {
      current_page: current,
      last_page: lastPage,
      per_page: perPage,
      total,
    };
  }, [
    hasMovementsFilter,
    movementsPagination,
    filteredMovements.length,
    movementsPage,
  ]);

  const displayedMovements = useMemo(() => {
    if (!hasMovementsFilter) return filteredMovements;
    const start =
      (effectiveMovementsPagination.current_page - 1) *
      effectiveMovementsPagination.per_page;
    return filteredMovements.slice(
      start,
      start + effectiveMovementsPagination.per_page
    );
  }, [hasMovementsFilter, filteredMovements, effectiveMovementsPagination]);

  const handleApplyDateFilter = () => {
    setAppliedFromDate(draftFromDate);
    setAppliedToDate(draftToDate);
    setMovementsPage(1);
  };

  const handleClearDateFilter = () => {
    setDraftFromDate("");
    setDraftToDate("");
    setAppliedFromDate("");
    setAppliedToDate("");
    setMovementsPage(1);
  };

  const hasDraftOrAppliedDate =
    Boolean(draftFromDate) ||
    Boolean(draftToDate) ||
    Boolean(appliedFromDate) ||
    Boolean(appliedToDate);

  return (
    <div
      className="batches-management-container"
      dir={isRTL ? "rtl" : "ltr"}
    >
      {/* Header */}
      <div className="batches-header">
        <div className="batches-header-title-area">
          <h1 className="dashboard-page-title">{t("batchesPage.title")}</h1>
          <p className="dashboard-page-subtitle">{t("batchesPage.subtitle")}</p>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="batches-tabs-row">
        <div className="batches-tabs-bar" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "batches"}
            className={`batches-tab-btn ${activeTab === "batches" ? "active" : ""}`}
            onClick={() => setActiveTab("batches")}
          >
            <FiLayers size={16} />
            <span>{t("batchesPage.batchesTab")}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "movements"}
            className={`batches-tab-btn ${
              activeTab === "movements" ? "active" : ""
            }`}
            onClick={() => setActiveTab("movements")}
          >
            <FiRepeat size={16} />
            <span>{t("batchesPage.movementsTab")}</span>
          </button>
        </div>
      </div>

      {/* ========================
          TAB 1: BATCHES
          ======================== */}
      {activeTab === "batches" && (
        <>
          <div className="batches-toolbar">
            <div className="batches-search-box">
              <FiSearch className="search-icon" size={16} />
              <input
                type="text"
                className="batches-search-input"
                placeholder={t("batchesPage.searchBatchesPlaceholder")}
                value={batchesSearch}
                onChange={(e) => {
                  setBatchesSearch(e.target.value);
                  setBatchesPage(1);
                }}
              />
            </div>

            <div className="batches-filter-actions">
              <select
                className="status-filter-select"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setBatchesPage(1);
                }}
                aria-label={t("batchesPage.filterByStatus")}
                disabled={batchesLoading || batchesRefreshing}
              >
                <option value="all">{t("batchesPage.allStatuses")}</option>
                <option value="active">{t("batchesPage.active")}</option>
                <option value="inactive">{t("batchesPage.inactive")}</option>
              </select>

              <button
                type="button"
                className="dashboard-refresh-btn"
                onClick={() => fetchBatches(true, true)}
                disabled={batchesLoading || batchesRefreshing}
                title={t("batchesPage.refresh")}
                aria-label={t("batchesPage.refresh")}
              >
                <FiRefreshCw
                  size={15}
                  className={
                    batchesLoading || batchesRefreshing ? "animate-spin" : ""
                  }
                />
                <span>{t("batchesPage.refresh")}</span>
              </button>
            </div>
          </div>

          {batchesLoading || batchesRefreshing ? (
            <div className="dashboard-loading-overlay">
              <FiActivity size={48} className="loading-icon animate-spin" />
              <p>{t("batchesPage.loadingBatches")}</p>
            </div>
          ) : batchesError ? (
            <div className="dashboard-error-overlay">
              <FiAlertCircle size={48} className="error-icon" />
              <p>{batchesError}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={() => fetchBatches(false, true)}
              >
                {t("batchesPage.retry")}
              </button>
            </div>
          ) : batchesSource.length === 0 ? (
            <div className="empty-state-card">
              <FiLayers size={44} className="empty-icon-svg" />
              <h3>{t("batchesPage.emptyBatchesTitle")}</h3>
              <p>{t("batchesPage.emptyBatchesSubtitle")}</p>
            </div>
          ) : displayedBatches.length === 0 ? (
            <div className="empty-state-card">
              <FiSearch size={44} className="empty-icon-svg" />
              <h3>{t("batchesPage.noResultsTitle")}</h3>
              <p>{t("batchesPage.noResultsSubtitle")}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={() => {
                  setBatchesSearch("");
                  setStatusFilter("all");
                  setBatchesPage(1);
                }}
              >
                {t("batchesPage.clearFilters")}
              </button>
            </div>
          ) : (
            <>
              <BatchesTable
                batches={displayedBatches}
                onViewDetails={(batch) => {
                  setSelectedBatch(batch);
                  setIsDetailsOpen(true);
                }}
                language={language}
              />

              <BatchCardMobile
                batches={displayedBatches}
                onViewDetails={(batch) => {
                  setSelectedBatch(batch);
                  setIsDetailsOpen(true);
                }}
                language={language}
              />

              {effectiveBatchesPagination.last_page > 1 && (
                <div className="pagination-row">
                  <button
                    type="button"
                    className="pagination-btn"
                    disabled={effectiveBatchesPagination.current_page <= 1}
                    onClick={() =>
                      setBatchesPage(
                        effectiveBatchesPagination.current_page - 1
                      )
                    }
                  >
                    {isRTL ? <FiChevronRight /> : <FiChevronLeft />}
                    <span>{t("batchesPage.prevPage")}</span>
                  </button>

                  <span className="pagination-info">
                    {t("batchesPage.paginationBatchesInfo")
                      .replace(
                        "{current}",
                        effectiveBatchesPagination.current_page
                      )
                      .replace("{last}", effectiveBatchesPagination.last_page)
                      .replace("{total}", effectiveBatchesPagination.total)}
                  </span>

                  <button
                    type="button"
                    className="pagination-btn"
                    disabled={
                      effectiveBatchesPagination.current_page >=
                      effectiveBatchesPagination.last_page
                    }
                    onClick={() =>
                      setBatchesPage(
                        effectiveBatchesPagination.current_page + 1
                      )
                    }
                  >
                    <span>{t("batchesPage.nextPage")}</span>
                    {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* ========================
          TAB 2: STOCK MOVEMENTS
          ======================== */}
      {activeTab === "movements" && (
        <>
          <div className="batches-toolbar">
            <div className="batches-search-box">
              <FiSearch className="search-icon" size={16} />
              <input
                type="text"
                className="batches-search-input"
                placeholder={t("batchesPage.searchMovementsPlaceholder")}
                value={movementsSearch}
                onChange={(e) => {
                  setMovementsSearch(e.target.value);
                  setMovementsPage(1);
                }}
              />
            </div>

            <div className="batches-filter-actions">
              <div className="movements-date-filter-group">
                <label className="date-filter-field">
                  <span className="date-filter-label">
                    <FiCalendar size={13} />
                    <span>{t("batchesPage.fromDate")}</span>
                  </span>
                  <input
                    type="date"
                    className="date-filter-input"
                    value={draftFromDate}
                    max={draftToDate || undefined}
                    onChange={(e) => setDraftFromDate(e.target.value)}
                    disabled={movementsLoading || movementsRefreshing}
                  />
                </label>

                <label className="date-filter-field">
                  <span className="date-filter-label">
                    <FiCalendar size={13} />
                    <span>{t("batchesPage.toDate")}</span>
                  </span>
                  <input
                    type="date"
                    className="date-filter-input"
                    value={draftToDate}
                    min={draftFromDate || undefined}
                    onChange={(e) => setDraftToDate(e.target.value)}
                    disabled={movementsLoading || movementsRefreshing}
                  />
                </label>

                <button
                  type="button"
                  className="date-apply-btn"
                  onClick={handleApplyDateFilter}
                  disabled={
                    movementsLoading ||
                    movementsRefreshing ||
                    (!draftFromDate && !draftToDate)
                  }
                >
                  {t("batchesPage.applyDateFilter")}
                </button>

                {hasDraftOrAppliedDate && (
                  <button
                    type="button"
                    className="date-clear-btn"
                    onClick={handleClearDateFilter}
                    disabled={movementsLoading || movementsRefreshing}
                    title={t("batchesPage.clearDateFilter")}
                  >
                    <FiX size={14} />
                    <span>{t("batchesPage.clearDateFilter")}</span>
                  </button>
                )}
              </div>

              <select
                className="status-filter-select"
                value={movementTypeFilter}
                onChange={(e) => {
                  setMovementTypeFilter(e.target.value);
                  setMovementsPage(1);
                }}
                aria-label={t("batchesPage.filterByMovementType")}
                disabled={movementsLoading || movementsRefreshing}
              >
                <option value="all">{t("batchesPage.allMovementTypes")}</option>
                {movementTypeOptions.map((mt) => (
                  <option key={mt} value={mt}>
                    {getMovementTypeMeta(mt, t).label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="dashboard-refresh-btn"
                onClick={() => fetchMovements(true, true)}
                disabled={movementsLoading || movementsRefreshing}
                title={t("batchesPage.refresh")}
                aria-label={t("batchesPage.refresh")}
              >
                <FiRefreshCw
                  size={15}
                  className={
                    movementsLoading || movementsRefreshing ? "animate-spin" : ""
                  }
                />
                <span>{t("batchesPage.refresh")}</span>
              </button>
            </div>
          </div>

          {movementsLoading || movementsRefreshing ? (
            <div className="dashboard-loading-overlay">
              <FiActivity size={48} className="loading-icon animate-spin" />
              <p>{t("batchesPage.loadingMovements")}</p>
            </div>
          ) : movementsError ? (
            <div className="dashboard-error-overlay">
              <FiAlertCircle size={48} className="error-icon" />
              <p>{movementsError}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={() => fetchMovements(false, true)}
              >
                {t("batchesPage.retry")}
              </button>
            </div>
          ) : movementsSource.length === 0 ? (
            <div className="empty-state-card">
              <FiRepeat size={44} className="empty-icon-svg" />
              <h3>{t("batchesPage.emptyMovementsTitle")}</h3>
              <p>{t("batchesPage.emptyMovementsSubtitle")}</p>
            </div>
          ) : displayedMovements.length === 0 ? (
            <div className="empty-state-card">
              <FiSearch size={44} className="empty-icon-svg" />
              <h3>{t("batchesPage.noResultsTitle")}</h3>
              <p>{t("batchesPage.noResultsSubtitle")}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={() => {
                  setMovementsSearch("");
                  setMovementTypeFilter("all");
                  handleClearDateFilter();
                }}
              >
                {t("batchesPage.clearFilters")}
              </button>
            </div>
          ) : (
            <>
              <StockMovementsTable
                movements={displayedMovements}
                language={language}
              />

              <StockMovementCardMobile
                movements={displayedMovements}
                language={language}
              />

              {effectiveMovementsPagination.last_page > 1 && (
                <div className="pagination-row">
                  <button
                    type="button"
                    className="pagination-btn"
                    disabled={effectiveMovementsPagination.current_page <= 1}
                    onClick={() =>
                      setMovementsPage(
                        effectiveMovementsPagination.current_page - 1
                      )
                    }
                  >
                    {isRTL ? <FiChevronRight /> : <FiChevronLeft />}
                    <span>{t("batchesPage.prevPage")}</span>
                  </button>

                  <span className="pagination-info">
                    {t("batchesPage.paginationMovementsInfo")
                      .replace(
                        "{current}",
                        effectiveMovementsPagination.current_page
                      )
                      .replace(
                        "{last}",
                        effectiveMovementsPagination.last_page
                      )
                      .replace("{total}", effectiveMovementsPagination.total)}
                  </span>

                  <button
                    type="button"
                    className="pagination-btn"
                    disabled={
                      effectiveMovementsPagination.current_page >=
                      effectiveMovementsPagination.last_page
                    }
                    onClick={() =>
                      setMovementsPage(
                        effectiveMovementsPagination.current_page + 1
                      )
                    }
                  >
                    <span>{t("batchesPage.nextPage")}</span>
                    {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Batch Details Modal */}
      {isDetailsOpen && selectedBatch && (
        <BatchDetailsModal
          batch={selectedBatch}
          isOpen={isDetailsOpen}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedBatch(null);
          }}
          token={token}
          language={language}
        />
      )}
    </div>
  );
}
