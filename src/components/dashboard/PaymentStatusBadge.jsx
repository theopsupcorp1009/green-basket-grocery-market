const paymentStatusStyles = {
  Paid: "bg-emerald-100 text-emerald-700",
  Unpaid: "bg-amber-100 text-amber-700",
  Failed: "bg-rose-100 text-rose-700",
  Pending: "bg-slate-100 text-slate-600",
};

const PaymentStatusBadge = ({ status }) => {
  const label = status || "Unpaid";

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        paymentStatusStyles[label] || "bg-slate-100 text-slate-600"
      }`}
    >
      {label}
    </span>
  );
};

export default PaymentStatusBadge;
