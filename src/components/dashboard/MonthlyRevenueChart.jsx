"use client";

import { useId, useState } from "react";
import { formatCurrency } from "@/lib/format";

const WIDTH = 720;
const HEIGHT = 300;
const PADDING = { top: 30, right: 20, bottom: 42, left: 62 };
const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// Picks a friendly y-axis step (1, 2, 2.5, 5 or 10 times a power of ten)
const getNiceStep = (maxValue) => {
  const target = Math.max(Number(maxValue) || 0, 0) / 4;

  if (target <= 0) return 25;

  const magnitude = 10 ** Math.floor(Math.log10(target));
  const residual = target / magnitude;
  let nice;

  if (residual <= 1) nice = 1;
  else if (residual <= 2) nice = 2;
  else if (residual <= 2.5) nice = 2.5;
  else if (residual <= 5) nice = 5;
  else nice = 10;

  return nice * magnitude;
};

const formatTick = (value) => {
  const amount = Number.isInteger(value)
    ? value.toLocaleString("en-US")
    : Number(value.toFixed(2)).toLocaleString("en-US");

  return `$${amount}`;
};

// Bar with rounded top corners and a flat base that sits on the x-axis
const buildBarPath = (x, y, width, height, radius) => {
  const r = Math.max(Math.min(radius, width / 2, height), 0);

  return [
    `M ${x} ${y + height}`,
    `L ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
    `L ${x + width - r} ${y}`,
    `Q ${x + width} ${y} ${x + width} ${y + r}`,
    `L ${x + width} ${y + height}`,
    "Z",
  ].join(" ");
};

// Last six months (oldest first) when the API has not answered with buckets yet
const buildFallbackMonths = (now = new Date()) =>
  Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);

    return {
      key: `${date.getFullYear()}-${date.getMonth() + 1}`,
      month: MONTH_LABELS[date.getMonth()],
      year: date.getFullYear(),
      revenue: 0,
      orders: 0,
    };
  });

const MonthlyRevenueChart = ({ data = [] }) => {
  const [activeIndex, setActiveIndex] = useState(null);
  const rawId = useId();
  const gradientId = `revenue-bar-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const normalized =
    Array.isArray(data) && data.length > 0
      ? data.map((entry, index) => ({
          key: entry?.key || `month-${index}`,
          month: entry?.month || MONTH_LABELS[index] || `M${index + 1}`,
          year: entry?.year || "",
          revenue: Math.max(Number(entry?.revenue) || 0, 0),
          orders: Math.max(Number(entry?.orders) || 0, 0),
        }))
      : buildFallbackMonths();

  const plotWidth = WIDTH - PADDING.left - PADDING.right;
  const plotHeight = HEIGHT - PADDING.top - PADDING.bottom;
  const baselineY = PADDING.top + plotHeight;
  const maxRevenue = Math.max(...normalized.map((entry) => entry.revenue), 0);
  const step = getNiceStep(maxRevenue);
  const yMax = step * 4;
  const ticks = [0, step, step * 2, step * 3, step * 4];
  const bandWidth = plotWidth / normalized.length;
  const barWidth = Math.min(58, Math.max(22, bandWidth * 0.54));

  const bars = normalized.map((entry, index) => {
    const centerX = PADDING.left + bandWidth * index + bandWidth / 2;
    const height = (entry.revenue / yMax) * plotHeight;
    const y = baselineY - height;

    return {
      ...entry,
      centerX,
      x: centerX - barWidth / 2,
      y,
      height,
    };
  });

  const activeBar = activeIndex === null ? null : bars[activeIndex];
  const summary = normalized
    .map((entry) => `${entry.month} ${formatCurrency(entry.revenue)}`)
    .join(", ");

  // Keeps the floating value pill inside the chart area
  const clampLabelX = (x, halfWidth) =>
    Math.min(Math.max(x, PADDING.left + halfWidth), WIDTH - PADDING.right - halfWidth);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Monthly revenue chart for the last six months: ${summary}`}
        className="h-auto w-full min-w-[560px] select-none"
        onMouseLeave={() => setActiveIndex(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines + y-axis labels */}
        {ticks.map((tick) => {
          const y = baselineY - (tick / yMax) * plotHeight;

          return (
            <g key={tick}>
              <line
                x1={PADDING.left}
                x2={WIDTH - PADDING.right}
                y1={y}
                y2={y}
                stroke={tick === 0 ? "#cbd5e1" : "#e2e8f0"}
                strokeWidth="1"
              />
              <text
                x={PADDING.left - 10}
                y={y + 4}
                textAnchor="end"
                fontSize="12"
                fill="#64748b"
              >
                {formatTick(tick)}
              </text>
            </g>
          );
        })}

        {/* Bars + month labels + hover / tap targets */}
        {bars.map((bar, index) => {
          const isActive = activeIndex === index;
          const valueLabelX = clampLabelX(bar.centerX, 32);

          return (
            <g key={bar.key}>
              {bar.revenue > 0 ? (
                <path
                  d={buildBarPath(bar.x, bar.y, barWidth, bar.height, 8)}
                  fill={isActive ? "#047857" : `url(#${gradientId})`}
                  className="transition-colors duration-150"
                />
              ) : (
                <rect
                  x={bar.x}
                  y={baselineY - 3}
                  width={barWidth}
                  height={3}
                  rx="1.5"
                  fill={isActive ? "#a7f3d0" : "#e2e8f0"}
                />
              )}

              {bar.revenue > 0 && (
                <text
                  x={valueLabelX}
                  y={Math.max(bar.y - 9, 14)}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill={isActive ? "#047857" : "#334155"}
                >
                  {formatCurrency(bar.revenue)}
                </text>
              )}

              <text
                x={bar.centerX}
                y={baselineY + 25}
                textAnchor="middle"
                fontSize="12"
                fontWeight={isActive ? "700" : "500"}
                fill={isActive ? "#047857" : "#64748b"}
              >
                {bar.month}
              </text>

              <rect
                x={PADDING.left + bandWidth * index}
                y={PADDING.top}
                width={bandWidth}
                height={plotHeight}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => setActiveIndex(index)}
              />
            </g>
          );
        })}

        {/* Tooltip for the active month */}
        {activeBar && (
          <g pointerEvents="none">
            <rect
              x={clampLabelX(activeBar.centerX, 96) - 96}
              y={Math.max(activeBar.y - 66, 2)}
              width="192"
              height="30"
              rx="8"
              fill="#0f172a"
            />
            <text
              x={clampLabelX(activeBar.centerX, 96)}
              y={Math.max(activeBar.y - 66, 2) + 20}
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fill="#ffffff"
            >
              {activeBar.month}
              {activeBar.year ? ` ${activeBar.year}` : ""} ·{" "}
              {formatCurrency(activeBar.revenue)} · {activeBar.orders}{" "}
              {activeBar.orders === 1 ? "order" : "orders"}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};

export default MonthlyRevenueChart;
