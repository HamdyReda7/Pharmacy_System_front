import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiActivity,
  FiAlertTriangle,
  FiCheckCircle,
  FiClipboard,
  FiClock,
  FiPackage,
  FiRefreshCw,
  FiShoppingBag,
  FiSlash,
  FiTruck,
  FiXCircle,
} from "react-icons/fi";
import { useAuth } from "../../../context/AuthContext";
import useTranslation from "../../../hooks/useTranslation";
import { pharmacistDashboardService } from "../../../services/pharmacistDashboardService";
import {
  buildInventoryAlerts,
  computeOrderStats,
  computePrescriptionStats,
  computeProductInventoryStats,
  getRecentSortedItems,
} from "./pharmacistDashboardHelpers";
import PharmacistDashboardCharts from "./components/PharmacistDashboardCharts";
import {
  InventoryAlertsSection,
  RecentOrdersSection,
  RecentPrescriptionsSection,
} from "./components/PharmacistDashboardTables";
import OrderDetailsModal from "./Orders/OrderDetailsModal";
import UpdateOrderStatusModal from "./Orders/UpdateOrderStatusModal";
import PrescriptionDetailsModal from "./Prescriptions/PrescriptionDetailsModal";
import UpdatePrescriptionStatusModal from "./Prescriptions/UpdatePrescriptionStatusModal";
import ProductDetailsModal from "./Products/ProductDetailsModal";
import "./PharmacistDashboard.css";

function StatCardItem({ icon: Icon, iconVariant, label, value, loading }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon-wrapper ${iconVariant}`}>
        <Icon />
      </div>
      <div className="stat-info">
        <span className="stat-label">{label}</span>
        {loading ? (
          <div className="skeleton-stat-value skeleton-pulse" />
        ) : (
          <span className="stat-value">{value}</span>
        )}
      </div>
    </div>
  );
}

export default function PharmacistDashboard() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";
  const languageRef = useRef(language);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const [overview, setOverview] = useState({
    orders: [],
    prescriptions: [],
    products: [],
    batches: [],
    sectionErrors: {
      orders: false,
      prescriptions: false,
      products: false,
      batches: false,
    },
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [ordersLimit, setOrdersLimit] = useState(5);
  const [prescriptionsLimit, setPrescriptionsLimit] = useState(5);

  // Reused Details & Status Modals
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isOrderDetailsOpen, setIsOrderDetailsOpen] = useState(false);
  const [statusModalOrder, setStatusModalOrder] = useState(null);
  const [isOrderStatusOpen, setIsOrderStatusOpen] = useState(false);

  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [isRxDetailsOpen, setIsRxDetailsOpen] = useState(false);
  const [reviewModalRx, setReviewModalRx] = useState(null);
  const [isRxReviewOpen, setIsRxReviewOpen] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isProductDetailsOpen, setIsProductDetailsOpen] = useState(false);

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const loadOverview = useCallback(
    async (isManualRefresh = false) => {
      if (!token) {
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (isManualRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const result = await pharmacistDashboardService.getDashboardOverview(
          token,
          languageRef.current
        );
        setOverview(result);
      } catch (err) {
        console.error("Failed to load pharmacist dashboard:", err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token]
  );

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(async () => {
      if (ignore) return;
      if (!token) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const result = await pharmacistDashboardService.getDashboardOverview(
          token,
          languageRef.current
        );
        if (!ignore) {
          setOverview(result);
        }
      } catch (err) {
        console.error("Failed to load pharmacist dashboard:", err);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    });
    return () => {
      ignore = true;
    };
  }, [token]);

  const orderStats = useMemo(
    () => computeOrderStats(overview.orders),
    [overview.orders]
  );

  const prescriptionStats = useMemo(
    () => computePrescriptionStats(overview.prescriptions),
    [overview.prescriptions]
  );

  const productStats = useMemo(
    () => computeProductInventoryStats(overview.products, overview.batches),
    [overview.products, overview.batches]
  );

  const recentOrders = useMemo(
    () => getRecentSortedItems(overview.orders, ordersLimit),
    [overview.orders, ordersLimit]
  );

  const recentPrescriptions = useMemo(
    () => getRecentSortedItems(overview.prescriptions, prescriptionsLimit),
    [overview.prescriptions, prescriptionsLimit]
  );

  const inventoryAlerts = useMemo(
    () => buildInventoryAlerts(productStats.enrichedProducts, overview.batches),
    [productStats.enrichedProducts, overview.batches]
  );

  const handleOrderStatusSuccess = (updatedOrder) => {
    setIsOrderStatusOpen(false);
    setStatusModalOrder(null);

    if (updatedOrder?.id) {
      setOverview((prev) => ({
        ...prev,
        orders: prev.orders.map((item) =>
          item.id === updatedOrder.id ? { ...item, ...updatedOrder } : item
        ),
      }));
      if (selectedOrder?.id === updatedOrder.id) {
        setSelectedOrder((prev) =>
          prev ? { ...prev, ...updatedOrder } : updatedOrder
        );
      }
    }
    showToast(t("pharmacistOrdersPage.statusUpdateSuccess"), "success");
  };

  const handleRxStatusSuccess = (updatedRx) => {
    setIsRxReviewOpen(false);
    setReviewModalRx(null);

    if (updatedRx?.id) {
      setOverview((prev) => ({
        ...prev,
        prescriptions: prev.prescriptions.map((item) =>
          item.id === updatedRx.id ? { ...item, ...updatedRx } : item
        ),
      }));
      if (selectedPrescription?.id === updatedRx.id) {
        setSelectedPrescription((prev) =>
          prev ? { ...prev, ...updatedRx } : updatedRx
        );
      }
    }
    showToast(t("prescriptionsPage.updateSuccess"), "success");
  };

  const { sectionErrors } = overview;

  return (
    <div
      className="dashboard-subpage dashboard-home pharmacist-dashboard-home"
      dir={isRTL ? "rtl" : "ltr"}
    >
      {toast && (
        <div
          className={`toast-notification ${toast.type} animate-toast-slide`}
          role="status"
          aria-live="polite"
        >
          <div className="toast-content">
            <FiCheckCircle className="toast-icon" />
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="pharmacist-dashboard-header">
        <div className="pharmacist-dashboard-header-text">
          <h1 className="dashboard-page-title">
            {t("pharmacistDashboardOverview.title")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("pharmacistDashboardOverview.subtitle")}
          </p>
        </div>

        <button
          type="button"
          className="dashboard-refresh-btn"
          onClick={() => loadOverview(true)}
          disabled={loading || refreshing}
        >
          <FiRefreshCw
            size={15}
            className={loading || refreshing ? "animate-spin" : ""}
          />
          <span>{t("pharmacistDashboardOverview.refresh")}</span>
        </button>
      </div>

      {loading ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("pharmacistDashboardOverview.loading")}</p>
        </div>
      ) : (
        <>
          {/* 1. Orders Statistics */}
          <div className="dashboard-section-block">
            <h2 className="dashboard-section-heading">
              {t("pharmacistDashboardOverview.ordersSection")}
            </h2>
            {sectionErrors.orders ? (
              <div className="pharmacist-section-error-card">
                <span>{t("pharmacistDashboardOverview.sectionError")}</span>
                <button
                  type="button"
                  className="retry-action-btn"
                  onClick={() => loadOverview(true)}
                >
                  {t("pharmacistDashboardOverview.retry")}
                </button>
              </div>
            ) : (
              <div className="pharmacist-stats-grid-5">
                <StatCardItem
                  icon={FiShoppingBag}
                  iconVariant="orders"
                  label={t("pharmacistDashboardOverview.totalOrders")}
                  value={orderStats.total}
                  loading={refreshing}
                />
                <StatCardItem
                  icon={FiClock}
                  iconVariant="pending"
                  label={t("pharmacistDashboardOverview.pendingOrders")}
                  value={orderStats.pending}
                  loading={refreshing}
                />
                <StatCardItem
                  icon={FiTruck}
                  iconVariant="in-progress"
                  label={t("pharmacistDashboardOverview.inProgressOrders")}
                  value={orderStats.inProgress}
                  loading={refreshing}
                />
                <StatCardItem
                  icon={FiCheckCircle}
                  iconVariant="delivered"
                  label={t("pharmacistDashboardOverview.deliveredOrders")}
                  value={orderStats.delivered}
                  loading={refreshing}
                />
                <StatCardItem
                  icon={FiXCircle}
                  iconVariant="cancelled"
                  label={t("pharmacistDashboardOverview.cancelledOrders")}
                  value={orderStats.cancelled}
                  loading={refreshing}
                />
              </div>
            )}
          </div>

          {/* 2. Prescriptions Statistics */}
          <div className="dashboard-section-block">
            <h2 className="dashboard-section-heading">
              {t("pharmacistDashboardOverview.prescriptionsSection")}
            </h2>
            {sectionErrors.prescriptions ? (
              <div className="pharmacist-section-error-card">
                <span>{t("pharmacistDashboardOverview.sectionError")}</span>
                <button
                  type="button"
                  className="retry-action-btn"
                  onClick={() => loadOverview(true)}
                >
                  {t("pharmacistDashboardOverview.retry")}
                </button>
              </div>
            ) : (
              <div className="pharmacist-stats-grid-5">
                <StatCardItem
                  icon={FiClipboard}
                  iconVariant="prescriptions"
                  label={t("pharmacistDashboardOverview.totalPrescriptions")}
                  value={prescriptionStats.total}
                  loading={refreshing}
                />
                <StatCardItem
                  icon={FiClock}
                  iconVariant="pending"
                  label={t("pharmacistDashboardOverview.pendingPrescriptions")}
                  value={prescriptionStats.pending}
                  loading={refreshing}
                />
                <StatCardItem
                  icon={FiCheckCircle}
                  iconVariant="active-stock"
                  label={t("pharmacistDashboardOverview.confirmedPrescriptions")}
                  value={prescriptionStats.confirmed}
                  loading={refreshing}
                />
                <StatCardItem
                  icon={FiTruck}
                  iconVariant="in-progress"
                  label={t("pharmacistDashboardOverview.deliveredPrescriptions")}
                  value={prescriptionStats.delivered}
                  loading={refreshing}
                />
                <StatCardItem
                  icon={FiXCircle}
                  iconVariant="cancelled"
                  label={t("pharmacistDashboardOverview.cancelledPrescriptions")}
                  value={prescriptionStats.cancelled}
                  loading={refreshing}
                />
              </div>
            )}
          </div>

          {/* 3. Products & Inventory Statistics */}
          <div className="dashboard-section-block">
            <h2 className="dashboard-section-heading">
              {t("pharmacistDashboardOverview.inventorySection")}
            </h2>
            {sectionErrors.products ? (
              <div className="pharmacist-section-error-card">
                <span>{t("pharmacistDashboardOverview.sectionError")}</span>
                <button
                  type="button"
                  className="retry-action-btn"
                  onClick={() => loadOverview(true)}
                >
                  {t("pharmacistDashboardOverview.retry")}
                </button>
              </div>
            ) : (
              <div className="pharmacist-stats-grid-5">
                <StatCardItem
                  icon={FiPackage}
                  iconVariant="products"
                  label={t("pharmacistDashboardOverview.totalProducts")}
                  value={productStats.total}
                  loading={refreshing}
                />
                <StatCardItem
                  icon={FiCheckCircle}
                  iconVariant="active-stock"
                  label={t("pharmacistDashboardOverview.activeProducts")}
                  value={productStats.active}
                  loading={refreshing}
                />
                <StatCardItem
                  icon={FiSlash}
                  iconVariant="inactive-stock"
                  label={t("pharmacistDashboardOverview.inactiveProducts")}
                  value={productStats.inactive}
                  loading={refreshing}
                />
                <StatCardItem
                  icon={FiAlertTriangle}
                  iconVariant="low-stock"
                  label={t("pharmacistDashboardOverview.lowStockProducts")}
                  value={productStats.lowStock}
                  loading={refreshing}
                />
                <StatCardItem
                  icon={FiXCircle}
                  iconVariant="out-stock"
                  label={t("pharmacistDashboardOverview.outOfStockProducts")}
                  value={productStats.outOfStock}
                  loading={refreshing}
                />
              </div>
            )}
          </div>

          {/* 4. Charts */}
          <PharmacistDashboardCharts
            orders={overview.orders}
            orderStats={orderStats}
            prescriptionStats={prescriptionStats}
            isRTL={isRTL}
          />

          {/* 5. Recent Orders & Recent Prescriptions */}
          <div className="pharmacist-recent-grid">
            <RecentOrdersSection
              orders={recentOrders}
              hasError={sectionErrors.orders}
              onRetry={() => loadOverview(true)}
              onViewOrder={(ord) => {
                setSelectedOrder(ord);
                setIsOrderDetailsOpen(true);
              }}
              limit={ordersLimit}
              onChangeLimit={setOrdersLimit}
              isRTL={isRTL}
            />

            <RecentPrescriptionsSection
              prescriptions={recentPrescriptions}
              hasError={sectionErrors.prescriptions}
              onRetry={() => loadOverview(true)}
              onViewPrescription={(rx) => {
                setSelectedPrescription(rx);
                setIsRxDetailsOpen(true);
              }}
              limit={prescriptionsLimit}
              onChangeLimit={setPrescriptionsLimit}
              isRTL={isRTL}
            />
          </div>

          {/* 6. Inventory & Expiry Alerts */}
          <InventoryAlertsSection
            alerts={inventoryAlerts}
            hasProductsError={sectionErrors.products}
            hasBatchesError={sectionErrors.batches}
            onRetry={() => loadOverview(true)}
            onViewProduct={(prod) => {
              setSelectedProduct(prod);
              setIsProductDetailsOpen(true);
            }}
            isRTL={isRTL}
          />
        </>
      )}

      {/* Reused Order Details & Update Status Modals */}
      {isOrderDetailsOpen && selectedOrder && (
        <OrderDetailsModal
          key={selectedOrder.id}
          order={selectedOrder}
          isOpen={isOrderDetailsOpen}
          onClose={() => {
            setIsOrderDetailsOpen(false);
            setSelectedOrder(null);
          }}
          onOpenUpdateStatus={(ord) => {
            setStatusModalOrder(ord);
            setIsOrderStatusOpen(true);
          }}
          token={token}
          language={language}
        />
      )}

      {isOrderStatusOpen && statusModalOrder && (
        <UpdateOrderStatusModal
          key={`${statusModalOrder.id}-${statusModalOrder.status}-${statusModalOrder.payment_status}`}
          order={statusModalOrder}
          isOpen={isOrderStatusOpen}
          onClose={() => {
            setIsOrderStatusOpen(false);
            setStatusModalOrder(null);
          }}
          onSuccess={handleOrderStatusSuccess}
          token={token}
          language={language}
        />
      )}

      {/* Reused Prescription Details & Review Modals */}
      {isRxDetailsOpen && selectedPrescription && (
        <PrescriptionDetailsModal
          key={selectedPrescription.id}
          prescription={selectedPrescription}
          isOpen={isRxDetailsOpen}
          onClose={() => {
            setIsRxDetailsOpen(false);
            setSelectedPrescription(null);
          }}
          onOpenReview={(rx) => {
            setReviewModalRx(rx);
            setIsRxReviewOpen(true);
          }}
          token={token}
          language={language}
        />
      )}

      {isRxReviewOpen && reviewModalRx && (
        <UpdatePrescriptionStatusModal
          key={`dash-review-${reviewModalRx.id}-${reviewModalRx.status}-${reviewModalRx.updated_at || ""}`}
          prescription={reviewModalRx}
          isOpen={isRxReviewOpen}
          onClose={() => {
            setIsRxReviewOpen(false);
            setReviewModalRx(null);
          }}
          onSuccess={handleRxStatusSuccess}
          token={token}
          language={language}
        />
      )}

      {/* Reused Product Details Modal */}
      {isProductDetailsOpen && selectedProduct && (
        <ProductDetailsModal
          key={selectedProduct.id}
          product={selectedProduct}
          isOpen={isProductDetailsOpen}
          onClose={() => {
            setIsProductDetailsOpen(false);
            setSelectedProduct(null);
          }}
          token={token}
          language={language}
        />
      )}
    </div>
  );
}
