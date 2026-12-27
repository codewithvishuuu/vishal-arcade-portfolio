import { Link, useNavigate } from "react-router-dom";
import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowUpRight,
  Pause,
  Play,
  FileText,
  Sparkles,
  Globe,
  Layers,
  Code,
  FolderGit2,
  BrainCircuit,
  Cloud,
} from "lucide-react";
import profile from "../data/profile.js";
import { Masthead } from "../components/SiteChrome.jsx";
import PixelBanner from "../components/PixelBanner.jsx";
import { useOpenCommand } from "../lib/command.jsx";
import SectionHead from "../components/SectionHead.jsx";
import Reveal from "../components/Reveal.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ExperienceList from "../components/ExperienceList.jsx";
import ProjectCard from "../components/ProjectCard.jsx";
import GitHubActivity from "../components/GitHubActivity.jsx";
import { login, useGitHub } from "../lib/github.js";
import SkillIcon from "../components/SkillIcon.jsx";
import OpenSourceContributions from "../components/OpenSourceContributions.jsx";
import LastPlayed from "../components/LastPlayed.jsx";
import HighlightCard from "../components/HighlightCard.jsx";
import { GitHubIcon, LinkedInIcon, LeetCodeIcon, DevIcon, TrailblazerIcon, DiscordIcon } from "../components/BrandIcons.jsx";
import SocialButton, { SocialPreviewPopover } from "../components/SocialButton.jsx";
import BookingButton from "../components/BookingButton.jsx";
import HomeGuestbook from "../components/HomeGuestbook.jsx";
import bookingFixture from "../data/booking-fixture.html?raw";
import integrations from "../data/integrations.js";
import { play } from "../lib/sound.js";
import { isExternalHref, safeHref } from "../lib/safety.js";

const INLINE_PILL_ICONS = {
  "web apps": Globe,
  "AI systems": BrainCircuit,
  "cloud infra": Cloud,
  Python: Code,
  React: Layers,
  "Google Cloud": Cloud,
};

/** Renders **bold**, *italic*, ==highlighted==, [label](url) and {{inline pill}} segments. */
export function RichText({ text }) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|==[^=]+==|\[[^\]]+\]\([^)]+\)|\{\{[^}]+\}\}|\*[^*]+\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
        if (part.startsWith("==")) return <mark key={index} className="lede-mark">{part.slice(2, -2)}</mark>;
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (link) {
          const href = safeHref(link[2]);
          if (!href) return <span key={index}>{link[1]}</span>;
          const external = isExternalHref(href);
          return (
            <a key={index} className="inline-link" href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
              {link[1]}
            </a>
          );
        }
        const pill = part.match(/^\{\{([^}]+)\}\}$/);
        if (pill) {
          const label = pill[1];
          const Icon = INLINE_PILL_ICONS[label] || Sparkles;
          return (
            <span key={index} className="inline-pill">
              <Icon size={11} aria-hidden="true" />
              {label}
            </span>
          );
        }
        if (part.startsWith("*")) return <em key={index}>{part.slice(1, -1)}</em>;
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}

export default function Home() {
  const p = profile;
  const navigate = useNavigate();
  const featured = p.highlights.find(item => item.featured);
  const loop = p.highlights.length > 1;
  const [paused, setPaused] = useState(false);
  const openCommand = useOpenCommand();
  const marqueeRef = useRef(null);
  const [marqueeDuration, setMarqueeDuration] = useState("48s");
  const [activePreview, setActivePreview] = useState(null);
  const socialRowRef = useRef(null);
  const socialPreviewId = useId();

  useEffect(() => {
    const track = marqueeRef.current;
    if (!track) return;
    // Reference: duplicate 4400px track travels 2200px per 28s ≈ 78.57px/s.
    const speed = 2200 / 28;
    const measure = () => {
      const half = track.getBoundingClientRect().width / 2;
      if (half > 0) setMarqueeDuration(`${(half / speed).toFixed(2)}s`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, []);
  const socials = [
    p.links.linkedin && { platform: "linkedin", label: "LinkedIn", href: p.links.linkedin, Icon: LinkedInIcon, preview: p.socials?.linkedin },
    p.links.github && { platform: "github", label: "GitHub", href: p.links.github, Icon: GitHubIcon, preview: p.socials?.github },
    p.links.leetcode && { platform: "leetcode", label: "LeetCode", href: p.links.leetcode, Icon: LeetCodeIcon, preview: p.socials?.leetcode },
    { platform: "devto", label: "DEV", href: p.links.devto || null, Icon: DevIcon, preview: p.socials?.devto },
    p.links.trailblazer && { platform: "trailblazer", label: "Trailblazer", href: p.links.trailblazer, Icon: TrailblazerIcon, preview: p.socials?.trailblazer },
    { platform: "discord", label: "Discord", href: p.links.discord || null, Icon: DiscordIcon, preview: p.socials?.discord },
  ].filter(Boolean).map((social) => ({
    ...social,
    preview: Object.values(social.preview || {}).some((value) =>
      Array.isArray(value) ? value.length > 0 : value != null && String(value).trim() !== ""
    ) ? social.preview : null,
  }));

  const skillGroups = p.skills.filter((group) => group.items.length);
  const homeProjects = p.projects.slice(0, 4);
  const contributions = useGitHub("pullRequests");

  return (
    <>
      <PixelBanner />
      <Masthead profile={p} onOpenCommand={openCommand} />
      <main id="main" className="main">
      <section className="section intro-section" aria-label="Introduction">
        <Reveal eager>
          <p className="lede">
            <RichText text={p.intro} />
          </p>
          {p.bullets?.length ? (
            <ul className="bullet-list">
              {p.bullets.map((bullet) => (
                <li key={bullet}>
                  <RichText text={bullet} />
                </li>
              ))}
            </ul>
          ) : null}
          <div className="cta-row">
            {integrations.booking.url ? (
               <BookingButton integration={integrations.booking} fixture={bookingFixture} />
            ) : (
               <Link className="button button-primary" to="/projects" onClick={() => play("click")}>
                 View projects <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            )}
            <Link className="button" to="/resume" onClick={() => play("click")}>
              <FileText size={16} aria-hidden="true" /> Resume / CV
            </Link>
          </div>
          {socials.length ? (
            <div className="socials-block">
              <p className="socials-label">
                Here are my <strong>socials</strong>
              </p>
              <div className="social-row" ref={socialRowRef}>
                {socials.map(({ platform, label, href, Icon, preview }) => (
                   <SocialButton key={platform} platform={platform} href={href} label={label} Icon={Icon}
                     preview={preview} activePreview={activePreview} setActivePreview={setActivePreview}
                     previewId={socialPreviewId} />
                ))}
                <SocialPreviewPopover
                  platform={activePreview}
                  socials={socials}
                  anchorRef={socialRowRef}
                  setActivePreview={setActivePreview}
                  previewId={socialPreviewId}
                />
              </div>
            </div>
          ) : null}
          <LastPlayed music={p.music} />
        </Reveal>
      </section>

      {p.experience.length ? (
        <section className="section experience-section" id="experience">
          <span className="experience-rule experience-rule-top" aria-hidden="true" />
          <SectionHead kicker="Career Path" title="Experience & Impact" />
          <span className="experience-rule" aria-hidden="true" />
          <Reveal className="experience-reveal">
            <ExperienceList items={p.experience} />
          </Reveal>
          <Link className="experience-archive-link" to="/experience">
            <span>View All <ArrowUpRight size={14} aria-hidden="true" /></span>
          </Link>
          <span className="experience-rule" aria-hidden="true" />
        </section>
      ) : null}

      {homeProjects.length ? (
        <section className="section" id="projects">
          <SectionHead title="Projects" />
          <Reveal>
            <div className="project-grid">
              {homeProjects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          </Reveal>
          <div className="section-view-all">
            <Link className="projects-view-all" to="/projects">
              <span className="projects-view-all-deco" aria-hidden="true" />
              <span className="projects-view-all-inner">
                View All
                <svg className="projects-view-all-arrow" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                  <line x1="7" y1="17" x2="17" y2="7" />
                  <polyline points="7 7 17 7 17 17" />
                </svg>
              </span>
            </Link>
          </div>
        </section>
      ) : null}

      {login ? (
        <section className="section" id="activity" aria-label="GitHub activity">
          <Reveal>
            <SectionHead kicker="Open Source" title="GitHub Activity" />
            <GitHubActivity groups={contributions.data} />
          </Reveal>
        </section>
      ) : null}

      <section className="section" id="opensource" aria-label="Open source contributions">
        <OpenSourceContributions result={contributions} profileUrl={p.links.github} />
      </section>

      {skillGroups.length ? (
        <section className="section" id="skills">
          <SectionHead title="Skills & Technologies" action={p.skillsFixture ? "Development fixture" : null} />
          <Reveal className="skills-reveal">
            <div className="skill-groups">
              {skillGroups.map((group, groupIndex) => (
                <div className="skill-group" key={`${group.group}-${groupIndex}`}>
                  <h3>{group.group}</h3>
                  <ul className="chip-row skill-chips">
                    {group.items.map((item, itemIndex) => (
                      <li key={`${item}-${itemIndex}`} className="chip skill-chip" tabIndex={0}><SkillIcon name={item} />{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Reveal>
        </section>
      ) : null}

      <section className="section blogs-home" id="blogs">
        <span className="blogs-junction bj-tl" aria-hidden="true" />
        <span className="blogs-junction bj-tr" aria-hidden="true" />
        <span className="blogs-junction bj-br" aria-hidden="true" />
        <SectionHead title="Blogs" kicker={p.blogsFixture && "Development fixture"} action={p.blogs.length > 0 &&
          <Link className="text-link" to="/blogs">All posts <ArrowUpRight size={12} aria-hidden="true" /></Link>} />
        <Reveal>
          {p.blogs.length ? (
            <div className="blog-list">
              {p.blogs.slice(0, 3).map((post) => (
                <a key={post.title} className="blog-row" href={post.href} target="_blank" rel="noopener noreferrer">
                  <span className="blog-date">{post.date}</span>
                  <span className="blog-title">{post.title}</span>
                  {post.summary && <span className="blog-summary">{post.summary}</span>}
                </a>
              ))}
            </div>
          ) : <p className="home-empty">{p.blogsEmpty}</p>}
        </Reveal>
      </section>

      <section className="section" id="highlights">
        <span className="highlights-junction hl-junction-tl" aria-hidden="true" />
        <span className="highlights-junction hl-junction-tr" aria-hidden="true" />
        <SectionHead title="Highlights" kicker={p.highlightsFixture && "Development fixture"} action={loop &&
          <button className="marquee-toggle" type="button" onClick={() => setPaused(!paused)}
            aria-label={paused ? "Resume highlights" : "Pause highlights"}>
            {paused ? <Play size={14} /> : <Pause size={14} />}
          </button>} />
        {featured && (
          <Reveal className="highlight-feature-reveal">
            <HighlightCard item={featured} featured />
          </Reveal>
        )}
        {loop || (!featured && p.highlights.length === 1) ? (
          <div className="highlights-marquee" role="group" aria-label="Highlights">
            <div className={`marquee-track${loop ? " looping" : ""}`} ref={marqueeRef}
              style={{ animationDuration: marqueeDuration, animationPlayState: paused ? "paused" : undefined }}>
              {(loop ? [...p.highlights, ...p.highlights] : p.highlights).map((item, index) => (
                <HighlightCard
                  key={`${item.title}-${index}`}
                  item={item}
                  index={index % p.highlights.length}
                  duplicate={index >= p.highlights.length}
                />
              ))}
            </div>
          </div>
        ) : null}
        {p.highlights.length ? (
          <div className="section-view-all">
            <Link className="button" to="/highlights" onClick={event => {
              // Keep browser Back at the gallery even when the visitor scrolled here from /.
              if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) {
                navigate("/#highlights", { replace: true });
              }
            }}>
              View All <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        ) : <p className="home-empty">No highlights yet.</p>}
      </section>

      <HomeGuestbook />

      {!p.experience.length &&
      !homeProjects.length &&
      !login &&
      !skillGroups.length &&
      !p.blogs.length &&
      !p.highlights?.length ? (
        <section className="section projects-soon" aria-label="More coming soon">
          <EmptyState
            icon={FolderGit2}
            title="Projects in the works"
            body="New projects, notes and experiments will appear here as they are published."
          />
        </section>
      ) : null}
      </main>
    </>
  );
}
