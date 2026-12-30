import CustomerReviewsSection from "@/components/CustomerReviewsSection";
import FeaturedCreatorsSection from "@/components/FeaturedCreatorsSection";
import FeaturedProductsSection from "@/components/FeaturedProductsSection";
import HeroSection from "@/components/HeroSection";
import TrendingProductsSection from "@/components/TrendingProductsSection";
import WhyChooseSection from "@/components/WhyChooseSection";

export default function Home() {
  return (
    <>
      <HeroSection />
      <FeaturedProductsSection />
      <TrendingProductsSection />
      <FeaturedCreatorsSection />
      <WhyChooseSection />
      <CustomerReviewsSection />
    </>
  );
}
