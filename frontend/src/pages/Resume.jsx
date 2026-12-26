import { useState } from "react";
import { Download, Printer, FileText, Minus, Plus, RotateCcw, ExternalLink } from "lucide-react";
import profile from "../data/profile.js";
import { PageHeader } from "../components/SiteChrome.jsx";
import { useOpenCommand } from "../lib/command.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { RichText } from "./Home.jsx";

export default function Resume() {
  const openCommand = useOpenCommand();
  const p = profile;
  const pdfUrl = p.resume.url;
  const [zoom, setZoom] = useState(100);
  const hasDetails = p.experience.length || p.projects.length || p.skills.some((group) => group.items.length);
  const fileLabel = p.resume.fileLabel || "Résumé.pdf";

  return (
    <>
      <PageHeader title="Resume" subtitle="Also on one page" onOpenCommand={openCommand} />
      <main id="main" className="main resume-page">
        <section className="section">
          <p className="page-lede resume-line">
            <RichText text={p.resume.line} />
          </p>

          {pdfUrl ? (
            <>
              <div className="pdf-toolbar">
                <span className="pdf-filename">{fileLabel}</span>
                <span className="pdf-tools">
                  <button type="button" onClick={() => setZoom((z) => z === 200 ? 150 : Math.max(50, z - 25))} aria-label="Zoom out" disabled={zoom <= 50}>
                    <Minus size={14} aria-hidden="true" />
                  </button>
                  <span className="pdf-zoom">{zoom}%</span>
                  <button type="button" onClick={() => setZoom((z) => z === 150 ? 200 : Math.min(200, z + 25))} aria-label="Zoom in" disabled={zoom >= 200}>
                    <Plus size={14} aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => setZoom(100)} aria-label="Reset zoom">
                    <RotateCcw size={14} aria-hidden="true" />
                  </button>
                  <a href={pdfUrl} target="_blank" rel="noopener noreferrer" aria-label="Open in new tab">
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </span>
                <a className="button button-amber" href={pdfUrl} target="_blank" rel="noopener noreferrer" download={pdfUrl.split("/").pop()?.split("?")[0] || "resume.pdf"}>
                  <Download size={14} aria-hidden="true" /> Download
                </a>
              </div>
              <div className="pdf-frame-wrap">
                <iframe
                  key={zoom}
                  className="pdf-frame"
                  title={fileLabel}
                  src={`${pdfUrl}#toolbar=0&navpanes=0&zoom=${zoom}`}
                />
              </div>
              <p className="resume-pdf-hint">PDF not showing on your phone? Use Download above.</p>
            </>
          ) : (
            <>
          <div className="resume-toolbar">
            <p className="small-label">Live résumé</p>
            <div className="cta-row cta-row-tight">
              <button className="button" type="button" onClick={() => window.print()}>
                <Printer size={13} aria-hidden="true" /> Print
              </button>
            </div>
          </div>

          <article className="resume-sheet">
            <header className="resume-head">
              <div>
                <h2>{p.identity.name}</h2>
                <p className="resume-role">{p.identity.role}</p>
              </div>
              <div className="resume-contact">
                {p.identity.location ? <span>{p.identity.location}</span> : null}
                {p.links.email ? <a href={`mailto:${p.links.email}`}>{p.links.email}</a> : null}
                {p.links.github ? (
                  <a href={p.links.github} target="_blank" rel="noreferrer">GitHub</a>
                ) : null}
                {p.links.linkedin ? (
                  <a href={p.links.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
                ) : null}
                {!p.identity.location && !p.links.email && !p.links.github && !p.links.linkedin ? (
                  <span className="muted">Contact details not added</span>
                ) : null}
              </div>
            </header>

            <p className="resume-headline">{p.resume.headline}</p>
            <p className="resume-summary">{p.resume.summary}</p>

            {!hasDetails ? (
              <EmptyState
                icon={FileText}
                title="The résumé is waiting for content"
                body="Experience, projects and skills will appear here as they are added."
                compact
              />
            ) : null}

            {p.experience.length ? (
              <section className="resume-block">
                <h3>Experience</h3>
                {p.experience.map((item) => (
                  <div className="resume-item" key={item.id}>
                    <div className="resume-item-head">
                      <strong>{item.role}{item.org ? ` · ${item.org}` : ""}</strong>
                      <span>{item.period}</span>
                    </div>
                    {item.summary ? <p>{item.summary}</p> : null}
                    {item.bullets?.length ? (
                      <ul className="bullet-list bullet-list-small">
                        {item.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                      </ul>
                    ) : null}
                  </div>
                ))}
              </section>
            ) : null}

            {p.projects.length ? (
              <section className="resume-block">
                <h3>Selected projects</h3>
                {p.projects.slice(0, 4).map((project) => (
                  <div className="resume-item" key={project.id}>
                    <div className="resume-item-head">
                      <strong>{project.name}</strong>
                      <span>{project.year}</span>
                    </div>
                    <p>{project.description}</p>
                  </div>
                ))}
              </section>
            ) : null}

            {p.skills.some((group) => group.items.length) ? (
              <section className="resume-block">
                <h3>Skills</h3>
                <div className="resume-skills">
                  {p.skills.filter((group) => group.items.length).map((group) => (
                    <p key={group.group}>
                      <strong>{group.group}:</strong> {group.items.join(", ")}
                    </p>
                  ))}
                </div>
              </section>
            ) : null}

            {p.education.length ? (
              <section className="resume-block">
                <h3>Education</h3>
                {p.education.map((item) => (
                  <div className="resume-item" key={`${item.school}-${item.period}`}>
                    <div className="resume-item-head">
                      <strong>{item.school}</strong>
                      <span>{item.period}</span>
                    </div>
                    <p>{item.degree}{item.detail ? ` — ${item.detail}` : ""}</p>
                  </div>
                ))}
              </section>
            ) : null}

            <p className="resume-footnote">
              This résumé is generated from the same content as the rest of the site, so it stays
              in sync wherever it is shared.
            </p>
          </article>
            </>
          )}
        </section>
      </main>
    </>
  );
}
