/**
 * Development-only fixture content.
 *
 * Imported by profile.js only when `import.meta.env.DEV` is true, so the
 * production build and preview never render these samples. They exist so
 * populated layouts (intro chips, socials, projects, highlights) can be
 * checked locally before real details arrive.
 */

import sampleResume from "./sample-resume.pdf?url";
import bookingFixture from "./booking-fixture.html?raw";
import experienceFixtureLogo from "./experience-fixture.svg";
import demoLoop from "./demo-loop.wav?url";
import cup from "./pixel-cup.png";
import trail from "./trail-log.png";
import desk from "./signal-desk.png";
import mic from "./sound-check.png";
import stage from "./highlight-stage.svg";
import badge from "./highlight-badge.svg";
import notes from "./highlight-notes.svg";
import tower from "./highlight-tower.svg";
import quillHover from "./project-fixtures/quill-hover.svg";
import brutusHover from "./project-fixtures/brutus-hover.svg";
import webscopeHover from "./project-fixtures/webscope-hover.svg";
import cipheraHover from "./project-fixtures/ciphera-hover.svg";
import quillPreview from "./project-fixtures/quill-preview.jpg";
import brutusPreview from "./project-fixtures/brutus-preview.png";
import webscopePreview from "./project-fixtures/webscope-preview.png";
import cipheraPreview from "./project-fixtures/ciphera-preview.png";

export const fixtures = {
  bookingFixture,
  bookingFixtureUrl: "/src/data/booking-fixture.html",
  identity: {
    status: "Open to work",
    location: "JH-Ranchi, India",
    timezone: "Asia/Kolkata",
  },
  socials: {
    leetcode: { username: "example", name: "Vishal Kumar", bio: "Solving DSA problems on LeetCode, one streak at a time.", totalSolved: 27, easy: 8, medium: 15, hard: 4, avatar: "" },
    linkedin: { username: "example", name: "Vishal Kumar", headline: "Software Developer building for the web.", location: "India", avatar: "" },
    npm: { username: "~example", name: "Vishal Kumar", packages: ["sample-package-one", "sample-package-two"], packageCount: 2, downloads: "1K+", avatar: "" },
    trailblazer: { username: "example", name: "Vishal Kumar", bio: "My Salesforce Trailblazer profile: ratings, badges and certifications.", avatar: "" },
  },
  links: {
    linkedin: "https://www.linkedin.com/in/example",
    leetcode: "https://leetcode.com/example",
    npm: "https://www.npmjs.com/~example",
    x: "https://x.com/example",
    trailblazer: "https://trailblazer.example.com/example",
    email: "vishalkumar8674988@gmail.com",
    resume: "",
  },
  experience: [
    {
      id: "fixture-experience",
      role: "Software Developer",
      org: "Example Studio",
      period: "2025 — Present",
      logo: experienceFixtureLogo,
      bullets: [
        { lead: "Component layout:", text: "sample copy long enough to exercise the same two-line wrapping used for a detailed desktop accomplishment." },
        { lead: "Validation:", text: "check that wrapped text stays aligned to the first line and the bullet does not move with the second line." },
        { lead: "Keyboard:", text: "exercise activation with Enter and Space, including quick switches before the panel has finished opening." },
        { lead: "Viewport:", text: "compare the detail padding at narrow widths and ensure that tags wrap naturally without clipping." },
      ],
      tags: ["React", "TypeScript", "APIs", "CSS Grid", "Accessibility", "Testing"],
    },
    {
      id: "fixture-experience-layout",
      role: "Development Fixture · Long Role",
      org: "Example Organization with an Intentionally Long Name",
      period: "Jan 2024 – Jun 2025",
      location: "Remote",
      icon: "code",
      metrics: [
        { label: "Sample labels", value: "4" },
        { label: "Layout checks", value: "25+" },
        { label: "Sample tags", value: "6" },
        { label: "Fixture views", value: "2k+" },
      ],
      bullets: [
        { lead: "Metrics:", text: "verify the four cells remain readable when the layout changes to two columns." },
        { lead: "Motion:", text: "reverse the animation early and confirm the next row moves with the panel." },
        { lead: "Navigation:", text: "leave the page and come back to observe the collapsed default state." },
        { lead: "Wrapping:", text: "read the role, organization and addendum without horizontal overflow." },
        { lead: "Theme:", text: "change the color scheme with this panel still open." },
        { lead: "Fixture:", text: "these are sample fields for layout testing and represent no employment or achievements." },
      ],
      tags: ["React", "TypeScript", "CSS", "Testing", "Documentation", "Tooling"],
    },
  ],
  projects: [
    {
      id: "fixture-project-one",
      name: "Field Notes",
      tagline: "Offline-first notes",
      description:
        "A sample project card: reads a repository, writes a README, and patches only sections that no longer match the code on every push.",
      longDescription:
        "Development-only fixture used to verify the project grid and detail page layout before real projects are added.",
      status: "Live",
      kind: "Web app",
      year: "2026",
      liveUrl: "https://example.com",
      repoUrl: "https://github.com/example/field-notes",
      pinned: true,
      image: quillPreview,
      imageMobile: "",
      imageAlt: "",
      cover: "",
      coverAlt: "",
      hue: 210,
      hoverArt: quillHover,
      stack: ["React", "IndexedDB", "PWA"],
      details: [
        { title: "What it does", body: "Stores notes locally first, then syncs when a connection is available." },
        { title: "Why it is interesting", body: "Conflict handling stays boring on purpose: last-write-wins per note, with a visible history." },
      ],
    },
    {
      id: "fixture-project-two",
      name: "Brutus",
      tagline: "AI operating layer",
      description:
        "A development fixture: turns voice into system control, from coding automation to contextual task memory.",
      longDescription:
        "Development-only fixture used to verify the second project slot, filters and detail page.",
      status: "In progress",
      kind: "Tool",
      year: "2026",
      liveUrl: "https://example.com",
      repoUrl: "https://github.com/example/brutus",
      image: brutusPreview,
      imageMobile: "",
      imageAlt: "",
      cover: "",
      coverAlt: "",
      hue: 265,
      hoverArt: brutusHover,
      stack: ["Electron", "C++", "Docker"],
      details: [{ title: "What it does", body: "Polls endpoints on an interval and records uptime per check." }],
    },
    {
      id: "fixture-project-three",
      name: "WebScope",
      tagline: "Compact web grids",
      description:
        "A development fixture: gives AI agents eyes without a vision model by turning pages into compact text grids.",
      longDescription:
        "Development-only fixture used to verify the third project slot and CLI integration.",
      status: "Live",
      kind: "CLI",
      year: "2026",
      liveUrl: "https://example.com",
      repoUrl: "https://github.com/example/webscope",
      image: webscopePreview,
      imageMobile: "",
      imageAlt: "WebScope preview",
      cover: "",
      coverAlt: "",
      hue: 140,
      hoverArt: webscopeHover,
      stack: ["Docker"],
      details: [{ title: "What it does", body: "Opens URLs, files and apps from one command with bookmarks and dry-run support." }],
    },
    {
      id: "fixture-project-four",
      name: "Ciphera",
      tagline: "Privacy-preserving identity",
      description:
        "A development fixture: proves identity without revealing it with privacy-preserving KYC and zero-knowledge circuits.",
      longDescription:
        "Development-only fixture used to verify the fourth project slot and code generation.",
      status: "In progress",
      kind: "CLI",
      year: "2026",
      liveUrl: "https://example.com",
      repoUrl: "https://github.com/example/ciphera",
      image: cipheraPreview,
      imageMobile: "",
      imageAlt: "Ciphera preview",
      cover: "",
      coverAlt: "",
      hue: 210,
      hoverArt: cipheraHover,
      stack: ["Circom", "Go"],
      details: [{ title: "What it does", body: "Generates components, hooks and contexts from one prompt." }],
    },
    {
      id: "fixture-project-five",
      name: "Archive Five",
      tagline: "Offline wearable",
      description: "A development fixture for the archive grid and repository-only project action.",
      longDescription: "Development-only fixture used to verify the archive's longer project list and detail route.",
      status: "Open Source",
      kind: "Hardware",
      year: "2026",
      liveUrl: "",
      repoUrl: "https://github.com/example/archive-five",
      image: "",
      imageAlt: "",
      cover: "",
      hue: 345,
      hoverPattern: "sunburst",
      stack: ["Kotlin", "C++", "TensorFlow", "ESP32-S3"],
      details: [{ title: "What it does", body: "Monitors an offline wearable workflow with a repository-only action." }],
    },
    {
      id: "fixture-project-six",
      name: "Verivox",
      tagline: "Trust score pipeline",
      description: "A development fixture for a second repository-only archive action.",
      longDescription: "Development-only fixture used to verify repository-only detail navigation.",
      status: "Open Source",
      kind: "Tool",
      year: "2026",
      liveUrl: "",
      repoUrl: "https://github.com/example/verivox",
      image: "",
      hue: 220,
      hoverPattern: "waves",
      stack: [],
      details: [{ title: "What it does", body: "Combines verification and classification into one cited trust score." }],
    },
    {
      id: "fixture-project-seven",
      name: "Harvest",
      tagline: "Security scanner",
      description: "A development fixture for a final live project card in the archive.",
      longDescription: "Development-only fixture used to verify archive completion and a live detail action.",
      status: "Live",
      kind: "Tool",
      year: "2026",
      liveUrl: "https://example.com",
      repoUrl: "https://github.com/example/harvest",
      image: "",
      hue: 80,
      hoverPattern: "rings",
      stack: ["TypeScript", "Node.js", "Semgrep"],
      details: [{ title: "What it does", body: "Scores security and code quality with a single workflow." }],
    },
  ],
  shenanigans: [
    {
      id: "fixture-experiment",
      title: "Summon",
      subtitle: "Cross-platform CLI",
      description: "A sample experiment card: open URLs, files and apps from one command, with bookmarks and dry-run support.",
      stack: ["Node.js", "CLI"],
      repoUrl: "/src/data/fixtures.js",
      liveUrl: "https://example.com",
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
      value: "1", metricLabel: "overall", badge: "TOP 1 OVERALL", project: "FIELD_NOTES",
      description: "Field Notes won first place for its offline map. The demo ran with the laptop in airplane mode.",
      image: cup, imageAlt: "Gold star trophy above a pixel skyline",
      href: "https://example.com/#pixel-sprint", verified: true,
    },
    { label: "Release", title: "Field Notes gets offline trail maps", image: trail, imageAlt: "A flag above a mountain lake" },
    { label: "Open source", title: "Pingboard ships its first status widget", image: desk, imageAlt: "A pulse on a retro monitor", href: "https://example.com/#pingboard" },
    { label: "Talk", title: "Showing how a browser stores notes offline", image: mic, imageAlt: "A stage microphone in the spotlight" },
    { label: "Community", title: "Trail kit reaches one thousand stars", image: badge, imageAlt: "A pixel badge on a dark blue background", href: "https://example.com/#trail-kit" },
    { label: "Milestone", title: "Field Notes ships version one", image: notes, imageAlt: "A pixel field notebook with chart marks" },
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
