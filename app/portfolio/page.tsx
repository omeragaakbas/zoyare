import { projects } from "@/lib/content";
import type { Metadata } from "next";
import Link from "next/link";
import FadeIn from "@/components/animations/FadeIn";
import { StaggerContainer, StaggerItem } from "@/components/animations/Stagger";
import ProjectSchematic from "@/components/ProjectSchematic";

export const metadata: Metadata = {
  title: "Portfolio",
  description:
    "Zoyare projects: Siemens BuildingX connector, Workforce Management systems, mobile matching apps and freelancer invoicing automation. Enterprise to startup.",
  alternates: {
    canonical: "https://zoyare.com/portfolio",
  },
  openGraph: {
    title: "Portfolio — Zoyare Software Projects",
    description:
      "From Siemens enterprise integrations to product development. See how Zoyare builds custom software.",
    url: "https://zoyare.com/portfolio",
  },
};

export default function Portfolio() {
  return (
    <div className="pt-28 md:pt-32 page-x pb-24">
      <FadeIn className="mb-12 max-w-3xl">
        <h1 className="text-4xl md:text-5xl tracking-tighter text-primary leading-[1.05] mb-4">
          Projects by Zoyare
        </h1>
        <p className="text-lg text-secondary leading-relaxed">
          Integrations, back-ends, automations and products, from enterprise to a one-person practice.
        </p>
      </FadeIn>

      <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-12">
        {projects.map((project) => (
          <StaggerItem key={project.id}>
            <Link href={`/portfolio/${project.id}`} className="group block">
              <div className="rounded-xl border border-border bg-background p-3 md:p-5 overflow-hidden transition-colors duration-300 group-hover:border-muted/60">
                <ProjectSchematic id={project.id} className="w-full h-auto" />
              </div>
              <p className="text-sm text-muted mt-5 mb-1">
                {project.client}, {project.year}
              </p>
              <h2 className="text-xl tracking-tight text-primary leading-snug mb-2 underline-offset-4 decoration-1 group-hover:underline">
                {project.title}
              </h2>
              <p className="text-[15px] text-secondary leading-relaxed max-w-xl">{project.short}</p>
            </Link>
          </StaggerItem>
        ))}
      </StaggerContainer>
    </div>
  );
}
