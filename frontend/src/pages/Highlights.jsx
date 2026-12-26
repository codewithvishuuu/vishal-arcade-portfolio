import { Sparkles } from "lucide-react";
import profile from "../data/profile.js";
import { PageHeader } from "../components/SiteChrome.jsx";
import { useOpenCommand } from "../lib/command.jsx";
import EmptyState from "../components/EmptyState.jsx";
import HighlightCard from "../components/HighlightCard.jsx";

export default function Highlights() {
  const openCommand = useOpenCommand();
  const items = profile.highlights;

  return (
    <>
      <PageHeader title="All Highlights" subtitle="Full Highlights Archive" backTo="/#highlights" onOpenCommand={openCommand} className="highlights-archive-head" />
      <main id="main" className="main">
        <section className="section highlights-archive">
          <div className="highlights-head-row">
            <p className="page-lede highlights-lede">{profile.pageIntros.highlights}</p>
            <span className="items-count">{profile.highlightsFixture && "DEMO · "}{String(items.length).padStart(2, "0")} {items.length === 1 ? "ITEM" : "ITEMS"}</span>
          </div>

          {items.length ? (
            <div className="highlight-grid highlight-grid-page">
              {items.map((item, index) => (
                <HighlightCard key={item.title} item={item} index={index} archive />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Sparkles}
              title="No highlights yet"
              body="Awards, shipped products, talks and open-source milestones will appear here."
              compact
            />
          )}
        </section>
      </main>
    </>
  );
}
