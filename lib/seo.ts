import type { Metadata } from "next";
import type { Project } from "./types";

export const SITE_URL = "https://www.divyapadma.com";

const SITE_NAME = "DPI";
const DESCRIPTION_LENGTH = 155;

// Real logo, also the source of the favicon set in app/. An absolute URL,
// since social crawlers fetch it directly.
const LOGO_IMAGE = {
  url: "https://ik.imagekit.io/divyapadma07/DPI-Logo-PNG.webp",
  width: 500,
  height: 500,
  alt: "DPI — Divya Padma Infosystem LLP",
};

export const SITE_OPEN_GRAPH = {
  title: "DPI | Discovering Landmarks, Delivering Trust",
  description:
    "DPI (Divya Padma Infosystem LLP) is a real estate channel partner helping you discover and secure landmark residential projects across Greater Noida, Ghaziabad, Aligarh, and Uttarakhand.",
  images: [LOGO_IMAGE],
};

/**
 * A page's own canonical and og:url. Set per page, never in the layout: an
 * inherited canonical would tell Google every page is a copy of that one.
 * The site-wide Open Graph fields are repeated because Next replaces a
 * parent's `openGraph` object outright instead of merging into it; pass
 * `share` to give a page its own title and description there and on its
 * Twitter card.
 */
export function pageUrlMetadata(path: string, share?: { title: string; description: string }): Metadata {
  return {
    alternates: { canonical: path },
    openGraph: { ...SITE_OPEN_GRAPH, ...share, url: path },
    ...(share && { twitter: { card: "summary", ...share, images: SITE_OPEN_GRAPH.images } }),
  };
}

/** First real paragraph of a description, cut at a word near 155 characters. */
function summarize(description: string) {
  const paragraphs = description
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  // Admins usually open with a short heading line; skip past it.
  const text = paragraphs.find((p) => p.length >= 60) ?? paragraphs.join(" ");
  if (text.length <= DESCRIPTION_LENGTH) return text;
  const cut = text.slice(0, DESCRIPTION_LENGTH - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:.–—-]+$/, "")}…`;
}

/** 1200x630 share image from the hero, or the DPI logo if there's no usable one. */
function shareImage(heroImage: string | null | undefined, alt: string) {
  let url: URL;
  try {
    url = new URL((heroImage ?? "").trim());
  } catch {
    return LOGO_IMAGE;
  }
  if (!/^https?:$/.test(url.protocol)) return LOGO_IMAGE;
  // Only ImageKit can resize; any other host's image is shared as it is.
  if (url.hostname !== "ik.imagekit.io") return { url: url.href, alt };

  url.searchParams.delete("tr");
  // JPEG, not auto-format: some apps' link previews can't show WebP/AVIF.
  const resize = "tr=w-1200,h-630,q-80,f-jpg";
  return { url: `${url.href}${url.search ? "&" : "?"}${resize}`, width: 1200, height: 630, alt };
}

/** Canonical, Open Graph and Twitter card for a project, all from its own fields. */
export function projectShareMetadata(project: Project): Metadata {
  const path = `/projects/${encodeURIComponent(project.slug)}`;
  const { area, city } = project.location;
  const title = project.title?.trim() || SITE_OPEN_GRAPH.title;
  const description =
    summarize(project.description ?? "") ||
    [project.configuration, area, city].filter(Boolean).join(", ") ||
    SITE_OPEN_GRAPH.description;
  const images = [shareImage(project.heroImage, title)];

  return {
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, url: path, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
