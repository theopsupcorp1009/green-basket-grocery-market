import CategoryStrip from "@/components/home/CategoryStrip";
import HeroCarousel from "@/components/home/HeroCarousel";
import Specialoffers from "@/components/home/Specialoffers";
import Image from "next/image";

export default function Home() {
  return (
   <>
   <HeroCarousel/>
   <CategoryStrip/>
   <Specialoffers/>
   </>
  );
}
