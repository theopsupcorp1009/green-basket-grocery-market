"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { isImgBBImage } from "@/lib/upload";

const roleLabels = {
  admin: "ADMIN",
  manager: "STORE MANAGER",
  customer: "CUSTOMER",
};

const getInitials = (name) => {
  if (!name) return "U";

  return name
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

const iconProps = {
  className: "h-5 w-5",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: "2",
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

const icons = {
  chart: (
    <svg {...iconProps}>
      <path d="M3 3v18h18" />
      <path d="m7 15 4-4 3 3 5-6" />
    </svg>
  ),
  pie: (
    <svg {...iconProps}>
      <path d="M21.2 15.9A10 10 0 1 1 8.1 2.8" />
      <path d="M22 12A10 10 0 0 0 12 2v10z" />
    </svg>
  ),
  cart: (
    <svg {...iconProps}>
      <circle cx="9" cy="20" r="1.5" fill="currentColor" />
      <circle cx="17" cy="20" r="1.5" fill="currentColor" />
      <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L20 8H6" />
    </svg>
  ),
  heart: (
    <svg {...iconProps}>
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z" />
    </svg>
  ),
  card: (
    <svg {...iconProps}>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20" />
    </svg>
  ),
  bag: (
    <svg {...iconProps}>
      <path d="M5 8h14l-1 12H6L5 8Z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </svg>
  ),
  user: (
    <svg {...iconProps}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  ),
  store: (
    <svg {...iconProps}>
      <path d="M4 10v10h16V10M3 10l2-6h14l2 6" />
      <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
      <path d="M9 20v-5h6v5" />
    </svg>
  ),
  plus: (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  ),
  users: (
    <svg {...iconProps}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  ticket: (
    <svg {...iconProps}>
      <path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6Z" />
      <path d="M13 5v2M13 11v2M13 17v2" />
    </svg>
  ),
  package: (
    <svg {...iconProps}>
      <path d="M12 2 3 7v10l9 5 9-5V7l-9-5Z" />
      <path d="m3 7 9 5 9-5M12 12v10" />
    </svg>
  ),
  badge: (
    <svg {...iconProps}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="m16 11 2 2 4-4" />
    </svg>
  ),
  tag: (
    <svg {...iconProps}>
      <path d="M20.6 13.4 11 3H3v8l9.6 9.6a2 2 0 0 0 2.8 0l5.2-5.2a2 2 0 0 0 0-2.8Z" />
      <circle cx="7.5" cy="7.5" r="1.5" />
    </svg>
  ),
  requests: (
    <svg {...iconProps}>
      <path d="M22 12h-6l-2 3h-4l-2-3H2" />
      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z" />
    </svg>
  ),
};

const getNavItems = (role, cartCount, wishlistCount) => {
  if (role === "admin") {
    return [
      { label: "Admin Overview", href: "/dashboard/admin", icon: "chart" },
      {
        label: "Manage Requests",
        href: "/dashboard/admin/requests",
        icon: "requests",
      },
      { label: "Manage Users", href: "/dashboard/admin/users", icon: "users" },
      {
        label: "Manage Managers",
        href: "/dashboard/admin/managers",
        icon: "badge",
      },
      { label: "Manage Stores", href: "/dashboard/admin/stores", icon: "store" },
      {
        label: "Manage Products",
        href: "/dashboard/admin/products",
        icon: "package",
      },
      {
        label: "Manage Categories",
        href: "/dashboard/admin/categories",
        icon: "tag",
      },
      {
        label: "Manage Orders",
        href: "/dashboard/admin/orders",
        icon: "bag",
      },
      {
        label: "Manage Coupons",
        href: "/dashboard/admin/coupons",
        icon: "ticket",
      },
      {
        label: "Transactions",
        href: "/dashboard/admin/transactions",
        icon: "card",
      },
      { label: "Admin Profile", href: "/dashboard/admin/profile", icon: "user" },
    ];
  }

  if (role === "manager") {
    return [
      { label: "Overview", href: "/dashboard/manager", icon: "chart" },
      { label: "My Store", href: "/dashboard/manager/my-store", icon: "store" },
      {
        label: "Add Product",
        href: "/dashboard/manager/add-product",
        icon: "plus",
      },
      {
        label: "Categories",
        href: "/dashboard/manager/categories",
        icon: "tag",
      },
      {
        label: "Manage Orders",
        href: "/dashboard/manager/orders",
        icon: "bag",
      },
      { label: "Profile", href: "/dashboard/manager/profile", icon: "user" },
    ];
  }

  return [
    { label: "Overview", href: "/dashboard/customer", icon: "pie" },
    {
      label: `My Cart (${cartCount})`,
      href: "/dashboard/customer/cart",
      icon: "cart",
    },
    {
      label: `Wishlist (${wishlistCount})`,
      href: "/dashboard/customer/wishlist",
      icon: "heart",
    },
    {
      label: "Checkout",
      href: "/dashboard/customer/checkout",
      icon: "card",
    },
    { label: "My Orders", href: "/dashboard/customer/orders", icon: "bag" },
    { label: "Profile", href: "/dashboard/customer/profile", icon: "user" },
  ];
};

const DashboardSidebar = ({ user, role }) => {
  const pathname = usePathname();
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();

  const navItems = getNavItems(role, cartCount, wishlistCount);
  const roleHome = `/dashboard/${role}`;

  const isActive = (href) => {
    if (href === roleHome) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside className="w-full shrink-0 lg:sticky lg:top-24 lg:w-72 xl:w-80">
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {/* Profile Header */}
        <div className="flex items-center gap-3 bg-slate-900 p-5">
          <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-emerald-600 text-base font-bold text-white">
            {user?.image ? (
              <Image
                src={user.image}
                alt={user.name || "Profile"}
                fill
                sizes="48px"
                unoptimized={isImgBBImage(user.image)}
                className="object-cover"
              />
            ) : (
              getInitials(user?.name)
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-white">
              {user?.name || "GreenBasket User"}
            </p>
            <span className="mt-1 inline-block rounded-md bg-emerald-800/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-100">
              {roleLabels[role] || "CUSTOMER"}
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav aria-label="Dashboard navigation" className="p-3">
          <ul className="space-y-1">
            {navItems.map((item) => {
              const active = isActive(item.href);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                      active
                        ? "bg-emerald-50 font-semibold text-emerald-700"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <span
                      className={
                        active ? "text-emerald-600" : "text-slate-500"
                      }
                    >
                      {icons[item.icon]}
                    </span>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </aside>
  );
};

export default DashboardSidebar;
