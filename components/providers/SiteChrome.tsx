// No "use client" here — this is pure composition (no hooks/handlers of
// its own), so it can stay a Server Component; every child it renders is
// already its own "use client" boundary (Preloader, SmoothScroll, etc.),
// which is what actually matters for where the client/server split lands.
import { Suspense } from "react";
import { getSiteSettings } from "@/lib/queries";
import SmoothScroll from "./SmoothScroll";
import PageTransition from "./PageTransition";
import ScrollProgressBar from "@/components/ui/ScrollProgressBar";
import Preloader from "@/components/ui/Preloader";
import GrainOverlay from "@/components/ui/GrainOverlay";
import WhatsAppButton from "@/components/ui/WhatsAppButton";
import LeadPopup from "@/components/forms/LeadPopup";

/** Fills the popup's trust line from the admin-managed homepage stats. */
async function LeadPopupWithStats() {
  const { stats } = await getSiteSettings();
  const families = stats.find((stat) => /famil/i.test(stat.label));
  return <LeadPopup trustLine={families && `Trusted by ${families.value} ${families.label.toLowerCase()}`} />;
}

/** Bundles every site-wide premium-interaction piece behind one import in the (site) root layout. */
export default function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Preloader />
      <SmoothScroll />
      <ScrollProgressBar />
      <GrainOverlay />
      <WhatsAppButton />
      {/* Suspense: the stats query must never hold up the page itself. */}
      <Suspense fallback={null}>
        <LeadPopupWithStats />
      </Suspense>
      <PageTransition>{children}</PageTransition>
    </>
  );
}
