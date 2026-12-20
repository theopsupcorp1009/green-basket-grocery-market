"use client";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import CategoryStrip from "@/components/home/CategoryStrip";
import FeaturedStores from "@/components/home/FeaturedStores";
import FeatureProducts from "@/components/home/FeatureProducts";
import HeroCarousel from "@/components/home/HeroCarousel";
import HowItWorks from "@/components/home/HowItWorks";
import Specialoffers from "@/components/home/Specialoffers";
import WhyChooseUs from "@/components/home/WhyChooseUs";

export default function Home() {
  return (
   <>
   <HeroCarousel/>
   <CategoryStrip/>
   <Specialoffers/>
   <FeatureProducts/>
   <WhyChooseUs/>
   <FeaturedStores/>
   <HowItWorks/>
   <ToastContainer position="top-center" autoClose={1000} />
   </>
  );
}
