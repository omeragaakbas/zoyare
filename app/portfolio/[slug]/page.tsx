import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { projects } from "@/lib/content";
import { caseStudy, breadcrumbList } from "@/lib/jsonld";
import ProjectSchematic from "@/components/ProjectSchematic";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((p) => p.id === slug);
  if (!project) return {};
  return {
    title: project.title,
    description: project.short,
    alternates: { canonical: `https://zoyare.com/portfolio/${project.id}` },
    openGraph: {
      title: `${project.title} — Zoyare`,
      description: project.short,
      url: `https://zoyare.com/portfolio/${project.id}`,
    },
  };
}

export default async function CaseStudy({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = projects.find((p) => p.id === slug);
  if (!project) notFound();

  const index = projects.findIndex((p) => p.id === slug);
  const next = projects[index + 1] ?? projects[0];

  const jsonLd = [
    caseStudy({
      title: project.title,
      description: project.description,
      slug: project.id,
      client: project.client,
      year: project.year,
      tags: project.tags,
    }),
    breadcrumbList([
      { name: "Home", path: "/" },
      { name: "Portfolio", path: "/portfolio" },
      { name: project.title, path: `/portfolio/${project.id}` },
    ]),
  ];

  return (
    <div className="pt-28 md:pt-32 page-x pb-24">
      {jsonLd.map((ld, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }}
        />
      ))}
      <Link
        href="/portfolio"
        className="inline-block text-[15px] text-muted underline-offset-4 hover:text-primary hover:underline mb-8"
      >
        ← Portfolio
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-6 gap-y-10 items-start">
        <div className="lg:col-span-5 lg:pr-8">
          <h1 className="text-3xl md:text-[40px] tracking-tighter text-primary leading-[1.1] mb-5">
            {project.title}
          </h1>
          <p className="text-secondary leading-relaxed">{project.description}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 mt-8 text-[15px]">
            <dt className="text-muted">Client</dt>
            <dd className="text-primary">{project.client}</dd>
            <dt className="text-muted">Work</dt>
            <dd className="text-primary">{project.category}</dd>
            <dt className="text-muted">Year</dt>
            <dd className="text-primary">{project.year}</dd>
            <dt className="text-muted">Built with</dt>
            <dd className="text-primary">{project.stack.join(", ")}</dd>
          </dl>
        </div>
        <div className="lg:col-span-7 rounded-xl border border-border p-3 md:p-5 overflow-hidden">
          <ProjectSchematic id={project.id} className="w-full h-auto" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-10 gap-y-10 mt-16 pt-12 border-t border-border">
        {(
          [
            ["The problem", project.challenge],
            ["What was built", project.approach],
            ["The result", project.result],
          ] as const
        ).map(([title, text]) => (
          <div key={title}>
            <h2 className="text-xl tracking-tight text-primary mb-3">{title}</h2>
            <p className="text-[15px] text-secondary leading-relaxed">{text}</p>
          </div>
        ))}
      </div>

      <Link
        href={`/portfolio/${next.id}`}
        className="group flex items-baseline justify-between gap-6 mt-16 pt-6 border-t border-border"
      >
        <span>
          <span className="block text-sm text-muted mb-1">Next project, {next.client}</span>
          <span className="text-xl tracking-tight text-primary underline-offset-4 decoration-1 group-hover:underline">
            {next.title}
          </span>
        </span>
        <span aria-hidden="true" className="text-xl text-accent">→</span>
      </Link>
    </div>
  );
}
