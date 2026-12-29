/**
 * Development-only fixture content.
 *
 * Imported by profile.js only when `import.meta.env.DEV` is true, so the
 * production build and preview never render these samples. They exist so
 * populated layouts (intro chips, socials, highlights) can be checked
 * locally before real details arrive. Projects are never replaced by fixtures.
 */

import sampleResume from "./sample-resume.pdf?url";
import bookingFixture from "./booking-fixture.html?raw";
import demoLoop from "./demo-loop.wav?url";
import cup from "./pixel-cup.png";
import trail from "./trail-log.png";
import desk from "./signal-desk.png";
import mic from "./sound-check.png";
import stage from "./highlight-stage.svg";
import badge from "./highlight-badge.svg";
import notes from "./highlight-notes.svg";
import tower from "./highlight-tower.svg";

export const fixtures = {
  bookingFixture,
  bookingFixtureUrl: "/src/data/booking-fixture.html",
  identity: {
    status: "Open to work",
    location: "JH-Ranchi, India",
    timezone: "Asia/Kolkata",
  },
  shenanigans: [
    {
      id: "fixture-experiment",
      title: "Summon",
      subtitle: "Cross-platform CLI",
      description: "A sample experiment card: open URLs, files and apps from one command, with bookmarks and dry-run support.",
      stack: ["Node.js", "CLI"],
      repoUrl: "/src/data/fixtures.js",
      liveUrl: "",
      art: "terminal",
      command: "$ npx summon",
      hue: 24,
    },
    {
      id: "fixture-experiment-2",
      title: "Casting",
      subtitle: "React generator CLI",
      description: "A sample experiment card: generates components, hooks and contexts from one prompt.",
      stack: ["Node.js", "React", "CLI"],
      repoUrl: "/src/data/fixtures.js",
      liveUrl: "",
      art: "terminal",
      command: "$ npx casting",
      hue: 210,
    },
    {
      id: "fixture-experiment-3",
      title: "Orbit Kit",
      subtitle: "Tiny automation tools",
      description: "A development-only CLI experiment for rehearsing command cards and multi-row layouts.",
      stack: ["Node.js", "CLI"],
      repoUrl: "",
      liveUrl: "",
      command: "$ npx orbit-kit",
      hue: 265,
    },
    {
      id: "fixture-experiment-4",
      title: "Pocket Bot",
      subtitle: "A little tabletop robot",
      description: "An original illustrated hardware experiment used to test artwork, long text and badge layout.",
      stack: ["Arduino", "IoT"],
      repoUrl: "",
      liveUrl: "",
      art: "robot",
      hue: 340,
    },
  ],
  skills: [
    { group: "Languages", items: ["TypeScript", "JavaScript", "Python", "Rust"] },
    { group: "Frontend", items: ["React", "Vite", "HTML", "CSS"] },
    { group: "Backend", items: ["Node.js", "Express", "REST APIs"] },
    { group: "Data", items: ["PostgreSQL", "SQLite"] },
    { group: "Tools & platforms", items: ["Git", "Docker", "Linux", "GitHub Actions", "npm"] },
  ],
  highlights: [
    {
      featured: true, label: "Demo day", status: "Demo day finalist status", title: "Pixel Sprint 2026", date: "Demo Hall, Bengaluru · Nov 2026",
      value: "1", metricLabel: "overall", badge: "TOP 1 OVERALL", project: "OFFLINE_MAP",
      description: "The offline trail map won first place. The demo ran with the laptop in airplane mode.",
      image: cup, imageAlt: "Gold star trophy above a pixel skyline",
    },
    { label: "Release", title: "Offline trail maps get a first release", image: trail, imageAlt: "A flag above a mountain lake" },
    { label: "Open source", title: "Pingboard ships its first status widget", image: desk, imageAlt: "A pulse on a retro monitor" },
    { label: "Talk", title: "Showing how a browser stores notes offline", image: mic, imageAlt: "A stage microphone in the spotlight" },
    { label: "Community", title: "Trail kit reaches one thousand stars", image: badge, imageAlt: "A pixel badge on a dark blue background" },
    { label: "Milestone", title: "Offline notebook ships version one", image: notes, imageAlt: "A pixel field notebook with chart marks" },
    { label: "Live session", title: "Workshop on offline-first interfaces", image: stage, imageAlt: "A pixel spotlight over a small stage" },
    { label: "Design", title: "Pixel icon set hits a stable release", image: tower, imageAlt: "A pixel skyline with a tall tower" },
  ],
  blogs: [
    {
      title: "Notes on shipping small",
      date: "Dec 2026",
      summary: "What a failing offline save taught me about release scope.",
      href: "/src/data/fixture-article.html",
    },
  ],
  music: {
    enabled: true,
    title: "Fixture Track",
    artist: "Fixture Artist",
    src: demoLoop,
    url: "",
    cover: "",
  },

  resume: {
    headline: "Software developer building for the web.",
    summary: "Fixture résumé used in development to check the one-page layout.",
    updated: "",
    url: sampleResume,
    fileLabel: "Sample Resume.pdf",
    line: "Developer focused on the web. ==Builds things that ship.==",
  },
};
