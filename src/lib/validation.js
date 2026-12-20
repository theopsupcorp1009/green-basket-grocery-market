// Shared with the Express API so the browser and server agree on what is valid.
export const PHONE_PATTERN = /^[+\d][\d\s\-()]{6,19}$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isValidPhone = (value) =>
  PHONE_PATTERN.test(String(value || "").trim());

export const isValidEmail = (value) =>
  EMAIL_PATTERN.test(String(value || "").trim());
