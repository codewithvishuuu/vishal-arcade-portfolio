import { FolderGit2 } from "lucide-react";
import profile from "../data/profile.js";
import { PageHeader } from "../components/SiteChrome.jsx";
import PageMeta from "../components/PageMeta.jsx";
import { useOpenCommand } from "../lib/command.jsx";
import { ProjectGrid } from "../components/ProjectCard.jsx";
import EmptyState from "../components/EmptyState.jsx";

export default function Projects() {
  const openCommand = useOpenCommand();

  return (
    <>
      <PageMeta />
      <PageHeader
        title="All Projects"
        subtitle="Full Project Archive"
        backTo="/"
        onOpenCommand={openCommand}
        className="projects-archive-masthead"
      />
      <main id="main" className="main projects-archive">
        <section className="section projects-archive-section">
          {profile.projects.length ? (
            <div className="projects-archive-body">
              <span className="project-axis" aria-hidden="true" />
              <ProjectGrid projects={profile.projects} />
            </div>
          ) : (
            <EmptyState
              icon={FolderGit2}
              title="No projects yet"
              body="Projects will appear here as they are published."
              compact
            />
          )}
        </section>
      </main>
    </>
  );
}
