import { useEffect, useRef, useState } from "react";
import { MessageSquare, Trash2, Send, LogOut, Pencil, Check, X, RefreshCw, ShieldAlert, Eye, EyeOff } from "lucide-react";
import profile from "../data/profile.js";
import { PageHeader } from "../components/SiteChrome.jsx";
import { useOpenCommand } from "../lib/command.jsx";
import { RichText } from "./Home.jsx";
import { guestbook, unavailable } from "../lib/guestbook.js";
import { GuestbookAvatar, GoogleGlyph } from "../components/GuestbookShared.jsx";

const MAX_MESSAGE = 280;
const PAGE_SIZE = 10;

export default function Guestbook() {
  const openCommand = useOpenCommand();
  const [state, setState] = useState({ phase: "loading" });
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const posting = useRef(false);
  const authPopup = useRef(null);
  const authPoll = useRef(null);
  const authRefreshing = useRef(false);

  function applyLoaded(data) {
    setState({ phase: "ready", ...data });
    setError(data.authError || "");
  }

  async function refreshAuthState(closedMessage = "") {
    if (authRefreshing.current) return;
    authRefreshing.current = true;
    try {
      const data = await guestbook.load({ limit: PAGE_SIZE });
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
      applyLoaded(await guestbook.load({ limit: PAGE_SIZE }));
    } catch (err) {
      setState({ phase: unavailable(err) ? "unavailable" : "error", problem: err.message });
    }
  }

  useEffect(() => {
    let active = true;
    guestbook.load({ limit: PAGE_SIZE })
      .then(data => {
        if (!active) return;
        applyLoaded(data);
        // The OAuth popup shares this origin; it finishes the PKCE exchange,
        // tells the opener, and closes itself.
        if (window.opener && window.opener !== window) {
          window.opener.postMessage({ type: "vk-google-auth-complete" }, window.location.origin);
          window.close();
        }
      })
      .catch(err => {
        if (!active) return;
        if (window.opener && window.opener !== window) {
          window.opener.postMessage({ type: "vk-google-auth-complete" }, window.location.origin);
          window.close();
          return;
        }
        setState({ phase: unavailable(err) ? "unavailable" : "error", problem: err.message });
      });
    const stop = guestbook.onAuthChange(({ event, session: next }) => {
      if (!active || event === "INITIAL_SESSION") return;
      if (event === "SIGNED_OUT") {
        setState(current => {
          const entries = (current.entries || []).filter(entry => !entry.hidden).map(entry => ({ ...entry, mine: false }));
          const removed = (current.entries?.length || 0) - entries.length;
          return { ...current, session: next, entries, total: Math.max(0, (current.total || 0) - removed) };
        });
        setEditing(null);
      } else if (next.signedIn) {
        setState(current => ({ ...current, session: next }));
      }
    });
    const onAuthMessage = event => {
      if (event.origin !== window.location.origin || event.data?.type !== "vk-google-auth-complete") return;
      window.clearInterval(authPoll.current);
      authPoll.current = null;
      authPopup.current = null;
      refreshAuthState("Sign-in window closed before Google sign-in completed.");
    };
    window.addEventListener("message", onAuthMessage);
    return () => {
      active = false;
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
    try {
      const result = await guestbook.signOut();
      setRedirecting(false);
      setEditing(null);
      setState(current => {
        const entries = (current.entries || []).filter(entry => !entry.hidden).map(entry => ({ ...entry, mine: false }));
        const removed = (current.entries?.length || 0) - entries.length;
        return { ...current, session: result.session, entries, total: Math.max(0, (current.total || 0) - removed) };
      });
      setStatus("Signed out.");
      guestbook.load({ limit: PAGE_SIZE }).then(applyLoaded).catch(() => {});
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
        entries: [result.entry, ...current.entries],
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

  async function loadMore() {
    const entries = state.entries || [];
    const last = entries[entries.length - 1];
    if (!last || loadingMore || busy || entries.length >= state.total) return;
    setLoadingMore(true);
    setError("");
    try {
      const page = await guestbook.more({
        before: { createdAt: last.createdAt, id: last.id },
        limit: PAGE_SIZE,
      });
      setState(current => {
        const seen = new Set((current.entries || []).map(entry => entry.id));
        const appended = page.entries.filter(entry => !seen.has(entry.id));
        return {
          ...current,
          entries: [...(current.entries || []), ...appended],
          total: page.total ?? current.total,
        };
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMore(false);
    }
  }

  async function remove(entry) {
    setBusy(true);
    setError("");
    try {
      await guestbook.remove(entry.id);
      setState(current => ({
        ...current,
        entries: current.entries.filter(item => item.id !== entry.id),
        total: Math.max(0, current.total - 1),
      }));
      if (editing?.id === entry.id) setEditing(null);
      setStatus("Note removed.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function moderate(entry) {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const result = await guestbook.moderate(entry.id, !entry.hidden);
      setState(current => ({
        ...current,
        entries: current.entries.map(item => item.id === entry.id ? { ...item, ...result.entry } : item),
      }));
      if (result.entry.hidden && editing?.id === entry.id) setEditing(null);
      setStatus(result.entry.hidden ? "Note hidden from visitors." : "Note visible again.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit(entry) {
    const clean = editing.message.trim();
    if (!clean) return setError("Write a short message first.");
    setBusy(true);
    setError("");
    try {
      const result = await guestbook.edit(entry.id, clean);
      setState(current => ({
        ...current,
        entries: current.entries.map(item => item.id === entry.id ? { ...item, ...result.entry } : item),
      }));
      setEditing(null);
      setStatus("Note updated.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const hasMore = Boolean(state.entries?.length) && state.entries.length < state.total;

  return (
    <>
      <PageHeader title="Guestbook" subtitle="Leave a note" onOpenCommand={openCommand} />
      <main id="main" className="main guestbook-page">
        <section className="section">
          <p className="page-lede">
            <RichText text={profile.pageIntros.guestbook} />
          </p>

          {state.phase === "loading" ? (
            <p className="guestbook-status" role="status">Loading notes…</p>
          ) : state.phase === "unavailable" ? (
            <div className="guestbook-unavailable" role="note">
              <MessageSquare size={15} aria-hidden="true" />
              <div>
                <strong>Shared notes are offline.</strong>
                <p>{state.problem || profile.guestbook.unavailable}</p>
                <p className="muted">Google sign-in and posting are disabled until Supabase is configured.</p>
              </div>
            </div>
          ) : state.phase === "error" ? (
            <div className="guestbook-unavailable" role="alert">
              <ShieldAlert size={15} aria-hidden="true" />
              <div>
                <strong>Couldn’t load the guestbook.</strong>
                <p>{state.problem}</p>
                <button type="button" className="button" onClick={load}>
                  <RefreshCw size={12} aria-hidden="true" /> Try again
                </button>
              </div>
            </div>
          ) : (
            <>
              {session.signedIn ? (
                <form className="form guestbook-composer" onSubmit={post} noValidate>
                  <div className="guestbook-signed-in">
                    <GuestbookAvatar name={session.name} src={session.avatar} />
                    <span>Signed in as <strong>{session.name}</strong></span>
                    {session.moderator ? <span className="guestbook-role">Owner</span> : null}
                    <button type="button" className="button" onClick={signOut} disabled={busy}>
                      <LogOut size={12} aria-hidden="true" /> Sign out
                    </button>
                  </div>
                  <div className="field">
                    <label htmlFor="guest-message">Message</label>
                    <textarea
                      id="guest-message"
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
              ) : (
                <div className="guestbook-signin">
                  <p className="guestbook-signin-title">Sign in to leave a note on my guestbook <span aria-hidden="true">✍️</span></p>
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
                  <p className="form-status" aria-live="polite">{status}</p>
                </div>
              )}

              <p className="guestbook-privacy">
                Notes are public. Your Google display name and avatar appear with your note; your email isn’t stored or shown.
                You can delete your own notes while signed in, or use the contact links in the footer to ask for removal after signing out.
              </p>

              <div className="guestbook-entries">
                <div className="list-toolbar">
                  <h2>{state.total ? `${state.total} note${state.total === 1 ? "" : "s"}` : "Notes"}</h2>
                </div>
                {state.entries?.length ? (
                  <>
                    <ul className="guestbook-list">
                      {state.entries.map(entry => (
                        <li key={entry.id} className={`guestbook-entry${entry.hidden ? " is-hidden" : ""}`}>
                          <div className="guestbook-head-v2">
                            <GuestbookAvatar name={entry.name} src={entry.avatar} />
                            <span className="guestbook-meta">
                              <strong>{entry.name}</strong>
                              <span className="guestbook-date">{entry.date}</span>
                              {entry.hidden ? <span className="guestbook-role">Hidden</span> : null}
                            </span>
                            {(entry.mine || session.moderator) ? (
                              <span className="guestbook-actions">
                                {entry.mine ? (editing?.id === entry.id ? (
                                  <>
                                    <button type="button" className="icon-button icon-button-small" onClick={() => saveEdit(entry)} disabled={busy} aria-label={`Save note from ${entry.name}`}>
                                      <Check size={13} aria-hidden="true" />
                                    </button>
                                    <button type="button" className="icon-button icon-button-small" onClick={() => { setEditing(null); setError(""); }} aria-label="Cancel editing">
                                      <X size={13} aria-hidden="true" />
                                    </button>
                                  </>
                                ) : (
                                  <button type="button" className="icon-button icon-button-small" onClick={() => { setEditing({ id: entry.id, message: entry.message }); setError(""); }} aria-label={`Edit note from ${entry.name}`}>
                                    <Pencil size={13} aria-hidden="true" />
                                  </button>
                                )) : null}
                                {session.moderator ? (
                                  <button
                                    type="button"
                                    className="icon-button icon-button-small"
                                    onClick={() => moderate(entry)}
                                    disabled={busy}
                                    aria-label={entry.hidden ? `Unhide note from ${entry.name}` : `Hide note from ${entry.name}`}
                                    title={entry.hidden ? "Unhide note" : "Hide note"}
                                  >
                                    {entry.hidden ? <Eye size={13} aria-hidden="true" /> : <EyeOff size={13} aria-hidden="true" />}
                                  </button>
                                ) : null}
                                {entry.mine ? (
                                  <button type="button" className="icon-button icon-button-small guestbook-delete" onClick={() => remove(entry)} disabled={busy} aria-label={`Delete note from ${entry.name}`}>
                                    <Trash2 size={13} aria-hidden="true" />
                                  </button>
                                ) : null}
                              </span>
                            ) : null}
                          </div>
                          {editing?.id === entry.id ? (
                            <textarea
                              className="guestbook-edit"
                              value={editing.message}
                              maxLength={MAX_MESSAGE}
                              rows={3}
                              onChange={event => setEditing({ ...editing, message: event.target.value })}
                              aria-label={`Edit message from ${entry.name}`}
                            />
                          ) : (
                            <p className="guestbook-message">{entry.message}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                    {hasMore ? (
                      <div className="guestbook-more">
                        <button type="button" className="button" onClick={loadMore} disabled={loadingMore || busy}>
                          {loadingMore ? "Loading…" : "Load more notes"}
                        </button>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <div className="inline-empty-block">
                    <p>No notes yet. Yours would be the first.</p>
                    <p className="muted">{session.signedIn ? "Use the form above to leave the first note." : "Sign in above to leave the first note."}</p>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </main>
    </>
  );
}
