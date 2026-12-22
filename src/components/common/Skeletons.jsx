// Shared loading UI for route-level loading.jsx files and in-page loading states.
// Kept free of hooks so both Server and Client Components can render it.

const BasketLogo = ({ className = "h-9 w-9" }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5 9h14l-1.3 9.2a2 2 0 0 1-2 1.8H8.3a2 2 0 0 1-2-1.8L5 9Z" />
    <path d="M9 9l1.5-5M15 9l-1.5-5" />
    <path d="M9.5 13v3M14.5 13v3" />
  </svg>
);

// Full-screen branded loading state for the initial page load (app/loading.jsx).
export const BrandLoadingScreen = ({
  message = "Getting fresh groceries ready...",
}) => (
  <div
    role="status"
    aria-live="polite"
    className="flex min-h-[70vh] w-full flex-col items-center justify-center bg-slate-50 px-4 py-16 text-center"
  >
    <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/25">
      <span className="absolute -inset-2 rounded-[28px] border-2 border-emerald-500/20" />
      <BasketLogo className="h-9 w-9" />
    </div>

    <p className="mt-6 text-2xl font-extrabold tracking-tight text-slate-900">
      Green<span className="text-emerald-600">Basket</span>
    </p>

    <div className="mt-5 flex items-center gap-3">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
      <span className="text-sm font-medium text-slate-600">{message}</span>
    </div>

    <div className="mt-8 w-full max-w-xs animate-pulse space-y-2.5">
      <div className="mx-auto h-2.5 w-3/4 rounded-full bg-slate-200" />
      <div className="mx-auto h-2.5 w-1/2 rounded-full bg-slate-200" />
    </div>
  </div>
);

// Shared card placeholders
const ProductCardSkeleton = () => (
  <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
    <div className="aspect-[4/3] w-full bg-slate-200" />
    <div className="space-y-3 p-4">
      <div className="h-3 w-1/3 rounded-full bg-slate-200" />
      <div className="h-4 w-3/4 rounded-full bg-slate-200" />
      <div className="h-3 w-1/2 rounded-full bg-slate-100" />
      <div className="h-9 w-full rounded-xl bg-slate-200" />
    </div>
  </div>
);

/* ------------------------------- Storefront ------------------------------- */

// /shop
export const ShopSkeleton = () => (
  <div
    role="status"
    aria-label="Loading shop"
    className="min-h-screen w-full animate-pulse bg-slate-50 pb-12"
  >
    <section className="w-full px-4 pt-8 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5">
            <div className="h-8 w-56 max-w-full rounded-full bg-slate-200" />
            <div className="h-4 w-40 max-w-full rounded-full bg-slate-100" />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="h-11 w-full rounded-xl bg-slate-100 sm:w-72" />
            <div className="h-11 w-full rounded-xl bg-slate-100 sm:w-52" />
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {["w-12", "w-20", "w-16", "w-24", "w-14", "w-20"].map((width, index) => (
            <div
              key={index}
              className={`h-8 rounded-full bg-slate-100 ${width}`}
            />
          ))}
        </div>
      </div>
    </section>

    <section className="w-full px-4 pt-6 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    </section>
  </div>
);

// /shop/[id]
export const ProductDetailsSkeleton = () => (
  <div
    role="status"
    aria-label="Loading product details"
    className="min-h-screen w-full bg-slate-50 px-4 py-8 sm:px-6 lg:px-8"
  >
    <div className="mx-auto max-w-7xl animate-pulse">
      <div className="h-4 w-28 rounded-full bg-slate-200" />
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
        <div className="aspect-[4/3] rounded-3xl bg-slate-200" />
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-8">
          <div className="h-6 w-24 rounded-full bg-slate-200" />
          <div className="mt-4 h-8 w-3/4 max-w-full rounded-full bg-slate-200" />
          <div className="mt-3 h-4 w-1/2 max-w-full rounded-full bg-slate-100" />
          <div className="mt-6 h-10 w-1/3 max-w-full rounded-full bg-slate-200" />
          <div className="mt-6 space-y-2">
            <div className="h-4 w-full rounded-full bg-slate-100" />
            <div className="h-4 w-5/6 rounded-full bg-slate-100" />
            <div className="h-4 w-2/3 rounded-full bg-slate-100" />
          </div>
          <div className="mt-6 h-24 w-full rounded-2xl bg-slate-100" />
          <div className="mt-6 h-12 w-full rounded-xl bg-slate-200" />
        </div>
      </div>
    </div>
  </div>
);

/* ---------------------------------- Auth ---------------------------------- */

// /sign-in, /sign-up, /forgot-password, /reset-password
export const AuthFormSkeleton = ({
  fields = 2,
  showRole = false,
  showSocial = true,
}) => (
  <div className="w-full animate-pulse bg-slate-50 px-4 py-10 sm:px-6 sm:py-16">
    <div
      role="status"
      aria-label="Loading form"
      className="mx-auto w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10"
    >
      <div className="mx-auto h-8 w-64 max-w-full rounded-full bg-slate-200" />
      <div className="mx-auto mt-3 h-4 w-48 max-w-full rounded-full bg-slate-100" />

      <div className="mt-8 space-y-5">
        {Array.from({ length: fields }).map((_, index) => (
          <div key={index} className="space-y-2">
            <div className="h-3.5 w-24 rounded-full bg-slate-200" />
            <div className="h-12 w-full rounded-xl bg-slate-100" />
          </div>
        ))}

        {showRole && (
          <div className="space-y-2">
            <div className="h-3.5 w-20 rounded-full bg-slate-200" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-12 rounded-xl bg-slate-100" />
              <div className="h-12 rounded-xl bg-slate-100" />
            </div>
          </div>
        )}

        <div className="h-12 w-full rounded-xl bg-emerald-600/20" />
        {showSocial && <div className="h-12 w-full rounded-xl bg-slate-100" />}
      </div>

      <div className="mx-auto mt-6 h-4 w-44 max-w-full rounded-full bg-slate-100" />
    </div>
  </div>
);

/* -------------------------------- Dashboard ------------------------------- */

export const DashboardHeaderSkeleton = ({ withAction = true }) => (
  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
    <div className="min-w-0 space-y-2.5">
      <div className="h-8 w-56 max-w-full rounded-full bg-slate-200" />
      <div className="h-4 w-72 max-w-full rounded-full bg-slate-100" />
    </div>
    {withAction && (
      <div className="flex shrink-0 flex-wrap gap-2">
        <div className="h-10 w-28 rounded-xl bg-slate-200" />
        <div className="h-10 w-24 rounded-xl bg-slate-100" />
      </div>
    )}
  </div>
);

export const StatGridSkeleton = ({ count = 8 }) => (
  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
    {Array.from({ length: count }).map((_, index) => (
      <div
        key={index}
        className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="h-11 w-11 shrink-0 rounded-2xl bg-slate-200 sm:h-14 sm:w-14" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="h-3 w-20 max-w-full rounded-full bg-slate-200" />
          <div className="h-6 w-12 rounded-full bg-slate-200" />
        </div>
      </div>
    ))}
  </div>
);

export const PanelSkeleton = ({ className = "mt-6 h-72 w-full" }) => (
  <div
    className={`rounded-2xl border border-slate-200/80 bg-white shadow-sm ${className}`}
  />
);

// Table-style lists: orders, users, managers, transactions, coupons, products…
export const TablePanelSkeleton = ({ rows = 6, toolbar = true }) => (
  <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
    {toolbar && (
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="h-10 w-full rounded-xl bg-slate-100 sm:w-64" />
        <div className="flex flex-wrap gap-2">
          <div className="h-9 w-20 rounded-xl bg-slate-100" />
          <div className="h-9 w-20 rounded-xl bg-slate-100" />
          <div className="h-9 w-28 rounded-xl bg-slate-200" />
        </div>
      </div>
    )}

    <div className="hidden items-center gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:flex sm:px-6">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="h-3 flex-1 rounded-full bg-slate-200" />
      ))}
      <div className="h-3 w-16 shrink-0 rounded-full bg-slate-200" />
    </div>

    <div className="divide-y divide-slate-100">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div
          key={rowIndex}
          className="flex items-center gap-4 px-5 py-4 sm:px-6"
        >
          <div className="h-11 w-11 shrink-0 rounded-xl bg-slate-200" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-4 w-2/3 max-w-[220px] rounded-full bg-slate-200" />
            <div className="h-3 w-1/3 max-w-[140px] rounded-full bg-slate-100" />
          </div>
          <div className="hidden h-4 w-20 shrink-0 rounded-full bg-slate-100 md:block" />
          <div className="hidden h-6 w-20 shrink-0 rounded-full bg-slate-100 lg:block" />
          <div className="h-6 w-16 shrink-0 rounded-full bg-slate-200 sm:w-20" />
        </div>
      ))}
    </div>
  </div>
);

// Card grids: stores, products, wishlist…
export const CardGridSkeleton = ({
  count = 6,
  columns = "sm:grid-cols-2 xl:grid-cols-3",
  media = true,
  className = "mt-6",
}) => (
  <div className={`grid grid-cols-1 gap-4 ${columns} ${className}`}>
    {Array.from({ length: count }).map((_, index) => (
      <div
        key={index}
        className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
      >
        {media && <div className="h-36 w-full bg-slate-200" />}
        <div className="space-y-3 p-4 sm:p-5">
          <div className="h-4 w-3/4 max-w-full rounded-full bg-slate-200" />
          <div className="h-3 w-1/2 max-w-full rounded-full bg-slate-100" />
          <div className="h-3 w-2/3 max-w-full rounded-full bg-slate-100" />
          <div className="flex gap-2 pt-2">
            <div className="h-9 flex-1 rounded-lg bg-slate-100" />
            <div className="h-9 w-10 shrink-0 rounded-lg bg-slate-100" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

// Product / store / coupon forms
export const FormPanelSkeleton = ({ fields = 6, textarea = true }) => (
  <section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      {Array.from({ length: fields }).map((_, index) => (
        <div
          key={index}
          className={`space-y-2 ${index === 0 ? "sm:col-span-2" : ""}`}
        >
          <div className="h-3.5 w-24 max-w-full rounded-full bg-slate-200" />
          <div className="h-11 w-full rounded-xl bg-slate-100" />
        </div>
      ))}
      {textarea && (
        <div className="space-y-2 sm:col-span-2">
          <div className="h-3.5 w-28 rounded-full bg-slate-200" />
          <div className="h-28 w-full rounded-xl bg-slate-100" />
        </div>
      )}
    </div>
    <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
      <div className="h-11 w-full rounded-xl bg-slate-100 sm:w-28" />
      <div className="h-11 w-full rounded-xl bg-emerald-600/20 sm:w-36" />
    </div>
  </section>
);

// Profile settings
export const ProfilePanelSkeleton = () => (
  <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
    <div className="flex flex-col items-start gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:gap-5 sm:p-6">
      <div className="h-20 w-20 shrink-0 rounded-2xl bg-slate-200" />
      <div className="w-full space-y-2.5">
        <div className="h-5 w-44 max-w-full rounded-full bg-slate-200" />
        <div className="h-4 w-56 max-w-full rounded-full bg-slate-100" />
        <div className="h-3 w-36 max-w-full rounded-full bg-slate-100" />
      </div>
    </div>
    <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 sm:p-6">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="space-y-2">
          <div className="h-3.5 w-24 rounded-full bg-slate-200" />
          <div className="h-11 w-full rounded-xl bg-slate-100" />
        </div>
      ))}
    </div>
  </div>
);

// Cart page
export const CartSkeleton = () => (
  <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm xl:col-span-2">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className="space-y-2">
          <div className="h-5 w-28 rounded-full bg-slate-200" />
          <div className="h-3 w-40 max-w-full rounded-full bg-slate-100" />
        </div>
        <div className="h-8 w-24 rounded-xl bg-slate-100" />
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-5 sm:p-6"
          >
            <div className="h-24 w-24 shrink-0 rounded-xl bg-slate-200 sm:h-20 sm:w-20" />
            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="h-4 w-1/2 max-w-[200px] rounded-full bg-slate-200" />
              <div className="h-3 w-1/3 max-w-[140px] rounded-full bg-slate-100" />
              <div className="h-4 w-24 rounded-full bg-slate-100" />
            </div>
            <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
              <div className="h-10 w-28 rounded-xl bg-slate-100" />
              <div className="h-4 w-16 rounded-full bg-slate-200" />
            </div>
          </div>
        ))}
      </div>
    </section>

    <aside className="h-fit rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
      <div className="h-5 w-36 rounded-full bg-slate-200" />
      <div className="mt-5 space-y-3.5">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center justify-between gap-4">
            <div className="h-3.5 w-24 rounded-full bg-slate-100" />
            <div className="h-3.5 w-16 rounded-full bg-slate-200" />
          </div>
        ))}
      </div>
      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between">
          <div className="h-5 w-24 rounded-full bg-slate-200" />
          <div className="h-6 w-20 rounded-full bg-slate-200" />
        </div>
      </div>
      <div className="mt-5 h-12 w-full rounded-xl bg-emerald-600/20" />
      <div className="mt-3 h-11 w-full rounded-xl bg-slate-100" />
    </aside>
  </div>
);

// Checkout page
export const CheckoutSkeleton = () => (
  <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-5">
    <div className="space-y-6 xl:col-span-3">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 shrink-0 rounded-xl bg-slate-200" />
          <div className="space-y-2">
            <div className="h-5 w-48 max-w-full rounded-full bg-slate-200" />
            <div className="h-3 w-56 max-w-full rounded-full bg-slate-100" />
          </div>
        </div>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className={`space-y-2 ${index === 0 ? "" : "sm:col-span-2"}`}
            >
              <div className="h-3.5 w-24 rounded-full bg-slate-200" />
              <div
                className={`w-full rounded-xl bg-slate-100 ${
                  index === 0 ? "h-11" : "h-20"
                }`}
              />
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="h-5 w-44 rounded-full bg-slate-200" />
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="h-24 rounded-2xl bg-slate-100" />
          <div className="h-24 rounded-2xl bg-slate-100" />
        </div>
      </section>
    </div>

    <aside className="h-fit rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
      <div className="h-5 w-36 rounded-full bg-slate-200" />
      <div className="mt-5 space-y-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3">
            <div className="h-14 w-14 shrink-0 rounded-xl bg-slate-200" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-3.5 w-2/3 rounded-full bg-slate-200" />
              <div className="h-3 w-1/3 rounded-full bg-slate-100" />
            </div>
            <div className="h-4 w-12 shrink-0 rounded-full bg-slate-200" />
          </div>
        ))}
      </div>
      <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
        <div className="flex justify-between gap-4">
          <div className="h-3.5 w-20 rounded-full bg-slate-100" />
          <div className="h-3.5 w-16 rounded-full bg-slate-200" />
        </div>
        <div className="flex justify-between gap-4">
          <div className="h-3.5 w-24 rounded-full bg-slate-100" />
          <div className="h-3.5 w-16 rounded-full bg-slate-200" />
        </div>
        <div className="flex justify-between gap-4 pt-2">
          <div className="h-5 w-24 rounded-full bg-slate-200" />
          <div className="h-6 w-20 rounded-full bg-slate-200" />
        </div>
      </div>
      <div className="mt-5 h-12 w-full rounded-xl bg-emerald-600/20" />
    </aside>
  </div>
);

// Checkout result page
export const CheckoutResultSkeleton = () => (
  <div className="mx-auto mt-6 max-w-2xl rounded-3xl border border-slate-200/80 bg-white px-6 py-12 text-center shadow-sm sm:px-10">
    <div className="mx-auto h-20 w-20 rounded-full bg-slate-200" />
    <div className="mx-auto mt-5 h-8 w-64 max-w-full rounded-full bg-slate-200" />
    <div className="mx-auto mt-3 h-4 w-full max-w-md rounded-full bg-slate-100" />
    <div className="mx-auto mt-2 h-4 w-2/3 max-w-sm rounded-full bg-slate-100" />
    <div className="mx-auto mt-7 grid w-full max-w-md grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="h-11 rounded-xl bg-slate-100" />
      <div className="h-11 rounded-xl bg-slate-100" />
    </div>
  </div>
);

/* ---------------------- Composed dashboard page skeletons ---------------------- */

// Overview pages (admin / manager / customer dashboards)
export const DashboardOverviewSkeleton = ({ stats = 8 }) => (
  <div
    role="status"
    aria-label="Loading dashboard"
    className="w-full animate-pulse"
  >
    <DashboardHeaderSkeleton />
    <StatGridSkeleton count={stats} />
    <PanelSkeleton className="mt-6 h-72 w-full" />
    <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
      <PanelSkeleton className="h-56 w-full" />
      <PanelSkeleton className="h-56 w-full" />
    </div>
  </div>
);

// Table / list pages (orders, users, managers, transactions, coupons, my store…)
export const DashboardListSkeleton = ({ rows = 6, toolbar = true }) => (
  <div
    role="status"
    aria-label="Loading list"
    className="w-full animate-pulse"
  >
    <DashboardHeaderSkeleton />
    <TablePanelSkeleton rows={rows} toolbar={toolbar} />
  </div>
);

// Card grid pages (admin stores, products catalogue)
export const DashboardCardsSkeleton = ({ count = 6, headerAction = true }) => (
  <div
    role="status"
    aria-label="Loading cards"
    className="w-full animate-pulse"
  >
    <DashboardHeaderSkeleton withAction={headerAction} />
    <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="h-10 w-full rounded-xl bg-slate-100 sm:w-64" />
      <div className="h-10 w-full rounded-xl bg-slate-100 sm:w-40" />
    </div>
    <CardGridSkeleton count={count} className="mt-4" />
  </div>
);

// Add / edit forms
export const DashboardFormSkeleton = ({ fields = 6, textarea = true }) => (
  <div
    role="status"
    aria-label="Loading form"
    className="w-full animate-pulse"
  >
    <DashboardHeaderSkeleton withAction={false} />
    <FormPanelSkeleton fields={fields} textarea={textarea} />
  </div>
);

// Profile pages
export const DashboardProfileSkeleton = () => (
  <div
    role="status"
    aria-label="Loading profile"
    className="w-full animate-pulse"
  >
    <DashboardHeaderSkeleton withAction={false} />
    <ProfilePanelSkeleton />
  </div>
);

// Cart, wishlist and checkout pages rendered inside the dashboard content area
export const DashboardCartSkeleton = () => (
  <div role="status" aria-label="Loading cart" className="w-full animate-pulse">
    <DashboardHeaderSkeleton withAction={false} />
    <CartSkeleton />
  </div>
);

export const DashboardWishlistSkeleton = () => (
  <div
    role="status"
    aria-label="Loading wishlist"
    className="w-full animate-pulse"
  >
    <DashboardHeaderSkeleton withAction={false} />
    <CardGridSkeleton count={6} className="mt-6" />
  </div>
);

export const DashboardCheckoutSkeleton = () => (
  <div
    role="status"
    aria-label="Loading checkout"
    className="w-full animate-pulse"
  >
    <DashboardHeaderSkeleton withAction={false} />
    <CheckoutSkeleton />
  </div>
);

export const DashboardCheckoutResultSkeleton = () => (
  <div
    role="status"
    aria-label="Loading checkout result"
    className="w-full animate-pulse"
  >
    <DashboardHeaderSkeleton withAction={false} />
    <CheckoutResultSkeleton />
  </div>
);
