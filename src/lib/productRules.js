// Shared between the store manager forms and the Express API so the browser
// and the server agree on what counts as a valid product / coupon.
export const LOW_STOCK_THRESHOLD = 5;

export const COUPON_CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{2,19}$/;

// Category names come from the backend (approved MongoDB categories), so the
// product form passes the fetched list in for validation.
export const CATEGORY_NAME_MAX_LENGTH = 40;
export const CATEGORY_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9 &'.-]{1,39}$/;

export const hasAtMostTwoDecimals = (value) =>
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

// Converts a numeric value to a plain string for form inputs (10.5 -> "10.5").
export const toFormNumber = (value) =>
  value === null || value === undefined || value === "" ? "" : String(value);

// Returns an object with one message per invalid field ("" when valid).
// allowedCategories is the list of approved categories fetched from the API.
export const validateProductForm = (values, allowedCategories = []) => {
  const errors = {
    name: "",
    category: "",
    price: "",
    discountPrice: "",
    unit: "",
    stock: "",
    image: "",
    description: "",
  };

  const name = String(values.name ?? "").trim();
  if (name.length < 2 || name.length > 100) {
    errors.name = "Product name must be between 2 and 100 characters.";
  }

  const category = String(values.category ?? "").trim();
  const allowed = Array.isArray(allowedCategories) ? allowedCategories : [];

  if (!category) {
    errors.category = "Please choose a category.";
  } else if (allowed.length === 0) {
    errors.category =
      "No approved categories are available yet. Request a category and wait for admin approval.";
  } else if (!allowed.includes(category)) {
    errors.category = "Please choose an approved category.";
  }

  const priceText = String(values.price ?? "").trim();
  const price = Number(priceText);

  if (!priceText || !Number.isFinite(price) || price <= 0) {
    errors.price = "Enter a regular price greater than 0.";
  } else if (price > 100000) {
    errors.price = "Regular price cannot be more than 100000.";
  } else if (!hasAtMostTwoDecimals(price)) {
    errors.price = "Regular price can have at most 2 decimal places.";
  }

  const discountText = String(values.discountPrice ?? "").trim();

  if (discountText) {
    const discountPrice = Number(discountText);

    if (!Number.isFinite(discountPrice) || discountPrice <= 0) {
      errors.discountPrice = "Discount price must be greater than 0.";
    } else if (discountPrice > 100000) {
      errors.discountPrice = "Discount price cannot be more than 100000.";
    } else if (!hasAtMostTwoDecimals(discountPrice)) {
      errors.discountPrice = "Discount price can have at most 2 decimal places.";
    } else if (Number.isFinite(price) && discountPrice >= price) {
      errors.discountPrice =
        "Discount price must be lower than the regular price.";
    }
  }

  const unit = String(values.unit ?? "").trim();
  if (unit.length < 1 || unit.length > 20) {
    errors.unit =
      "Unit must be between 1 and 20 characters (e.g. 500g, 1kg, 12 pcs).";
  }

  const stockText = String(values.stock ?? "").trim();
  if (!/^\d+$/.test(stockText)) {
    errors.stock = "Stock quantity must be a whole number (0 or more).";
  } else {
    const stock = Number(stockText);
    if (!Number.isSafeInteger(stock) || stock > 100000) {
      errors.stock = "Stock quantity must be between 0 and 100000.";
    }
  }

  const image = String(values.image ?? "").trim();
  if (!image) {
    errors.image = "Please upload a product image.";
  }

  const description = String(values.description ?? "").trim();
  if (description.length < 5 || description.length > 600) {
    errors.description = "Description must be between 5 and 600 characters.";
  }

  return errors;
};

// Validates the "Request Category" form on the manager categories page.
// Mirrors parseCategoryName in green-basket-server/index.js.
export const validateCategoryName = (value) => {
  const name = String(value ?? "").trim().replace(/\s+/g, " ");

  if (name.length < 2 || name.length > CATEGORY_NAME_MAX_LENGTH) {
    return `Category name must be between 2 and ${CATEGORY_NAME_MAX_LENGTH} characters.`;
  }

  if (!CATEGORY_NAME_PATTERN.test(name)) {
    return "Category name may only use letters, numbers, spaces and these symbols: & ' . -";
  }

  if (name.toLowerCase() === "all") {
    return "That category name is reserved.";
  }

  return "";
};

export const PRODUCT_FIELD_ORDER = [
  "name",
  "category",
  "price",
  "discountPrice",
  "unit",
  "stock",
  "image",
  "description",
];

// Today as YYYY-MM-DD in the browser's local timezone (for date inputs + checks)
export const getTodayInputDate = (now = new Date()) => {
  const pad = (number) => String(number).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )}`;
};

const isValidDateInput = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

export const COUPON_FIELD_ORDER = [
  "code",
  "value",
  "minOrder",
  "expiryDate",
  "usageLimit",
  "description",
];

export const validateCouponForm = (values) => {
  const errors = {
    code: "",
    value: "",
    minOrder: "",
    expiryDate: "",
    usageLimit: "",
    description: "",
  };

  const code = String(values.code ?? "").trim().toUpperCase();
  if (!COUPON_CODE_PATTERN.test(code)) {
    errors.code =
      "Coupon code must be 3–20 characters using letters, numbers, hyphens or underscores.";
  }

  const valueText = String(values.value ?? "").trim();
  const value = Number(valueText);

  if (!valueText || !Number.isFinite(value) || value <= 0) {
    errors.value = "Discount value must be greater than 0.";
  } else if (!hasAtMostTwoDecimals(value)) {
    errors.value = "Discount value can have at most 2 decimal places.";
  } else if (values.type === "percent" && value > 90) {
    errors.value = "Percentage discount cannot be more than 90%.";
  } else if (values.type === "fixed" && value > 10000) {
    errors.value = "Fixed discount cannot be more than $10,000.";
  }

  const minOrderText = String(values.minOrder ?? "").trim();
  if (minOrderText) {
    const minOrder = Number(minOrderText);
    if (
      !Number.isFinite(minOrder) ||
      minOrder < 0 ||
      minOrder > 100000 ||
      !hasAtMostTwoDecimals(minOrder)
    ) {
      errors.minOrder =
        "Minimum order must be between 0 and 100000 (up to 2 decimals).";
    }
  }

  // Optional last valid day (YYYY-MM-DD). Empty means the coupon never expires.
  const expiryDate = String(values.expiryDate ?? "").trim();
  if (expiryDate) {
    if (!isValidDateInput(expiryDate)) {
      errors.expiryDate = "Enter a valid expiry date.";
    } else if (expiryDate < getTodayInputDate()) {
      errors.expiryDate = "Expiry date cannot be in the past.";
    }
  }

  // Optional maximum number of uses. Empty means unlimited.
  const usageLimitText = String(values.usageLimit ?? "").trim();
  if (usageLimitText) {
    const usageLimit = Number(usageLimitText);

    if (
      !/^\d+$/.test(usageLimitText) ||
      !Number.isSafeInteger(usageLimit) ||
      usageLimit < 1 ||
      usageLimit > 1000000
    ) {
      errors.usageLimit =
        "Usage limit must be a whole number between 1 and 1,000,000.";
    }
  }

  const description = String(values.description ?? "").trim();
  if (description.length > 120) {
    errors.description = "Description cannot be longer than 120 characters.";
  }

  return errors;
};
