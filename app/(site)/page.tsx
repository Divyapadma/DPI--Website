import type { Metadata } from "next";
import Hero from "@/components/home/Hero";
import StatsBar from "@/components/home/StatsBar";
import IntroSection from "@/components/home/IntroSection";
import FeaturedProjects from "@/components/home/FeaturedProjects";
import Testimonials from "@/components/home/Testimonials";
import CTASection from "@/components/home/CTASection";
import { CONTACT, LOGO_URL, SOCIALS } from "@/components/layout/site-info";
import { getSiteSettings } from "@/lib/queries";
import { pageUrlMetadata, SITE_URL } from "@/lib/seo";

const TITLE = "Property in Greater Noida West, Jewar & Uttarakhand | DPI";
const DESCRIPTION =
  "Divya Padma Infosystem (DPI) is a real estate channel partner helping you buy flats and plots in Greater Noida West, Jewar and Uttarakhand.";

// Admin Settings can replace both; empty fields keep the defaults above.
export async function generateMetadata(): Promise<Metadata> {
  const { homeSeoTitle, homeSeoDescription } = await getSiteSettings();
  const title = homeSeoTitle?.trim() || TITLE;
  const description = homeSeoDescription?.trim() || DESCRIPTION;
  return {
    // Absolute: the title already ends in "| DPI", so skip the layout's template.
    title: { absolute: title },
    description,
    ...pageUrlMetadata("/", { title, description }),
  };
}

const BUSINESS_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "RealEstateAgent",
  name: "Divya Padma Infosystem LLP",
  url: SITE_URL,
  logo: `${SITE_URL}${LOGO_URL}`,
  telephone: CONTACT.phoneHref.replace("tel:", ""),
  email: CONTACT.email,
  address: {
    "@type": "PostalAddress",
    streetAddress: "4th Floor, Artha Mart, F-417, Tech Zone IV, Amrapali Dream Valley",
    addressLocality: "Greater Noida",
    addressRegion: "Uttar Pradesh",
    postalCode: "201318",
    addressCountry: "IN",
  },
  hasMap: "https://maps.app.goo.gl/jCe6uuyJSy4eUmhs5",
  // Closed on Tuesday.
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    opens: "10:30",
    closes: "18:30",
  },
  areaServed: ["Greater Noida West", "Jewar", "Uttarakhand"].map((name) => ({ "@type": "Place", name })),
  sameAs: SOCIALS.map((social) => social.href),
};

// Deliberately not force-dynamic (this page used to be) — that forced a
// live Supabase round-trip (getSiteSettings + FeaturedProjects'
// getFeaturedProjects) on every single navigation to "/", including via
// the navbar logo — which is what made navigating *to* Home measurably
// slower than every other page, confirmed via client-side navigation
// timing (see app/(site)/projects/page.tsx for the same fix applied
// there first, with the full measurement methodology). Every mutation
// that touches what this page reads already calls revalidatePath("/")
// (lib/mutations.ts: createProject/updateProject/deleteProject,
// updateSiteSettings) — Next's on-demand-ISR pattern, same as the other
// listing pages. One trade-off, same as those: Next's client-side router
// cache can still hand a visitor who already prefetched "/" a copy up to
// ~5 minutes stale after an edit, before a fresh server round-trip.
export default async function Home() {
  const settings = await getSiteSettings();

  return (
    <>
      <Hero
        videoUrl={settings.heroVideoUrl}
        fallbackImageUrl={settings.heroFallbackImageUrl ?? "/images/placeholder-hero.svg"}
      />
      <StatsBar stats={settings.stats} />
      <IntroSection />
      <FeaturedProjects />
      <Testimonials />
      <CTASection />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(BUSINESS_JSON_LD).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
