/**
 * Editable content for this portfolio.
 *
 * Empty values hide optional content. Blogs and Highlights keep their
 * section anchors and show an empty state until you add entries.
 */
const profile = {
  identity: {
    name: "Vishal Kumar",
    role: "Software Developer · AI & Cloud",
    status: "Open to work",
    location: "JH-Ranchi, India",
    timezone: "Asia/Kolkata",
    avatar: "/avatars/portrait.webp",
    avatarAnime: "/avatars/anime.webp",
    avatarAlt: "Vishal Kumar",
  },

  links: {
    github: "",
    linkedin: "https://www.linkedin.com/in/vishal-kumar-805248335",
    leetcode: "https://leetcode.com/u/codewithvishuuu/",
    devto: "https://dev.to/devvisshuuu", // DEV Community profile URL; leave empty to keep the social button disabled
    discord: "https://discord.com/users/1330563524421881887", // Discord profile URL; leave empty to keep the social button disabled
    npm: "",
    x: "",
    trailblazer: "https://www.salesforce.com/trailblazer/y8st09uj4wx86uu47z",
    website: "",
    email: "vishalkumar8674988@gmail.com",
    cal: "", // legacy fallback; booking integration is configured in src/data/integrations.js
    coffee: "", // legacy fallback; support integration is configured in src/data/integrations.js
    resume: "", // legacy fallback; set resume.url below for new content
  },

  // Supports **bold** inline markers and {{inline pill}} badges.
  intro:
    "I build software that solves real problems, mostly across {{web apps}}, {{AI systems}}, and {{cloud infra}}. Lately that means full-stack apps with {{Python}} and {{React}}, GenAI & RAG workflows, and deployments on {{Google Cloud}}. I care most about **clean code**, **speed**, and **things that actually ship**.",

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
    "**Currently:** Building full-stack applications and AI-powered tools using GenAI & RAG.",
    "**Exploring:** Google Cloud, Cloud Run, Vertex AI, and scalable backend systems.",
    "**Stack:** Python, Java, React, Spring Boot, SQL, and modern AI developer tools.",
  ],

  quote: "Stay curious. Keep experimenting. Think beyond limits.",

  // Real production experience entries.
  experience: [
    {
      id: "software-developer-independent",
      role: "Software Developer",
      org: "Independent / Self-Directed Development",
      period: "2025 – 2026",
      location: "Remote",
      logo: "/assets/software-developer.svg",
      bullets: [
        "Developed full-stack software applications using Python, Java, JavaScript, React, and Spring Boot.",
        "Integrated Generative AI (GenAI), RAG pipelines, and modern AI developer tools into web applications for intelligent workflows.",
        "Worked on frontend and backend architecture, REST API integration, and database management.",
        "Applied problem-solving, system design, Git, and GitHub across the complete development lifecycle.",
      ],
    },
    {
      id: "google-cloud-ai-developer",
      role: "Google Cloud & AI Developer",
      org: "Google Cloud Skills Arcade / Independent Learning",
      period: "2025 – 2026",
      location: "Remote",
      logo: "/assets/google-cloud.svg",
      bullets: [
        "Gained hands-on experience with Google Cloud Platform through 50+ practical cloud and AI labs.",
        "Worked with Cloud Run, BigQuery, Vertex AI, and Generative AI services to build cloud-ready solutions.",
        "Built and deployed an AI Portfolio Builder Agent on Google Cloud Run during the Google Cloud Arcade Build-a-thon.",
        "Implemented RAG workflows, prompt engineering, and AI agent integrations using modern AI tools and cloud deployment pipelines.",
      ],
      credentials: [
        {
          title: "Google Cloud Computing Foundations",
          subtitle: "Credly · Verified Badge",
          href: "https://www.credly.com/badges/5cf73864-5e1e-4f9a-b627-ebef4d69ac95/public_url",
        },
        {
          title: "Cloud Technical Series December 2026 - Labs: OnAir Edition",
          subtitle: "Credly · Verified Badge",
          href: "https://www.credly.com/badges/a16fca03-0a18-47b7-9053-b8ffa4d2ce2d/public_url",
        },
      ],
    },
  ], // { id, role, org, period, location }

  education: [
    {
      school: "Dr. Shyama Prasad Mukherjee University (DSPMU), Ranchi",
      degree: "Bachelor of Computer Applications (BCA)",
      period: "",
      detail: "CGPA: 8.5/10 up to 3rd semester",
    },
  ], // { school, degree, period, detail }

  // Real production projects. Development-only sample projects live in profile-dev.js.
  projects: [
    {
      id: "hemonexus",
      name: "HemoNexus",
      tagline: "AI-powered predictive blood intelligence & emergency coordination network.",
      description: "AI-powered predictive blood intelligence & emergency coordination network concept.",
      longDescription:
        "HemoNexus is a predictive emergency blood shortage network concept that combines demand forecasting, regional risk intelligence, blood-unit matching, and human-approved transfer coordination in one decision-support platform.",
      status: "Live",
      kind: "Web app",
      year: "2026",
      liveUrl: "https://hemonexus-rho.vercel.app",
      repoUrl: "https://github.com/codewithvishuuu/HemoNexus",
      image: "",
      imageAlt: "HemoNexus preview",
      cover: "",
      coverAlt: "",
      hue: 345,
      stack: ["Next.js", "React", "TypeScript", "PostgreSQL", "Prisma", "FastAPI"],
      details: [
        { title: "Predictive intelligence", body: "Forecasts blood shortage risk and explains regional risk bands from inventory, demand, and expiry signals." },
        { title: "Emergency coordination", body: "Surfaces compatible blood-unit matches against verified stock, transport, and cold-chain constraints with human approval checkpoints." },
      ],
    },
    {
      id: "velour",
      name: "VELOUR",
      tagline: "Responsive fashion e-commerce web application.",
      description: "Responsive e-commerce web application with frontend architecture and backend database integration.",
      longDescription:
        "VELOUR is a responsive fashion e-commerce application built with a modern frontend architecture and a Postgres-backed catalog, account, order, and payment flow.",
      kind: "Web app",
      year: "2026",
      liveUrl: "",
      repoUrl: "https://github.com/codewithvishuuu/velour-modern-fashion",
      image: "",
      imageAlt: "VELOUR preview",
      cover: "",
      coverAlt: "",
      hue: 35,
      stack: ["Next.js", "React", "TypeScript", "InsForge", "PayPal"],
      details: [
        { title: "Storefront", body: "Responsive catalog, product detail, search, wishlist, cart, and order-history flows with server-side pricing." },
        { title: "Backend integration", body: "InsForge Postgres-backed accounts and order data with PayPal payment verification on the server." },
      ],
    },
    {
      id: "cinematch",
      name: "CineMatch",
      tagline: "Content-based movie recommendation system.",
      description: "Content-based movie recommendation system using Python, TF-IDF, cosine similarity, TMDB API, and Streamlit.",
      longDescription:
        "CineMatch is a content-based movie recommendation system that vectorizes movie storylines and metadata with TF-IDF, ranks similar titles with cosine similarity, and builds an interactive discovery experience with Streamlit and the TMDB API.",
      kind: "Machine learning",
      year: "2026",
      liveUrl: "",
      repoUrl: "https://github.com/codewithvishuuu/cinematch-movie-recommender",
      image: "",
      imageAlt: "CineMatch preview",
      cover: "",
      coverAlt: "",
      hue: 8,
      stack: ["Python", "Streamlit", "TF-IDF", "Cosine similarity", "TMDB API"],
      details: [
        { title: "Recommendation engine", body: "Converts movie content into TF-IDF vectors and ranks the closest matches using cosine similarity." },
        { title: "Streamlit interface", body: "Interactive recommendation experience powered by TMDB API metadata and movie artwork." },
      ],
    },
    {
      id: "zentry-loot-radar",
      name: "zentry-loot-radar",
      tagline: "React + Vite gaming discovery hub and watchlist powered by the RAWG API.",
      description: "React + Vite gaming discovery hub & watchlist powered by the RAWG API.",
      longDescription:
        "zentry-loot-radar is a React and Vite gaming discovery hub with a persistent watchlist, powered by the RAWG Video Games Database API and presented through a GSAP and Tailwind CSS interface.",
      kind: "Web app",
      year: "2026",
      liveUrl: "",
      repoUrl: "https://github.com/codewithvishuuu/zentry-loot-radar",
      image: "",
      imageAlt: "zentry-loot-radar preview",
      cover: "",
      coverAlt: "",
      hue: 270,
      stack: ["React", "Vite", "Tailwind CSS", "GSAP", "RAWG API"],
      details: [
        { title: "Game discovery", body: "Browse the RAWG catalog with search, filters, sorting, and full game dossier views." },
        { title: "Persistent watchlist", body: "Save games to a personal watchlist that stays available across reloads." },
      ],
    },
  ], // { id, name, tagline, description, longDescription, status, kind, year, liveUrl, repoUrl, image, cover, stack }

  shenanigans: [], // { id, title, subtitle, description, stack[], repoUrl, liveUrl, art, command }

  skills: [
    { group: "Languages", items: ["Python", "JavaScript/TypeScript"] },
    { group: "Frontend", items: ["React", "Vite", "Next.js", "Tailwind CSS", "GSAP"] },
    { group: "Backend & data", items: ["Streamlit", "Supabase", "Upstash Redis"] },
    { group: "Tools", items: ["Git", "GitHub"] },
    { group: "Cloud & networking", items: ["Google Cloud", "Networking"] },
  ],

  // Set featured: true on one item. Only mark its HTTPS link verified after checking the destination.
  highlights: [
    {
      featured: true,
      label: "Certification",
      title: "Google Cloud Computing Foundations Certificate",
      date: "May 9, 2026",
      description: "Google Cloud certification covering cloud computing foundations.",
      hue: 210,
      href: "https://www.credly.com/users/vishal-kumar.24e6c7a0",
      verified: true,
    },
    {
      label: "Certification",
      title: "Cisco Networking Basics",
      date: "July 26, 2026",
      description: "Cisco Networking Academy certification covering networking fundamentals.",
      hue: 190,
      href: "https://www.credly.com/users/vishal-kumar.24e6c7a0",
      verified: true,
    },
    {
      label: "Certification",
      title: "Kaggle Intro to Deep Learning",
      date: "November 14, 2026",
      description: "Kaggle Learn certification covering deep learning fundamentals.",
      hue: 265,
      href: "https://www.credly.com/users/vishal-kumar.24e6c7a0",
      verified: true,
    },
  ], // { label, status?, title, date, description, image, imageAlt, value?, metricLabel?, badge?, project?, featured?, href?, verified? }

  blogs: [], // { title, date, summary, href }
  blogsEmpty: "No posts yet. The first one is still in the console logs.",

  resume: {
    url: "/resume", // dedicated résumé route; shared by the home shortcut and terminal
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

  // Preview data for the social hover cards in production; empty fields hide
  // that part of the card, so never fill these with demo numbers.
  socials: {
    github: {
      username: "codewithvishuuu",
      name: "Vishal Kumar",
      bio: "Computer Science student building AI/ML and web projects.",
      location: "JH-Ranchi, India",
      avatar: "/avatars/portrait.webp",
      screenshot: "/previews/github.png",
    },
    leetcode: {
      username: "codewithvishuuu",
      name: "Vishal Kumar",
      bio: "Solving DSA problems and building AI/ML projects.",
      avatar: "/avatars/portrait.webp",
      screenshot: "/previews/leetcode.png",
    },
    linkedin: {
      username: "vishal-kumar-805248335",
      name: "Vishal Kumar",
      headline: "BCA Student at DSPMU · AI/ML, Cloud & Full-Stack Dev",
      location: "JH-Ranchi, India",
      avatar: "/avatars/portrait.webp",
      screenshot: "/previews/linkedin.png",
    },
    devto: {
      username: "devvisshuuu",
      url: "https://dev.to/devvisshuuu",
      name: "Vishal Kumar",
      bio: "Thoughts and tutorials on the things I build and break.",
      avatar: "/avatars/portrait.webp",
      screenshot: "/previews/dev.png",
    },
    npm: { username: "", name: "", packages: [], packageCount: null, downloads: "", avatar: "" },
    trailblazer: {
      username: "salesforce.com/trailblazer/y8st09uj4wx86uu47z",
      name: "Vishal Kumar",
      bio: "My Salesforce Trailblazer profile: badges, ranks & certifications.",
      avatar: "/avatars/portrait.webp",
      screenshot: "/previews/trailblazer.png",
    },
    discord: {
      username: "visshuuu",
      name: "Vishal Kumar",
      bio: "Building AI & Cloud apps · Open to quick chats and collaborations.",
      avatar: "/avatars/portrait.webp",
      screenshot: "/previews/discord.png",
    },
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
