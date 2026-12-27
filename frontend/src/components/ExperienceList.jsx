import { useId, useLayoutEffect, useRef, useState } from "react";
import { Award, ArrowUpRight, Briefcase, ChevronDown, Code2 } from "lucide-react";
import { GitHubIcon } from "./BrandIcons.jsx";

function RoleIcon({ logo, icon }) {
  if (logo) return <img src={logo} alt="" />;
  if (icon === "github") return <GitHubIcon size={20} />;
  if (icon === "code") return <Code2 size={20} strokeWidth={1.8} aria-hidden="true" />;
  return <Briefcase size={20} strokeWidth={1.8} aria-hidden="true" />;
}

function ExperiencePanel({ id, open, children }) {
  const panelRef = useRef(null);
  const activeAnimation = useRef(null);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    return () => {
      activeAnimation.current?.cancel();
      activeAnimation.current = null;
      panel.style.height = "";
      panel.style.opacity = "";
    };
  }, []);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const fromHeight = panel.getBoundingClientRect().height;
    const fromOpacity = getComputedStyle(panel).opacity;
    const toHeight = open ? panel.firstElementChild.getBoundingClientRect().height : 0;
    activeAnimation.current?.cancel();
    panel.style.height = open ? "auto" : "0px";
    panel.style.opacity = open ? "1" : "0";

    if (fromHeight === toHeight && Number(fromOpacity) === Number(open)) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !panel.animate) return;

    // Restart from the rendered frame so rapid reversals don't snap or shorten the panel tween.
    const animation = panel.animate(
      [{ height: `${fromHeight}px`, opacity: fromOpacity }, { height: `${toHeight}px`, opacity: open ? 1 : 0 }],
      { duration: 350, easing: "cubic-bezier(.33, 1, .68, 1)", fill: "both" },
    );
    activeAnimation.current = animation;
    animation.onfinish = () => {
      if (activeAnimation.current === animation) activeAnimation.current = null;
      animation.cancel();
    };
  }, [open]);

  return (
    <div ref={panelRef} className="accordion-body" id={id} role="region" aria-labelledby={`${id}-toggle`}
      aria-hidden={!open} inert={!open}>
      <div className="accordion-inner">{children}</div>
    </div>
  );
}

export default function ExperienceList({ items }) {
  const [openId, setOpenId] = useState(null);
  const listId = useId();

  if (!items.length) {
    return <p className="inline-empty">No experience entries yet.</p>;
  }

  return (
    <div className="experience-list">
      {items.map((item) => {
        const open = openId === item.id;
        const panelId = `${listId}-${item.id}`;
        return (
          <article key={item.id} className={`experience-row${open ? " is-open" : ""}`}>
            <button
              type="button"
              className="experience-toggle"
              id={`${panelId}-toggle`}
              onClick={() => setOpenId((current) => current === item.id ? null : item.id)}
              aria-expanded={open}
              aria-controls={panelId}
            >
              <span className="experience-icon" aria-hidden="true">
                <RoleIcon logo={item.logo} icon={item.icon} />
              </span>
              <span className="experience-main">
                <span className="experience-role">{item.role}</span>
                {item.org && <span className="experience-org">{item.org}</span>}
              </span>
              <span className="experience-side">
                {item.period ? <span className="experience-period">{item.period}</span> : null}
                {item.location ? <span className="experience-location">{item.location}</span> : null}
              </span>
              <ChevronDown size={16} className="chevron" aria-hidden="true" />
            </button>
            <ExperiencePanel id={panelId} open={open}>
              {item.metrics?.length ? (
                <dl className="experience-metrics">
                  {item.metrics.map(({ label, value }) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              {item.summary && <p className="experience-summary">{item.summary}</p>}
              {item.bullets?.length ? (
                <ul className="experience-bullets">
                  {item.bullets.map((bullet) => typeof bullet === "string" ? (
                    <li key={bullet}><span>{bullet}</span></li>
                  ) : (
                    <li key={bullet.text}>
                      <span>{bullet.lead && <><strong>{bullet.lead}</strong>{" "}</>}{bullet.text}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {item.credentials?.length ? (
                <div className="experience-credentials">
                  <p className="experience-credentials-label">Verified Credentials</p>
                  <ul className="experience-credential-list">
                    {item.credentials.map((credential) => (
                      <li key={credential.href}>
                        <a href={credential.href} target="_blank" rel="noopener noreferrer">
                          <span className="experience-credential-icon" aria-hidden="true">
                            <Award size={16} strokeWidth={1.8} />
                          </span>
                          <span className="experience-credential-copy">
                            <span className="experience-credential-title">{credential.title}</span>
                            <span className="experience-credential-subtitle">{credential.subtitle}</span>
                          </span>
                          <ArrowUpRight className="experience-credential-arrow" size={14} strokeWidth={1.8} aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </ExperiencePanel>
          </article>
        );
      })}
    </div>
  );
}
