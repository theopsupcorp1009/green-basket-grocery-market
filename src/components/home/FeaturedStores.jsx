const stores = [
  {
    name: "Valley Organics",
    category: "Organic Produce & Herbs",
    rating: "4.9",
    delivery: "25–35 min delivery",
    iconClass: "bg-emerald-100 text-emerald-700",
    icon: (
      <svg
        className="h-6 w-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 10v10h16V10M3 10l2-6h14l2 6" />
        <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
        <path d="M9 20v-5h6v5" />
      </svg>
    ),
  },
  {
    name: "GreenFresh Market",
    category: "Dairy, Bakery & Pantry",
    rating: "4.8",
    delivery: "20–30 min delivery",
    iconClass: "bg-sky-100 text-sky-700",
    icon: (
      <svg
        className="h-6 w-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 9h16v11H4z" />
        <path d="M3 9 5 4h14l2 5" />
        <path d="M9 20v-5h6v5" />
      </svg>
    ),
  },
  {
    name: "FarmGate Direct",
    category: "Eggs, Honey & Pantry",
    rating: "4.9",
    delivery: "30–45 min delivery",
    iconClass: "bg-amber-100 text-amber-700",
    icon: (
      <svg
        className="h-6 w-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 21v-7" />
        <path d="M12 14c0-4 3-7 7-7 0 4-3 7-7 7Z" />
        <path d="M12 14c0-3-2.5-6-6-6 0 3 2.5 6 6 6Z" />
      </svg>
    ),
  },
];

const FeaturedStores = () => {
  return (
    <section className="w-full px-4 pb-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Featured Local Stores
        </h2>
        <p className="text-xs font-medium text-slate-500 sm:text-sm">
          Verified Marketplace Partners
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stores.map((store) => (
          <article
            key={store.name}
            className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
          >
            <span
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${store.iconClass}`}
            >
              {store.icon}
            </span>

            <div>
              <h3 className="text-base font-bold text-slate-900">
                {store.name}
              </h3>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 sm:text-sm">
                {store.category}
                <span className="text-slate-400">•</span>
                <span>{store.rating}</span>
                <svg
                  className="h-3 w-3 text-amber-500"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21.1 7 14.2l-5-4.9 6.9-1L12 2Z" />
                </svg>
              </p>
              <span className="mt-2 inline-block rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                {store.delivery}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

export default FeaturedStores;
