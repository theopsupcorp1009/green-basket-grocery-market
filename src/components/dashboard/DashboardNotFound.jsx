"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import NotFoundView, {
  primaryActionClass,
  secondaryActionClass,
} from "@/components/common/NotFoundView";
import BackButton from "@/components/common/BackButton";

const getRoleFromPath = (pathname) => {
  if (pathname.startsWith("/dashboard/admin")) return "admin";
  if (pathname.startsWith("/dashboard/manager")) return "manager";
  return "customer";
};

// Shown inside the dashboard layout (sidebar stays visible) whenever a
// dashboard page calls notFound() or a record loaded from the API is missing.
const DashboardNotFound = () => {
  const pathname = usePathname() || "";
  const role = getRoleFromPath(pathname);

  let badge = "404 · Not found";
  let title = "We couldn't find that page.";
  let description =
    "The page may have been moved or removed. Use the button below to head back to your dashboard.";
  let primary = { href: `/dashboard/${role}`, label: "Back to Dashboard" };
  let secondary = null;

  if (pathname.includes("/checkout/result")) {
    badge = "404 · Order not found";
    title = "We couldn't find that order.";
    description =
      "This order doesn't exist or doesn't belong to your account. Check My Orders to see your latest order status.";
    primary = { href: "/dashboard/customer/orders", label: "View My Orders" };
    secondary = { href: "/shop", label: "Continue Shopping" };
  } else if (pathname.includes("/products/")) {
    badge = "404 · Product not found";
    title = "This product no longer exists.";
    description =
      "It may have been deleted or moved to another store. Head back to the product list to pick another item.";
    primary = { href: "/dashboard/admin/products", label: "Back to Products" };
    secondary = { href: "/shop", label: "Browse Shop" };
  } else if (pathname.includes("/my-store/")) {
    badge = "404 · Product not found";
    title = "This product isn't in your store.";
    description =
      "It may have been deleted or belong to a different store. Head back to My Store to manage your catalogue.";
    primary = { href: "/dashboard/manager/my-store", label: "Back to My Store" };
    secondary = {
      href: "/dashboard/manager/add-product",
      label: "Add Product",
    };
  }

  return (
    <NotFoundView
      variant="panel"
      badge={badge}
      title={title}
      description={description}
    >
      <Link href={primary.href} className={primaryActionClass}>
        {primary.label}
      </Link>
      {secondary && (
        <Link href={secondary.href} className={secondaryActionClass}>
          {secondary.label}
        </Link>
      )}
      <BackButton className={secondaryActionClass}>Go Back</BackButton>
    </NotFoundView>
  );
};

export default DashboardNotFound;
