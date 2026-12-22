import DashboardNotFound from "@/components/dashboard/DashboardNotFound";

// Dashboard-scoped 404: renders inside the dashboard layout so the sidebar stays visible.
export default function NotFound() {
  return <DashboardNotFound />;
}
