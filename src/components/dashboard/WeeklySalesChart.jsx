"use client";

import { useId, useState } from "react";
import { formatCurrency } from "@/lib/format";

const WIDTH = 720;
const HEIGHT = 300;
const PADDING = { top: 22, right: 26, bottom: 44, left: 58 };
const FALLBACK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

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
  if (Number.isInteger(value)) return value.toLocaleString("en-US");
  return Number(value.toFixed(2)).toLocaleString("en-US");
};

// Smooth cubic curve through every data point (Catmull-Rom style control points)
const buildSmoothPath = (points, minY, maxY) => {
  if (!points.length) return "";

  const clampY = (value) => Math.min(Math.max(value, minY), maxY);
  let path = `M ${points[0].x} ${points[0].y}`;

  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[index - 1] || points[index];
    const current = points[index];
    const next = points[index + 1];
    const afterNext = points[index + 2] || next;

    const firstControlX = current.x + (next.x - previous.x) / 6;
    const firstControlY = clampY(current.y + (next.y - previous.y) / 6);
    const secondControlX = next.x - (afterNext.x - current.x) / 6;
    const secondControlY = clampY(next.y - (afterNext.y - current.y) / 6);

    path += ` C ${firstControlX} ${firstControlY}, ${secondControlX} ${secondControlY}, ${next.x} ${next.y}`;
  }

  return path;
};

const WeeklySalesChart = ({ data = [] }) => {
  const [activeIndex, setActiveIndex] = useState(null);
  const rawId = useId();
  const gradientId = `sales-gradient-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const normalized =
    Array.isArray(data) && data.length > 0
      ? data.map((entry, index) => ({
          day: entry?.day || FALLBACK_DAYS[index] || `Day ${index + 1}`,
          date: entry?.date || "",
          sales: Math.max(Number(entry?.sales) || 0, 0),
        }))
      : FALLBACK_DAYS.map((day) => ({ day, date: "", sales: 0 }));

  const plotWidth = WIDTH - PADDING.left - PADDING.right;
  const plotHeight = HEIGHT - PADDING.top - PADDING.bottom;
  const baselineY = PADDING.top + plotHeight;
  const maxSales = Math.max(...normalized.map((entry) => entry.sales), 0);
  const step = getNiceStep(maxSales);
  const yMax = step * 4;
  const ticks = [0, step, step * 2, step * 3, step * 4];
  const xStep =
    normalized.length > 1 ? plotWidth / (normalized.length - 1) : 0;

  const points = normalized.map((entry, index) => {
    const x =
      normalized.length > 1
        ? PADDING.left + index * xStep
        : PADDING.left + plotWidth / 2;
    const y = baselineY - (entry.sales / yMax) * plotHeight;
    return { ...entry, x, y };
  });

  const linePath = buildSmoothPath(points, PADDING.top, baselineY);
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${baselineY} L ${points[0].x} ${baselineY} Z`;
  const activePoint = activeIndex === null ? null : points[activeIndex];
  const summary = normalized
    .map((entry) => `${entry.day} ${formatCurrency(entry.sales)}`)
    .join(", ");

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Weekly sales chart: ${summary}`}
        className="h-auto w-full min-w-[560px] select-none"
        onMouseLeave={() => setActiveIndex(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.04" />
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
                stroke="#e2e8f0"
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

        {/* Vertical grid lines + day labels */}
        {points.map((point) => (
          <g key={point.day}>
            <line
              x1={point.x}
              x2={point.x}
              y1={PADDING.top}
              y2={baselineY}
              stroke="#eef2f6"
              strokeWidth="1"
            />
            <text
              x={point.x}
              y={baselineY + 26}
              textAnchor="middle"
              fontSize="12"
              fill="#64748b"
            >
              {point.day}
            </text>
          </g>
        ))}

        {/* Area + line */}
        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path
          d={linePath}
          fill="none"
          stroke="#059669"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Points + hover / tap targets */}
        {points.map((point, index) => {
          const isActive = activeIndex === index;

          return (
            <g key={point.day}>
              {isActive && (
                <line
                  x1={point.x}
                  x2={point.x}
                  y1={PADDING.top}
                  y2={baselineY}
                  stroke="#10b981"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                  opacity="0.65"
                />
              )}
              <circle
                cx={point.x}
                cy={point.y}
                r={isActive ? 6 : 4.5}
                fill="#ffffff"
                stroke="#059669"
                strokeWidth="3"
              />
              <circle
                cx={point.x}
                cy={point.y}
                r="16"
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => setActiveIndex(index)}
              />
            </g>
          );
        })}

        {/* Tooltip for the active point */}
        {activePoint && (
          <g pointerEvents="none">
            <rect
              x={Math.min(
                Math.max(activePoint.x - 62, PADDING.left),
                WIDTH - PADDING.right - 124
              )}
              y={Math.max(activePoint.y - 48, 4)}
              width="124"
              height="30"
              rx="8"
              fill="#0f172a"
            />
            <text
              x={
                Math.min(
                  Math.max(activePoint.x - 62, PADDING.left),
                  WIDTH - PADDING.right - 124
                ) + 62
              }
              y={Math.max(activePoint.y - 48, 4) + 20}
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fill="#ffffff"
            >
              {activePoint.day}: {formatCurrency(activePoint.sales)}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};

export default WeeklySalesChart;
