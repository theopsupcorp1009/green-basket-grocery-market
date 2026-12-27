"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// Remembers which of their stores a manager was last looking at in this tab.
// It is only a UI preference for staff, never shopper data.
const STORAGE_KEY = "gb-manager-store-id";
const REFRESH_INTERVAL_MS = 30000;

const ManagerStoreContext = createContext(null);

const readSavedStoreId = () => {
  if (typeof window === "undefined") return "";
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) || "";
  } catch {
    return "";
  }
};

const saveStoreId = (storeId) => {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, storeId);
  } catch {
    // Private browsing can block storage; the selection still works in memory.
  }
};

// Loads every store a manager can manage (GET /api/manager/stores) and keeps
// the currently selected store for the manager dashboard. The selected store
// is shared by Overview, My Store, Orders and Add Product, and the switcher
// simply changes it. Switching stores never changes what the manager has
// access to — the backend validates every requested storeId against the
// stores assigned to the signed-in manager.
export const ManagerStoreProvider = ({ enabled = true, children }) => {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user?.id;

  const [stores, setStores] = useState([]);
  const [selectedStoreId, setSelectedStoreId] = useState("");
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!enabled || sessionPending || !userId) return undefined;

    const controller = new AbortController();

    const loadStores = async () => {
      try {
        const response = await apiFetch(`${API_URL}/api/manager/stores`, {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load your stores");
        }

        const list = Array.isArray(data?.stores) ? data.stores : [];
        if (controller.signal.aborted) return;

        setStores(list);
        setSelectedStoreId((prev) => {
          if (prev && list.some((store) => store.storeId === prev)) {
            return prev;
          }

          const saved = readSavedStoreId();
          if (saved && list.some((store) => store.storeId === saved)) {
            return saved;
          }

          const primaryId = String(data?.primaryStoreId || "");
          if (primaryId && list.some((store) => store.storeId === primaryId)) {
            return primaryId;
          }

          return list[0]?.storeId || "";
        });
      } catch (err) {
        if (err?.name === "AbortError") return;
        // Keep whatever was loaded before; pages fall back to the primary store.
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadStores();

    return () => controller.abort();
  }, [enabled, sessionPending, userId, reloadKey]);

  // Pick up newly approved stores (for example after an admin accepts an add
  // store request) without a manual page reload.
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return undefined;

    const refresh = () => setReloadKey((key) => key + 1);
    const intervalId = window.setInterval(refresh, REFRESH_INTERVAL_MS);

    window.addEventListener("focus", refresh);
    window.addEventListener("gb:notifications-changed", refresh);
    window.addEventListener("gb:manager-stores-changed", refresh);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("gb:notifications-changed", refresh);
      window.removeEventListener("gb:manager-stores-changed", refresh);
    };
  }, [enabled]);

  const setSelectedStore = useCallback(
    (nextStoreId) => {
      const next = String(nextStoreId || "");
      if (!next || !stores.some((store) => store.storeId === next)) return;

      setSelectedStoreId(next);
      saveStoreId(next);
    },
    [stores]
  );

  const refreshStores = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  const noop = useCallback(() => {}, []);

  const value = useMemo(() => {
    // Outside manager pages (admins, customers) the context is inert, even if
    // some state is left over from an earlier render.
    const visibleStores = enabled ? stores : [];
    const visibleSelectedStoreId = enabled ? selectedStoreId : "";
    const selectedStore =
      visibleStores.find((store) => store.storeId === visibleSelectedStoreId) ||
      null;

    return {
      stores: visibleStores,
      selectedStoreId: visibleSelectedStoreId,
      selectedStore,
      setSelectedStore: enabled ? setSelectedStore : noop,
      loading: enabled ? loading : false,
      refreshStores,
    };
  }, [
    enabled,
    stores,
    selectedStoreId,
    setSelectedStore,
    loading,
    refreshStores,
    noop,
  ]);

  return (
    <ManagerStoreContext.Provider value={value}>
      {children}
    </ManagerStoreContext.Provider>
  );
};

// Returns the nearest manager store context, or null outside the provider.
export const useManagerStore = () => useContext(ManagerStoreContext);

export default ManagerStoreContext;
