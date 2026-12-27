import {
  STORE_REQUEST_STATUS_META,
  STORE_REQUEST_TYPE_META,
} from "@/components/dashboard/storeRequests";

// Small status chip for a store request (Pending / Reviewing / Accepted / Rejected).
export const StatusPill = ({ status }) => {
  const meta = STORE_REQUEST_STATUS_META[status] || {
    label: status || "Unknown",
    className: "bg-slate-100 text-slate-600",
    dot: "bg-slate-400",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${meta.className}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${meta.dot}`}
      />
      {meta.label}
    </span>
  );
};

// Type chip for a store request (Add Store / Update Store / Delete Store).
export const TypePill = ({ type }) => {
  const meta = STORE_REQUEST_TYPE_META[type] || {
    label: type || "Request",
    className: "bg-slate-50 text-slate-700 ring-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${meta.className}`}
    >
      {meta.label}
    </span>
  );
};
