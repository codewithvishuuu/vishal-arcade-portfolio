import { Globe, FlaskConical } from "lucide-react";
import profile from "../data/profile.js";
import { PageHeader } from "../components/SiteChrome.jsx";
import { useOpenCommand } from "../lib/command.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { GitHubIcon } from "../components/BrandIcons.jsx";
import { useTheme } from "../lib/theme.jsx";
import { RichText } from "./Home.jsx";

const PANEL_HUES = [24, 210, 265, 340];
const PANEL_COLORS = [
  ["#fffbeb", "#fdba74", "#451a03", "#9a3412"],
  ["#e0f2fe", "#93c5fd", "#082f49", "#1d4ed8"],
  ["#ede9fe", "#c4b5fd", "#2e1065", "#6d28d9"],
  ["#ffe4e6", "#fda4af", "#4c0519", "#be123c"],
];

export default function Shenanigans() {
  const openCommand = useOpenCommand();
  const { dark } = useTheme();
  const items = profile.shenanigans;

  return (
    <>
      <PageHeader
        title="Shenanigans"
        subtitle="The unserious side"
        backTo="/"
        className="highlights-archive-head blogs-archive-head"
        onOpenCommand={openCommand}
      />
      <main id="main" className="main">
        <section className="section shenanigans-archive">
          <p className="page-lede">
            <RichText text={profile.pageIntros.shenanigans} />
          </p>

          {items.length ? (
            <div className="shenanigan-grid">
              {items.map((item, index) => {
                 const hue = item.hue ?? PANEL_HUES[index % PANEL_HUES.length];
                 const palette = item.hue == null || item.hue === PANEL_HUES[index] ? PANEL_COLORS[index] : null;
                return (
                   <article className="shenanigan-card" key={item.id}>
                    <div
                      className="shenanigan-art"
                      style={{
                         background: palette
                           ? `linear-gradient(135deg, ${palette[dark ? 2 : 0]}, ${palette[dark ? 3 : 1]})`
                           : dark
                             ? `linear-gradient(135deg, hsl(${hue} 60% 32%), hsl(${(hue + 30) % 360} 65% 18%))`
                             : `linear-gradient(135deg, hsl(${hue} 72% 89%), hsl(${(hue + 30) % 360} 78% 77%))`,
                      }}
                      aria-hidden="true"
                    >
                       {item.art === "robot" ? (
                         <svg className="shenanigan-robot" viewBox="0 0 220 160" fill="none" aria-hidden="true">
                           <path d="M110 36V15m-8 0h16M33 106H14V76h19m154 30h19V76h-19" stroke="#30343c" strokeWidth="8" strokeLinecap="round"/>
                           <rect x="33" y="34" width="154" height="118" rx="24" fill="#30343c"/>
                           <rect x="43" y="44" width="134" height="92" rx="16" fill="#f2f1e8"/>
                           <rect x="59" y="67" width="42" height="27" rx="9" fill="#30343c"/>
                           <rect x="119" y="67" width="42" height="27" rx="9" fill="#30343c"/>
                           <circle cx="80" cy="80" r="5" fill="#7dd3fc"/><circle cx="140" cy="80" r="5" fill="#7dd3fc"/>
                           <path d="M85 114q25 16 50 0" stroke="#30343c" strokeWidth="5" strokeLinecap="round"/>
                         </svg>
                       ) : (
                         <div className="shenanigan-terminal">
                           {item.command ? <code>{item.command}</code> : null}
                           <strong>{item.title}</strong>
                           <span>{item.subtitle}</span>
                         </div>
                       )}
                    </div>
                    <div className="shenanigan-body">
                      <div className="shenanigan-title-row">
                        <h3>{item.title}</h3>
                        <span className="shenanigan-icons">
                          {item.liveUrl ? (
                             <a href={item.liveUrl} target="_blank" rel="noopener noreferrer" aria-label={`${item.title} website`} title="Live">
                              <Globe size={15} aria-hidden="true" />
                            </a>
                          ) : null}
                          {item.repoUrl ? (
                             <a href={item.repoUrl} target="_blank" rel="noopener noreferrer" aria-label={`${item.title} source`} title="Source Code">
                              <GitHubIcon size={15} />
                            </a>
                          ) : null}
                        </span>
                      </div>
                      <p className="shenanigan-subtitle">{item.subtitle}</p>
                      <p>{item.description}</p>
                      {item.stack?.length ? (
                        <ul className="chip-row chip-row-small">
                          {item.stack.map((tag) => (
                            <li key={tag} className="chip chip-static">{tag}</li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={FlaskConical}
              title="Nothing here yet"
              body="Side projects will land here as they are built."
              compact
            />
          )}
        </section>
      </main>
    </>
  );
}
