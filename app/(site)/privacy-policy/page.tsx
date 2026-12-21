import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import { getSiteSettings } from "@/lib/queries";
import { pageUrlMetadata } from "@/lib/seo";

// Content lives in the DB (site_settings.privacy_policy, editable at
// /admin/privacy-policy) — force-dynamic so an edit shows up immediately,
// same reasoning as the homepage (app/(site)/page.tsx) and every other
// admin-managed page in this app.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How DPI (Divya Padma Infosystem LLP) collects, uses, and protects the information you share with us.",
  ...pageUrlMetadata("/privacy-policy"),
};

interface PolicySection {
  id: string;
  heading: string;
  paragraphs: string[];
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terracotta-deep";

function slugify(heading: string) {
  return heading
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Deliberately not a Markdown renderer — just enough structure for a
 * non-technical admin to write in plain text: a blank line starts a new
 * paragraph, and a line starting with "## " becomes a section heading
 * (with or without a blank line after it). An opening "Last updated: ..."
 * line is pulled out and shown as a badge.
 * See lib/mock-data.ts defaultPrivacyPolicy for the format in practice.
 */
function parsePolicy(text: string) {
  // Textareas can submit CRLF line endings.
  const lines = text.replace(/\r\n?/g, "\n").trim().split("\n");
  const lastUpdated = /^last updated:/i.test(lines[0]) ? lines.shift()!.trim() : null;

  const intro: string[] = [];
  const sections: PolicySection[] = [];
  const usedIds = new Set<string>();
  let paragraph: string[] = [];

  function endParagraph() {
    if (paragraph.length === 0) return;
    (sections.at(-1)?.paragraphs ?? intro).push(paragraph.join("\n"));
    paragraph = [];
  }

  for (const line of lines) {
    if (line.startsWith("## ")) {
      endParagraph();
      const heading = line.slice(3).trim();
      const base = slugify(heading) || `section-${sections.length + 1}`;
      let id = base;
      for (let n = 2; usedIds.has(id); n++) id = `${base}-${n}`;
      usedIds.add(id);
      sections.push({ id, heading, paragraphs: [] });
    } else if (line.trim() === "") {
      endParagraph();
    } else {
      paragraph.push(line);
    }
  }
  endParagraph();

  return { lastUpdated, intro, sections };
}

// Email addresses and Indian mobile numbers (with or without +91). The
// capture group makes split() keep the matches, at the odd indexes.
const CONTACT_PATTERN = /([\w.+-]+@[\w-]+(?:\.[\w-]+)+|(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b)/;

function PolicyParagraph({ text }: { text: string }) {
  return (
    <p className="max-w-[68ch] whitespace-pre-line text-base leading-relaxed text-charcoal/80 sm:leading-8">
      {text.split(CONTACT_PATTERN).map((part, i) => {
        if (i % 2 === 0) return part;
        const digits = part.replace(/\D/g, "");
        const href = part.includes("@")
          ? `mailto:${part}`
          : `tel:+${digits.length === 10 ? `91${digits}` : digits}`;
        return (
          <a
            key={i}
            href={href}
            className={`rounded-sm text-charcoal underline decoration-terracotta/50 underline-offset-4 transition-colors hover:text-terracotta-deep motion-reduce:transition-none ${focusRing}`}
          >
            {part}
          </a>
        );
      })}
    </p>
  );
}

export default async function PrivacyPolicyPage() {
  const { privacyPolicy } = await getSiteSettings();
  const { lastUpdated, intro, sections } = parsePolicy(privacyPolicy);

  return (
    <>
      <PageHero
        eyebrow="Legal"
        title="Privacy Policy"
        description="How we collect, use, and protect the information you share with us."
      />

      <div className="mx-auto max-w-3xl px-5 py-12 break-words sm:px-6 sm:py-16 lg:py-20">
        {lastUpdated && (
          <p className="mb-8 inline-block rounded-full border border-sage/40 bg-sage/10 px-4 py-1.5 text-xs tracking-wide text-charcoal/80">
            {lastUpdated}
          </p>
        )}

        {sections.length > 0 && (
          <nav
            aria-labelledby="on-this-page"
            className="lg:rounded-2xl lg:border lg:border-line lg:bg-ivory lg:p-8"
          >
            <p id="on-this-page" className="mb-4 text-xs uppercase tracking-[0.25em] text-terracotta-deep">
              On this page
            </p>
            <ol className="flex flex-wrap gap-2 lg:grid lg:grid-cols-2 lg:gap-x-10 lg:gap-y-1">
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className={`block rounded-full border border-line bg-ivory px-3.5 py-2 text-[13px] text-charcoal transition-colors hover:border-terracotta hover:text-terracotta-deep motion-reduce:transition-none lg:rounded-sm lg:border-0 lg:bg-transparent lg:px-0 lg:text-sm ${focusRing}`}
                  >
                    {section.heading}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        {intro.length > 0 && (
          <div className="mt-10 space-y-5">
            {intro.map((text, i) => (
              <PolicyParagraph key={i} text={text} />
            ))}
          </div>
        )}

        <div className="mt-10 divide-y divide-line border-t border-line sm:mt-14">
          {sections.map((section) => (
            <section key={section.id} aria-labelledby={section.id} className="py-9 last:pb-0 sm:py-12">
              {/* Clears the sticky Navbar (76px, 88px from sm, 96px from lg). */}
              <h2
                id={section.id}
                className="font-display scroll-mt-28 text-2xl leading-snug text-charcoal sm:text-3xl lg:scroll-mt-32"
              >
                {section.heading}
              </h2>
              <div className="mt-4 space-y-5 sm:mt-5">
                {section.paragraphs.map((text, i) => (
                  <PolicyParagraph key={i} text={text} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
