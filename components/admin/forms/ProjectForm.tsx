"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { createProject, updateProject } from "@/lib/mutations";
import type { ProjectInput } from "@/lib/mappers";
import type { Project, ProjectFaq } from "@/lib/types";
import CharCount from "./CharCount";
import { DEFAULT_PROJECT_STATE, formatProjectPrice, PROJECT_STATES, slugify } from "@/lib/utils";

const MAX_FAQS = 10;

const STATUS_OPTIONS: Project["status"][] = ["upcoming", "under-construction", "ongoing", "completed", "ready-to-move"];

const inputClass =
  "focus-glow w-full min-h-[44px] rounded-xl border border-line bg-ivory px-4 py-2.5 text-base text-charcoal outline-none transition-colors placeholder:text-taupe/60";
const labelClass = "mb-1.5 block text-xs uppercase tracking-[0.1em] text-taupe";

function Hint({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 text-xs text-taupe">{children}</p>;
}

type PriceUnit = "L" | "Cr";

// Every price in this app is stored as a single "lakhs" number regardless
// of which unit the admin actually thinks in — these two functions are
// the only place that boundary is crossed, converting a stored lakhs
// value into an {amount, unit} pair a human can read/edit and back.
// Editing always redisplays in whichever unit formatINR (lib/utils.ts)
// would itself choose to *display* that value in (>=100L -> Cr) — not
// necessarily the unit originally typed in, since that's never stored
// (350 saved as "3.5 Cr" and 350 saved as "350 L" are the same number and
// intentionally indistinguishable later; picking the display-matching
// unit on reopen is the least surprising convention available).
function lakhsToAmountUnit(lakhs: number | undefined): { amount: string; unit: PriceUnit } {
  if (lakhs == null) return { amount: "", unit: "L" };
  if (lakhs >= 100) return { amount: trimFloat(lakhs / 100), unit: "Cr" };
  return { amount: trimFloat(lakhs), unit: "L" };
}

function amountUnitToLakhs(amount: string, unit: PriceUnit): number | undefined {
  const trimmed = amount.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  if (Number.isNaN(n)) return undefined;
  return unit === "Cr" ? n * 100 : n;
}

/** "3.4999999999999996" -> "3.5" — division introduces float noise a human editing the field shouldn't see. */
function trimFloat(n: number): string {
  return Number(n.toFixed(4)).toString();
}

export default function ProjectForm({ project }: { project?: Project }) {
  const router = useRouter();
  const isEdit = Boolean(project);
  const [status, setStatus] = useState<Project["status"]>(project?.status ?? "upcoming");
  const [featured, setFeatured] = useState(project?.featured ?? false);
  const [slug, setSlug] = useState(project?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const initialFrom = lakhsToAmountUnit(project?.priceFromLakhs);
  const initialTo = lakhsToAmountUnit(project?.priceToLakhs);
  const [priceFromAmount, setPriceFromAmount] = useState(initialFrom.amount);
  const [priceFromUnit, setPriceFromUnit] = useState<PriceUnit>(initialFrom.unit);
  const [priceToAmount, setPriceToAmount] = useState(initialTo.amount);
  const [priceToUnit, setPriceToUnit] = useState<PriceUnit>(initialTo.unit);
  const [priceDisplayOverride, setPriceDisplayOverride] = useState(project?.priceDisplayOverride ?? "");
  const [seoTitle, setSeoTitle] = useState(project?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(project?.seoDescription ?? "");
  const [faqs, setFaqs] = useState<ProjectFaq[]>(project?.faqs ?? []);

  function updateFaq(index: number, key: keyof ProjectFaq, value: string) {
    setFaqs((prev) => prev.map((f, i) => (i === index ? { ...f, [key]: value } : f)));
  }

  const priceFromLakhs = amountUnitToLakhs(priceFromAmount, priceFromUnit);
  const priceToLakhs = amountUnitToLakhs(priceToAmount, priceToUnit);
  const trimmedOverride = priceDisplayOverride.trim();
  const pricePreview = formatProjectPrice({
    priceFromLakhs,
    priceToLakhs,
    priceDisplayOverride: trimmedOverride || undefined,
  });

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    // Every other field on this form is required by its own `required`
    // attribute, checked natively before this handler even runs — this
    // one's a cross-field rule (at least one of two independent controls)
    // native HTML validation can't express, so it's checked here instead.
    if (priceFromLakhs == null && !trimmedOverride) {
      setError('Set a starting price, or a custom price label like "Price on Request" — at least one is required.');
      return;
    }

    setSubmitting(true);

    const form = new FormData(e.currentTarget);
    const lines = (key: string) =>
      String(form.get(key) ?? "")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

    const input: ProjectInput = {
      slug,
      title: String(form.get("title") ?? ""),
      city: String(form.get("city") ?? ""),
      area: String(form.get("area") ?? ""),
      state: String(form.get("state") || DEFAULT_PROJECT_STATE),
      mapEmbedUrl: String(form.get("mapEmbedUrl") ?? "") || undefined,
      status,
      priceFromLakhs,
      priceToLakhs,
      priceDisplayOverride: trimmedOverride || undefined,
      configuration: String(form.get("configuration") ?? ""),
      description: String(form.get("description") ?? ""),
      heroImage: String(form.get("heroImage") ?? ""),
      gallery: lines("gallery"),
      videoUrl: String(form.get("videoUrl") ?? "") || undefined,
      amenities: lines("amenities"),
      reraNumber: String(form.get("reraNumber") ?? "") || undefined,
      featured,
      seoTitle: seoTitle.trim() || undefined,
      seoDescription: seoDescription.trim() || undefined,
      // Items missing a question or an answer are dropped.
      faqs: faqs
        .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
        .filter((f) => f.question && f.answer),
    };

    const result = project ? await updateProject(project.id, input) : await createProject(input);
    setSubmitting(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    router.push("/admin/projects");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="glass-card space-y-4 rounded-2xl p-6 sm:p-7">
        <h2 className="font-display text-lg text-charcoal">Basics</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Title</label>
            <input
              name="title"
              required
              placeholder="La Residentia (880 Sq.Ft)"
              defaultValue={project?.title}
              onChange={(e) => !slugTouched && setSlug(slugify(e.target.value))}
              className={inputClass}
            />
            <Hint>
              Format: Project Name (Size Sq.Ft), e.g. La Residentia (880 Sq.Ft). Shown as the page heading and in share
              previews; the size in brackets is also used in the Google title.
            </Hint>
          </div>
          <div>
            <label className={labelClass}>Slug (URL)</label>
            <input
              name="slug"
              required
              placeholder="la-residentia-880-sqft"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value));
              }}
              className={inputClass}
            />
            <Hint>
              Lowercase letters, numbers and hyphens only, e.g. la-residentia-880-sqft. Changing it later changes the page
              URL, so set it once.
            </Hint>
          </div>
          <div>
            <label className={labelClass}>City</label>
            <input
              name="city"
              required
              placeholder="Greater Noida West"
              defaultValue={project?.location.city}
              className={inputClass}
            />
            <Hint>
              Used to build the Google title. Use the same spelling on every project, e.g. Greater Noida West.
            </Hint>
          </div>
          <div>
            <label className={labelClass}>Area</label>
            <input
              name="area"
              required
              placeholder="Techzone 4"
              defaultValue={project?.location.area}
              className={inputClass}
            />
            <Hint>
              Sector or locality only, without the city, e.g. Techzone 4. Used to build the Google title, so use the same
              spelling on every project.
            </Hint>
          </div>
          <div>
            <label className={labelClass}>State</label>
            <select
              name="state"
              defaultValue={project?.location.state || DEFAULT_PROJECT_STATE}
              className={inputClass}
            >
              {PROJECT_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <Hint>Select the state where this project is located. Used for search engines.</Hint>
          </div>
          <div>
            <label className={labelClass}>Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as Project["status"])}
              className={inputClass}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s === "ongoing" ? "ongoing (same as under construction)" : s.replace(/-/g, " ")}
                </option>
              ))}
            </select>
            <Hint>
              Current construction stage, e.g. under construction. Shown on the project card and page, and used by the Projects page
              filter.
            </Hint>
          </div>
          <div>
            <label className={labelClass}>Configuration</label>
            <input
              name="configuration"
              required
              placeholder="2 BHK + 2T"
              defaultValue={project?.configuration}
              className={inputClass}
            />
            <Hint>
              Used to build the Google title and description. Use the same spelling everywhere, e.g. 2 BHK + 2T. Put the
              size in the Title, not here.
            </Hint>
          </div>
          <div className="space-y-4 rounded-xl border border-line p-4 sm:col-span-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Starting Price</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="75"
                    value={priceFromAmount}
                    onChange={(e) => setPriceFromAmount(e.target.value)}
                    className={`${inputClass} flex-1`}
                  />
                  <select
                    value={priceFromUnit}
                    onChange={(e) => setPriceFromUnit(e.target.value as PriceUnit)}
                    className={`${inputClass} w-28 shrink-0`}
                  >
                    <option value="L">Lakh</option>
                    <option value="Cr">Crore</option>
                  </select>
                </div>
                <Hint>
                  Lowest price, number only, then pick the unit, e.g. 75 Lakh. Also used by the Projects page budget
                  filter.
                </Hint>
              </div>
              <div>
                <label className={labelClass}>Max Price (optional — for a range)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="1.2"
                    value={priceToAmount}
                    onChange={(e) => setPriceToAmount(e.target.value)}
                    className={`${inputClass} flex-1`}
                  />
                  <select
                    value={priceToUnit}
                    onChange={(e) => setPriceToUnit(e.target.value as PriceUnit)}
                    className={`${inputClass} w-28 shrink-0`}
                  >
                    <option value="L">Lakh</option>
                    <option value="Cr">Crore</option>
                  </select>
                </div>
                <Hint>
                  Highest price, e.g. 1.2 Crore, shown as a range with the starting price. Leave empty for a single price.
                </Hint>
              </div>
            </div>
            <div>
              <label className={labelClass}>Custom Price Label (optional)</label>
              <input
                placeholder="Price on Request"
                value={priceDisplayOverride}
                onChange={(e) => setPriceDisplayOverride(e.target.value)}
                className={inputClass}
              />
              <Hint>
                Replaces the price shown everywhere with this exact text, e.g. Price on Request. A starting price above
                still works for the budget filter.
              </Hint>
            </div>
            <p className="text-sm text-taupe">
              Preview: <span className="font-semibold text-terracotta">{pricePreview}</span>
            </p>
          </div>
          <div>
            <label className={labelClass}>RERA No. (optional)</label>
            <input
              name="reraNumber"
              placeholder="UPRERAPRJ123456"
              defaultValue={project?.reraNumber}
              className={inputClass}
            />
            <Hint>
              Official RERA number only, e.g. UPRERAPRJ123456. Leave empty if not available.
            </Hint>
          </div>
          <div>
            <label className={labelClass}>Map Embed URL (optional)</label>
            <input
              name="mapEmbedUrl"
              placeholder='<iframe src="https://www.google.com/maps/embed?..."></iframe>'
              defaultValue={project?.location.mapEmbedUrl}
              className={inputClass}
            />
            <Hint>
              On Google Maps: Share &rarr; Embed a map &rarr; Copy HTML. Pasting the whole snippet is fine; only the link
              inside it is used.
            </Hint>
          </div>
        </div>
        <div>
          <label className={labelClass}>Description</label>
          <textarea
            name="description"
            required
            rows={4}
            placeholder="La Residentia offers 2 BHK + 2T homes of 880 sq. ft. in Techzone 4, Greater Noida West, with a clubhouse and swimming pool."
            defaultValue={project?.description}
            className={inputClass}
          />
          <Hint>
            The first paragraph is used for share previews, so put the key details in the first 150 characters. Leave a
            blank line between paragraphs.
          </Hint>
        </div>
        <div>
          <label className={labelClass}>SEO Title</label>
          <input
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
            placeholder="La Residentia 2 BHK, 880 sq. ft. in Techzone 4, Greater Noida | DPI"
            className={inputClass}
          />
          <CharCount text={seoTitle} guide={60} />
          <Hint>
            Optional. The page title shown in Google and in share previews, used exactly as written. Leave blank to
            build it automatically from the title, configuration, area and city. Aim for about 60 characters.
          </Hint>
        </div>
        <div>
          <label className={labelClass}>SEO Description</label>
          <textarea
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
            rows={3}
            placeholder="2 BHK + 2T homes of 880 sq. ft. at La Residentia, Techzone 4, Greater Noida West. Talk to DPI for details and a site visit."
            className={inputClass}
          />
          <CharCount text={seoDescription} guide={155} />
          <Hint>
            Optional. The summary shown under the title in Google and in share previews. Leave blank to build it
            automatically. Aim for about 155 characters. The text on the project page doesn&apos;t change.
          </Hint>
        </div>
        <div>
          <label className="flex w-fit items-center gap-2 text-sm text-charcoal">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-4 w-4 accent-terracotta"
            />
            Feature on homepage
          </label>
          <Hint>
            Tick to also show this project in the homepage&apos;s featured section, e.g. for a new launch.
          </Hint>
        </div>
      </div>

      <div className="glass-card space-y-4 rounded-2xl p-6 sm:p-7">
        <h2 className="font-display text-lg text-charcoal">Media &amp; Amenities</h2>
        <p className="text-xs text-taupe">
          Paste full ImageKit URLs — images are hosted on ImageKit, not uploaded here.
        </p>
        <div>
          <label className={labelClass}>Hero Image URL</label>
          <input
            name="heroImage"
            required
            placeholder="https://ik.imagekit.io/.../photo.jpg"
            defaultValue={project?.heroImage}
            className={inputClass}
          />
          <Hint>
            ImageKit URL only, a landscape image (.jpg, .png, .webp), not a video. Used at the top of the page and as
            the share preview image, so keep the building near the center.
          </Hint>
        </div>
        <div>
          <label className={labelClass}>Gallery Image URLs (one per line)</label>
          <textarea
            name="gallery"
            rows={4}
            placeholder={"https://ik.imagekit.io/.../photo-1.jpg\nhttps://ik.imagekit.io/.../photo-2.jpg"}
            defaultValue={project?.gallery.join("\n")}
            className={inputClass}
          />
          <Hint>
            ImageKit image URLs, one per line, e.g. interiors, amenities and floor plans. Shown in the page gallery in
            this order.
          </Hint>
        </div>
        <div>
          <label className={labelClass}>Walkthrough Video URL (optional)</label>
          <input
            name="videoUrl"
            placeholder="https://www.youtube.com/watch?v=... or https://ik.imagekit.io/.../walkthrough.mp4"
            defaultValue={project?.videoUrl}
            className={inputClass}
          />
          <Hint>
            A YouTube link (full or youtu.be) or a direct .mp4 link. Shown as a click-to-play player.
          </Hint>
        </div>
        <div>
          <label className={labelClass}>Amenities (one per line)</label>
          <textarea
            name="amenities"
            rows={4}
            placeholder={"Infinity Pool\nClubhouse\n24x7 Security"}
            defaultValue={project?.amenities.join("\n")}
            className={inputClass}
          />
          <Hint>
            One amenity per line, short names only, e.g. Clubhouse. Shown as a list on the project page.
          </Hint>
        </div>
      </div>

      <div className="glass-card space-y-4 rounded-2xl p-6 sm:p-7">
        <h2 className="font-display text-lg text-charcoal">FAQs</h2>
        <p className="text-xs text-taupe">
          Optional, up to {MAX_FAQS}. Shown as a &ldquo;Frequently Asked Questions&rdquo; section on the project page.
          Items with an empty question or answer aren&apos;t saved.
        </p>
        {faqs.map((faq, i) => (
          <div key={i} className="space-y-3 rounded-xl border border-line p-4">
            <div>
              <label className={labelClass}>Question {i + 1}</label>
              <input
                value={faq.question}
                onChange={(e) => updateFaq(i, "question", e.target.value)}
                placeholder="What is the price range?"
                className={inputClass}
              />
              <Hint>Short questions people really ask, e.g. What is the price range? Is it RERA registered?</Hint>
            </div>
            <div>
              <label className={labelClass}>Answer {i + 1}</label>
              <textarea
                value={faq.answer}
                onChange={(e) => updateFaq(i, "answer", e.target.value)}
                rows={3}
                placeholder="2 BHK homes start at ₹71 Lakh. Talk to DPI for the latest price sheet."
                className={inputClass}
              />
              <Hint>Keep answers factual and up to date, and change them when prices or status change.</Hint>
            </div>
            <button
              type="button"
              onClick={() => setFaqs((prev) => prev.filter((_, j) => j !== i))}
              className="inline-flex min-h-[44px] items-center gap-2 text-sm text-taupe transition-colors hover:text-red-500"
            >
              <Trash2 size={16} />
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          disabled={faqs.length >= MAX_FAQS}
          onClick={() => setFaqs((prev) => [...prev, { question: "", answer: "" }])}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line px-5 py-2 text-sm text-charcoal transition-colors hover:border-terracotta hover:text-terracotta disabled:opacity-50"
        >
          <Plus size={16} />
          Add FAQ
        </button>
        {faqs.length >= MAX_FAQS && <Hint>That&apos;s the maximum of {MAX_FAQS} FAQs.</Hint>}
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-terracotta px-7 py-3 text-sm uppercase tracking-[0.15em] text-cream transition-colors hover:bg-terracotta-soft disabled:opacity-60"
        >
          {submitting ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {isEdit ? "Save Changes" : "Create Project"}
        </button>
      </div>
    </form>
  );
}
