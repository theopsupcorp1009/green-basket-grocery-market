const statusStyles = {
  Pending: "bg-amber-100 text-amber-700",
  Confirmed: "bg-sky-100 text-sky-700",
  Processing: "bg-indigo-100 text-indigo-700",
  "Ready for Delivery": "bg-purple-100 text-purple-700",
  "Out for Delivery": "bg-cyan-100 text-cyan-700",
  Delivered: "bg-emerald-100 text-emerald-700",
  Cancelled: "bg-rose-100 text-rose-700",
};

const OrderStatusBadge = ({ status }) => {
  const label = status || "Pending";

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        statusStyles[label] || "bg-slate-100 text-slate-600"
      }`}
    >
      {label}
    </span>
  );
};

export default OrderStatusBadge;
