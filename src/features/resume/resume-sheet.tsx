import type { ReactNode } from "react";
import { StationButton } from "@/components/ui/station-button";
import { caseStudies } from "@/content/case-studies";
import { certifications, education } from "@/content/credentials";
import { roles } from "@/content/experience";
import { profile } from "@/content/profile";
import { sideProjects } from "@/content/side-projects";
import { site } from "@/content/site";
import { StationBar } from "@/features/navigation/station-bar";
import { cn } from "@/lib/cn";
import { yearSpan } from "@/lib/year-span";

const linkStyle = "underline decoration-dim underline-offset-4 hover:decoration-ink";

function displayUrl(url: string): string {
  const { hostname, pathname } = new URL(url);
  return `${hostname.replace(/^www\./, "")}${pathname}`.replace(/\/$/, "");
}

const contacts = [site.url, site.linkedin, site.github].map((url) => ({
  href: url,
  text: displayUrl(url),
}));

function SheetSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 print:gap-3">
      <h2 className="border-t-2 border-flap-edge pt-5 font-sign text-2xl tracking-[0.08em] text-dim uppercase break-after-avoid print:pt-3">
        {title}
      </h2>
      {children}
    </section>
  );
}

type EntryProps = {
  title: ReactNode;
  detail: string;
  period?: string;
  children?: ReactNode;
};

function Entry({ title, detail, period, children }: EntryProps) {
  return (
    <li className="flex break-inside-avoid flex-col gap-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h3 className="font-sign text-xl leading-tight tracking-[0.04em] uppercase">{title}</h3>
        {period ? (
          <span className="font-sign text-lg tracking-[0.06em] text-dim tabular-nums uppercase">
            {period}
          </span>
        ) : null}
      </div>
      <p className="text-sm text-dim">{detail}</p>
      {children}
    </li>
  );
}

function SheetHeader() {
  return (
    <header className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
        <h1 className="font-sign text-5xl leading-none tracking-[0.04em] uppercase">
          {profile.name}
        </h1>
        <div className="print:hidden">
          <StationButton variant="outline" href="/resume.pdf" download>
            {site.labels.downloadResume}
          </StationButton>
        </div>
      </div>
      <p className="text-lg">{profile.headline}</p>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-dim">
        <li>{profile.location}</li>
        <li>
          <a href={`mailto:${site.email}`} className={linkStyle}>
            {site.email}
          </a>
        </li>
        {contacts.map((contact) => (
          <li key={contact.href}>
            <a href={contact.href} className={linkStyle}>
              {contact.text}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-2 max-w-[75ch] leading-relaxed">{profile.summary}</p>
      <p className="text-sm text-dim">{profile.availability}</p>
    </header>
  );
}

function Experience() {
  return (
    <SheetSection title={site.labels.experience}>
      <ol className="flex flex-col gap-6 print:gap-3">
        {roles.map((role) => (
          <Entry
            key={role.id}
            title={role.employer}
            detail={`${role.title} · ${role.location}`}
            period={yearSpan(role.start, role.end, site.labels.present)}
          >
            <p className="max-w-[75ch] leading-relaxed">{role.summary}</p>
            <p className="text-sm text-dim">{role.stack.join(" · ")}</p>
          </Entry>
        ))}
      </ol>
    </SheetSection>
  );
}

function SelectedSystems() {
  return (
    <SheetSection title={site.labels.selectedSystems}>
      <ul className="flex flex-col gap-3 print:gap-1.5">
        {caseStudies.map((study) => (
          <Entry
            key={study.slug}
            title={
              <a href={new URL(`/work/${study.slug}`, site.url).href} className={linkStyle}>
                {study.title}
              </a>
            }
            detail={study.domain}
            period={yearSpan(study.period.start, study.period.end, site.labels.present)}
          />
        ))}
      </ul>
    </SheetSection>
  );
}

function SideProjects() {
  return (
    <SheetSection title={site.labels.sideProjects}>
      <ul className="flex flex-col gap-4 print:gap-2">
        {sideProjects.map((project) => (
          <Entry
            key={project.name}
            title={
              project.url ? (
                <a href={project.url} className={linkStyle}>
                  {project.name}
                </a>
              ) : (
                project.name
              )
            }
            detail={project.stack.join(" · ")}
          >
            <p className="max-w-[75ch] leading-relaxed">{project.summary}</p>
          </Entry>
        ))}
      </ul>
    </SheetSection>
  );
}

function Credentials() {
  return (
    <div className="grid gap-10 md:grid-cols-[3fr_2fr] print:grid-cols-[3fr_2fr] print:gap-8">
      <SheetSection title={site.labels.certifications}>
        <ul className="flex flex-col gap-3 print:gap-1.5">
          {certifications.map((certification) => (
            <Entry
              key={certification.name}
              title={
                <a href={certification.url} className={linkStyle}>
                  {certification.name}
                </a>
              }
              detail={certification.issuer}
              period={String(certification.year)}
            />
          ))}
        </ul>
      </SheetSection>
      <div className="flex flex-col gap-10 print:gap-4">
        <SheetSection title={site.labels.education}>
          <ul className="flex flex-col gap-3">
            {education.map((school) => (
              <Entry
                key={school.degree}
                title={school.degree}
                detail={school.school}
                period={yearSpan(String(school.start), String(school.end), site.labels.present)}
              />
            ))}
          </ul>
        </SheetSection>
        <SheetSection title={site.labels.languages}>
          <p>{profile.languages.join(" · ")}</p>
        </SheetSection>
      </div>
    </div>
  );
}

const sheetColumn = "mx-auto max-w-4xl px-4 md:px-10";

export function ResumeSheet() {
  return (
    <>
      <StationBar className={sheetColumn} />
      <main
        className={cn(
          "flex flex-col gap-10 py-10 md:py-14 print:max-w-none print:gap-5 print:p-0",
          sheetColumn,
        )}
      >
        <SheetHeader />
        <Experience />
        <SelectedSystems />
        <SideProjects />
        <Credentials />
      </main>
    </>
  );
}
