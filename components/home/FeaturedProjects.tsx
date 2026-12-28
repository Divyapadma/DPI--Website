import { getFeaturedProjects } from "@/lib/queries";
import SectionHeading from "@/components/ui/SectionHeading";
import ScrollReveal from "@/components/ui/ScrollReveal";
import ProjectCard from "@/components/projects/ProjectCard";
import TiltCard from "@/components/ui/TiltCard";
import { BentoGrid, BentoItem } from "@/components/ui/BentoGrid";
import { ButtonLink } from "@/components/ui/Button";
import FeaturedShowcase from "@/components/home/FeaturedShowcase";

// Below lg only (mobile/tablet). Desktop uses FeaturedShowcase.
// Bento span pattern for however many featured projects exist: the first
// item gets a big 2x2 footprint, everything after fills single cells.
const SPAN = (i: number) => (i === 0 ? "lg:col-span-2 lg:row-span-2" : "lg:col-span-1 lg:row-span-1");

export default async function FeaturedProjects() {
  const featured = await getFeaturedProjects();

  // No published + featured projects yet (e.g. tables are still empty) —
  // skip the section entirely rather than showing an empty grid.
  if (featured.length === 0) return null;

  return (
    <section>
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-6 sm:py-20 lg:px-10 lg:pt-14 lg:pb-24">
        <ScrollReveal>
          <SectionHeading
            eyebrow="Our Portfolio"
            title="Featured Projects"
            description="A selection of landmark developments across our active markets."
          />
        </ScrollReveal>

        {/* Desktop hides this grid with zero height + invisible, not
            display:none: RevealImage's ScrollTriggers on display:none
            elements measure at 0, fire and kill themselves mid-refresh,
            which crashed other ScrollTriggers on the page (Testimonials).
            Only the <img> itself is display:none on desktop, so the lazy
            images are never fetched there while the trigger wrappers keep
            their layout. */}
        <BentoGrid className="mt-10 sm:mt-14 lg:invisible lg:mt-0 lg:h-0 lg:overflow-hidden lg:[&_img]:hidden">
          {featured.map((project, i) => (
            <BentoItem key={project.id} span={SPAN(i)}>
              <ScrollReveal delay={i * 0.1} className="h-full">
                <TiltCard className="h-full">
                  {/* This bento grid's columns (components/ui/BentoGrid.tsx)
                      aren't the same width as ProjectsExplorer's plain
                      grid, so ProjectCard's own default `sizes` (tuned for
                      that grid) would undersell how wide the first,
                      2-column-spanning card actually renders here. */}
                  <ProjectCard
                    project={project}
                    imageHeight={i === 0 ? "h-72 sm:h-80 lg:h-96" : "h-56"}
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

        <div className="mt-12 hidden lg:block">
          <FeaturedShowcase projects={featured} />
        </div>

        <div className="mt-10 flex justify-center sm:mt-14 lg:mt-12">
          <ButtonLink href="/projects" variant="outline" className="w-full sm:w-auto">
            View All Projects
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
