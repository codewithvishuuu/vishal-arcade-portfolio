import { useParams } from "react-router-dom";
import { ExternalLink, ImageIcon } from "lucide-react";
import profile from "../data/profile.js";
import { PageHeader } from "../components/SiteChrome.jsx";
import PageMeta from "../components/PageMeta.jsx";
import { useOpenCommand } from "../lib/command.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { GitHubIcon } from "../components/BrandIcons.jsx";
import SkillIcon from "../components/SkillIcon.jsx";
import { StatusBadge } from "../components/ProjectCard.jsx";

const SKILL_ALIASES = { "Tailwind CSS": "Tailwind" };

export default function ProjectDetail() {
  const { slug } = useParams();
  const openCommand = useOpenCommand();
  const project = profile.projects.find((item) => item.id === slug);

  if (!project) {
    return (
      <>
        <PageMeta />
        <PageHeader title="Project not found" subtitle="Projects" fallback="/" backTo="/" onOpenCommand={openCommand} />
        <main id="main" className="main">
          <section className="section">
            <EmptyState
              icon={ImageIcon}
              title="That project is not in the archive"
              body="The link may be old, or this project has not been published yet."
              actionLabel="Back to all projects"
              actionTo="/projects"
            />
          </section>
        </main>
      </>
    );
  }

  const coverSrc = project.cover || project.image;
  const isLive = Boolean(project.liveUrl);
  const status = project.status || (isLive ? "Live" : "Open Source");

  return (
    <>
      <PageMeta />
      <PageHeader
        title={project.name}
        subtitle={`Projects/${project.name}`}
        fallback="/"
        backTo="/"
        onOpenCommand={openCommand}
        className="detail-masthead"
      />
      <main id="main" className="main project-detail">
        <section className="section detail-cover-section">
          <div className="detail-hero">
            <div className={`detail-cover ${coverSrc ? "" : "is-empty"}`}>
              {coverSrc ? (
                <img src={coverSrc} alt={project.coverAlt || project.imageAlt || project.name || "Project cover image"} decoding="async" />
              ) : (
                <div
                  className="detail-cover-placeholder"
                  style={{
                    background: `linear-gradient(140deg, hsl(${project.hue ?? 210} 48% 24%), hsl(${(project.hue ?? 210) + 40} 60% 10%))`,
                  }}
                >
                  <ImageIcon size={26} strokeWidth={1.3} aria-hidden="true" />
                  <span>{project.name}</span>
                </div>
              )}
            </div>
          </div>

          <div className="detail-linkbar" role="group" aria-label={`${project.name} links`}>
            {project.repoUrl ? (
              <a className="detail-cell" href={project.repoUrl} target="_blank" rel="noreferrer">
                <GitHubIcon size={15} /> Github
              </a>
            ) : (
              <span className="detail-cell is-disabled" aria-disabled="true">
                <GitHubIcon size={15} /> Github
              </span>
            )}
            {isLive ? (
              <a className="detail-cell" href={project.liveUrl} target="_blank" rel="noreferrer">
                <ExternalLink size={15} aria-hidden="true" /> Website
              </a>
            ) : (
              <span className="detail-cell is-disabled" aria-disabled="true">
                <ExternalLink size={15} aria-hidden="true" /> Website
              </span>
            )}
          </div>

          <div className="detail-info">
            <div className="detail-heading">
              <h2>{project.name}</h2>
              {status ? <StatusBadge status={status} /> : null}
            </div>
            <p className="detail-summary">{project.longDescription || project.description}</p>

            {project.stack?.length ? (
              <div className="detail-stack">
                <h2>Stack used</h2>
                <ul className="chip-row detail-stack-list">
                  {project.stack.map((tag) => (
                    <li key={tag} className="chip chip-static"><SkillIcon name={SKILL_ALIASES[tag] || tag} />{tag}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      </main>
    </>
  );
}
