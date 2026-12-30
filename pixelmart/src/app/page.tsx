import FeaturedCreatorsSection from "@/components/FeaturedCreatorsSection";
import FeaturedProductsSection from "@/components/FeaturedProductsSection";
import HeroSection from "@/components/HeroSection";
import TrendingProductsSection from "@/components/TrendingProductsSection";

export default function Home() {
  return (
    <>
      <HeroSection />
      <FeaturedProductsSection />
      <TrendingProductsSection />
      <FeaturedCreatorsSection />
    </>
  );
}
