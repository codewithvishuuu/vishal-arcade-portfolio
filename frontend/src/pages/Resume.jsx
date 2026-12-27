import { Printer } from "lucide-react";
import profile from "../data/profile.js";
import { PageHeader } from "../components/SiteChrome.jsx";
import { useOpenCommand } from "../lib/command.jsx";

const COURSEWORK = "Data Structures & Algorithms, OOP, DBMS, Operating Systems, Computer Networks, Software Engineering";

const PROJECTS = [
  {
    name: "VELOUR",
    description: "Responsive fashion e-commerce web application with frontend architecture and backend database integration.",
  },
  {
    name: "CineMatch",
    description: "Content-based movie recommendation system using TF-IDF, cosine similarity, the TMDB API, and Streamlit.",
  },
];

const CERTIFICATIONS = [
  { title: "Google Cloud Computing Foundations", date: "May 2026" },
  { title: "Networking Basics – Cisco", date: "Jul 2026" },
  { title: "Intro to Deep Learning – Kaggle Learn", date: "Nov 2026" },
];

const ACHIEVEMENTS = [
  "Google Cloud Skills Arcade Season 2 — Arcade Legend Tier",
  "GeeksforGeeks 60 Days POTD Challenge",
  "GirlScript Summer of Code — Accepted Participant",
];

const EDUCATION_FALLBACK = {
  school: "Dr. Shyama Prasad Mukherjee University (DSPMU), Ranchi",
  degree: "Bachelor of Computer Applications (BCA)",
  detail: "CGPA: 8.5/10 up to 3rd semester",
};

export default function Resume() {
  const openCommand = useOpenCommand();
  const { identity, links } = profile;
  const education = profile.education?.[0] || EDUCATION_FALLBACK;
  const githubUrl = links.github || "https://github.com/codewithvishuuu";
  const githubHandle = profile.activity?.githubUsername || "codewithvishuuu";
  const linkedinUrl = links.linkedin || "https://www.linkedin.com/in/vishal-kumar-805248335";
  const linkedinHandle = linkedinUrl.replace(/^https?:\/\/(www\.)?linkedin\.com\//i, "").replace(/\/$/, "");

  return (
    <>
      <PageHeader title="Resume" subtitle="Resume / CV" bannerVariant="contact" onOpenCommand={openCommand} />
      <main id="main" className="main resume-page">
        <section className="section">
          <div className="cv-sheet">
            <header className="cv-header">
              <div className="cv-heading">
                <p className="small-label">Curriculum Vitae</p>
                <h2>{identity.name}</h2>
                <p className="cv-role">{identity.role}</p>
              </div>
              <button className="button resume-print-button" type="button" onClick={() => window.print()}>
                <Printer size={14} aria-hidden="true" />
                Print / Save as PDF
              </button>
            </header>

            <p className="cv-contact">
              <span>{identity.location || "JH-Ranchi, India"}</span>
              <span className="cv-dot" aria-hidden="true">·</span>
              {links.email ? <a href={`mailto:${links.email}`}>{links.email}</a> : null}
              <span className="cv-dot" aria-hidden="true">·</span>
              <a href={githubUrl} target="_blank" rel="noreferrer">GitHub: {githubHandle}</a>
              <span className="cv-dot" aria-hidden="true">·</span>
              <a href={linkedinUrl} target="_blank" rel="noreferrer">LinkedIn: {linkedinHandle}</a>
            </p>

            <div className="cv-sections">
              <section className="cv-block">
                <h3>Education</h3>
                <div className="cv-item">
                  <div className="cv-item-head">
                    <strong>{education.school}</strong>
                  </div>
                  <p>{education.degree}</p>
                  {education.detail ? <p className="cv-muted">{education.detail}</p> : null}
                </div>
              </section>

              <section className="cv-block">
                <h3>Coursework</h3>
                <p className="cv-text">{COURSEWORK}</p>
              </section>

              <section className="cv-block">
                <h3>Projects</h3>
                {PROJECTS.map((project) => (
                  <div className="cv-item" key={project.name}>
                    <div className="cv-item-head">
                      <strong>{project.name}</strong>
                    </div>
                    <p>{project.description}</p>
                  </div>
                ))}
              </section>

              <section className="cv-block">
                <h3>Certifications</h3>
                {CERTIFICATIONS.map((certification) => (
                  <div className="cv-cert-row" key={certification.title}>
                    <span>{certification.title}</span>
                    <span>{certification.date}</span>
                  </div>
                ))}
              </section>

              <section className="cv-block">
                <h3>Achievements</h3>
                <ul className="cv-list">
                  {ACHIEVEMENTS.map((achievement) => (
                    <li key={achievement}>{achievement}</li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
