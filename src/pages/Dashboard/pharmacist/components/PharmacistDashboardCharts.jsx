import { useMemo, useState } from "react";
import { FiTrendingDown, FiTrendingUp } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { buildOrdersTrendSeries } from "../pharmacistDashboardHelpers";
import "./PharmacistDashboardCharts.css";

function DonutChartCard({ title, total, segments, emptyText, totalLabel }) {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const nonZeroSegments = segments.filter((s) => s.value > 0);
  const effectiveTotal = segments.reduce((sum, s) => sum + s.value, 0);

  const arcs = useMemo(() => {
    if (effectiveTotal <= 0) return [];
    let accumulatedLength = 0;
    return nonZeroSegments.map((seg) => {
      const length = (seg.value / effectiveTotal) * circumference;
      const offset = -accumulatedLength;
      accumulatedLength += length;
      return {
        ...seg,
        dashArray: `${length} ${circumference}`,
        dashOffset: offset,
      };
    });
  }, [nonZeroSegments, effectiveTotal, circumference]);

  return (
    <div className="pharmacist-chart-card">
      <div className="pharmacist-chart-card-header">
        <h3 className="pharmacist-chart-title">{title}</h3>
      </div>

      {effectiveTotal === 0 ? (
        <p className="dashboard-empty-msg" style={{ padding: "1.5rem 0.5rem" }}>
          {emptyText}
        </p>
      ) : (
        <div className="pharmacist-donut-layout">
          <div className="pharmacist-donut-svg-wrap">
            <svg viewBox="0 0 126 126" width="126" height="126" aria-label={title}>
              <circle
                cx="63"
                cy="63"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="16"
              />
              {arcs.map((arc) => (
                <circle
                  key={arc.key}
                  cx="63"
                  cy="63"
                  r={radius}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth="16"
                  strokeDasharray={arc.dashArray}
                  strokeDashoffset={arc.dashOffset}
                  transform="rotate(-90 63 63)"
                >
                  <title>{`${arc.label}: ${arc.value}`}</title>
                </circle>
              ))}
            </svg>
            <div className="pharmacist-donut-center">
              <span className="pharmacist-donut-total">{total}</span>
              <span className="pharmacist-donut-label">{totalLabel}</span>
            </div>
          </div>

          <div className="pharmacist-chart-legend">
            {segments.map((seg) => {
              const pct =
                effectiveTotal > 0
                  ? Math.round((seg.value / effectiveTotal) * 100)
                  : 0;
              return (
                <div key={seg.key} className="pharmacist-legend-row">
                  <span className="pharmacist-legend-left">
                    <span
                      className="pharmacist-legend-dot"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span>{seg.label}</span>
                  </span>
                  <span className="pharmacist-legend-val" dir="ltr">
                    {seg.value} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PharmacistDashboardCharts({
  orders,
  orderStats,
  prescriptionStats,
  isRTL,
  ordersDistributionTitle,
}) {
  const { t } = useTranslation();
  const [trendDays, setTrendDays] = useState(7);

  const trend = useMemo(
    () => buildOrdersTrendSeries(orders, trendDays, isRTL),
    [orders, trendDays, isRTL]
  );

  const maxBucketVal = Math.max(
    1,
    ...trend.buckets.map((b) => Number(b.total) || 0)
  );

  const orderSegments = useMemo(
    () => [
      {
        key: "pending",
        label: t("pharmacistDashboardOverview.pendingOrders"),
        value: orderStats.pending,
        color: "#f59e0b",
      },
      {
        key: "inProgress",
        label: t("pharmacistDashboardOverview.inProgressOrders"),
        value: orderStats.inProgress,
        color: "#3b82f6",
      },
      {
        key: "delivered",
        label: t("pharmacistDashboardOverview.deliveredOrders"),
        value: orderStats.delivered,
        color: "#10b981",
      },
      {
        key: "cancelled",
        label: t("pharmacistDashboardOverview.cancelledOrders"),
        value: orderStats.cancelled,
        color: "#ef4444",
      },
    ],
    [orderStats, t]
  );

  const prescriptionSegments = useMemo(
    () => [
      {
        key: "pending",
        label: t("prescriptionsPage.pharmacistStatusPending"),
        value: prescriptionStats.pending,
        color: "#f59e0b",
      },
      {
        key: "confirmed",
        label: t("prescriptionsPage.pharmacistStatusConfirmed"),
        value: prescriptionStats.confirmed,
        color: "#10b981",
      },
      {
        key: "delivered",
        label: t("prescriptionsPage.statusDelivered"),
        value: prescriptionStats.delivered,
        color: "#3b82f6",
      },
      {
        key: "cancelled",
        label: t("prescriptionsPage.pharmacistStatusCancelled"),
        value: prescriptionStats.cancelled,
        color: "#ef4444",
      },
    ],
    [prescriptionStats, t]
  );

  const svgWidth = 440;
  const svgHeight = 205;
  const padLeft = 28;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 34;
  const chartW = svgWidth - padLeft - padRight;
  const chartH = svgHeight - padTop - padBottom;
  const slotW = chartW / Math.max(1, trend.buckets.length);
  const barW = Math.min(26, Math.max(10, slotW * 0.56));

  const deltaClass =
    trend.deltaPercent > 0
      ? "positive"
      : trend.deltaPercent < 0
      ? "negative"
      : "neutral";

  return (
    <div className="dashboard-section-block">
      <h2 className="dashboard-section-heading">
        {t("pharmacistDashboardOverview.chartsSection")}
      </h2>

      <div className="pharmacist-charts-grid">
        {/* 1. Orders Movement Bar Chart */}
        <div className="pharmacist-chart-card">
          <div className="pharmacist-chart-card-header">
            <div>
              <h3 className="pharmacist-chart-title">
                {t("pharmacistDashboardOverview.ordersMovementTitle")}
              </h3>
              <span className="pharmacist-chart-subtitle">
                {trend.currentPeriodTotal} ({t("pharmacistDashboardOverview.comparedToPrev")}:{" "}
                {trend.previousPeriodTotal})
              </span>
            </div>

            <div className="pharmacist-section-actions">
              <span className={`pharmacist-trend-delta ${deltaClass}`}>
                {trend.deltaPercent > 0 ? (
                  <FiTrendingUp size={13} />
                ) : trend.deltaPercent < 0 ? (
                  <FiTrendingDown size={13} />
                ) : null}
                <span>
                  {trend.deltaPercent > 0
                    ? `+${trend.deltaPercent}%`
                    : `${trend.deltaPercent}%`}
                </span>
              </span>

              <div className="pharmacist-limit-toggle">
                <button
                  type="button"
                  className={`pharmacist-limit-btn ${
                    trendDays === 7 ? "active" : ""
                  }`}
                  onClick={() => setTrendDays(7)}
                >
                  {t("pharmacistDashboardOverview.last7Days")}
                </button>
                <button
                  type="button"
                  className={`pharmacist-limit-btn ${
                    trendDays === 14 ? "active" : ""
                  }`}
                  onClick={() => setTrendDays(14)}
                >
                  {t("pharmacistDashboardOverview.last14Days")}
                </button>
              </div>
            </div>
          </div>

          <div className="pharmacist-bar-chart-wrap" dir="ltr">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="pharmacist-bar-chart-svg"
              role="img"
              aria-label={t("pharmacistDashboardOverview.ordersMovementTitle")}
            >
              {[0, 0.5, 1].map((ratio, idx) => {
                const y = padTop + chartH * (1 - ratio);
                const val = Math.round(maxBucketVal * ratio);
                return (
                  <g key={idx}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={svgWidth - padRight}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray={ratio === 0 ? undefined : "3 3"}
                    />
                    <text
                      x={padLeft - 6}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="#64748b"
                      fontWeight="600"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {trend.buckets.map((bucket, idx) => {
                const xCenter = padLeft + slotW * idx + slotW / 2;
                const barH = (bucket.total / maxBucketVal) * chartH;
                const x = xCenter - barW / 2;
                const y = padTop + chartH - barH;
                const showLabel =
                  trendDays <= 7 || idx % 2 === 0 || idx === trend.buckets.length - 1;

                return (
                  <g key={bucket.dateKey}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={Math.max(2, barH)}
                      rx="4"
                      fill={bucket.total > 0 ? "#6558d3" : "#e2e8f0"}
                    >
                      <title>{`${bucket.label}: ${bucket.total}`}</title>
                    </rect>
                    {bucket.total > 0 && (
                      <text
                        x={xCenter}
                        y={Math.max(11, y - 5)}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="#0f172a"
                      >
                        {bucket.total}
                      </text>
                    )}
                    {showLabel && (
                      <text
                        x={xCenter}
                        y={svgHeight - 10}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontWeight="600"
                        fill="#64748b"
                      >
                        {bucket.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* 2. Orders Status Distribution */}
        <DonutChartCard
          title={
            ordersDistributionTitle ||
            t("pharmacistDashboardOverview.ordersDistributionTitle")
          }
          total={orderStats.total}
          totalLabel={t("pharmacistDashboardOverview.totalOrders")}
          segments={orderSegments}
          emptyText={t("pharmacistDashboardOverview.noChartData")}
        />

        {/* 3. Prescriptions Status Distribution */}
        <DonutChartCard
          title={t("pharmacistDashboardOverview.prescriptionsDistributionTitle")}
          total={prescriptionStats.total}
          totalLabel={t("pharmacistDashboardOverview.totalPrescriptions")}
          segments={prescriptionSegments}
          emptyText={t("pharmacistDashboardOverview.noChartData")}
        />
      </div>
    </div>
  );
}
