import profile from "../data/profile.js";
import { PageHeader } from "../components/SiteChrome.jsx";
import { useOpenCommand } from "../lib/command.jsx";
import OpenSourceContributions from "../components/OpenSourceContributions.jsx";
import { useGitHub } from "../lib/github.js";

export default function PullRequests() {
  const openCommand = useOpenCommand();
  const contributions = useGitHub("pullRequests");

  return (
    <>
      <PageHeader title="Pull Requests" subtitle="Open Source Contributions" onOpenCommand={openCommand} />
      <main id="main" className="main pr-archive">
        <section className="section">
          <OpenSourceContributions
            result={contributions}
            profileUrl={profile.links.github}
            archive
          />
        </section>
      </main>
    </>
  );
}
