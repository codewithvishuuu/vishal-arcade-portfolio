import { FolderGit2 } from "lucide-react";
import profile from "../data/profile.js";
import { PageHeader } from "../components/SiteChrome.jsx";
import { useOpenCommand } from "../lib/command.jsx";
import ProjectCard from "../components/ProjectCard.jsx";
import EmptyState from "../components/EmptyState.jsx";

export default function Projects() {
  const openCommand = useOpenCommand();

  return (
    <>
      <PageHeader
        title="All Projects"
        subtitle="Full Project Archive"
        onOpenCommand={openCommand}
      />
      <main id="main" className="main">
        <section className="section">
          {profile.projects.length ? (
            <div className="project-grid project-grid-page">
              {profile.projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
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
