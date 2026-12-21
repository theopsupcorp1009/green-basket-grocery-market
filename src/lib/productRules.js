// Shared between the store manager forms and the Express API so the browser
// and the server agree on what counts as a valid product / coupon.
export const LOW_STOCK_THRESHOLD = 5;

export const PRODUCT_CATEGORIES = [
  "Fruits",
  "Vegetables",
  "Dairy & Eggs",
  "Bakery",
  "Pantry",
  "Beverages",
  "Meat & Seafood",
  "Snacks",
];

export const COUPON_CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{2,19}$/;

export const hasAtMostTwoDecimals = (value) =>
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

// Converts a numeric value to a plain string for form inputs (10.5 -> "10.5").
export const toFormNumber = (value) =>
  value === null || value === undefined || value === "" ? "" : String(value);

// Returns an object with one message per invalid field ("" when valid).
export const validateProductForm = (values) => {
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
  if (!PRODUCT_CATEGORIES.includes(category)) {
    errors.category = "Please choose a category.";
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

export const validateCouponForm = (values) => {
  const errors = { code: "", value: "", minOrder: "", description: "" };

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

  const description = String(values.description ?? "").trim();
  if (description.length > 120) {
    errors.description = "Description cannot be longer than 120 characters.";
  }

  return errors;
};
