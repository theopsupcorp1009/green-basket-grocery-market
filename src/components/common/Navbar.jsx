"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { authClient } from "@/lib/auth-client";
import { clearJwtToken } from "@/lib/api";
import { globalToastOptions } from "@/lib/toast";
import { isImgBBImage } from "@/lib/upload";
import { useCart } from "@/context/CartContext";
import Image from "next/image";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Ask Assistant", href: "/assistant" },
  { label: "Dashboard", href: "/dashboard" },
];

const roleLabels = {
  admin: "ADMIN",
  manager: "STORE MANAGER",
  customer: "CUSTOMER",
};

const getRole = (user) => String(user?.role || "customer").toLowerCase();

const getProfileHref = (user) => {
  const role = getRole(user);
  if (role === "admin") return "/dashboard/admin/profile";
  if (role === "manager") return "/dashboard/manager/profile";
  return "/dashboard/customer/profile";
};

const getInitials = (name) => {
  if (!name) return "U";
  return name
    .trim()
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { cartCount } = useCart();
  const pathname = usePathname();
  const router = useRouter();

  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;
  const role = getRole(user);

  const isActive = (href) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  };

  const handleSignOut = async () => {
    setMenuOpen(false);
    setProfileOpen(false);

    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            clearJwtToken();
            toast.success("Signed out successfully.", globalToastOptions);
            router.push("/sign-in");
            router.refresh();
          },
          onError: () => {
            toast.error(
              "Could not sign you out. Please try again.",
              globalToastOptions
            );
          },
        },
      });
    } catch {
      toast.error(
        "Could not sign you out. Please try again.",
        globalToastOptions
      );
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white">
      <nav className="flex h-16 w-full items-center justify-between gap-2 px-4 md:h-20 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white md:h-10 md:w-10 md:rounded-2xl">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 9h14l-1.3 9.2a2 2 0 0 1-2 1.8H8.3a2 2 0 0 1-2-1.8L5 9Z" />
              <path d="M9 9l1.5-5M15 9l-1.5-5" />
              <path d="M9.5 13v3M14.5 13v3" />
            </svg>
          </span>
          <span className="text-lg font-extrabold tracking-tight text-slate-900 md:text-2xl">
            Green<span className="text-emerald-600">Basket</span>
          </span>
        </Link>

        {/* Desktop Links */}
        <ul className="hidden h-full items-center gap-5 md:flex lg:gap-8">
          {navLinks.map((link) => (
            <li key={link.href} className="flex h-full items-center">
              <Link
                href={link.href}
                className={`relative flex h-full items-center whitespace-nowrap text-sm font-medium transition-colors focus:outline-none lg:text-[15px] ${
                  isActive(link.href)
                    ? "text-emerald-600 after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:rounded-full after:bg-emerald-600 after:content-['']"
                    : "text-slate-700 hover:text-emerald-600 focus:text-emerald-600 focus:after:absolute focus:after:bottom-0 focus:after:left-0 focus:after:h-0.5 focus:after:w-full focus:after:rounded-full focus:after:bg-emerald-600 focus:after:content-['']"
                }`}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        {/* Right Actions */}
        <div className="flex min-w-0 items-center justify-end gap-1.5 sm:gap-3">
          {/* Cart */}
          <Link
            href="/dashboard/customer/cart"
            aria-label="Cart"
            className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-800 transition-colors hover:bg-slate-200 md:h-10 md:w-10"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="9" cy="20" r="1.5" fill="currentColor" />
              <circle cx="17" cy="20" r="1.5" fill="currentColor" />
              <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L20 8H6" />
            </svg>
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1 text-[11px] font-bold text-white ring-2 ring-white">
              {cartCount}
            </span>
          </Link>

          {isPending ? (
            <span className="h-9 w-24 animate-pulse rounded-full bg-slate-100" />
          ) : user ? (
            /* Logged-in Profile Dropdown */
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                aria-label="Profile menu"
                aria-expanded={profileOpen}
                className="flex min-w-0 items-center gap-2 rounded-full border border-slate-200 bg-white py-1.5 pl-1.5 pr-2.5 transition-colors hover:border-emerald-300"
              >
                {user.image ? (
                  <Image
                    src={user.image}
                    alt={user.name || "Profile"}
                    width={28}
                    height={28}
                    unoptimized={isImgBBImage(user.image)}
                    className="h-7 w-7 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-[11px] font-bold text-white">
                    {getInitials(user.name)}
                  </span>
                )}

                <span className="hidden max-w-[110px] truncate text-sm font-semibold text-slate-800 sm:inline-block lg:max-w-[140px]">
                  {user.name}
                </span>

                <span className="hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 lg:inline-block">
                  {roleLabels[role] || "CUSTOMER"}
                </span>

                <svg
                  className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                    profileOpen ? "rotate-180" : ""
                  }`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg">
                  <Link
                    href={getProfileHref(user)}
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <svg
                      className="h-4 w-4 text-slate-500"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21a8 8 0 0 1 16 0" />
                    </svg>
                    Profile Settings
                  </Link>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50"
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <path d="m16 17 5-5-5-5M21 12H9" />
                    </svg>
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                href="/sign-in"
                className="px-1 text-sm font-medium text-slate-800 transition-colors hover:text-emerald-600 md:px-2 md:text-[15px]"
              >
                Login
              </Link>

              <Link
                href="/sign-up"
                className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 sm:px-5 sm:py-2.5 md:text-[15px]"
              >
                Register
              </Link>
            </>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-800 transition-colors hover:bg-slate-200 md:hidden"
          >
            {menuOpen ? (
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            ) : (
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <ul className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className={`block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive(link.href)
                      ? "bg-emerald-50 text-emerald-600"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          {user && (
            <div className="mt-2 border-t border-slate-200 pt-2">
              <Link
                href={getProfileHref(user)}
                onClick={() => setMenuOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Profile Settings
              </Link>

              <button
                type="button"
                onClick={handleSignOut}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
