import AiRecommendationSection from "@/components/AiRecommendationSection";
import BecomeSellerSection from "@/components/BecomeSellerSection";
import CustomerReviewsSection from "@/components/CustomerReviewsSection";
import FeaturedCreatorsSection from "@/components/FeaturedCreatorsSection";
import FeaturedProductsSection from "@/components/FeaturedProductsSection";
import HeroSection from "@/components/HeroSection";
import HowItWorksSection from "@/components/HowItWorksSection";
import TrendingProductsSection from "@/components/TrendingProductsSection";
import WhyChooseSection from "@/components/WhyChooseSection";

export default function Home() {
  return (
    <>
      <HeroSection />
      <FeaturedProductsSection />
      <AiRecommendationSection />
      <TrendingProductsSection />
      <FeaturedCreatorsSection />
      <WhyChooseSection />
      <CustomerReviewsSection />
      <HowItWorksSection />
      <BecomeSellerSection />
    </>
  );
}
