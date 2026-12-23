"use client";

import Link from "next/link";
import { motion } from "motion/react";

const MotionLink = motion.create(Link);

const featureContainerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
};

const featureCardVariants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: "easeOut" },
  },
};

const features = [
  {
    title: "Fresh & Quality Products",
    description:
      "Hand-picked organic produce sourced daily from verified farms.",
    cardClass: "border-emerald-100 bg-emerald-50",
    iconClass: "bg-emerald-600",
    icon: (
      <svg
        className="h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M11 20A7 7 0 0 1 4 13c0-5 4-9 9-9 4 0 7 3 7 7a7 7 0 0 1-7 7h-2Z" />
        <path d="M11 20c0-5 2-9 6-12" />
      </svg>
    ),
  },
  {
    title: "Affordable Prices",
    description:
      "Transparent store pricing with coupons and weekly markdowns.",
    cardClass: "border-amber-200 bg-amber-50",
    iconClass: "bg-amber-500",
    icon: (
      <svg
        className="h-5 w-5"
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
    ),
  },
  {
    title: "Fast Home Delivery",
    description: "Live order status tracking from store confirmation to doorstep.",
    cardClass: "border-sky-100 bg-sky-50",
    iconClass: "bg-sky-500",
    icon: (
      <svg
        className="h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 6h11v10H3zM14 9h4l3 3v4h-7V9Z" />
        <circle cx="7" cy="18" r="2" fill="currentColor" stroke="none" />
        <circle cx="17" cy="18" r="2" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    title: "Secure Payment System",
    description: "Pay safely with SSLCommerz or Cash on Delivery.",
    cardClass: "border-purple-100 bg-purple-50",
    iconClass: "bg-purple-600",
    icon: (
      <svg
        className="h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 3 4 6v6c0 5 3.4 8.2 8 9 4.6-.8 8-4 8-9V6l-8-3Z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
];

const steps = [
  {
    number: "01",
    title: "Explore & Ask AI",
    description:
      "Filter by aisle, compare local stores, or generate weekly lists with Gemini AI.",
  },
  {
    number: "02",
    title: "Apply Coupon & Pay",
    description:
      "Enter your delivery address and pay securely via SSLCommerz or Cash on Delivery.",
  },
  {
    number: "03",
    title: "Track & Receive",
    description:
      "Managers pack your order and update fulfillment status in real time.",
  },
];

const WhyChooseUs = () => {
  return (
    <section className="w-full px-4 pb-6 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Why Choose GreenBasket */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8 lg:col-span-2"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Platform Promise
          </p>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Why Choose GreenBasket?
          </h2>

          <motion.div
            variants={featureContainerVariants}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.2 }}
            className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            {features.map((feature) => (
              <motion.div
                key={feature.title}
                variants={featureCardVariants}
                whileHover={{
                  y: -4,
                  transition: { duration: 0.2, ease: "easeOut" },
                }}
                className={`rounded-2xl border p-5 ${feature.cardClass}`}
              >
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl text-white ${feature.iconClass}`}
                >
                  {feature.icon}
                </span>
                <h3 className="mt-4 text-sm font-bold text-slate-900 sm:text-base">
                  {feature.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>

        {/* How GreenBasket Works */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
          className="flex flex-col rounded-3xl bg-gradient-to-br from-emerald-800 to-emerald-900 p-6 text-white shadow-lg shadow-emerald-900/10 sm:p-8"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-200">
            Simple Workflow
          </p>
          <h2 className="mt-2 text-2xl font-extrabold text-white">
            How GreenBasket Works
          </h2>

          <div className="mt-6 space-y-5">
            {steps.map((step) => (
              <div key={step.number} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-emerald-400/60 bg-emerald-700/40 text-xs font-bold text-white">
                  {step.number}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-white">{step.title}</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-emerald-100">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
            className="mt-auto pt-8"
          >
            <MotionLink
              href="/register"
              className="block w-full rounded-lg bg-white px-4 py-2.5 text-center text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-50 sm:text-sm"
            >
              Create Free Account
            </MotionLink>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

export default WhyChooseUs;
