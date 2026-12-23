"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { authClient } from "@/lib/auth-client";
import { clearJwtToken } from "@/lib/api";
import { globalToastOptions } from "@/lib/toast";
import { isImgBBImage } from "@/lib/upload";
import { useCart } from "@/context/CartContext";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";

const desktopNavLinks = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Ask Assistant", href: "/assistant" },
  { label: "Dashboard", href: "/dashboard" },
];

// Guest menu keeps the Explore links followed by Login and Register in the
// same row style and alignment.
const mobileGuestLinks = [
  { label: "Home", href: "/", icon: "home" },
  { label: "Shop", href: "/shop", icon: "shop" },
  { label: "Ask Assistant", href: "/assistant", icon: "assistant" },
  { label: "Login", href: "/sign-in", icon: "login" },
  { label: "Register", href: "/sign-up", icon: "register" },
];

const roleLabels = {
  admin: "ADMIN",
  manager: "STORE MANAGER",
  customer: "CUSTOMER",
};

const iconPaths = {
  home: (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M9.5 21v-6h5v6" />
    </>
  ),
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  shop: (
    <>
      <path d="M4 10v10h16V10M3 10l2-6h14l2 6" />
      <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
      <path d="M9 20v-5h6v5" />
    </>
  ),
  assistant: (
    <>
      <path d="M12 7V4" />
      <circle cx="12" cy="3" r="1" fill="currentColor" stroke="none" />
      <rect x="4" y="7" width="16" height="12" rx="4" />
      <path d="M2.5 12v2M21.5 12v2" />
      <circle cx="9" cy="13" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="13" r="1" fill="currentColor" stroke="none" />
      <path d="M9.5 16.2c.8.6 1.6.9 2.5.9s1.7-.3 2.5-.9" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  login: (
    <>
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <path d="m10 17 5-5-5-5M15 12H3" />
    </>
  ),
  register: (
    <>
      <circle cx="9" cy="8" r="4" />
      <path d="M2 21a7 7 0 0 1 14 0" />
      <path d="M19 8v6M16 11h6" />
    </>
  ),
  logout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5M21 12H9" />
    </>
  ),
};

const NavIcon = ({ name, className = "h-[18px] w-[18px]" }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {iconPaths[name]}
  </svg>
);

const getRole = (user) => String(user?.role || "customer").toLowerCase();

const getProfileHref = (user) => {
  const role = getRole(user);
  if (role === "admin") return "/dashboard/admin/profile";
  if (role === "manager") return "/dashboard/manager/profile";
  return "/dashboard/customer/profile";
};

const getInitials = (name) => {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!parts.length) return "U";

  return parts
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
};

const ProfileAvatar = ({ user, size = 48, className = "" }) =>
  user?.image ? (
    <Image
      src={user.image}
      alt={user.name || "Profile"}
      width={size}
      height={size}
      unoptimized={isImgBBImage(user.image)}
      className={`shrink-0 rounded-full object-cover ${className}`}
    />
  ) : (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-emerald-700 font-bold text-white ${className}`}
    >
      {getInitials(user?.name)}
    </span>
  );

const ProfileSummary = ({ user, role }) => (
  <div className="flex items-center gap-3 border-b border-slate-100 p-3.5">
    <ProfileAvatar
      user={user}
      size={48}
      className="h-12 w-12 text-sm ring-2 ring-emerald-100"
    />
    <div className="min-w-0 flex-1">
      <p className="break-words text-sm font-bold leading-snug text-slate-900">
        {user.name || "GreenBasket User"}
      </p>
      {user.email ? (
        <p className="mt-0.5 break-all text-xs leading-snug text-slate-500">
          {user.email}
        </p>
      ) : null}
      <span className="mt-1.5 inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-200">
        {roleLabels[role] || "CUSTOMER"}
      </span>
    </div>
  </div>
);

const ProfilePopover = ({ user, role, showLogout = false, onClose, onSignOut }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10">
    <ProfileSummary user={user} role={role} />

    <Link
      href={getProfileHref(user)}
      onClick={onClose}
      className="mt-2 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
    >
      <NavIcon name="profile" className="h-4 w-4 text-slate-500" />
      Profile Settings
    </Link>

    {showLogout && (
      <button
        type="button"
        onClick={onSignOut}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50"
      >
        <NavIcon name="logout" className="h-4 w-4" />
        Logout
      </button>
    )}
  </div>
);

const getMobileItemClass = (active) =>
  `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
    active
      ? "bg-emerald-50 text-emerald-700"
      : "text-slate-700 hover:bg-slate-50 hover:text-emerald-700"
  }`;

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const { cartCount } = useCart();
  const pathname = usePathname();
  const router = useRouter();

  const menuButtonRef = useRef(null);
  const menuPanelRef = useRef(null);
  const desktopProfileRef = useRef(null);
  const mobileProfileRef = useRef(null);

  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;
  const role = getRole(user);
  const isSignedIn = !isPending && Boolean(user);
  const profileHref = user ? getProfileHref(user) : "/sign-in";

  const isActive = (href) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  };

  const closeOverlays = () => {
    setMenuOpen(false);
    setProfileOpen(false);
  };

  const closeMenu = () => setMenuOpen(false);

  const toggleProfile = () => {
    setMenuOpen(false);
    setProfileOpen((open) => !open);
  };

  const toggleMenu = () => {
    setProfileOpen(false);
    setMenuOpen((open) => !open);
  };

  // Open the confirmation dialog instead of signing out immediately.
  const requestSignOut = () => {
    if (signingOut) return;
    closeOverlays();
    setSignOutError("");
    setSignOutOpen(true);
  };

  const closeSignOutDialog = () => {
    if (signingOut) return;
    setSignOutOpen(false);
    setSignOutError("");
  };

  const handleSignOut = async () => {
    if (signingOut) return;

    setSigningOut(true);
    setSignOutError("");

    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            clearJwtToken();
            setSignOutOpen(false);
            toast.success("Signed out successfully.", globalToastOptions);
            router.push("/sign-in");
            router.refresh();
          },
          onError: () => {
            const message = "Could not sign you out. Please try again.";
            setSignOutError(message);
            toast.error(message, globalToastOptions);
          },
        },
      });
    } catch {
      const message = "Could not sign you out. Please try again.";
      setSignOutError(message);
      toast.error(message, globalToastOptions);
    } finally {
      setSigningOut(false);
    }
  };

  // Clicking anywhere outside the open profile popover or side menu closes it.
  // The menu button is treated as part of the menu so its own click can toggle.
  useEffect(() => {
    if (!menuOpen && !profileOpen) return undefined;

    const handlePointerDown = (event) => {
      const target = event.target;
      if (!(target instanceof Node)) return;

      if (profileOpen) {
        const insideProfile =
          desktopProfileRef.current?.contains(target) ||
          mobileProfileRef.current?.contains(target);

        if (!insideProfile) {
          setProfileOpen(false);
        }
      }

      if (menuOpen) {
        const insideMenu =
          menuPanelRef.current?.contains(target) ||
          menuButtonRef.current?.contains(target);

        if (!insideMenu) {
          setMenuOpen(false);
        }
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [menuOpen, profileOpen]);

  // Escape closes whichever overlay is open.
  useEffect(() => {
    if (!menuOpen && !profileOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;

      if (menuOpen) {
        menuButtonRef.current?.focus();
      }

      setMenuOpen(false);
      setProfileOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen, profileOpen]);

  // Prevent the page behind the mobile side menu from scrolling. The signed-in
  // menu is an inline dropdown, so only the guest side drawer needs the lock.
  useEffect(() => {
    if (!menuOpen || isSignedIn) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen, isSignedIn]);

  // Close mobile overlays if the viewport is resized to the desktop layout.
  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 768px)");

    const handleDesktopChange = (event) => {
      if (!event.matches) return;
      setMenuOpen(false);
      setProfileOpen(false);
    };

    desktopQuery.addEventListener("change", handleDesktopChange);
    return () =>
      desktopQuery.removeEventListener("change", handleDesktopChange);
  }, []);

  return (
    <header className="sticky top-0 z-[60] w-full border-b border-slate-200 bg-white">
      <nav className="flex h-16 w-full items-center justify-between gap-2 px-4 md:h-20 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          onClick={closeOverlays}
          className="flex shrink-0 items-center gap-2.5"
        >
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
          {desktopNavLinks.map((link) => (
            <li key={link.href} className="flex h-full items-center">
              <Link
                href={link.href}
                onClick={closeOverlays}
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
        <div className="flex min-w-0 items-center justify-end gap-2 md:gap-3">
          {/* Cart */}
          <Link
            href="/dashboard/customer/cart"
            onClick={closeOverlays}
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

          {/* Desktop auth + profile */}
          <div className="hidden items-center gap-3 md:flex">
            {isPending ? (
              <span className="h-9 w-24 animate-pulse rounded-full bg-slate-100" />
            ) : user ? (
              <div ref={desktopProfileRef} className="relative">
                <button
                  type="button"
                  onClick={toggleProfile}
                  aria-label="Profile menu"
                  aria-expanded={profileOpen}
                  aria-controls={
                    profileOpen ? "desktop-profile-popover" : undefined
                  }
                  className="flex min-w-0 items-center gap-2 rounded-full border border-slate-200 bg-white py-1.5 pl-1.5 pr-2.5 transition-colors hover:border-emerald-300"
                >
                  <ProfileAvatar
                    user={user}
                    size={28}
                    className="h-7 w-7 text-[11px]"
                  />

                  <span className="max-w-[110px] truncate text-sm font-semibold text-slate-800 lg:max-w-[140px]">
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
                  <div
                    id="desktop-profile-popover"
                    className="absolute right-0 top-full z-50 mt-2 w-72"
                  >
                    <ProfilePopover
                      user={user}
                      role={role}
                      showLogout
                      onClose={closeOverlays}
                      onSignOut={requestSignOut}
                    />
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className="px-2 text-[15px] font-medium text-slate-800 transition-colors hover:text-emerald-600"
                >
                  Login
                </Link>

                <Link
                  href="/sign-up"
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile profile dropdown (previous signed-in design) */}
          {isSignedIn && (
            <div ref={mobileProfileRef} className="relative min-w-0 md:hidden">
              <button
                type="button"
                onClick={toggleProfile}
                aria-label="Profile menu"
                aria-expanded={profileOpen}
                aria-controls={
                  profileOpen ? "mobile-profile-dropdown" : undefined
                }
                className="flex min-w-0 items-center gap-2 rounded-full border border-slate-200 bg-white py-1.5 pl-1.5 pr-2.5 transition-colors hover:border-emerald-300"
              >
                <ProfileAvatar
                  user={user}
                  size={28}
                  className="h-7 w-7 text-[11px]"
                />

                <span className="hidden max-w-[110px] truncate text-sm font-semibold text-slate-800 sm:inline-block">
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
                <div
                  id="mobile-profile-dropdown"
                  className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-1.5rem)]"
                >
                  <ProfilePopover
                    user={user}
                    role={role}
                    showLogout
                    onClose={closeOverlays}
                    onSignOut={requestSignOut}
                  />
                </div>
              )}
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            ref={menuButtonRef}
            type="button"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={toggleMenu}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors md:hidden ${
              menuOpen && !isSignedIn
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "bg-slate-100 text-slate-800 hover:bg-slate-200"
            }`}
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

      {/* Mobile menu for signed-in users (previous dropdown design) */}
      {isSignedIn && menuOpen && (
        <div
          ref={menuPanelRef}
          id="mobile-navigation"
          className="border-t border-slate-200 bg-white px-4 py-3 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {desktopNavLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={closeOverlays}
                  aria-current={isActive(link.href) ? "page" : undefined}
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

          <div className="mt-2 border-t border-slate-200 pt-2">
            <Link
              href={profileHref}
              onClick={closeOverlays}
              aria-current={isActive(profileHref) ? "page" : undefined}
              className={`block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive(profileHref)
                  ? "bg-emerald-50 text-emerald-600"
                  : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              Profile Settings
            </Link>

            <button
              type="button"
              onClick={requestSignOut}
              className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50"
            >
              Logout
            </button>
          </div>
        </div>
      )}

      {/* Guest mobile side menu */}
      {!isSignedIn && (
        <>
          <div
            aria-hidden="true"
            onClick={closeMenu}
            className={`fixed inset-x-0 bottom-0 top-16 z-40 bg-slate-950/45 backdrop-blur-[2px] transition-opacity duration-200 md:hidden ${
              menuOpen ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          />

          <aside
            ref={menuPanelRef}
            id="mobile-navigation"
            aria-label="Mobile navigation"
            aria-hidden={!menuOpen}
            inert={!menuOpen}
            className={`fixed bottom-0 right-0 top-16 z-50 flex w-[min(19rem,85vw)] flex-col border-l border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-out md:hidden ${
              menuOpen ? "translate-x-0" : "translate-x-full"
            }`}
          >
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
              {isPending ? (
                <div className="space-y-2 px-1" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((item) => (
                    <span
                      key={item}
                      className="block h-10 animate-pulse rounded-xl bg-slate-100"
                    />
                  ))}
                </div>
              ) : (
                <>
                  <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Welcome
                  </p>

                  <ul className="space-y-1">
                    {mobileGuestLinks.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={closeOverlays}
                          aria-current={isActive(link.href) ? "page" : undefined}
                          className={getMobileItemClass(isActive(link.href))}
                        >
                          <NavIcon name={link.icon} />
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            <div className="border-t border-slate-100 px-5 py-4">
              <p className="text-[11px] leading-relaxed text-slate-400">
                Fresh groceries from trusted local stores.
              </p>
            </div>
          </aside>
        </>
      )}

      {signOutOpen && (
        <ConfirmDialog
          title="Sign out of GreenBasket?"
          description="You'll need to sign in again to access your dashboard, orders, and saved items. Your cart stays saved to your account."
          icon={<NavIcon name="logout" className="h-5 w-5" />}
          confirmLabel="Yes, Sign Out"
          busyLabel="Signing Out..."
          busy={signingOut}
          error={signOutError}
          onConfirm={handleSignOut}
          onClose={closeSignOutDialog}
        />
      )}
    </header>
  );
};

export default Navbar;
