// Active / Deactivated pill shared by the admin users and managers tables.
const AccountStatusBadge = ({ active }) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${
      active ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
    }`}
  >
    <span
      aria-hidden="true"
      className={`h-1.5 w-1.5 rounded-full ${
        active ? "bg-emerald-500" : "bg-rose-500"
      }`}
    />
    {active ? "Active" : "Deactivated"}
  </span>
);

export default AccountStatusBadge;
