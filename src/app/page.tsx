import { CustomerReviews } from "@/components/customer-reviews";
import { FeaturedCreators } from "@/components/featured-creators";
import { FeaturedTrendingProducts } from "@/components/featured-trending";
import { HomeHero } from "@/components/home-hero";
import { BecomeASeller, HowItWorks, WhyChoosePixelMart } from "@/components/home-extras";

export default function Home() {
  return (
    <>
      <HomeHero />
      <FeaturedTrendingProducts />
      <FeaturedCreators />
      <WhyChoosePixelMart />
      <CustomerReviews />
      <HowItWorks />
      <BecomeASeller />
    </>
  );
}
