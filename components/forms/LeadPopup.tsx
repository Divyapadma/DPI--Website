"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Loader2, MessageCircle, X } from "lucide-react";
import { sendGTMEvent } from "@next/third-parties/google";
import { CONTACT } from "@/components/layout/site-info";
import { submitLead } from "@/lib/actions";
import { cn } from "@/lib/utils";

const SHOW_DELAY_MS = 3000;
const SUCCESS_CLOSE_MS = 8000;
const DAY_MS = 24 * 60 * 60 * 1000;
const SNOOZE_KEY = "dpi-lead-popup-snoozed-until"; // localStorage: timestamp
const SESSION_KEY = "dpi-lead-popup-shown"; // sessionStorage: "1"
const EXCLUDED_ROUTES = ["/contact", "/careers", "/privacy-policy"];
const LOOKING_FOR = ["Apartment", "Plot", "Not sure yet"];
const CALL_TIMES = ["Morning", "Afternoon", "Evening"];
const WHATSAPP_HREF = `${CONTACT.whatsappHref}?text=${encodeURIComponent("Hi, I just requested a call back on your website.")}`;

type Status = "idle" | "submitting" | "success" | "error";

// Storage access throws when the browser blocks it (strict privacy modes).
function canShow() {
  try {
    if (sessionStorage.getItem(SESSION_KEY) === "1") return false;
    return Date.now() >= Number(localStorage.getItem(SNOOZE_KEY) ?? 0);
  } catch {
    return true;
  }
}

function markShown() {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {}
}

function snooze(days: number) {
  try {
    localStorage.setItem(SNOOZE_KEY, String(Date.now() + days * DAY_MS));
  } catch {}
}

/** Returns the bare 10-digit Indian mobile number, or null if it isn't one. */
function parseIndianPhone(input: string) {
  const digits = input.replace(/\D/g, "").replace(/^(?:91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

// The h1's text, set as an attribute by app/(site)/projects/[slug]/page.tsx.
const PROJECT_NAME_ATTR = "data-project-name";

function subscribeToProjectName(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.body, { childList: true, subtree: true, attributeFilter: [PROJECT_NAME_ATTR] });
  return () => observer.disconnect();
}

function readProjectName() {
  return document.querySelector(`[${PROJECT_NAME_ATTR}]`)?.getAttribute(PROJECT_NAME_ATTR) || null;
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep";

/** Optional single-select; clicking the selected chip clears it. */
function ChipGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div role="group" aria-label={label}>
      <p className="text-[11px] leading-4 text-charcoal/80">{label}</p>
      <div className="mt-1 flex gap-1.5">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(value === option ? "" : option)}
            className={cn(
              "h-7 rounded-full border px-3 text-xs transition-colors motion-reduce:transition-none",
              value === option
                ? "border-sage-deep bg-sage-deep text-ivory"
                : "border-line bg-paper text-charcoal hover:border-sage-deep",
              focusRing
            )}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Non-blocking "request a call back" card: stacked above the WhatsApp
 * button on desktop, where it stays clear of the Hero's heading and CTAs;
 * bottom-left on tablets; a short bottom sheet on mobile. Deliberately no scrim, focus trap or focus stealing — the page stays
 * fully usable. Renders nothing until its client-side timer fires, so it's
 * never in the server HTML.
 */
export default function LeadPopup({ trustLine }: { trustLine?: string }) {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [phoneInvalid, setPhoneInvalid] = useState(false);
  const [lookingFor, setLookingFor] = useState("");
  const [callTime, setCallTime] = useState("");
  // Backs up the session flag when sessionStorage is unavailable.
  const shownRef = useRef(false);

  const allowed = !EXCLUDED_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));

  const projectSlug = pathname.match(/^\/projects\/([^/]+)/)?.[1];
  const pageProjectName = useSyncExternalStore(subscribeToProjectName, readProjectName, () => null);
  const projectName = projectSlug ? pageProjectName : null;

  // Navigated to an excluded page while open — close during render.
  if (open && !allowed) setOpen(false);

  useEffect(() => {
    if (!allowed || shownRef.current) return;
    const timer = setTimeout(() => {
      if (!canShow()) return;
      shownRef.current = true;
      markShown();
      setOpen(true);
      sendGTMEvent({ event: "popup_view", form_location: "popup" });
    }, SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [allowed]);

  const dismiss = useCallback(() => {
    setOpen(false);
    // Closing the thank-you state isn't a dismissal, and mustn't shorten its snooze.
    if (status === "success") return;
    snooze(7);
    sendGTMEvent({ event: "popup_dismiss", form_location: "popup" });
  }, [status]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, dismiss]);

  useEffect(() => {
    if (status !== "success") return;
    const timer = setTimeout(() => setOpen(false), SUCCESS_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [status]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "submitting") return;

    const form = new FormData(e.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const phone = parseIndianPhone(String(form.get("phone") ?? ""));

    setPhoneInvalid(Boolean(name) && !phone);
    if (!name || !phone) {
      setStatus("error");
      setError(name ? "Please enter a valid 10-digit mobile number." : "Please enter your name.");
      return;
    }

    setStatus("submitting");
    setError("");
    const message = [
      "[Popup] Callback request",
      `Page: ${pathname}`,
      lookingFor && `Looking for: ${lookingFor}`,
      callTime && `Best time: ${callTime}`,
    ]
      .filter(Boolean)
      .join(" | ");

    try {
      const result = await submitLead({
        name,
        email: "",
        phone: `+91 ${phone}`,
        message,
        source: "website",
        form_type: "contact",
        project_slug: projectSlug,
      });
      if (!result.ok) {
        setStatus("error");
        setError(result.message);
        return;
      }
    } catch {
      setStatus("error");
      setError("We couldn't send your request. Please check your connection and try again.");
      return;
    }

    snooze(30);
    setStatus("success");
    sendGTMEvent({
      event: "generate_lead",
      form_type: "contact",
      form_location: "popup",
      project_slug: projectSlug ?? "",
      looking_for: lookingFor,
      call_time: callTime,
    });
  }

  // Matches LeadForm: text-base stops iOS zooming on focus, 44px touch targets.
  const inputClass =
    "focus-glow w-full min-h-[44px] rounded-xl border border-line bg-paper py-2 text-base text-charcoal outline-none transition-[border-color,box-shadow] duration-300 placeholder:text-taupe motion-reduce:transition-none";
  const hidden = reduceMotion ? { opacity: 0 } : { opacity: 0, y: 32 };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="false"
          aria-label="Request a call back"
          initial={hidden}
          animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          exit={hidden}
          transition={{ duration: reduceMotion ? 0.2 : 0.45, ease: [0.22, 1, 0.36, 1] }}
          // z: above the WhatsApp button (40), below the navbar (50) and drawers (90+).
          // lg:bottom clears the WhatsApp button (32px offset + 64px tall).
          // Solid ivory unless the browser supports backdrop-filter.
          className="fixed inset-x-0 bottom-0 z-[45] overflow-hidden rounded-t-2xl border border-charcoal/10 bg-ivory shadow-[0_2px_8px_-2px_rgba(46,42,38,0.12),0_24px_56px_-16px_rgba(46,42,38,0.35)] backdrop-blur-xl supports-[backdrop-filter:blur(1px)]:bg-ivory/88 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-[380px] sm:rounded-2xl lg:bottom-28 lg:left-auto lg:right-8 lg:w-[340px]"
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-terracotta-deep via-terracotta to-terracotta-light"
          />
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close"
            className={cn(
              "absolute right-1 top-1 z-10 flex h-11 w-11 items-center justify-center rounded-full text-charcoal/70 transition-colors hover:text-terracotta-deep motion-reduce:transition-none",
              focusRing
            )}
          >
            <X size={18} aria-hidden="true" />
          </button>

          <div className="max-h-[40svh] overflow-y-auto px-4 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3.5 sm:max-h-[calc(100svh-13rem)]">
            {status === "success" ? (
              <div role="status" className="flex flex-col items-center px-6 py-2 text-center lg:py-6">
                <svg viewBox="0 0 48 48" fill="none" className="h-10 w-10 text-sage-deep lg:h-12 lg:w-12" aria-hidden="true">
                  <motion.circle
                    cx="24"
                    cy="24"
                    r="21"
                    stroke="currentColor"
                    strokeWidth="2"
                    initial={reduceMotion ? false : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                  />
                  <motion.path
                    d="M15 24.5l6.5 6.5L33.5 18"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={reduceMotion ? false : { pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 0.35, delay: 0.45, ease: "easeOut", opacity: { duration: 0.01, delay: 0.45 } }}
                  />
                </svg>
                <p className="font-display mt-2.5 text-lg leading-snug text-charcoal lg:mt-4 lg:text-xl">
                  Thank you, our team will call you shortly.
                </p>
                <a
                  href={WHATSAPP_HREF}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-sage-deep/50 px-5 text-sm text-sage-deep transition-colors hover:bg-sage/10 motion-reduce:transition-none lg:mt-4",
                    focusRing
                  )}
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  Chat on WhatsApp now
                </a>
              </div>
            ) : (
              <>
                <p className="font-display line-clamp-2 pr-10 text-lg leading-snug text-charcoal">
                  {projectName ? `Interested in ${projectName}?` : "Looking for your next home?"}
                </p>
                {trustLine && <p className="mt-0.5 hidden text-xs text-sage-deep lg:block">{trustLine}</p>}

                <form onSubmit={handleSubmit} noValidate className="mt-2.5">
                  <div className="grid grid-cols-[4fr_5fr] gap-2">
                    <input
                      name="name"
                      required
                      autoComplete="name"
                      placeholder="Name"
                      aria-label="Name"
                      className={cn(inputClass, "px-3")}
                    />
                    <div className="relative">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-base text-charcoal/70"
                      >
                        +91
                      </span>
                      <input
                        name="phone"
                        required
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="Phone"
                        aria-label="Phone, 10-digit Indian mobile number"
                        aria-invalid={phoneInvalid}
                        aria-describedby={error ? "lead-popup-error" : undefined}
                        className={cn(inputClass, "pl-12 pr-2")}
                      />
                    </div>
                  </div>

                  {error && (
                    <p id="lead-popup-error" role="alert" className="mt-1.5 text-xs text-red-700">
                      {error}
                    </p>
                  )}

                  <div className="mt-2.5 hidden space-y-2 lg:block">
                    <ChipGroup label="Looking for" options={LOOKING_FOR} value={lookingFor} onChange={setLookingFor} />
                    <ChipGroup label="Best time to call" options={CALL_TIMES} value={callTime} onChange={setCallTime} />
                  </div>

                  <div className="mt-2.5 flex items-center gap-3 lg:mt-3">
                    <button
                      type="submit"
                      disabled={status === "submitting"}
                      className={cn(
                        "inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-terracotta px-3 text-xs uppercase tracking-[0.1em] text-cream transition-all duration-300 hover:bg-terracotta-deep hover:shadow-[0_8px_20px_-8px_rgba(125,74,50,0.6)] disabled:opacity-60 motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none",
                        focusRing
                      )}
                    >
                      {status === "submitting" && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                      Request a Call Back
                    </button>
                    <button
                      type="button"
                      onClick={dismiss}
                      className={cn(
                        "min-h-[44px] shrink-0 rounded-sm text-sm text-charcoal/80 underline decoration-charcoal/25 underline-offset-4 transition-colors hover:text-terracotta-deep motion-reduce:transition-none",
                        focusRing
                      )}
                    >
                      Maybe later
                    </button>
                  </div>

                  <p className="mt-2 text-[11px] leading-snug text-charcoal/80">
                    By submitting, you agree to be contacted by DPI via phone, WhatsApp or email. See our{" "}
                    <Link
                      href="/privacy-policy"
                      className={cn("rounded-sm underline underline-offset-2 hover:text-terracotta-deep", focusRing)}
                    >
                      Privacy Policy
                    </Link>
                    .
                  </p>
                </form>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
