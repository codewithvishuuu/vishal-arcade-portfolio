import { ArrowUpRight } from "lucide-react";
import profile from "../data/profile.js";
import { PageHeader } from "../components/SiteChrome.jsx";
import { useOpenCommand } from "../lib/command.jsx";
import { RichText } from "./Home.jsx";

export default function Blogs() {
  const openCommand = useOpenCommand();

  return (
    <>
      <PageHeader title="Blogs" subtitle="Notes and write-ups" backTo="/" onOpenCommand={openCommand} className="highlights-archive-head blogs-archive-head" />
      <main id="main" className="main">
        <section className="section blogs-archive">
          <p className="page-lede">
            <RichText text={profile.pageIntros.blogs} />
          </p>
          {profile.blogsFixture && <small className="section-kicker">Development fixture</small>}

          {profile.blogs.length ? (
            <div className="blog-list blog-list-page">
              {profile.blogs.map((post) => (
                <a key={post.title} className="blog-card" href={post.href} target="_blank" rel="noopener noreferrer">
                  <span className="blog-date">{post.date}</span>
                  <h2>{post.title}</h2>
                  {post.summary && <p>{post.summary}</p>}
                  <span className="text-link">Read post <ArrowUpRight size={12} aria-hidden="true" /></span>
                </a>
              ))}
            </div>
          ) : (
            <div className="blogs-empty">
              <p>{profile.blogsEmpty}</p>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
