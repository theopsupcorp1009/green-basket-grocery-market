"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import {
  IMAGE_ACCEPT,
  MAX_IMAGE_MB,
  isImgBBImage,
  uploadImage,
  validateImageFile,
} from "@/lib/upload";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const UserIcon = () => (
  <svg
    className="h-7 w-7"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </svg>
);

const GoogleIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 48 48" aria-hidden="true">
    <path
      fill="#FFC107"
      d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"
    />
    <path
      fill="#FF3D00"
      d="m6.3 14.7 6.6 4.8C14.7 15.1 18.9 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
    />
    <path
      fill="#4CAF50"
      d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.1-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
    />
    <path
      fill="#1976D2"
      d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.3-.4-3.5z"
    />
  </svg>
);

const CheckCircleIcon = () => (
  <svg
    className="h-3.5 w-3.5"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="m8.5 12 2.5 2.5 4.5-5" />
  </svg>
);

const SignUpPage = () => {
  const router = useRouter();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    photoUrl: "",
    role: "customer",
    password: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Optional profile photo: uploaded as a file to imgbb before the account is created
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const photoInputRef = useRef(null);

  const passwordChecks = {
    length: formData.password.length >= 6,
    uppercase: /[A-Z]/.test(formData.password),
    lowercase: /[a-z]/.test(formData.password),
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handlePhotoChange = async (event) => {
    const file = event.target.files?.[0];
    // Reset the input so picking the same file again still triggers onChange
    event.target.value = "";

    if (!file || photoUploading) return;

    setPhotoError("");

    const validationError = validateImageFile(file);

    if (validationError) {
      setPhotoError(validationError);
      toast.error(validationError);
      return;
    }

    setPhotoUploading(true);

    try {
      const uploaded = await uploadImage(file, "profile");
      setFormData((prev) => ({ ...prev, photoUrl: uploaded.url }));
      toast.success("Profile photo uploaded.");
    } catch (err) {
      const message = err?.message || "Photo upload failed. Please try again.";
      setPhotoError(message);
      toast.error(message);
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleRemovePhoto = () => {
    if (photoUploading) return;

    setFormData((prev) => ({ ...prev, photoUrl: "" }));
    setPhotoError("");
    toast.success("Profile photo removed.");
  };

  const validateForm = () => {
    const newErrors = {};
    const name = formData.name.trim();
    const email = formData.email.trim();
    const password = formData.password;

    if (!name) {
      newErrors.name = "Full name is required.";
    } else if (name.length < 2) {
      newErrors.name = "Name must be at least 2 characters.";
    }

    if (!email) {
      newErrors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!["customer", "manager"].includes(formData.role)) {
      newErrors.role = "Please select a role.";
    }

    if (!password) {
      newErrors.password = "Password is required.";
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters long.";
    } else if (!/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
      newErrors.password =
        "Password must include at least one uppercase and one lowercase letter.";
    }

    return newErrors;
  };

  const inputClass = (field) => {
    const borderClass = errors[field]
      ? "border-rose-400 focus:border-rose-400 focus:ring-rose-500/20"
      : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20";

    return `w-full rounded-xl border bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${borderClass}`;
  };

  const handleSignUp = async (e) => {
    e.preventDefault();

    if (photoUploading) {
      toast.info("Please wait for your photo to finish uploading.");
      return;
    }

    const validationErrors = validateForm();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      toast.warning("Please fix the highlighted fields.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await authClient.signUp.email({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        image: formData.photoUrl.trim() || undefined,
        role: formData.role,
        callbackURL: "/sign-in",
      });

      if (error) {
        toast.error(error.message || "Registration failed. Please try again.");
        return;
      }

      toast.success("Account created successfully!");
      setTimeout(() => router.push("/sign-in"), 1000);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignUpWithGoogle = async () => {
    setGoogleLoading(true);

    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
      });

      if (error) {
        toast.error(error.message || "Google sign-up failed.");
      }
    } catch {
      toast.error("Google sign-up failed. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="w-full bg-slate-50 px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-center text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Create Account
        </h1>
        <p className="mt-1 text-center text-sm text-slate-500">
          Register as a Normal User or Store Manager
        </p>

        <form onSubmit={handleSignUp} noValidate className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="name"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Full Name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              placeholder="Alex Rivers"
              aria-invalid={errors.name ? "true" : "false"}
              className={inputClass("name")}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-600">{errors.name}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Email Address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@example.com"
              aria-invalid={errors.email ? "true" : "false"}
              className={inputClass("email")}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-rose-600">{errors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="photoUrl"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Profile Photo{" "}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>

            <div className="flex items-center gap-4">
              <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                {formData.photoUrl ? (
                  <Image
                    src={formData.photoUrl}
                    alt="Profile photo preview"
                    fill
                    sizes="64px"
                    unoptimized={isImgBBImage(formData.photoUrl)}
                    className="object-cover"
                  />
                ) : (
                  <UserIcon />
                )}

                {photoUploading && (
                  <span className="absolute inset-0 flex items-center justify-center bg-slate-900/45 text-white">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  </span>
                )}
              </span>

              <div className="min-w-0">
                <input
                  ref={photoInputRef}
                  id="photoUrl"
                  name="photoUrl"
                  type="file"
                  accept={IMAGE_ACCEPT}
                  onChange={handlePhotoChange}
                  disabled={photoUploading}
                  className="sr-only"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    disabled={photoUploading}
                    className="rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                  >
                    {photoUploading
                      ? "Uploading..."
                      : formData.photoUrl
                        ? "Change Photo"
                        : "Upload Photo"}
                  </button>

                  {formData.photoUrl && !photoUploading && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <p className="mt-1.5 text-xs text-slate-500">
                  JPG, PNG, WEBP or GIF, up to {MAX_IMAGE_MB} MB.
                </p>

                {photoError && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {photoError}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="role"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Role Selection
            </label>
            <div className="relative">
              <select
                id="role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                aria-invalid={errors.role ? "true" : "false"}
                className={`${inputClass("role")} appearance-none pr-10`}
              >
                <option value="customer">Normal User (Customer)</option>
                <option value="manager">Store Manager</option>
              </select>
              <svg
                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </div>
            {errors.role && (
              <p className="mt-1 text-xs text-rose-600">{errors.role}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Min 6 chars, 1 uppercase, 1 lowercase"
              aria-invalid={errors.password ? "true" : "false"}
              className={inputClass("password")}
            />

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              <span
                className={`flex items-center gap-1.5 ${
                  passwordChecks.length
                    ? "font-medium text-emerald-600"
                    : "text-slate-500"
                }`}
              >
                <CheckCircleIcon />
                At least 6 chars
              </span>
              <span
                className={`flex items-center gap-1.5 ${
                  passwordChecks.uppercase
                    ? "font-medium text-emerald-600"
                    : "text-slate-500"
                }`}
              >
                <CheckCircleIcon />
                1 uppercase
              </span>
              <span
                className={`flex items-center gap-1.5 ${
                  passwordChecks.lowercase
                    ? "font-medium text-emerald-600"
                    : "text-slate-500"
                }`}
              >
                <CheckCircleIcon />
                1 lowercase
              </span>
            </div>

            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">{errors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading || photoUploading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            )}
            {loading ? "Creating Account..." : "Register"}
          </button>

          <button
            type="button"
            onClick={handleSignUpWithGoogle}
            disabled={loading || googleLoading}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <GoogleIcon />
            {googleLoading ? "Connecting..." : "Continue with Google"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link
            href="/sign-in"
            className="font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Login
          </Link>
        </p>
      </div>

      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

export default SignUpPage;
