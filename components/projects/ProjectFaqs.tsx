"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { ProjectFaq } from "@/lib/types";

/**
 * FAQ accordion. Every answer is in the HTML from the start (hidden, not
 * left out), so search engines can read it while it's closed.
 */
export default function ProjectFaqs({ faqs }: { faqs: ProjectFaq[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const baseId = useId();

  return (
    <div className="glass-card mt-4 divide-y divide-line rounded-2xl">
      {faqs.map((faq, i) => {
        const isOpen = open === i;
        const answerId = `${baseId}-answer-${i}`;
        return (
          <div key={i}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={answerId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex min-h-[44px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-base text-charcoal transition-colors hover:text-terracotta focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-terracotta motion-reduce:transition-none sm:px-6"
              >
                <span>{faq.question}</span>
                <ChevronDown
                  size={18}
                  aria-hidden="true"
                  className={`shrink-0 text-terracotta transition-transform duration-300 motion-reduce:transition-none ${isOpen ? "rotate-180" : ""}`}
                />
              </button>
            </h3>
            <div id={answerId} hidden={!isOpen} className="px-5 pb-5 sm:px-6">
              <p className="whitespace-pre-line text-sm leading-relaxed text-taupe sm:text-base">{faq.answer}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
