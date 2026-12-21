import type { Metadata } from "next";
import type { Project } from "./types";

export const SITE_URL = "https://www.divyapadma.com";

const SITE_NAME = "DPI";
const DESCRIPTION_LENGTH = 155;
const TITLE_LENGTH = 75; // the whole <title>, TITLE_SUFFIX included
const TITLE_SUFFIX = " | DPI"; // title template in app/(site)/layout.tsx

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

const SIZE = String.raw`\d[\d,.]*(?:[-–]\d[\d,.]*)?\s*(?:sq(?:uare)?\.?\s*(?:ft|feet|foot|yds?|yards?|m|mts?|mtrs?|met(?:er|re)s?)|gaj)(?![a-z])\.?`;
const BRACKETED_SIZE = new RegExp(String.raw`[([]\s*([^()[\]]*?${SIZE}[^()[\]]*?)\s*[)\]]`, "i");
const BARE_SIZE = new RegExp(String.raw`(?<![\w.])(${SIZE})`, "i");

const tidy = (text: string | null | undefined) => (text ?? "").replace(/\s+/g, " ").trim();

/** "La Residentia (880 Sq.Ft)" -> name and size. Brackets are optional; so is the size. */
function splitSize(text: string) {
  const match = text.match(BRACKETED_SIZE) ?? text.match(BARE_SIZE);
  if (!match) return { rest: text, size: "" };
  const rest = tidy(text.replace(match[0], " ")).replace(/^[\s,|–—-]+|[\s,|–—-]+$/g, "");
  return { rest, size: tidy(match[1]) };
}

/** Name, size and the rest of what search titles are built from, however the admin typed them. */
function searchFields(project: Project) {
  const fromTitle = splitSize(tidy(project.title));
  const fromConfiguration = splitSize(tidy(project.configuration));
  // The slug is always there, so an unusable title still gives a name.
  const fromSlug = splitSize(project.slug.replace(/-+/g, " ").replace(/\b[a-z]/g, (c) => c.toUpperCase()));
  return {
    name: fromTitle.rest || fromSlug.rest || project.slug,
    // There's no size column: it's in the title, or failing that the configuration.
    size: fromTitle.size || fromConfiguration.size,
    configuration: fromConfiguration.rest,
    area: tidy(project.location.area),
    city: tidy(project.location.city),
  };
}

/** "2 BHK + Study + 2T" -> "2 BHK". Anything without a leading BHK part is kept whole. */
function shortConfiguration(configuration: string) {
  const first = configuration.split("+")[0].trim();
  return /BHK/i.test(first) ? first : configuration;
}

/** Full text if it fits, else without the city, else without the area too. */
function fitLocation(area: string, city: string, maxLength: number, write: (location: string) => string) {
  const full = write([area, city].filter(Boolean).join(", "));
  if (full.length <= maxLength) return full;
  const withArea = write(area || city);
  return withArea.length <= maxLength ? withArea : write("");
}

/** First candidate no earlier project uses. The last one holds the slug, which is unique. */
function firstUnused(candidates: string[], used: Set<string>) {
  const text = candidates.find((c) => !used.has(c.toLowerCase())) ?? candidates[candidates.length - 1];
  used.add(text.toLowerCase());
  return text;
}

/**
 * A project's <title> (before the layout's "| DPI") and meta description,
 * never the same as another project's. `projects` is every project, newest
 * first, as getProjects() returns them: on a clash the older one keeps the
 * plain text and the newer one is told apart, so adding a project never
 * changes the title of a page that's already cached or indexed.
 */
export function projectSearchMetadata(project: Project, projects: Project[]): { title: string; description: string } {
  const usedTitles = new Set<string>();
  const usedDescriptions = new Set<string>();
  const older = projects.slice(projects.findIndex((p) => p.slug === project.slug) + 1).reverse();
  let result = { title: "", description: "" };

  for (const p of [...older, project]) {
    const { name, size, configuration, area, city } = searchFields(p);

    const location = [area, city].filter(Boolean).join(", ");
    const writeTitle = (config: string, place: string) => {
      const lead = [[name, config].filter(Boolean).join(" "), size].filter(Boolean).join(", ");
      return place ? `${lead} in ${place}` : lead;
    };
    const bhk = shortConfiguration(configuration);
    const fullTitle = writeTitle(bhk, location);
    // Too long: drop the area, never the city.
    const title = fullTitle.length + TITLE_SUFFIX.length <= TITLE_LENGTH ? fullTitle : writeTitle(bhk, city);

    // "Plots" or "3 BHK Villas" already say what they are; "2 BHK" needs "homes".
    const isNamed = /\b(?:plots?|land|shops?|offices?|villas?|apartments?|flats?|homes?|houses?|floors?|studios?)\b/i;
    const kind = !configuration ? "Property" : isNamed.test(configuration) ? configuration : `${configuration} homes`;
    const writeDescription = (place: string) =>
      `${kind}${size && ` of ${size}`} at ${[name, place].filter(Boolean).join(", ")}. Talk to DPI for details and a site visit.`;
    const description = fitLocation(area, city, DESCRIPTION_LENGTH, writeDescription);

    // On a clash, first put back what was left out (configuration, area), then add the slug.
    result = {
      title: firstUnused(
        [title, writeTitle(configuration, city || area), writeTitle(configuration, location), `${title} (${p.slug})`],
        usedTitles
      ),
      description: firstUnused(
        [description, writeDescription(location), `${description} Ref: ${p.slug}`],
        usedDescriptions
      ),
    };
  }
  return result;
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
