import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import type { Project } from "@/lib/types";
import { formatProjectPrice } from "@/lib/utils";
import ScrollReveal from "@/components/ui/ScrollReveal";

// Desktop-only (lg+) Featured Projects: one hero card on the left and the
// next projects as horizontal cards stacked on the right, the right column
// split into equal rows so its top and bottom line up with the hero's.
// Below lg the section keeps its original card grid (FeaturedProjects).
// No glass/backdrop-filter here: the hero's text sits on a dark overlay over
// the image, and the side cards' image and text are separate solid blocks,
// so there is no faded edge meeting a different background.

const STATUS_LABEL: Record<Project["status"], string> = {
  upcoming: "Upcoming",
  "under-construction": "Under Construction",
  ongoing: "Under Construction",
  completed: "Completed",
  "ready-to-move": "Ready to Move",
};

// At most 3 side cards; anything more is reached through "View All Projects".
const MAX_SIDE = 3;

const place = (p: Project) => `${p.location.area}, ${p.location.city}`;

function HeroCard({ project, sizes }: { project: Project; sizes: string }) {
  return (
    <Link
      href={`/projects/${project.slug}`}
      className={`group relative block h-full min-h-[560px] overflow-hidden rounded-2xl bg-charcoal shadow-soft transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-elevated`}
    >
      <Image
        src={project.heroImage}
        alt={`${project.title}, ${place(project)}`}
        fill
        sizes={sizes}
        className="object-cover transition-transform duration-700 group-hover:scale-105"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/45 to-charcoal/0" />
      <span className="absolute left-6 top-6 rounded-full bg-cream/90 px-3 py-1 text-[11px] uppercase tracking-[0.15em] text-terracotta">
        {STATUS_LABEL[project.status]}
      </span>
      <div className="absolute inset-x-0 bottom-0 p-8 text-cream">
        <h3 className="font-display text-3xl leading-tight xl:text-4xl">{project.title}</h3>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-cream/85">
          <MapPin size={15} className="shrink-0 text-terracotta-light" />
          {place(project)}
        </p>
        <div className="mt-5 flex items-end justify-between gap-4 border-t border-cream/20 pt-5">
          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <span className="text-sm text-cream/85">{project.configuration}</span>
            <span className="text-lg font-semibold text-terracotta-light">{formatProjectPrice(project)}</span>
          </div>
          <span className="flex shrink-0 items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-cream">
            View project
            <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

function SideCard({ project }: { project: Project }) {
  return (
    <Link
      href={`/projects/${project.slug}`}
      className="group flex h-full overflow-hidden rounded-2xl border border-line bg-ivory shadow-soft transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-elevated"
    >
      <div className="relative w-2/5 shrink-0 overflow-hidden bg-line">
        <Image
          src={project.heroImage}
          alt={`${project.title}, ${place(project)}`}
          fill
          sizes="(min-width: 1280px) 200px, 16vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center px-5 py-4">
        <span className="text-[11px] uppercase tracking-[0.15em] text-terracotta">{STATUS_LABEL[project.status]}</span>
        <div className="mt-1.5 flex items-start justify-between gap-2">
          <h3 className="font-display truncate text-lg leading-snug text-charcoal">{project.title}</h3>
          <ArrowUpRight
            size={18}
            className="mt-1 shrink-0 text-terracotta opacity-0 transition-opacity group-hover:opacity-100"
          />
        </div>
        <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-taupe">
          <MapPin size={13} className="shrink-0 text-terracotta" />
          <span className="truncate">{place(project)}</span>
        </p>
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
          <span className="text-taupe">{project.configuration}</span>
          <span className="font-semibold text-terracotta">{formatProjectPrice(project)}</span>
        </div>
      </div>
    </Link>
  );
}

export default function FeaturedShowcase({ projects, className = "" }: { projects: Project[]; className?: string }) {
  const [hero, ...rest] = projects;
  if (!hero) return null;

  // 1: one wide hero. 2: two equal hero cards side by side.
  if (rest.length === 0 || rest.length === 1) {
    return (
      <div className={`grid gap-6 ${rest.length ? "grid-cols-2" : "grid-cols-1"} ${className}`}>
        {projects.map((p, i) => (
          <ScrollReveal key={p.id} delay={i * 0.1} className="h-full">
            <HeroCard project={p} sizes={rest.length ? "50vw" : "100vw"} />
          </ScrollReveal>
        ))}
      </div>
    );
  }

  // 3+: hero + up to 3 stacked side cards in equal rows.
  const side = rest.slice(0, MAX_SIDE);
  return (
    <div className={`grid grid-cols-[3fr_2fr] gap-6 ${className}`}>
      <ScrollReveal className="h-full">
        <HeroCard project={hero} sizes="60vw" />
      </ScrollReveal>
      <div className="grid gap-6" style={{ gridTemplateRows: `repeat(${side.length}, minmax(0, 1fr))` }}>
        {side.map((p, i) => (
          <ScrollReveal key={p.id} delay={0.1 + i * 0.1} className="h-full">
            <SideCard project={p} />
          </ScrollReveal>
        ))}
      </div>
    </div>
  );
}
