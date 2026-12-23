"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { authClient } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import {
  IMAGE_ACCEPT,
  MAX_IMAGE_MB,
  isImgBBImage,
  uploadImage,
  validateImageFile,
} from "@/lib/upload";
import { isValidPhone } from "@/lib/validation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 80;
const ADDRESS_MIN_LENGTH = 5;
const ADDRESS_MAX_LENGTH = 300;

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: "2",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
};

const UserIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </svg>
);

const BanIcon = ({ className = "h-5 w-5" }) => (
  <svg className={className} {...iconProps}>
    <circle cx="12" cy="12" r="9" />
    <path d="m5.7 5.7 12.6 12.6" />
  </svg>
);

const MailIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 7-10 6L2 7" />
  </svg>
);

const UploadIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} {...iconProps}>
    <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" />
    <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </svg>
);

const SpinnerIcon = ({ className = "h-4 w-4 animate-spin" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle
      cx="12"
      cy="12"
      r="9"
      stroke="currentColor"
      strokeOpacity="0.25"
      strokeWidth="3"
    />
    <path
      d="M21 12a9 9 0 0 0-9-9"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

const inputClass = (hasError) =>
  `w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 ${
    hasError
      ? "border-rose-300 bg-rose-50/40 focus:border-rose-400 focus:ring-rose-500/20"
      : "border-slate-200 bg-slate-50 focus:border-emerald-500 focus:ring-emerald-500/20"
  }`;

const ProfileSkeleton = () => (
  <section className="mt-6 animate-pulse overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
    <div className="flex items-center gap-3.5 border-b border-slate-100 px-5 py-5 sm:px-6">
      <div className="h-11 w-11 shrink-0 rounded-2xl bg-slate-200" />
      <div className="space-y-2">
        <div className="h-4 w-36 rounded-full bg-slate-200" />
        <div className="h-3 w-56 max-w-full rounded-full bg-slate-100" />
      </div>
    </div>
    <div className="space-y-5 p-5 sm:p-6">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="space-y-2">
          <div className="h-3.5 w-24 rounded-full bg-slate-200" />
          <div className="h-11 w-full rounded-xl bg-slate-100" />
        </div>
      ))}
      <div className="h-11 w-36 rounded-xl bg-slate-200 sm:ml-auto" />
    </div>
  </section>
);

// Shared by the customer, store manager and admin profile pages so every role
// uses the same file-upload (imgbb) picture flow and the same profile API.
const ProfileSettings = ({ roleLabel = "Customer", showStore = false }) => {
  const {
    data: session,
    isPending: sessionPending,
    refetch,
  } = authClient.useSession();
  const userId = session?.user?.id;

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
  });
  const [savedForm, setSavedForm] = useState({
    name: "",
    phone: "",
    address: "",
  });
  const [fieldErrors, setFieldErrors] = useState({
    name: "",
    phone: "",
    address: "",
  });

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [storeName, setStoreName] = useState("");

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveConfirmOpen, setSaveConfirmOpen] = useState(false);

  // Profile picture: uploaded as a file to imgbb and saved right away
  const [savedImage, setSavedImage] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [removePhotoConfirmOpen, setRemovePhotoConfirmOpen] = useState(false);
  const photoInputRef = useRef(null);

  // Load the customer's saved profile
  useEffect(() => {
    if (sessionPending || !userId) return;

    const controller = new AbortController();

    const loadProfile = async () => {
      setLoading(true);
      setLoadError("");
      setSaveError("");

      try {
        const response = await apiFetch(`${API_URL}/api/customers/profile`, {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load profile");
        }

        const profile = data?.profile || {};
        const nextForm = {
          name: profile.name || "",
          email: profile.email || "",
          phone: profile.phone || "",
          address: profile.address || "",
        };

        setForm(nextForm);
        setSavedForm({
          name: nextForm.name,
          phone: nextForm.phone,
          address: nextForm.address,
        });
        setSavedImage(profile.image || "");
        setStoreName(profile.storeName || "");
        setFieldErrors({ name: "", phone: "", address: "" });
      } catch (err) {
        if (err?.name === "AbortError") return;

        setLoadError("Could not load your profile. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => controller.abort();
  }, [userId, sessionPending, reloadKey]);

  const isDirty =
    form.name !== savedForm.name ||
    form.phone !== savedForm.phone ||
    form.address !== savedForm.address;

  const updateField = (field) => (event) => {
    const { value } = event.target;

    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: "" } : prev));
    setSaveError("");
  };

  const validateForm = () => {
    const errors = { name: "", phone: "", address: "" };
    const name = form.name.trim();
    const phone = form.phone.trim();
    const address = form.address.trim();

    if (name.length < NAME_MIN_LENGTH || name.length > NAME_MAX_LENGTH) {
      errors.name = `Full name must be between ${NAME_MIN_LENGTH} and ${NAME_MAX_LENGTH} characters.`;
    }

    if (phone && !isValidPhone(phone)) {
      errors.phone = "Enter a valid phone number, e.g. +1 555 234 5678.";
    }

    if (
      address &&
      (address.length < ADDRESS_MIN_LENGTH ||
        address.length > ADDRESS_MAX_LENGTH)
    ) {
      errors.address = `Address must be between ${ADDRESS_MIN_LENGTH} and ${ADDRESS_MAX_LENGTH} characters.`;
    }

    setFieldErrors(errors);

    const firstInvalid = ["name", "phone", "address"].find(
      (field) => errors[field]
    );

    if (firstInvalid) {
      document.getElementById(`profile-${firstInvalid}`)?.focus();
    }

    return !firstInvalid;
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (saving) return;

    setSaveError("");

    if (!userId) {
      const message = "Your session has expired. Please sign in again.";
      setSaveError(message);
      toast.error(message);
      return;
    }

    if (!validateForm()) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    if (!isDirty) {
      toast.info("Your profile is already up to date.");
      return;
    }

    setSaveConfirmOpen(true);
  };

  const closeSaveConfirm = () => {
    if (saving) return;
    setSaveConfirmOpen(false);
    setSaveError("");
  };

  const handleConfirmSave = async () => {
    if (saving || !userId) return;

    setSaving(true);
    setSaveError("");

    try {
      const response = await apiFetch(`${API_URL}/api/customers/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message =
          data?.message || "Could not save your profile. Please try again.";
        setSaveError(message);
        toast.error(message);
        return;
      }

      const profile = data?.profile || {};
      const nextForm = {
        name: profile.name || "",
        email: profile.email || form.email,
        phone: profile.phone || "",
        address: profile.address || "",
      };

      setForm(nextForm);
      setSavedForm({
        name: nextForm.name,
        phone: nextForm.phone,
        address: nextForm.address,
      });
      setSavedImage(profile.image || "");
      setStoreName(profile.storeName || "");
      setFieldErrors({ name: "", phone: "", address: "" });
      setSaveConfirmOpen(false);
      toast.success("Profile updated successfully");

      // Refresh the shared session so the Navbar and Sidebar show the new name
      if (typeof refetch === "function") {
        try {
          await refetch();
        } catch {
          // The saved profile is already shown on this page
        }
      }
    } catch {
      const message = "Could not reach the server. Please try again.";
      setSaveError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  // Saves only the picture (and the last saved text fields) so unsaved edits
  // in the form above are not touched when a photo is uploaded or removed.
  const persistImage = async (image) => {
    const response = await apiFetch(`${API_URL}/api/customers/profile`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: savedForm.name,
        phone: savedForm.phone,
        address: savedForm.address,
        image,
      }),
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data?.message || "Could not update your profile picture. Please try again."
      );
    }

    return data?.profile || {};
  };

  const refreshSession = async () => {
    if (typeof refetch !== "function") return;

    try {
      await refetch();
    } catch {
      // The page already shows the saved picture
    }
  };

  const handlePhotoChange = async (event) => {
    const file = event.target.files?.[0];
    // Reset the input so picking the same file again still triggers onChange
    event.target.value = "";

    if (!file || photoBusy) return;

    setPhotoError("");

    const validationError = validateImageFile(file);

    if (validationError) {
      setPhotoError(validationError);
      toast.error(validationError);
      return;
    }

    if (!userId) {
      const message = "Your session has expired. Please sign in again.";
      setPhotoError(message);
      toast.error(message);
      return;
    }

    // Show the chosen file instantly while it uploads
    const previewUrl = URL.createObjectURL(file);
    setPhotoPreview(previewUrl);
    setPhotoBusy(true);

    try {
      const uploaded = await uploadImage(file, "profile");
      const profile = await persistImage(uploaded.url);

      setSavedImage(profile.image || uploaded.url);
      toast.success("Profile picture updated successfully.");
      await refreshSession();
    } catch (err) {
      const message =
        err?.message || "Could not update your profile picture. Please try again.";
      setPhotoError(message);
      toast.error(message);
    } finally {
      URL.revokeObjectURL(previewUrl);
      setPhotoPreview("");
      setPhotoBusy(false);
    }
  };

  const openRemovePhotoConfirm = () => {
    if (photoBusy) return;
    setPhotoError("");
    setRemovePhotoConfirmOpen(true);
  };

  const closeRemovePhotoConfirm = () => {
    if (photoBusy) return;
    setRemovePhotoConfirmOpen(false);
    setPhotoError("");
  };

  const handleRemovePhoto = async () => {
    if (photoBusy) return;

    if (!userId) {
      const message = "Your session has expired. Please sign in again.";
      setPhotoError(message);
      toast.error(message);
      return;
    }

    setPhotoError("");
    setPhotoBusy(true);

    try {
      const profile = await persistImage("");
      setSavedImage(profile.image || "");
      setRemovePhotoConfirmOpen(false);
      toast.success("Profile picture removed.");
      await refreshSession();
    } catch (err) {
      const message =
        err?.message || "Could not remove your profile picture. Please try again.";
      setPhotoError(message);
      toast.error(message);
    } finally {
      setPhotoBusy(false);
    }
  };

  const avatarSrc = photoPreview || savedImage;

  return (
    <div className="w-full">
      {/* Page Heading */}
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Profile Settings
        </h1>
        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-slate-500">
          <span>
            Role:{" "}
            <span className="font-semibold text-emerald-700">{roleLabel}</span>
          </span>
          {showStore && storeName && (
            <span>
              <span aria-hidden="true" className="mr-1.5 text-slate-300">
                •
              </span>
              Assigned Store:{" "}
              <span className="font-semibold text-slate-700">{storeName}</span>
            </span>
          )}
        </p>
      </header>

      <div className="mt-6 max-w-3xl">
        {/* Loading State */}
        {(loading || sessionPending) && !loadError && <ProfileSkeleton />}

        {/* Error State */}
        {loadError && (
          <section
            role="alert"
            className="flex flex-col items-center justify-center rounded-3xl border border-rose-200 bg-rose-50 px-6 py-10 text-center"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-rose-600 shadow-sm">
              <BanIcon />
            </span>
            <h2 className="mt-3 text-base font-bold text-rose-800 sm:text-lg">
              Something went wrong
            </h2>
            <p className="mt-1 max-w-md text-sm text-rose-600">{loadError}</p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="mt-4 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
            >
              Try Again
            </button>
          </section>
        )}

        {/* Profile Form */}
        {!loading && !sessionPending && !loadError && (
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="flex items-center gap-3.5 border-b border-slate-100 px-5 py-5 sm:px-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <UserIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  Account Details
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  Update your personal information and delivery address.
                </p>
              </div>
            </div>

            {/* Profile Photo */}
            <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
              <h3 className="text-sm font-bold text-slate-900">
                Profile Photo
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Upload a photo as a file — JPG, PNG, WEBP or GIF, up to{" "}
                {MAX_IMAGE_MB} MB.
              </p>

              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-emerald-100 text-emerald-700 shadow-sm ring-4 ring-emerald-50/80 sm:h-24 sm:w-24">
                  {avatarSrc ? (
                    <Image
                      src={avatarSrc}
                      alt="Profile picture preview"
                      fill
                      sizes="96px"
                      unoptimized={
                        Boolean(photoPreview) || isImgBBImage(avatarSrc)
                      }
                      className="object-cover"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center">
                      <UserIcon className="h-8 w-8 sm:h-9 sm:w-9" />
                    </span>
                  )}

                  {photoBusy && (
                    <span className="absolute inset-0 flex items-center justify-center bg-slate-900/45 text-white">
                      <SpinnerIcon className="h-6 w-6" />
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <input
                    ref={photoInputRef}
                    id="profile-photo"
                    name="photo"
                    type="file"
                    accept={IMAGE_ACCEPT}
                    onChange={handlePhotoChange}
                    disabled={photoBusy}
                    className="sr-only"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      disabled={photoBusy}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 shadow-sm transition-colors hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                    >
                      <UploadIcon />
                      {photoBusy
                        ? "Please wait..."
                        : avatarSrc
                          ? "Change Photo"
                          : "Upload Photo"}
                    </button>

                    {avatarSrc && (
                      <button
                        type="button"
                        onClick={openRemovePhotoConfirm}
                        disabled={photoBusy}
                        className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  {photoError && (
                    <p
                      role="alert"
                      className="mt-2 text-xs font-medium text-rose-600"
                    >
                      {photoError}
                    </p>
                  )}

                  <p className="mt-2 text-xs text-slate-500">
                    Your picture is saved as soon as the upload finishes and
                    shows up in the navigation bar right away.
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate className="p-5 sm:p-6">
              <div className="space-y-5">
                {/* Full Name */}
                <div>
                  <label
                    htmlFor="profile-name"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Full Name
                  </label>
                  <input
                    id="profile-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    maxLength={NAME_MAX_LENGTH}
                    value={form.name}
                    onChange={updateField("name")}
                    placeholder="Your full name"
                    aria-invalid={fieldErrors.name ? "true" : "false"}
                    aria-describedby={
                      fieldErrors.name ? "profile-name-error" : undefined
                    }
                    className={inputClass(Boolean(fieldErrors.name))}
                  />
                  {fieldErrors.name && (
                    <p
                      id="profile-name-error"
                      className="mt-1.5 text-xs text-rose-600"
                    >
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                {/* Email (read-only) */}
                <div>
                  <label
                    htmlFor="profile-email"
                    className="mb-1.5 flex items-center justify-between gap-2 text-sm font-medium text-slate-700"
                  >
                    <span>Email</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Read-only
                    </span>
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <MailIcon />
                    </span>
                    <input
                      id="profile-email"
                      name="email"
                      type="email"
                      value={form.email}
                      readOnly
                      disabled
                      aria-readonly="true"
                      className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 py-2.5 pl-10 pr-3.5 text-sm text-slate-500 focus:outline-none"
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">
                    Email is used to sign in and can&apos;t be changed here.
                  </p>
                </div>

                {/* Phone */}
                <div>
                  <label
                    htmlFor="profile-phone"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Phone
                  </label>
                  <input
                    id="profile-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={20}
                    value={form.phone}
                    onChange={updateField("phone")}
                    placeholder="+1 (555) 234-5678"
                    aria-invalid={fieldErrors.phone ? "true" : "false"}
                    aria-describedby={
                      fieldErrors.phone
                        ? "profile-phone-error"
                        : "profile-phone-help"
                    }
                    className={inputClass(Boolean(fieldErrors.phone))}
                  />
                  {fieldErrors.phone ? (
                    <p
                      id="profile-phone-error"
                      className="mt-1.5 text-xs text-rose-600"
                    >
                      {fieldErrors.phone}
                    </p>
                  ) : (
                    <p
                      id="profile-phone-help"
                      className="mt-1.5 text-xs text-slate-500"
                    >
                      Used by the delivery team to contact you about your
                      order.
                    </p>
                  )}
                </div>

                {/* Address */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="profile-address"
                      className="text-sm font-medium text-slate-700"
                    >
                      Address
                    </label>
                    <span className="text-[11px] text-slate-400">
                      {form.address.trim().length}/{ADDRESS_MAX_LENGTH}
                    </span>
                  </div>
                  <textarea
                    id="profile-address"
                    name="address"
                    rows={3}
                    autoComplete="street-address"
                    maxLength={ADDRESS_MAX_LENGTH}
                    value={form.address}
                    onChange={updateField("address")}
                    placeholder="Street, apartment, city, state, ZIP"
                    aria-invalid={fieldErrors.address ? "true" : "false"}
                    aria-describedby={
                      fieldErrors.address
                        ? "profile-address-error"
                        : "profile-address-help"
                    }
                    className={`${inputClass(Boolean(fieldErrors.address))} resize-y`}
                  />
                  {fieldErrors.address ? (
                    <p
                      id="profile-address-error"
                      className="mt-1.5 text-xs text-rose-600"
                    >
                      {fieldErrors.address}
                    </p>
                  ) : (
                    <p
                      id="profile-address-help"
                      className="mt-1.5 text-xs text-slate-500"
                    >
                      Pre-fills the delivery address when you check out.
                    </p>
                  )}
                </div>
              </div>

              {saveError && (
                <p
                  role="alert"
                  className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
                >
                  {saveError}
                </p>
              )}

              <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-500" aria-live="polite">
                  {isDirty
                    ? "You have unsaved changes."
                    : "Your profile is up to date."}
                </p>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 sm:min-w-40"
                >
                  {saving ? (
                    <>
                      <SpinnerIcon />
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </button>
              </div>
            </form>
          </section>
        )}
      </div>

      {saveConfirmOpen && (
        <ConfirmDialog
          title="Save profile changes?"
          description="Your name, phone number, and delivery address will be updated on your account."
          icon={<UserIcon className="h-5 w-5" />}
          tone="primary"
          confirmLabel="Yes, Save Changes"
          busyLabel="Saving..."
          busy={saving}
          error={saveError}
          onConfirm={handleConfirmSave}
          onClose={closeSaveConfirm}
        />
      )}

      {removePhotoConfirmOpen && (
        <ConfirmDialog
          title="Remove profile photo?"
          description="Your profile photo will be removed from your account and replaced with your initials."
          icon={<UserIcon className="h-5 w-5" />}
          confirmLabel="Yes, Remove Photo"
          busyLabel="Removing..."
          busy={photoBusy}
          error={photoError}
          onConfirm={handleRemovePhoto}
          onClose={closeRemovePhotoConfirm}
        />
      )}

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

export default ProfileSettings;
