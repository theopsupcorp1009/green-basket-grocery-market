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

// Orders are stored as ORD-1054; older records saved without the prefix still display correctly.
export const formatOrderNumber = (value) => {
  const raw = String(value ?? "")
    .trim()
    .replace(/^#/, "");

  if (!raw) return "—";

  return /^ORD-/i.test(raw) ? `ORD-${raw.slice(4)}` : `ORD-${raw}`;
};
