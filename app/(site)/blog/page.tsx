import type { Metadata } from "next";
import { Newspaper } from "lucide-react";
import PageHero from "@/components/ui/PageHero";
import ScrollReveal from "@/components/ui/ScrollReveal";
import BlogCard from "@/components/blog/BlogCard";
import TiltCard from "@/components/ui/TiltCard";
import { BentoGrid, BentoItem } from "@/components/ui/BentoGrid";
import { getBlogPosts } from "@/lib/queries";
import { pageUrlMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Blog",
  description: "Real estate insights and market updates from the DPI research desk.",
  ...pageUrlMetadata("/blog"),
};

// Deliberately not force-dynamic — see app/(site)/projects/page.tsx for
// the full reasoning (same fix, same measured cause: this page and
// /careers had the identical live-Supabase-round-trip-per-navigation
// issue). getBlogPosts's own createBlogPost/updateBlogPost/
// deleteBlogPost (lib/mutations.ts) already call revalidatePath("/blog").

// First post gets a big footprint, the rest fill single cells.
const SPAN = (i: number) => (i === 0 ? "lg:col-span-2 lg:row-span-2" : "lg:col-span-1 lg:row-span-1");

export default async function BlogPage() {
  const blogPosts = await getBlogPosts();

  return (
    <>
      <PageHero
        eyebrow="DPI Journal"
        title="Insights & Market Updates"
        description="Perspectives on real estate trends, buyer guides, and updates from across our projects."
      />
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-6 sm:py-14 lg:px-10 lg:py-16">
        {blogPosts.length > 0 ? (
          <BentoGrid>
            {blogPosts.map((post, i) => (
              <BentoItem key={post.id} span={SPAN(i)}>
                <ScrollReveal delay={i * 0.1} className="h-full">
                  <TiltCard className="h-full">
                    <BlogCard
                      post={post}
                      imageHeight={i === 0 ? "h-72 lg:h-96" : "h-48"}
                      sizes={
                        i === 0
                          ? "(min-width: 1024px) 66vw, (min-width: 640px) 50vw, 100vw"
                          : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      }
                    />
                  </TiltCard>
                </ScrollReveal>
              </BentoItem>
            ))}
          </BentoGrid>
        ) : (
          <p className="flex items-center gap-2 text-sm text-taupe">
            <Newspaper size={16} className="text-terracotta" />
            No articles published yet — check back soon.
          </p>
        )}
      </section>
    </>
  );
}
