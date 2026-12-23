"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";

const MotionLink = motion.create(Link);

// Hero copy animates in one line at a time whenever a slide becomes active
const heroContentVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.09, delayChildren: 0.1 },
  },
};

const heroItemVariants = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: "easeOut" },
  },
};

const slides = [
  {
    badge: "Farm to Doorstep",
    title: "Freshness Delivered to Your Doorstep",
    description:
      "Up to 30% off on weekly organic vegetables, fruits, and dairy essentials.",
    buttonText: "Shop Now",
    href: "/shop",
    image:
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1400&q=80",
  },
  {
    badge: "Organic Selection",
    title: "Crisp Produce From Local Growers",
    description:
      "Support neighborhood farms while enjoying peak-season quality every day.",
    buttonText: "Explore Fresh Picks",
    href: "/shop",
    image:
      "https://images.unsplash.com/photo-1506617420156-8e4536971650?auto=format&fit=crop&w=1400&q=80",
  },
  {
    badge: "Express Delivery",
    title: "Groceries in Under 60 Minutes",
    description: "Checkout with SSLCommerz or Cash on Delivery.",
    buttonText: "Order Groceries",
    href: "/shop",
    image:
      "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=1400&q=80",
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

const HeroCarousel = () => {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="w-full px-4 py-6 sm:px-6 lg:px-8"
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {/* Hero Slider */}
        <div className="relative min-h-[340px] overflow-hidden rounded-3xl shadow-md md:col-span-2 sm:min-h-[420px] lg:min-h-[525px]">
          {slides.map((slide, index) => {
            const isActive = index === currentSlide;

            return (
              <div
                key={slide.badge}
                aria-hidden={!isActive}
                style={{ backgroundImage: `url(${slide.image})` }}
                className={`absolute inset-0 flex flex-col justify-center bg-slate-900 bg-cover bg-center px-6 py-10 transition-opacity duration-700 ease-in-out sm:px-10 lg:px-12 ${
                  isActive
                    ? "z-10 opacity-100"
                    : "pointer-events-none z-0 opacity-0"
                }`}
              >
                {/* Dark Overlay */}
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/55 to-slate-900/15" />

                <motion.div
                  className="relative max-w-xl text-white"
                  variants={heroContentVariants}
                  initial="hidden"
                  animate={isActive ? "show" : "hidden"}
                >
                  <motion.span
                    variants={heroItemVariants}
                    className="inline-block rounded-full bg-emerald-500 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white"
                  >
                    {slide.badge}
                  </motion.span>

                  <motion.h1
                    variants={heroItemVariants}
                    className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl"
                  >
                    {slide.title}
                  </motion.h1>

                  <motion.p
                    variants={heroItemVariants}
                    className="mt-3 max-w-md text-sm text-slate-200 sm:text-base"
                  >
                    {slide.description}
                  </motion.p>

                  <motion.div variants={heroItemVariants} className="mt-6">
                    <MotionLink
                      href={slide.href}
                      tabIndex={isActive ? 0 : -1}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ type: "spring", stiffness: 400, damping: 25 }}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition-colors hover:bg-emerald-600"
                    >
                      {slide.buttonText}
                      <ArrowRightIcon />
                    </MotionLink>
                  </motion.div>
                </motion.div>
              </div>
            );
          })}
        </div>

        {/* Promo Cards */}
        <div className="grid grid-cols-1 gap-5 md:col-span-2 md:grid-cols-2 lg:col-span-1 lg:grid-cols-1">
          {/* Flash Savings */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4, transition: { duration: 0.2, ease: "easeOut" } }}
            transition={{ duration: 0.45, delay: 0.12, ease: "easeOut" }}
            className="flex flex-col items-start justify-center rounded-3xl bg-gradient-to-br from-emerald-800 to-emerald-900 p-6 text-white shadow-lg shadow-emerald-900/10 sm:p-8"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700/70 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              <svg
                className="h-3 w-3 text-amber-300"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />
              </svg>
              Flash Savings
            </span>

            <h2 className="mt-4 text-xl font-extrabold leading-tight sm:text-2xl">
              Up to 30% Off
              <br />
              Organic Essentials
            </h2>

            <p className="mt-2 text-sm text-emerald-100">
              Use code <span className="font-extrabold text-white">FRESH10</span>{" "}
              at checkout.
            </p>

            <MotionLink
              href="/shop"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-50"
            >
              Shop Deals
              <ArrowRightIcon />
            </MotionLink>
          </motion.div>

          {/* Express Dispatch */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4, transition: { duration: 0.2, ease: "easeOut" } }}
            transition={{ duration: 0.45, delay: 0.2, ease: "easeOut" }}
            className="flex flex-col items-start justify-center rounded-3xl border border-amber-200 bg-amber-50 p-6 shadow-sm sm:p-8"
          >
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-700">
                Express Dispatch
              </span>

              <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                32 Stores Live
              </span>
            </div>

            <h2 className="mt-4 text-xl font-extrabold leading-tight text-slate-900 sm:text-2xl">
              Doorstep in
              <br />
              Under 45 Minutes
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              Packed fresh by verified local store managers.
            </p>

            <MotionLink
              href="/shop"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              className="mt-5 inline-flex items-center rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700"
            >
              Explore Marketplace
            </MotionLink>
          </motion.div>
        </div>
      </div>
    </motion.section>
  );
};

export default HeroCarousel;
