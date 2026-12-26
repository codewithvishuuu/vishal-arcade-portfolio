import { Link } from "react-router-dom";
import { PageHeader } from "../components/SiteChrome.jsx";
import { useOpenCommand } from "../lib/command.jsx";
import EmptyState from "../components/EmptyState.jsx";

export default function NotFound() {
  const openCommand = useOpenCommand();
  return (
    <>
      <PageHeader title="404" subtitle="Page not found" onOpenCommand={openCommand} />
      <main id="main" className="main">
        <section className="section">
          <EmptyState
            title="This page does not exist"
            body="The URL may be mistyped, or the page has not been built yet."
            actionLabel="Back home"
            actionTo="/"
          />
          <p className="section-note">
            Looking for something else? <Link className="text-link" to="/projects">Browse projects</Link> or{" "}
            <Link className="text-link" to="/contact">get in touch</Link>.
          </p>
        </section>
      </main>
    </>
  );
}
