import Link from "next/link";

const offers = [
  {
    id: "organic-hass-avocados",
    name: "Organic Hass Avocados",
    store: "Valley Organics",
    category: "Fruits",
    unit: "500g",
    price: 2.99,
    oldPrice: 3.99,
    rating: "5.0",
    reviews: 2,
    image:
      "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=600&q=80",
  },
  {
    id: "fresh-strawberries",
    name: "Fresh Strawberries",
    store: "Valley Organics",
    category: "Fruits",
    unit: "500g",
    price: 3.49,
    oldPrice: 4.2,
    rating: "5.0",
    reviews: 1,
    image:
      "https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=600&q=80",
  },
  {
    id: "organic-whole-milk",
    name: "Organic Whole Milk",
    store: "GreenFresh Market",
    category: "Dairy & Eggs",
    unit: "1L",
    price: 1.99,
    oldPrice: 2.49,
    rating: "4.7",
    reviews: 21,
    image:
      "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=600&q=80",
  },
  {
    id: "baby-spinach-bunch",
    name: "Baby Spinach Bunch",
    store: "Valley Organics",
    category: "Vegetables",
    unit: "250g",
    price: 1.49,
    oldPrice: 1.99,
    rating: "4.6",
    reviews: 19,
    image:
      "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=600&q=80",
  },
];

const ArrowRightIcon = () => (
  <svg
    className="h-4 w-4"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const CartIcon = () => (
  <svg
    className="h-4 w-4"
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <path d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM3 2h2.2c.4 0 .8.3.9.7L6.4 4H21a1 1 0 0 1 1 1.2l-1.6 8.1a2 2 0 0 1-2 1.7H8.4a2 2 0 0 1-2-1.6L4.1 4H3V2Z" />
  </svg>
);

const HeartIcon = () => (
  <svg
    className="h-3.5 w-3.5"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z" />
  </svg>
);

const StarIcon = () => (
  <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor">
    <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21.1 7 14.2l-5-4.9 6.9-1L12 2Z" />
  </svg>
);

const Specialoffers = () => {
  return (
    <section className="w-full px-4 pb-6 sm:px-6 lg:px-8">
      <div className="rounded-3xl bg-slate-900 p-5 sm:p-8 lg:p-10">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-400">
              <svg
                className="h-3 w-3"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8Z" />
                <circle cx="7" cy="7" r="1.5" fill="currentColor" stroke="none" />
              </svg>
              Today&apos;s Market Markdowns
            </span>

            <h2 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
              Special Offers
            </h2>
          </div>

          <Link
            href="/shop"
            className="inline-flex w-fit items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-600"
          >
            View All Deals
            <ArrowRightIcon />
          </Link>
        </div>

        {/* Offer Cards */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {offers.map((product) => {
            const discount = Math.round(
              ((product.oldPrice - product.price) / product.oldPrice) * 100
            );

            return (
              <article
                key={product.id}
                className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition-shadow hover:shadow-lg"
              >
                {/* Image */}
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />

                  <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
                    <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 shadow-sm">
                      {product.store}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                        -{discount}%
                      </span>
                      <button
                        type="button"
                        aria-label={`Add ${product.name} to wishlist`}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm transition-colors hover:text-rose-500"
                      >
                        <HeartIcon />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Details */}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">
                      {product.category}
                    </span>
                    <span className="flex items-center gap-1 text-xs">
                      <StarIcon />
                      <span className="font-semibold text-amber-500">
                        {product.rating}
                      </span>
                      <span className="text-slate-400">({product.reviews})</span>
                    </span>
                  </div>

                  <h3 className="mt-1 text-sm font-bold text-slate-900">
                    {product.name}
                  </h3>

                  <p className="mt-1 text-xs">
                    <span className="text-slate-500">{product.unit}</span>
                    <span className="mx-1 text-slate-400">•</span>
                    <span className="font-semibold text-emerald-600">
                      In Stock
                    </span>
                  </p>

                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-lg font-extrabold text-slate-900">
                        ${product.price.toFixed(2)}
                      </span>
                      <span className="text-xs text-slate-400 line-through">
                        ${product.oldPrice.toFixed(2)}
                      </span>
                    </div>

                    <Link
                      href={`/products/${product.id}`}
                      className="text-xs font-semibold text-emerald-700 transition-colors hover:text-emerald-800"
                    >
                      View Details
                    </Link>
                  </div>

                  <button
                    type="button"
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
                  >
                    <CartIcon />
                    Add to Cart
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Specialoffers;
