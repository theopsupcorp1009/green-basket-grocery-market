// Shared role + redirect helpers used by the Next.js proxy and the sign-in page.

export const ROLE_HOMES = {
  admin: "/dashboard/admin",
  manager: "/dashboard/manager",
  customer: "/dashboard/customer",
};

export const normalizeRole = (role) => {
  const value = String(role || "").trim().toLowerCase();
  return ROLE_HOMES[value] ? value : "customer";
};

export const getRoleHome = (role) => ROLE_HOMES[normalizeRole(role)];

// Only internal paths are allowed as a post-login destination. Protocol-relative
// URLs, backslashes and auth pages (which would cause a redirect loop) are rejected.
export const sanitizeRedirectPath = (value) => {
  if (typeof value !== "string") return null;

  const path = value.trim();

  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) {
    return null;
  }

  if (/[\u0000-\u001f\u007f]/.test(path)) return null;

  const pathname = path.split(/[?#]/)[0].toLowerCase();

  if (
    pathname === "/sign-in" ||
    pathname === "/sign-up" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password"
  ) {
    return null;
  }

  return path;
};

// Dashboard pages that every signed-in role may open. The cart lives under the
// customer area for routing history, but admins and managers also use it.
const SHARED_DASHBOARD_PATHS = new Set(["/dashboard/customer/cart"]);

export const isSharedDashboardPath = (pathname) =>
  SHARED_DASHBOARD_PATHS.has(String(pathname || "").split(/[?#]/)[0]);

// Returns the role that owns a dashboard path, or null for non-dashboard paths
// and pages shared by every signed-in role.
export const getDashboardRole = (pathname) => {
  const path = String(pathname || "").split(/[?#]/)[0];

  if (isSharedDashboardPath(path)) return null;

  if (path === "/dashboard/admin" || path.startsWith("/dashboard/admin/")) {
    return "admin";
  }
  if (path === "/dashboard/manager" || path.startsWith("/dashboard/manager/")) {
    return "manager";
  }
  if (path === "/dashboard/customer" || path.startsWith("/dashboard/customer/")) {
    return "customer";
  }

  return null;
};

// Chooses where a signed-in user should land: the page they were redirected
// from when it is safe and allowed for their role, otherwise their role home.
export const resolvePostLoginDestination = (redirectParam, role) => {
  const roleName = normalizeRole(role);
  const home = getRoleHome(roleName);
  const safePath = sanitizeRedirectPath(redirectParam);

  if (!safePath) return home;

  const pathname = safePath.split(/[?#]/)[0];

  if (pathname === "/dashboard" || pathname === "/dashboard/") {
    return home;
  }

  const targetRole = getDashboardRole(pathname);

  if (targetRole && targetRole !== roleName) {
    return home;
  }

  return safePath;
};
