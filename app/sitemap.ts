import type { MetadataRoute } from "next";
import { supabase } from "@/lib/supabase";

// Read live so projects/posts added via /admin show up without a redeploy.
export const dynamic = "force-dynamic";

const baseUrl = "https://www.divyapadma.com";

// Queries directly instead of using lib/queries.ts, whose mock-data
// fallback would list URLs that don't exist on the live site.
async function getSlugs(table: "projects" | "blog_posts"): Promise<string[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from(table).select("slug").order("slug");
  if (error) {
    console.error(`[sitemap] Couldn't load ${table} slugs:`, error.message);
    return [];
  }
  return data.map((row) => encodeURIComponent(row.slug));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projectSlugs, blogSlugs] = await Promise.all([getSlugs("projects"), getSlugs("blog_posts")]);

  return [
    { url: baseUrl, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/projects`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/about`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/blog`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/contact`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/careers`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/privacy-policy`, changeFrequency: "yearly", priority: 0.3 },
    ...projectSlugs.map((slug) => ({
      url: `${baseUrl}/projects/${slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...blogSlugs.map((slug) => ({
      url: `${baseUrl}/blog/${slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
