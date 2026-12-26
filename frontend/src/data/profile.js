/**
 * Editable content for this portfolio.
 *
 * Empty values hide optional content. Blogs and Highlights keep their
 * section anchors and show an empty state until you add entries.
 */
const profile = {
  identity: {
    name: "Vishal Kumar",
    role: "Computer Science Student · AI/ML & Cloud",
    status: "",
    location: "", // e.g. "Delhi, India"
    timezone: "", // IANA name used by the status popover, e.g. "Asia/Kolkata"
    avatar: "/avatars/portrait.webp",
    avatarAnime: "/avatars/anime.webp",
    avatarAlt: "Vishal Kumar",
  },

  links: {
    github: "",
    linkedin: "",
    leetcode: "",
    devto: "", // DEV Community profile URL; leave empty to keep the social button disabled
    discord: "", // Discord profile URL; leave empty to keep the social button disabled
    npm: "",
    x: "",
    trailblazer: "",
    website: "",
    email: "vishalkumar8674988@gmail.com",
    cal: "", // legacy fallback; booking integration is configured in src/data/integrations.js
    coffee: "", // legacy fallback; support integration is configured in src/data/integrations.js
    resume: "", // legacy fallback; set resume.url below for new content
  },

  // Supports **bold** inline markers.
  intro:
    "I'm Vishal Kumar, a Computer Science student focused on Artificial Intelligence, Machine Learning, and Cloud Computing. Interested in exploring emerging technologies, developing practical solutions, and understanding how technology can solve real-world challenges.",

  // Shown below the bio; icons use the site's existing lucide family.
  chips: [
    { label: "AI/ML", icon: "brain" },
    { label: "Google Cloud", icon: "cloud" },
    { label: "AWS", icon: "server" },
    { label: "Python", icon: "code" },
    { label: "Cloud Computing", icon: "cloud" },
    { label: "Networking", icon: "network" },
    { label: "Developer Tools", icon: "wrench" },
  ],

  // Supports **bold** inline markers.
  bullets: [
    "**Currently:** Working on AI-powered projects and exploring cloud technologies.",
    "**Exploring:** AWS, Google Cloud, Machine Learning, and automation.",
    "**Interests:** Python, Java, Cloud Infrastructure, Networking, and Developer Tools.",
  ],

  quote: "Stay curious. Keep experimenting. Think beyond limits.",

  // Optional: icon, logo, summary, metrics [{ label, value }], bullets [text or { lead, text }], tags.
  experience: [], // { id, role, org, period, location }

  education: [], // { school, degree, period, detail }

  // Add real projects here. The four sample projects live in the
  // development-only fixtures so they never ship in the production build.
  projects: [], // { id, name, tagline, description, longDescription, status, kind, year, liveUrl, repoUrl, image, cover, stack }

  shenanigans: [], // { id, title, subtitle, description, stack[], repoUrl, liveUrl, art, command }

  skills: [
    { group: "Languages", items: [] },
    { group: "Web", items: [] },
    { group: "Tools & platforms", items: [] },
  ],

  // Set featured: true on one item. Only mark its HTTPS link verified after checking the destination.
  highlights: [], // { label, status?, title, date, description, image, imageAlt, value?, metricLabel?, badge?, project?, featured?, href?, verified? }

  blogs: [], // { title, date, summary, href }
  blogsEmpty: "No posts yet. The first one is still in the console logs.",

  resume: {
    url: "", // published PDF, shared by the home shortcut and résumé page
    updated: "",
    headline: "Software developer.",
    summary: "One-page résumé rendered from the profile data on this site.",
    line: "Developer focused on the web. ==Builds things that ship.==",
    fileLabel: "",
  },

  pageIntros: {
    shenanigans: "Weekend experiments, CLI tools and ==ideas I wanted to try in the real world.==",
    blogs: "Thoughts and tutorials on ==the things I build and break==.",
    guestbook: "Leave a message for me and other visitors. ==Feedback, a question, or just a simple hello.==",
    highlights: "Moments, milestones, and recognition along the way.",
  },

  blogQuote: {
    text: "Debugging is twice as hard as writing the code in the first place.",
    author: "Brian Kernighan",
  },

  guestbook: {
    note: "Notes are public and shared with everyone who visits.",
    unavailable: "The shared guestbook service isn’t connected in this build.",
    visitors: null, // total visitor count shown in the footer pill, e.g. 258
    recentSigners: [], // [{ name, avatar }] avatars floated around the footer globe
  },

  contact: {
    note: "Email is the fastest way to reach me.",
  },

  // Optional preview data for the social hover cards. Empty fields hide
  // that part of the card; never fill these with demo numbers for production.
  socials: {
    github: { username: "", name: "", bio: "", location: "", avatar: "" },
    leetcode: { username: "", name: "", bio: "", totalSolved: null, easy: null, medium: null, hard: null, avatar: "" },
    linkedin: { username: "", name: "", headline: "", location: "", avatar: "" },
    devto: { username: "", name: "", bio: "", avatar: "" },
    npm: { username: "", name: "", packages: [], packageCount: null, downloads: "", avatar: "" },
    trailblazer: { username: "", name: "", bio: "", avatar: "" },
    discord: { username: "", name: "", bio: "", avatar: "" },
  },

  music: {
    enabled: true,
    live: true,
    title: "",
    artist: "",
    src: "",
    url: "", // when set, the Last Played card links here (e.g. a Spotify track)
    cover: "",
  },

  footerLine: "Open to opportunities, freelance and collaborations.",

  activity: {
    githubUsername: "codewithvishuuu", // Public login only. Set GITHUB_TOKEN on the server for the calendar.
  },

  meta: {
    title: "Vishal Kumar | Computer Science Student · AI/ML & Cloud",
    description: "Vishal Kumar — Computer Science student focused on AI, Machine Learning and Cloud Computing.",
    url: "",
  },
};

profile.activity.githubUsername = profile.activity.githubUsername.trim();
if (profile.activity.githubUsername) profile.links.github = `https://github.com/${profile.activity.githubUsername}`;
profile.resume.url ||= profile.links.resume;

export default profile;
