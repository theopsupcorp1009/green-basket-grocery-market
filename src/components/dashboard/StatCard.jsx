import Link from "next/link";
import { ArrowUpRightIcon } from "@/components/dashboard/icons";

const cardBaseClass =
  "flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-200 sm:gap-4 sm:p-5";

// When href is given the whole card becomes a link (Next.js <Link>), so the
// dashboard statistics double as shortcuts to the matching filtered list.
const StatCard = ({
  label,
  value,
  icon,
  iconBgClass,
  iconTextClass,
  hint,
  href,
}) => {
  const body = (
    <>
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl sm:h-14 sm:w-14 ${iconBgClass} ${iconTextClass}`}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-slate-500 sm:text-sm">
          {label}
        </p>
        <p className="mt-0.5 text-2xl font-extrabold text-slate-900">
          {value}
        </p>
        {hint && (
          <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
            {hint}
          </p>
        )}
      </div>
      {href && (
        <span
          aria-hidden="true"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition-colors duration-200 group-hover:bg-emerald-600 group-hover:text-white"
        >
          <ArrowUpRightIcon className="h-3.5 w-3.5" />
        </span>
      )}
    </>
  );

  if (!href) {
    return <div className={cardBaseClass}>{body}</div>;
  }

  return (
    <Link
      href={href}
      title={`Open ${label}`}
      className={`group ${cardBaseClass} hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2`}
    >
      {body}
      <span className="sr-only">— view details</span>
    </Link>
  );
};

export default StatCard;
