// Shared presentation helpers for store change requests (manager → admin).

export const STORE_REQUEST_STATUS_META = {
  pending: {
    label: "Pending",
    className: "bg-amber-100 text-amber-700",
    dot: "bg-amber-500",
  },
  reviewing: {
    label: "Reviewing",
    className: "bg-indigo-100 text-indigo-700",
    dot: "bg-indigo-500",
  },
  accepted: {
    label: "Accepted",
    className: "bg-emerald-100 text-emerald-700",
    dot: "bg-emerald-500",
  },
  rejected: {
    label: "Rejected",
    className: "bg-rose-100 text-rose-700",
    dot: "bg-rose-500",
  },
};

export const STORE_REQUEST_TYPE_META = {
  add: {
    label: "Add Store",
    shortLabel: "Add",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  update: {
    label: "Update Store",
    shortLabel: "Update",
    className: "bg-sky-50 text-sky-700 ring-sky-200",
  },
  delete: {
    label: "Delete Store",
    shortLabel: "Delete",
    className: "bg-rose-50 text-rose-700 ring-rose-200",
  },
};

export const OPEN_STORE_REQUEST_STATUSES = ["pending", "reviewing"];

export const isOpenStoreRequest = (status) =>
  OPEN_STORE_REQUEST_STATUSES.includes(String(status || ""));

const STATUS_RANK = { pending: 0, reviewing: 1, accepted: 2, rejected: 2 };

// Open requests (pending, then reviewing) come first, newest first inside a group.
export const sortStoreRequests = (list = []) =>
  [...list].sort((a, b) => {
    const rankDiff =
      (STATUS_RANK[a.status] ?? 3) - (STATUS_RANK[b.status] ?? 3);

    if (rankDiff !== 0) return rankDiff;

    return (
      new Date(b.createdAt || 0).getTime() -
      new Date(a.createdAt || 0).getTime()
    );
  });

export const summarizeStoreRequests = (list = []) => {
  const summary = {
    total: list.length,
    pending: 0,
    reviewing: 0,
    open: 0,
    accepted: 0,
    rejected: 0,
  };

  for (const request of list) {
    if (summary[request.status] !== undefined) summary[request.status] += 1;
  }

  summary.open = summary.pending + summary.reviewing;
  return summary;
};

export const STORE_NAME_MAX_LENGTH = 60;
export const STORE_DESCRIPTION_MAX_LENGTH = 200;
export const STORE_REQUEST_REASON_MAX_LENGTH = 200;

// Mirrors the backend store validation so mistakes are caught before sending.
export const validateStoreFields = (values = {}) => {
  const errors = { storeName: "", description: "" };
  const storeName = String(values.storeName ?? "")
    .trim()
    .replace(/\s+/g, " ");

  if (storeName.length < 2 || storeName.length > STORE_NAME_MAX_LENGTH) {
    errors.storeName = `Store name must be between 2 and ${STORE_NAME_MAX_LENGTH} characters.`;
  }

  if (
    String(values.description ?? "").trim().length > STORE_DESCRIPTION_MAX_LENGTH
  ) {
    errors.description = `Description cannot be longer than ${STORE_DESCRIPTION_MAX_LENGTH} characters.`;
  }

  return errors;
};

// Human readable summary of what a request asks for.
export const describeStoreRequest = (request) => {
  if (!request) return { headline: "", storeLabel: "", details: [] };

  const current = request.currentStore || null;
  const proposed = request.proposed || null;

  if (request.type === "add") {
    const storeName = proposed?.storeName || request.storeName || "Untitled";

    return {
      headline: `New store "${storeName}"`,
      storeLabel: storeName,
      details: [
        proposed?.description
          ? `Description: ${proposed.description}`
          : "No description provided",
        "The requesting manager will be able to manage this store in addition to their existing stores.",
      ],
    };
  }

  if (request.type === "update") {
    const oldName = current?.storeName || request.storeName || "";
    const newName = proposed?.storeName || oldName;
    const oldDescription = current?.description || "";
    const newDescription = proposed?.description ?? oldDescription;
    const details = [];

    if (newName !== oldName) {
      details.push(`Name: "${oldName}" → "${newName}"`);
    }

    if (newDescription !== oldDescription) {
      details.push(
        `Description: ${oldDescription ? `"${oldDescription}"` : "(empty)"} → ${
          newDescription ? `"${newDescription}"` : "(empty)"
        }`
      );
    }

    return {
      headline:
        newName !== oldName
          ? `Rename "${oldName}" to "${newName}"`
          : `Update "${oldName}"`,
      storeLabel: oldName,
      details: details.length > 0 ? details : ["No changes recorded"],
    };
  }

  const storeName = request.storeName || current?.storeName || "store";

  return {
    headline: `Delete "${storeName}"`,
    storeLabel: storeName,
    details: [
      current?.description
        ? `Description: ${current.description}`
        : "No description on file",
      "Deleting removes the store; managers keep any other stores they manage and fall back to the default store only if it was their only store.",
    ],
  };
};
