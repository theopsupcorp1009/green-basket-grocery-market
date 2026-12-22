import { apiFetchOptionalAuth } from "@/lib/api";

// Shared helpers for uploading image files through our Express API.
// The API forwards the file to imgbb using the server-side API key, so the
// key never reaches the browser.
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export const MAX_IMAGE_MB = 5;
export const MAX_IMAGE_BYTES = MAX_IMAGE_MB * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
export const IMAGE_ACCEPT = ALLOWED_IMAGE_TYPES.join(",");

// imgbb is already a CDN and its first response can take several seconds.
// Next's image optimizer gives up on slow upstreams after a few seconds, which
// would leave a freshly uploaded picture broken, so imgbb-hosted images are
// loaded straight from imgbb instead of through /_next/image.
const IMGBB_HOSTS = ["i.ibb.co", "ibb.co"];

export const isImgBBImage = (src) => {
  if (typeof src !== "string" || !src) return false;

  try {
    return IMGBB_HOSTS.includes(new URL(src).hostname.toLowerCase());
  } catch {
    return false;
  }
};

// Quick browser-side check so obvious mistakes get an instant, friendly message.
// The server repeats these checks (plus a real file signature check).
export const validateImageFile = (file) => {
  if (!file) return "Please choose an image file to upload.";

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Only JPG, PNG, WEBP or GIF images are allowed.";
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return `Image is too large. The maximum size is ${MAX_IMAGE_MB} MB.`;
  }

  return "";
};

// Uploads an image file and resolves with the hosted image details:
// { url, displayUrl, thumbUrl, deleteUrl, message }. Throws an Error with a
// user-friendly message when the upload fails.
export const uploadImage = async (file, purpose = "general") => {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("purpose", purpose);

  let response;

  try {
    // Sends the session JWT when signed in (profile settings, product forms);
    // sign-up uploads its profile photo before a session exists.
    response = await apiFetchOptionalAuth(`${API_URL}/api/uploads/image`, {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new Error(
      "Could not reach the server. Please check your connection and try again."
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data?.url) {
    throw new Error(data?.message || "Image upload failed. Please try again.");
  }

  return data;
};
