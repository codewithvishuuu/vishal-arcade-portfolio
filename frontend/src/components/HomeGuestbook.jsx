import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { LogOut, MessageSquare, RefreshCw, Send, ShieldAlert } from "lucide-react";
import { GuestbookAvatar, GoogleGlyph } from "./GuestbookShared.jsx";
import Reveal from "./Reveal.jsx";
import { guestbook, unavailable } from "../lib/guestbook.js";

const MAX_MESSAGE = 280;
const HOME_LIMIT = 3;

export default function HomeGuestbook() {
  const [state, setState] = useState({ phase: "loading" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const posting = useRef(false);
  const authPopup = useRef(null);
  const authPoll = useRef(null);
  const authRefreshing = useRef(false);
  const sectionRef = useRef(null);

  function applyLoaded(data) {
    setState({ phase: "ready", ...data, entries: (data.entries || []).filter(entry => !entry.hidden) });
    setError(data.authError || "");
  }

  async function refreshAuthState(closedMessage = "") {
    if (authRefreshing.current) return;
    authRefreshing.current = true;
    try {
      const data = await guestbook.recent(HOME_LIMIT);
      applyLoaded(data);
      if (!data.session.signedIn && closedMessage) setError(closedMessage);
    } catch (err) {
      setError(err.message);
    } finally {
      authRefreshing.current = false;
      setRedirecting(false);
      setBusy(false);
    }
  }

  async function load() {
    setState({ phase: "loading" });
    try {
      applyLoaded(await guestbook.recent(HOME_LIMIT));
    } catch (err) {
      setState({ phase: unavailable(err) ? "unavailable" : "error", problem: err.message });
    }
  }

  useEffect(() => {
    let active = true;
    let started = false;
    let stop = () => {};
    let observer = null;
    let fallback = null;

    const onAuthMessage = event => {
      if (event.origin !== window.location.origin || event.data?.type !== "vk-google-auth-complete") return;
      window.clearInterval(authPoll.current);
      authPoll.current = null;
      authPopup.current = null;
      refreshAuthState("Sign-in window closed before Google sign-in completed.");
    };

    const start = () => {
      if (started || !active) return;
      started = true;
      clearTimeout(fallback);
      observer?.disconnect();
      guestbook.recent(HOME_LIMIT)
        .then(data => { if (active) applyLoaded(data); })
        .catch(err => {
          if (!active) return;
          setState({ phase: unavailable(err) ? "unavailable" : "error", problem: err.message });
        });
      stop = guestbook.onAuthChange(({ event, session: next }) => {
        if (!active || event === "INITIAL_SESSION") return;
        if (event === "SIGNED_OUT") {
          setState(current => {
            const entries = (current.entries || []).filter(entry => !entry.hidden).map(entry => ({ ...entry, mine: false }));
            const removed = (current.entries?.length || 0) - entries.length;
            return { ...current, session: next, entries, total: Math.max(0, (current.total || 0) - removed) };
          });
        } else if (next.signedIn) {
          setState(current => ({ ...current, session: next }));
        }
      });
    };

    window.addEventListener("message", onAuthMessage);
    // The section sits far below the fold: load the Supabase SDK and RPCs only
    // when it approaches the viewport, with a fallback for bots/no-scroll visits.
    const node = sectionRef.current;
    if ("IntersectionObserver" in window && node) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) start();
      }, { rootMargin: "300px 0px" });
      observer.observe(node);
    } else {
      start();
    }
    fallback = window.setTimeout(start, 8000);

    return () => {
      active = false;
      clearTimeout(fallback);
      observer?.disconnect();
      stop();
      window.removeEventListener("message", onAuthMessage);
      window.clearInterval(authPoll.current);
    };
  }, []);

  const session = state.session ?? { signedIn: false };

  async function signIn() {
    if (busy || redirecting) return;
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const result = await guestbook.signIn();
      if (result.popup) {
        setRedirecting(true);
        authPopup.current = result.popup;
        window.clearInterval(authPoll.current);
        authPoll.current = window.setInterval(() => {
          if (!authPopup.current || !authPopup.current.closed) return;
          window.clearInterval(authPoll.current);
          authPoll.current = null;
          authPopup.current = null;
          refreshAuthState("Sign-in window closed before Google sign-in completed.");
        }, 450);
      } else {
        setRedirecting(true);
      }
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const result = await guestbook.signOut();
      setRedirecting(false);
      setState(current => {
        const entries = (current.entries || []).filter(entry => !entry.hidden).map(entry => ({ ...entry, mine: false }));
        const removed = (current.entries?.length || 0) - entries.length;
        return { ...current, session: result.session, entries, total: Math.max(0, (current.total || 0) - removed) };
      });
      setStatus("Signed out.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function post(event) {
    event.preventDefault();
    if (posting.current) return;
    const clean = message.trim();
    if (!clean) return setError("Write a short message first.");
    posting.current = true;
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const result = await guestbook.post(clean);
      setState(current => ({
        ...current,
        entries: [result.entry, ...current.entries].slice(0, HOME_LIMIT),
        total: Number.isFinite(result.total) ? result.total : current.total + 1,
      }));
      setMessage("");
      setStatus("Note posted.");
    } catch (err) {
      setError(err.message);
    } finally {
      posting.current = false;
      setBusy(false);
    }
  }

  const entries = state.entries || [];
  const total = state.total || 0;

  return (
    <section ref={sectionRef} id="comments" className="section home-guestbook" aria-labelledby="home-guestbook-heading">
      <Reveal>
        <p className="home-guestbook-kicker">Guestbook</p>
        <h2 id="home-guestbook-heading" className="home-guestbook-title">Leave a message</h2>

        {state.phase === "loading" ? (
          <div className="home-guestbook-card home-guestbook-loading" role="status" aria-label="Loading guestbook">
            <span className="home-guestbook-spinner" aria-hidden="true" />
          </div>
        ) : state.phase === "unavailable" ? (
          <div className="home-guestbook-card">
            <div className="home-guestbook-unavailable" role="note">
              <MessageSquare size={15} aria-hidden="true" />
              <div>
                <strong>Shared notes are offline.</strong>
                <p>{state.problem || "The shared guestbook service isn't connected in this build."}</p>
                <p className="muted">Google sign-in and posting are disabled until Supabase is configured.</p>
              </div>
            </div>
          </div>
        ) : state.phase === "error" ? (
          <div className="home-guestbook-card">
            <div className="home-guestbook-unavailable" role="alert">
              <ShieldAlert size={15} aria-hidden="true" />
              <div>
                <strong>Couldn’t load the guestbook.</strong>
                <p>{state.problem}</p>
                <button type="button" className="button" onClick={load}>
                  <RefreshCw size={12} aria-hidden="true" /> Try again
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {session.signedIn ? (
              <div className="home-guestbook-card">
                <form className="form guestbook-composer home-guestbook-composer" onSubmit={post} noValidate>
                  <div className="guestbook-signed-in">
                    <GuestbookAvatar name={session.name} src={session.avatar} />
                    <span>Signed in as <strong>{session.name}</strong></span>
                    <button type="button" className="button" onClick={signOut} disabled={busy}>
                      <LogOut size={12} aria-hidden="true" /> Sign out
                    </button>
                  </div>
                  <div className="field">
                    <label htmlFor="home-guest-message">Message</label>
                    <textarea
                      id="home-guest-message"
                      name="message"
                      value={message}
                      onChange={event => setMessage(event.target.value)}
                      maxLength={MAX_MESSAGE}
                      rows={3}
                      placeholder="Say something nice, or honest."
                    />
                    <span className="field-count">{message.length}/{MAX_MESSAGE}</span>
                  </div>
                  {error ? <p className="form-error" role="alert">{error}</p> : null}
                  <div className="form-actions">
                    <button className="button button-primary" type="submit" disabled={busy}>
                      <Send size={13} aria-hidden="true" /> Post note
                    </button>
                    <p className="form-status" aria-live="polite">{status}</p>
                  </div>
                </form>
              </div>
            ) : (
              <div className="home-guestbook-card">
                <div className="home-guestbook-signin">
                  <p className="home-guestbook-signin-text">Sign in to leave a comment on my guestbook!</p>
                  <button
                    className="google-auth-button"
                    type="button"
                    onClick={signIn}
                    disabled={busy || redirecting}
                    aria-busy={redirecting}
                  >
                    <span className="google-auth-shine" aria-hidden="true" />
                    <span className="google-auth-logo" aria-hidden="true"><GoogleGlyph /></span>
                    <span className="google-auth-label">{redirecting ? "Waiting for Google…" : "Continue with Google"}</span>
                  </button>
                  {error ? <p className="form-error" role="alert">{error}</p> : null}
                  {status ? <p className="form-status" aria-live="polite">{status}</p> : null}
                </div>
              </div>
            )}

            <div className="home-guestbook-list">
              {entries.length ? (
                <ul className="home-guestbook-entries">
                  {entries.map(entry => (
                    <li key={entry.id} className="home-guestbook-entry">
                      <div className="home-guestbook-avatar">
                        <GuestbookAvatar name={entry.name} src={entry.avatar} />
                      </div>
                      <div className="home-guestbook-entry-body">
                        <div className="home-guestbook-entry-head">
                          <span className="home-guestbook-name">{entry.name}</span>
                          <time className="home-guestbook-date" dateTime={entry.createdAt}>{entry.date}</time>
                        </div>
                        <div className="home-guestbook-bubble">
                          <p>{entry.message}</p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="home-guestbook-empty">No messages yet. Be the first to leave one.</p>
              )}
              <div className="home-guestbook-viewall">
                <Link to="/guestbook">
                  View all {total} comment{total === 1 ? "" : "s"} <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </>
        )}
      </Reveal>
    </section>
  );
}
