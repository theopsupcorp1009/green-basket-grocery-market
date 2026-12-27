"use client";

import { useManagerStore } from "@/context/ManagerStoreContext";
import {
  ChevronDownIcon,
  StoreIcon,
} from "@/components/dashboard/icons";

// Shown in the manager dashboard header when the manager has more than one
// store. Changing it switches every manager page (overview, products, orders,
// add product, store requests) to the chosen store.
const StoreSwitcher = () => {
  const { stores, selectedStoreId, setSelectedStore, loading } =
    useManagerStore();

  if (loading || stores.length < 2) return null;

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="hidden items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 xl:inline-flex">
        <StoreIcon className="h-4 w-4 text-emerald-600" />
        Managing store
      </span>
      <div className="relative min-w-0">
        <select
          value={selectedStoreId}
          onChange={(event) => setSelectedStore(event.target.value)}
          aria-label="Switch store"
          title="Switch the store you are managing"
          className="w-full max-w-[15rem] cursor-pointer appearance-none truncate rounded-xl border border-emerald-200 bg-white py-2 pl-3.5 pr-9 text-sm font-bold text-slate-900 shadow-sm transition-colors hover:border-emerald-300 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        >
          {stores.map((store) => (
            <option key={store.storeId} value={store.storeId}>
              {store.storeName}
              {store.active === false ? " (inactive)" : ""}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" />
      </div>
      <span className="hidden shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 sm:inline-flex">
        {stores.length} stores
      </span>
    </div>
  );
};

export default StoreSwitcher;
