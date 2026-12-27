"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { getDashboardRole } from "@/lib/redirect";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import NotificationBell from "@/components/dashboard/NotificationBell";
import StoreSwitcher from "@/components/dashboard/StoreSwitcher";
import { ManagerStoreProvider } from "@/context/ManagerStoreContext";

const getRole = (user) => String(user?.role || "customer").toLowerCase();

const getRoleHome = (role) => {
  if (role === "admin") return "/dashboard/admin";
  if (role === "manager") return "/dashboard/manager";
  return "/dashboard/customer";
};

const LoadingScreen = ({ message }) => (
  <div className="flex min-h-[60vh] w-full flex-col items-center justify-center bg-slate-50 px-4 text-center">
    <span className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
    <p className="mt-4 text-sm font-medium text-slate-600">{message}</p>
  </div>
);

const DashboardLayoutSkeleton = () => (
  <div className="min-h-screen w-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <div className="h-96 w-full animate-pulse rounded-2xl bg-slate-200 lg:w-72 xl:w-80" />

      <div className="min-w-0 flex-1 space-y-4">
        <div className="h-8 w-56 animate-pulse rounded-full bg-slate-200" />
        <div className="h-4 w-40 animate-pulse rounded-full bg-slate-200" />

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-24 animate-pulse rounded-2xl bg-slate-200"
            />
          ))}
        </div>

        <div className="h-64 w-full animate-pulse rounded-2xl bg-slate-200" />
      </div>
    </div>
  </div>
);

export default function DashboardLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const user = session?.user;
  const role = getRole(user);
  const pathRole = getDashboardRole(pathname);
  const roleHome = getRoleHome(role);

  useEffect(() => {
    if (isPending) return;

    // Guests must sign in first, then come back to the dashboard
    if (!user) {
      router.replace(`/sign-in?redirect=${encodeURIComponent(pathname)}`);
      return;
    }

    // Keep each role inside its own dashboard area
    if (pathRole && pathRole !== role) {
      router.replace(roleHome);
    }
  }, [isPending, user, pathname, pathRole, role, roleHome, router]);

  if (isPending) {
    return <DashboardLayoutSkeleton />;
  }

  if (!user) {
    return <LoadingScreen message="Redirecting to login..." />;
  }

  if (pathRole && pathRole !== role) {
    return <LoadingScreen message="Redirecting to your dashboard..." />;
  }

  // Admins and store managers get the DB-backed notification bell (new store
  // requests for admins, review outcomes for managers). Customers don't.
  const showNotifications = role === "admin" || role === "manager";
  const isManager = role === "manager";
  const userId = user.id || user.email || "";

  return (
    <div className="min-h-screen w-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <DashboardSidebar user={user} role={role} />
        <ManagerStoreProvider key={userId} enabled={isManager}>
          <div className="min-w-0 flex-1">
            {showNotifications && (
              <div className="mb-5 flex flex-wrap items-center justify-end gap-3">
                {isManager && <StoreSwitcher />}
                <div className="hidden text-right sm:block">
                  <p className="max-w-[14rem] truncate text-sm font-bold text-slate-900">
                    {user.name || "GreenBasket User"}
                  </p>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {role === "admin" ? "Administrator" : "Store Manager"}
                  </p>
                </div>
                <NotificationBell role={role} />
              </div>
            )}
            {children}
          </div>
        </ManagerStoreProvider>
      </div>
    </div>
  );
}
