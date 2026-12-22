"use client";

import { usePathname } from "next/navigation";
import {
  AuthFormSkeleton,
  BrandLoadingScreen,
  DashboardCartSkeleton,
  DashboardCardsSkeleton,
  DashboardCheckoutResultSkeleton,
  DashboardCheckoutSkeleton,
  DashboardFormSkeleton,
  DashboardListSkeleton,
  DashboardOverviewSkeleton,
  DashboardProfileSkeleton,
  DashboardWishlistSkeleton,
  ProductDetailsSkeleton,
  ShopSkeleton,
} from "@/components/common/Skeletons";

// Picks the skeleton that matches the page being loaded. Used by the
// loading.jsx boundaries (root, shop, dashboard and each role area) so the
// fallback shown during navigation always matches the destination page.

const normalizePath = (pathname) => {
  const clean = String(pathname || "/").split("?")[0].split("#")[0];
  if (clean.length > 1 && clean.endsWith("/")) return clean.replace(/\/+$/, "");
  return clean || "/";
};

export const getDashboardSkeleton = (pathname) => {
  const path = normalizePath(pathname);

  // Admin area
  if (path === "/dashboard/admin") return <DashboardOverviewSkeleton />;
  if (path === "/dashboard/admin/orders") return <DashboardListSkeleton rows={6} />;
  if (path === "/dashboard/admin/users") return <DashboardListSkeleton rows={6} />;
  if (path === "/dashboard/admin/managers") return <DashboardListSkeleton rows={5} />;
  if (path === "/dashboard/admin/stores")
    return <DashboardCardsSkeleton count={6} />;
  if (path === "/dashboard/admin/products")
    return <DashboardCardsSkeleton count={8} />;
  if (path === "/dashboard/admin/products/add")
    return <DashboardFormSkeleton fields={6} />;
  if (/^\/dashboard\/admin\/products\/[^/]+\/edit$/.test(path))
    return <DashboardFormSkeleton fields={6} />;
  if (path === "/dashboard/admin/coupons")
    return <DashboardListSkeleton rows={5} />;
  if (path === "/dashboard/admin/transactions")
    return <DashboardListSkeleton rows={6} />;
  if (path === "/dashboard/admin/profile") return <DashboardProfileSkeleton />;

  // Manager area
  if (path === "/dashboard/manager") return <DashboardOverviewSkeleton />;
  if (path === "/dashboard/manager/my-store")
    return <DashboardListSkeleton rows={6} />;
  if (/^\/dashboard\/manager\/my-store\/[^/]+\/edit$/.test(path))
    return <DashboardFormSkeleton fields={6} />;
  if (path === "/dashboard/manager/add-product")
    return <DashboardFormSkeleton fields={6} />;
  if (path === "/dashboard/manager/orders")
    return <DashboardListSkeleton rows={6} />;
  if (path === "/dashboard/manager/profile")
    return <DashboardProfileSkeleton />;

  // Customer area
  if (path === "/dashboard/customer")
    return <DashboardOverviewSkeleton stats={4} />;
  if (path === "/dashboard/customer/orders")
    return <DashboardListSkeleton rows={6} />;
  if (path === "/dashboard/customer/cart") return <DashboardCartSkeleton />;
  if (path === "/dashboard/customer/checkout")
    return <DashboardCheckoutSkeleton />;
  if (path === "/dashboard/customer/checkout/result")
    return <DashboardCheckoutResultSkeleton />;
  if (path === "/dashboard/customer/wishlist")
    return <DashboardWishlistSkeleton />;
  if (path === "/dashboard/customer/profile")
    return <DashboardProfileSkeleton />;

  return null;
};

const RouteSkeleton = () => {
  const pathname = normalizePath(usePathname());

  // Storefront
  if (pathname === "/shop") return <ShopSkeleton />;
  if (pathname.startsWith("/shop/")) return <ProductDetailsSkeleton />;

  // Auth
  if (pathname === "/sign-in") return <AuthFormSkeleton fields={2} />;
  if (pathname === "/sign-up") return <AuthFormSkeleton fields={4} showRole />;
  if (pathname === "/forgot-password")
    return <AuthFormSkeleton fields={1} showSocial={false} />;
  if (pathname === "/reset-password")
    return <AuthFormSkeleton fields={2} showSocial={false} />;

  // Dashboard areas
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    const dashboardSkeleton = getDashboardSkeleton(pathname);
    if (dashboardSkeleton) return dashboardSkeleton;
    // Unknown dashboard URL (will render the dashboard 404): light placeholder
    return <DashboardOverviewSkeleton />;
  }

  // Home page and any other route: branded initial loading screen
  return <BrandLoadingScreen />;
};

export default RouteSkeleton;
