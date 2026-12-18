import CategoryStrip from "@/components/home/CategoryStrip";
import FeaturedStores from "@/components/home/FeaturedStores";
import HeroCarousel from "@/components/home/HeroCarousel";
import HowItWorks from "@/components/home/HowItWorks";
import Specialoffers from "@/components/home/Specialoffers";
import WhyChooseUs from "@/components/home/WhyChooseUs";
import Image from "next/image";

export default function Home() {
  return (
   <>
   <HeroCarousel/>
   <CategoryStrip/>
   <Specialoffers/>
   <WhyChooseUs/>
   <FeaturedStores/>
   <HowItWorks/>
   </>
  );
}
