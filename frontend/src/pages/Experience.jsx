import profile from "../data/profile.js";
import { PageHeader } from "../components/SiteChrome.jsx";
import PageMeta from "../components/PageMeta.jsx";
import { useOpenCommand } from "../lib/command.jsx";
import ExperienceList from "../components/ExperienceList.jsx";
import SectionHead from "../components/SectionHead.jsx";

export default function Experience() {
  const openCommand = useOpenCommand();

  return (
    <div className="experience-archive">
      <PageMeta />
      <PageHeader title="All Experiences" subtitle="Full Experience Archive" onOpenCommand={openCommand} showClock={false} />
      <main id="main" className="main">
        <section className="section experience-archive-list" aria-label="Experience archive">
          <ExperienceList items={profile.experience} />
        </section>
        {profile.education.length > 0 && (
          <section className="section" id="education">
            <SectionHead kicker="Education" title="Learning path" />
            <div className="education-list">
              {profile.education.map((item) => (
                <article key={`${item.school}-${item.period}`} className="education-row">
                  <div>
                    <h3>{item.school}</h3>
                    <p>{item.degree}</p>
                    {item.detail ? <p className="muted">{item.detail}</p> : null}
                  </div>
                  <span className="experience-period">{item.period}</span>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
