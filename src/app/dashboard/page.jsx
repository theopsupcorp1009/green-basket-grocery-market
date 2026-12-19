"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (isPending) return;

    if (!session?.user) {
      router.replace("/sign-in?redirect=%2Fdashboard");
      return;
    }

    const role = String(session.user.role || "customer").toLowerCase();

    if (role === "admin") {
      router.replace("/dashboard/admin");
    } else if (role === "manager") {
      router.replace("/dashboard/manager");
    } else {
      router.replace("/dashboard/customer");
    }
  }, [isPending, session, router]);

  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center text-center">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
      <p className="mt-4 text-sm font-medium text-slate-600">
        Redirecting to your dashboard...
      </p>
    </div>
  );
}
