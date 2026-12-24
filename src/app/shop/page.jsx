"use client";

import { useEffect, useState } from "react";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import ProductCard from "@/components/shop/ProductCard";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const PRODUCTS_PER_PAGE = 8;

const sortOptions = [
  { value: "featured", label: "Sort: Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "discount", label: "Biggest Discount" },
];

const getDiscountPercent = (product) => {
  const price = Number(product.price) || 0;
  const discountPrice =
    product.discountPrice != null ? Number(product.discountPrice) : null;

  if (!price || discountPrice === null || discountPrice >= price) return 0;

  return ((price - discountPrice) / price) * 100;
};

const getFinalPrice = (product) => {
  const price = Number(product.price) || 0;
  const discountPrice =
    product.discountPrice != null ? Number(product.discountPrice) : null;

  return discountPrice !== null && discountPrice < price
    ? discountPrice
    : price;
};

const SearchIcon = () => (
  <svg
    className="h-4 w-4"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

const BoltIcon = () => (
  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
    <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />
  </svg>
);

const ShopPage = () => {
  const [products, setProducts] = useState([]);
  // Approved category names loaded from MongoDB for the filter pills
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [offersOnly, setOffersOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState("discount");
  const [page, setPage] = useState(1);

  const [reloadKey, setReloadKey] = useState(0);

  // Fetch the catalogue in the background; the skeleton shows on first mount
  useEffect(() => {
    let cancelled = false;

    const loadProducts = async () => {
      try {
        const [productsResponse, categoriesResponse] = await Promise.all([
          fetch(`${API_URL}/products`),
          fetch(`${API_URL}/api/categories`),
        ]);

        if (!productsResponse.ok || !categoriesResponse.ok) {
          throw new Error("Failed to fetch catalog");
        }

        const data = await productsResponse.json();
        const categoryData = await categoriesResponse.json();
        const categoryNames = Array.isArray(categoryData?.categories)
          ? categoryData.categories
              .map((category) => category?.name)
              .filter(Boolean)
          : [];

        if (cancelled) return;

        setProducts(Array.isArray(data) ? data : []);
        setCategories(categoryNames);
        setSelectedCategory((prev) =>
          prev === "All" || categoryNames.includes(prev) ? prev : "All"
        );
        setError("");
      } catch {
        if (cancelled) return;

        setError("Could not load products. Please try again.");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError("");
    setReloadKey((key) => key + 1);
  };

  const query = search.trim().toLowerCase();

  const filteredProducts = products
    .filter((product) => {
      const matchesSearch =
        !query ||
        [product.name, product.storeName, product.category].some((text) =>
          String(text || "")
            .toLowerCase()
            .includes(query)
        );

      const matchesCategory =
        selectedCategory === "All" || product.category === selectedCategory;

      const matchesOffer = !offersOnly || getDiscountPercent(product) > 0;

      const matchesStock = !inStockOnly || Number(product.stock) > 0;

      return (
        matchesSearch && matchesCategory && matchesOffer && matchesStock
      );
    })
    .sort((a, b) => {
      if (sortBy === "price-asc") {
        return getFinalPrice(a) - getFinalPrice(b);
      }
      if (sortBy === "price-desc") {
        return getFinalPrice(b) - getFinalPrice(a);
      }
      if (sortBy === "discount") {
        return getDiscountPercent(b) - getDiscountPercent(a);
      }
      // Featured products first
      return Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
    });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE)
  );
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PRODUCTS_PER_PAGE;
  const visibleProducts = filteredProducts.slice(
    startIndex,
    startIndex + PRODUCTS_PER_PAGE
  );

  const goToPage = (pageNumber) => {
    setPage(pageNumber);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const clearFilters = () => {
    setSearch("");
    setSelectedCategory("All");
    setOffersOnly(false);
    setInStockOnly(false);
    setSortBy("discount");
    setPage(1);
  };

  const pillBaseClass =
    "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors";

  return (
    <div className="min-h-screen w-full bg-slate-50 pb-12">
      {/* Header + Filters */}
      <section className="w-full px-4 pt-8 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Marketplace Shop
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                {loading
                  ? "Loading products..."
                  : `Showing ${visibleProducts.length} of ${filteredProducts.length} products`}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {/* Search */}
              <div className="relative w-full sm:w-72">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <SearchIcon />
                </span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search product or store..."
                  aria-label="Search product or store"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              {/* Sort */}
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                aria-label="Sort products"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 sm:w-52"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category Pills */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setPage(1);
              }}
              className={`${pillBaseClass} ${
                selectedCategory === "All"
                  ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All
            </button>

            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setSelectedCategory(category);
                  setPage(1);
                }}
                className={`${pillBaseClass} ${
                  selectedCategory === category
                    ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {category}
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                setOffersOnly((prev) => !prev);
                setPage(1);
              }}
              aria-pressed={offersOnly}
              className={`${pillBaseClass} ${
                offersOnly
                  ? "bg-amber-500 text-white shadow-sm shadow-amber-500/20"
                  : "bg-amber-50 text-amber-700 hover:bg-amber-100"
              }`}
            >
              <BoltIcon />
              Offers Only
            </button>

            <button
              type="button"
              onClick={() => {
                setInStockOnly((prev) => !prev);
                setPage(1);
              }}
              aria-pressed={inStockOnly}
              className={`${pillBaseClass} ${
                inStockOnly
                  ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                  : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              }`}
            >
              In Stock Only
            </button>
          </div>
        </div>
      </section>

      {/* Products */}
      <section className="w-full px-4 pt-6 sm:px-6 lg:px-8">
        {/* Loading Skeleton */}
        {loading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: PRODUCTS_PER_PAGE }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
              >
                <div className="aspect-[4/3] animate-pulse bg-slate-200" />
                <div className="space-y-3 p-4">
                  <div className="h-3 w-1/3 animate-pulse rounded-full bg-slate-200" />
                  <div className="h-4 w-3/4 animate-pulse rounded-full bg-slate-200" />
                  <div className="h-3 w-1/2 animate-pulse rounded-full bg-slate-200" />
                  <div className="h-9 w-full animate-pulse rounded-xl bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-rose-200 bg-rose-50 px-6 py-12 text-center">
            <h2 className="text-base font-bold text-rose-700">
              Something went wrong
            </h2>
            <p className="mt-1 text-sm text-rose-600">{error}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-4 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && visibleProducts.length === 0 && (
          <div className="rounded-3xl border border-slate-200/80 bg-white px-6 py-12 text-center">
            <h2 className="text-base font-bold text-slate-900">
              No products found
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Try adjusting your search or filters to find what you need.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* Product Grid */}
        {!loading && !error && visibleProducts.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleProducts.map((product, index) => (
              <ProductCard
                key={product._id || product.id}
                product={product}
                index={index}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && totalPages > 1 && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>

            {Array.from({ length: totalPages }).map((_, index) => {
              const pageNumber = index + 1;

              return (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => goToPage(pageNumber)}
                  aria-current={currentPage === pageNumber ? "page" : undefined}
                  className={`h-10 w-10 rounded-xl text-sm font-bold transition-colors ${
                    currentPage === pageNumber
                      ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-emerald-400 hover:text-emerald-700"
                  }`}
                >
                  {pageNumber}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </section>
      <ToastContainer position="top-center" autoClose={1000} />
    </div>
  );
};

export default ShopPage;
