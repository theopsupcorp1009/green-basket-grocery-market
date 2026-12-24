"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const stripVariants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: "easeOut", staggerChildren: 0.05 },
  },
};

const pillVariants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
};

const CategoryStrip = () => {
  // Approved categories come from MongoDB; "All" is only a storefront label.
  const [categoryNames, setCategoryNames] = useState([]);

  useEffect(() => {
    let cancelled = false;

    const loadCategories = async () => {
      try {
        const response = await fetch(`${API_URL}/api/categories`);

        if (!response.ok) {
          throw new Error("Failed to fetch categories");
        }

        const data = await response.json();

        if (cancelled) return;

        const names = Array.isArray(data?.categories)
          ? data.categories
              .map((category) => category?.name)
              .filter(Boolean)
          : [];
        setCategoryNames(names);
      } catch {
        if (!cancelled) {
          setCategoryNames([]);
        }
      }
    };

    loadCategories();

    return () => {
      cancelled = true;
    };
  }, []);

  const categories = ["All", ...categoryNames];

  return (
    <section className="w-full px-4 pb-4 sm:px-6 lg:px-8">
      <motion.div
        variants={stripVariants}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.3 }}
        className="flex items-center rounded-2xl border border-slate-200 bg-white px-3 py-3 shadow-sm sm:px-5"
      >
        {/* Aisles Label (desktop) */}
        <div className="hidden shrink-0 items-center gap-2 border-r border-slate-200 pr-4 md:flex">
          <svg
            className="h-4 w-4 text-emerald-600"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
            <circle cx="9" cy="7" r="2" fill="white" />
            <circle cx="15" cy="12" r="2" fill="white" />
            <circle cx="8" cy="17" r="2" fill="white" />
          </svg>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Aisles
          </span>
        </div>

        {/* Categories */}
        <div className="flex w-full items-center gap-3 overflow-x-auto px-1 md:pl-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categories.map((category) => (
            <motion.button
              key={category}
              type="button"
              variants={pillVariants}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              className="shrink-0 whitespace-nowrap rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-500 hover:text-emerald-700 sm:px-5 sm:py-2.5"
            >
              {category}
            </motion.button>
          ))}
        </div>
      </motion.div>
    </section>
  );
};

export default CategoryStrip;
