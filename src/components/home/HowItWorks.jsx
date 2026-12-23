"use client";

import Link from "next/link";
import { motion } from "motion/react";

const MotionLink = motion.create(Link);

const stepsContainerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.09, delayChildren: 0.1 },
  },
};

const stepVariants = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: "easeOut" },
  },
};

const steps = [
  {
    number: "01",
    title: "Browse Local Stores",
    description:
      "Explore verified neighborhood stores and compare fresh products by aisle.",
    icon: (
      <svg
        className="h-6 w-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 10v10h16V10M3 10l2-6h14l2 6" />
        <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
        <path d="M9 20v-5h6v5" />
      </svg>
    ),
  },
  {
    number: "02",
    title: "Fill Your Basket",
    description:
      "Add your favorite groceries to the cart and adjust quantities anytime.",
    icon: (
      <svg
        className="h-6 w-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L20 8H6" />
        <circle cx="9" cy="20" r="1.5" fill="currentColor" stroke="none" />
        <circle cx="17" cy="20" r="1.5" fill="currentColor" stroke="none" />
        <path d="M12 10v4M10 12h4" />
      </svg>
    ),
  },
  {
    number: "03",
    title: "Checkout Securely",
    description:
      "Add delivery details, apply coupons, and pay via SSLCommerz or Cash on Delivery.",
    icon: (
      <svg
        className="h-6 w-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20M6 15h4" />
      </svg>
    ),
  },
  {
    number: "04",
    title: "Track & Receive",
    description:
      "Follow live order updates while store managers pack and deliver your basket.",
    icon: (
      <svg
        className="h-6 w-6"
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
];

const HowItWorks = () => {
  return (
    <section className="w-full px-4 pb-6 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="rounded-3xl border border-slate-200/80 bg-white px-6 py-10 shadow-sm sm:px-8 lg:px-12"
      >
        {/* Heading */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Simple Steps
          </p>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            How GreenBasket Works
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            From browsing trusted local stores to fresh groceries at your door,
            it only takes four easy steps.
          </p>
        </div>

        {/* Steps */}
        <motion.div
          variants={stepsContainerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
          className="relative mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6"
        >
          {/* Dashed Connector (desktop) */}
          <div className="absolute left-[12.5%] right-[12.5%] top-7 hidden border-t border-dashed border-slate-200 lg:block" />

          {steps.map((step) => (
            <motion.div
              key={step.number}
              variants={stepVariants}
              className="relative flex flex-col items-center text-center"
            >
              <div className="relative z-10">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-white">
                  {step.icon}
                </span>
                <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                  {step.number}
                </span>
              </div>

              <h3 className="mt-4 text-sm font-bold text-slate-900">
                {step.title}
              </h3>
              <p className="mt-1 max-w-[230px] text-xs leading-relaxed text-slate-500">
                {step.description}
              </p>
            </motion.div>
          ))}
        </motion.div>

        {/* CTA */}
        <div className="mt-9 text-center">
          <MotionLink
            href="/shop"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
          >
            Start Shopping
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
          </MotionLink>
        </div>
      </motion.div>
    </section>
  );
};

export default HowItWorks;
