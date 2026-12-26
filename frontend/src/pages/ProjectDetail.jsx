import { Link, useParams } from "react-router-dom";
import { ArrowUpRight, ExternalLink, ImageIcon } from "lucide-react";
import profile from "../data/profile.js";
import { PageHeader } from "../components/SiteChrome.jsx";
import { useOpenCommand } from "../lib/command.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { GitHubIcon } from "../components/BrandIcons.jsx";
import SkillIcon from "../components/SkillIcon.jsx";

export default function ProjectDetail() {
  const { projectId } = useParams();
  const openCommand = useOpenCommand();
  const project = profile.projects.find((item) => item.id === projectId);

  if (!project) {
    return (
      <>
        <PageHeader title="Project not found" subtitle="Projects" fallback="/projects" backTo="/" onOpenCommand={openCommand} />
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
  const linkCells = [
    project.repoUrl && (
      <a key="repo" className="detail-cell" href={project.repoUrl} target="_blank" rel="noreferrer">
        <GitHubIcon size={13} /> Github
      </a>
    ),
    project.liveUrl && (
      <a key="live" className="detail-cell" href={project.liveUrl} target="_blank" rel="noreferrer">
        <ExternalLink size={13} aria-hidden="true" /> Website
      </a>
    ),
  ].filter(Boolean);
  while (linkCells.length < 3) linkCells.push(<span key={`empty-${linkCells.length}`} className="detail-cell is-empty" aria-hidden="true" />);

  return (
    <>
      <PageHeader
        title={project.name}
        subtitle={`Projects/${project.name}`}
        fallback="/projects"
        backTo="/"
        onOpenCommand={openCommand}
        className="detail-masthead"
      />
      <main id="main" className="main project-detail">
        <section className="section detail-cover-section">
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

          <div className="detail-linkbar">{linkCells}</div>

          <div className="detail-heading">
            <h2>{project.name}</h2>
            {project.status ? (
              <span className={`detail-status ${project.status === "Live" ? "is-live" : ""}`}>
                <span aria-hidden="true" />
                {project.status}
              </span>
            ) : null}
          </div>
          <p className="detail-summary">{project.longDescription || project.description}</p>

          {project.stack?.length ? (
            <div className="detail-stack">
              <h2>Stack used</h2>
              <ul className="chip-row chip-row-small">
                {project.stack.map((tag) => (
                  <li key={tag} className="chip chip-static"><SkillIcon name={tag} />{tag}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        {project.details?.length ? (
          <section className="section">
            <div className="detail-blocks">
              {project.details.map((detail, index) => (
                <article key={detail.title} className="detail-block">
                  <span className="detail-index">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h3>{detail.title}</h3>
                    <p>{detail.body}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <section className="section detail-footer">
          <Link className="text-link" to="/projects">
            ← Back to all projects
          </Link>
          {project.liveUrl ? (
            <a className="text-link" href={project.liveUrl} target="_blank" rel="noreferrer">
              Open live <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          ) : null}
        </section>
      </main>
    </>
  );
}
