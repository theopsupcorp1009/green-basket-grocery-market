// Browser storage helpers for shopper-owned data (cart, wishlist). Data is kept
// under a separate key per signed-in user so one account never sees another
// account's saved items on a shared browser. Guests use their own key.

const STORAGE_PREFIX = "greenbasket";

export const getScopedStorageKey = (namespace, userId) =>
  userId
    ? `${STORAGE_PREFIX}-${namespace}:user:${userId}`
    : `${STORAGE_PREFIX}-${namespace}:guest`;

export const readStoredArray = (key, legacyKey) => {
  try {
    let raw = localStorage.getItem(key);

    // Move data saved by older versions (single shared key) into the guest
    // bucket once. It can then be merged into the account that signs in next.
    if (raw == null && legacyKey) {
      const legacyRaw = localStorage.getItem(legacyKey);
      if (legacyRaw != null) {
        localStorage.setItem(key, legacyRaw);
        localStorage.removeItem(legacyKey);
        raw = legacyRaw;
      }
    }

    if (!raw) return [];

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const writeStoredArray = (key, items) => {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Storage may be unavailable (private mode / quota); keep in-memory state
  }
};
