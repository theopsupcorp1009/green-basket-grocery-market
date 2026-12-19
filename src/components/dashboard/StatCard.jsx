const StatCard = ({
  label,
  value,
  icon,
  iconBgClass,
  iconTextClass,
  hint,
}) => {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:gap-4 sm:p-5">
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl sm:h-14 sm:w-14 ${iconBgClass} ${iconTextClass}`}
      >
        {icon}
      </span>
      <div className="min-w-0">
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
    </div>
  );
};

export default StatCard;
