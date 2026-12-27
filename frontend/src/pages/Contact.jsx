import { useRef, useState } from "react";
import { Mail, MapPin, Send } from "lucide-react";
import profile from "../data/profile.js";
import { PageHeader } from "../components/SiteChrome.jsx";
import { useOpenCommand } from "../lib/command.jsx";
import { sendContactMessage } from "../lib/contact.js";
import { GitHubIcon, LinkedInIcon, XIcon, GlobeIcon } from "../components/BrandIcons.jsx";

const LIMITS = { name: 80, email: 254, message: 2000 };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(values) {
  const errors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const message = values.message.trim();
  if (!name) errors.name = "Enter your name.";
  else if (name.length > LIMITS.name) errors.name = `Keep your name under ${LIMITS.name} characters.`;
  if (!email) errors.email = "Enter your email address.";
  else if (email.length > LIMITS.email) errors.email = `Keep your email under ${LIMITS.email} characters.`;
  else if (!EMAIL_PATTERN.test(email)) errors.email = "Enter a valid email address, like you@example.com.";
  if (!message) errors.message = "Write a message first.";
  else if (message.length > LIMITS.message) errors.message = "Keep your message under 2,000 characters.";
  return errors;
}

const idleSubmit = { state: "idle", message: "", offline: false, validation: false };

export default function Contact() {
  const openCommand = useOpenCommand();
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState({});
  const [submit, setSubmit] = useState(idleSubmit);
  const submitted = useRef(false);
  const inFlight = useRef(false);
  const requestId = useRef("");
  const links = profile.links;

      const channels = [
        links.email && { label: links.email, href: `mailto:${links.email}`, Icon: Mail, copy: true },
        links.github && { label: "GitHub", href: links.github, Icon: GitHubIcon },
        links.linkedin && { label: "LinkedIn", href: links.linkedin, Icon: LinkedInIcon },
        links.x && { label: "X", href: links.x, Icon: XIcon },
        links.website && { label: "Website", href: links.website, Icon: GlobeIcon },
      ].filter(Boolean);

  const sending = submit.state === "sending";

  const update = (key) => (event) => {
    const next = { ...form, [key]: event.target.value };
    setForm(next);
    // A changed message is a new submission, not a retry of the previous one.
    requestId.current = "";
    if (submitted.current) setErrors(validate(next));
    if (submit.state === "error" || submit.state === "success") setSubmit(idleSubmit);
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (inFlight.current) return;
    submitted.current = true;
    const nextErrors = validate(form);
    setErrors(nextErrors);
    const firstInvalid = ["name", "email", "message"].find((key) => nextErrors[key]);
    if (firstInvalid) {
      setSubmit({ ...idleSubmit, state: "error", message: "Please fix the highlighted fields.", validation: true });
      document.getElementById(`contact-${firstInvalid}`)?.focus();
      return;
    }
    inFlight.current = true;
    if (!requestId.current) {
      requestId.current = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }
    setSubmit({ ...idleSubmit, state: "sending" });
    try {
      const result = await sendContactMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        message: form.message.trim(),
        requestId: requestId.current,
      });
      requestId.current = "";
      submitted.current = false;
      setForm({ name: "", email: "", message: "" });
      setErrors({});
      setSubmit({
        ...idleSubmit,
        state: "success",
        message: result.duplicate
          ? "This message was already received, so no duplicate was sent."
          : "Message sent to the DEV mock inbox. No real email left this device.",
      });
    } catch (error) {
      if (error.fields) {
        setErrors(error.fields);
        submitted.current = true;
      }
      setSubmit({
        ...idleSubmit,
        state: "error",
        offline: Boolean(error.offline),
        validation: !error.offline && Boolean(error.fields),
        message: error.offline && channels.length === 0
          ? "Email delivery isn’t connected in this build, so nothing was sent. No public contact channels are listed yet."
          : error.message || "Could not send the message. Try again.",
      });
    } finally {
      inFlight.current = false;
    }
  };

  const label = sending
    ? "Sending…"
    : submit.state === "error" && !submit.validation && !submit.offline
      ? "Try Again"
      : "Send Message";

  return (
    <>
      <PageHeader title="Contact" subtitle="Open for meaningful work." bannerVariant="contact" onOpenCommand={openCommand} />
      <main id="main" className="main contact-page">
        <section className="section">
          <form className="form contact-form" onSubmit={onSubmit} noValidate aria-busy={sending}>
            <div className={`field${errors.name ? " has-error" : ""}`}>
              <label htmlFor="contact-name">Full name</label>
              <input
                id="contact-name"
                name="name"
                value={form.name}
                onChange={update("name")}
                autoComplete="name"
                placeholder="Your name"
                maxLength={LIMITS.name}
                required
                aria-invalid={errors.name ? "true" : undefined}
                aria-describedby={errors.name ? "contact-name-error" : undefined}
              />
              {errors.name ? <p className="field-error" id="contact-name-error">{errors.name}</p> : null}
            </div>
            <div className={`field${errors.email ? " has-error" : ""}`}>
              <label htmlFor="contact-email">Email address</label>
              <input
                id="contact-email"
                name="email"
                type="email"
                inputMode="email"
                value={form.email}
                onChange={update("email")}
                autoComplete="email"
                placeholder="you@example.com"
                maxLength={LIMITS.email}
                required
                aria-invalid={errors.email ? "true" : undefined}
                aria-describedby={errors.email ? "contact-email-error" : undefined}
              />
              {errors.email ? <p className="field-error" id="contact-email-error">{errors.email}</p> : null}
            </div>
            <div className={`field${errors.message ? " has-error" : ""}`}>
              <div className="field-head">
                <label htmlFor="contact-message">Message</label>
                <span className="field-count" id="contact-message-count">{form.message.length} / {LIMITS.message}</span>
              </div>
              <textarea
                id="contact-message"
                name="message"
                rows={4}
                value={form.message}
                onChange={update("message")}
                placeholder="What would you like to talk about?"
                maxLength={LIMITS.message}
                required
                aria-invalid={errors.message ? "true" : undefined}
                aria-describedby={`contact-message-count${errors.message ? " contact-message-error" : ""}`}
              />
              {errors.message ? <p className="field-error" id="contact-message-error">{errors.message}</p> : null}
            </div>
            {submit.message ? (
              <p
                className={`form-status form-status-${submit.state}`}
                role={submit.state === "error" ? "alert" : "status"}
                aria-live={submit.state === "error" ? "assertive" : "polite"}
              >
                {submit.message}
              </p>
            ) : null}
            <div className="form-actions form-actions-centered">
              <button className="button contact-submit" type="submit" disabled={sending} aria-disabled={sending}>
                <Send size={13} aria-hidden="true" />
                {label}
              </button>
            </div>
          </form>

          {import.meta.env.DEV ? (
            <p className="form-hint">
              DEVELOPMENT MOCK · Messages are stored in the local emulator only; no real email is sent.
            </p>
          ) : null}

          {!links.email ? (
            <div className="demo-banner" role="note">
              <Mail size={14} aria-hidden="true" />
              <div>{profile.contact.note}</div>
            </div>
          ) : null}

          <div className="contact-channels">
            <p className="small-label">Find me</p>
            {channels.length ? (
              <ul className="channel-list">
                {channels.map(({ label, href, Icon }) => (
                  <li key={label}>
                    <a href={href} target={href.startsWith("mailto:") ? undefined : "_blank"} rel="noreferrer">
                      <Icon size={14} />
                      <span>{label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="inline-empty">
                No public channels are listed yet.
              </p>
            )}
            {profile.identity.location ? (
              <p className="contact-location">
                <MapPin size={13} aria-hidden="true" /> {profile.identity.location}
              </p>
            ) : null}
          </div>
        </section>
      </main>
    </>
  );
}
