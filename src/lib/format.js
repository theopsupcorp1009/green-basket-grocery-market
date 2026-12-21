const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export const formatCurrency = (value) =>
  currencyFormatter.format(Number(value) || 0);

export const formatCount = (value) =>
  (Number(value) || 0).toLocaleString("en-US");

export const roundMoney = (value) =>
  Math.round((Number(value) || 0) * 100) / 100;

export const formatOrderDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

// Full date + time, used for payment transactions.
export const formatDateTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

// Compact timestamp used in the admin transactions table: 2026-12-21 14:05
export const formatCompactDateTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const pad = (number) => String(number).padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

// Orders are stored as ORD-1054; older records saved without the prefix still display correctly.
export const formatOrderNumber = (value) => {
  const raw = String(value ?? "")
    .trim()
    .replace(/^#/, "");

  if (!raw) return "—";

  return /^ORD-/i.test(raw) ? `ORD-${raw.slice(4)}` : `ORD-${raw}`;
};
