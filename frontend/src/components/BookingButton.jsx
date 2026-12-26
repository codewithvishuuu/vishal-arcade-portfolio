import { useRef, useState } from "react";
import { Calendar, X } from "lucide-react";
import { useTheme } from "../lib/theme.jsx";
import { play } from "../lib/sound.js";

export default function BookingButton({ integration, href, fixture }) {
  const dialog = useRef(null);
  const backdropPress = useRef(false);
  const closeTimer = useRef(null);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [closing, setClosing] = useState(false);
  const { dark } = useTheme();

  // `integration` is the central config; legacy `href`/`fixture` props remain supported.
  const config = integration || (href ? { url: href, live: fixture ? false : true } : null);
  let destination;
  try {
    const url = new URL(config?.url || "");
    if (["https:", "http:"].includes(url.protocol)) destination = url;
  } catch {
    return null;
  }
  if (!destination) return null;

  const live = config ? Boolean(config.live) : true;
  const host = destination.hostname.replace(/^(www|app)\./, "");
  let embed;
  if (live && host === "cal.com") {
    embed = new URL(destination.href);
    embed.hostname = "app.cal.com";
    // The /embed route waits for Cal's parent script handshake; the booking page
    // route works directly inside the existing local dialog iframe.
    embed.pathname = embed.pathname.replace(/\/(?:embed\/?)?$/, "");
    embed.searchParams.set("layout", config?.layout || "month_view");
    embed.searchParams.set("embedType", "modal");
    embed.searchParams.set("ui.color-scheme", dark ? "dark" : "light");
    embed.searchParams.set("embed", "");
  }
  const mockHtml = live ? null : fixture || null;
  const frameDoc = live ? embed?.href : mockHtml;

  const activate = (event) => {
    if (live && (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)) return;
    event.preventDefault();
    clearTimeout(closeTimer.current);
    setClosing(false);
    setLoaded(false);
    event.currentTarget.focus({ preventScroll: true });
    dialog.current.showModal();
    setOpen(true);
    play("bookingOpen");
  };
  const close = () => {
    if (!dialog.current?.open || closing) return;
    setClosing(true);
    play("bookingClose");
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      dialog.current?.close();
      setClosing(false);
    }, 165);
  };

  return (
    <>
      <a className="button button-primary booking-btn"
        href={live ? destination.href : "#booking-preview"}
        target={live ? "_blank" : undefined}
        rel={live ? "noreferrer" : undefined}
        aria-label="Book an intro call" aria-haspopup="dialog"
        data-integration-mode={live ? "live" : "mock"}
        title={live ? undefined : "Preview calendar — live booking is disabled"}
        onClick={activate}>
        <span className="booking-roll" aria-hidden="true">
          <span className="booking-face booking-under"><Calendar size={13} /> <span>{host}</span></span>
          <span className="booking-cover">
            <span className="booking-face booking-front"><Calendar size={13} /> Book an intro call</span>
            <span className="booking-face booking-back"><Calendar size={13} /> <span>{host}</span></span>
            <span className="booking-spine" />
          </span>
          <span className="booking-shadow" />
        </span>
      </a>
      <dialog className={`booking-dialog${closing ? " is-closing" : ""}`} ref={dialog} aria-label="Book an intro call"
        onClose={() => { clearTimeout(closeTimer.current); setOpen(false); setLoaded(false); setClosing(false); }}
        onCancel={(event) => { event.preventDefault(); close(); }}
        onPointerDown={(event) => { backdropPress.current = event.target === event.currentTarget; }}
        onClick={(event) => {
          if (backdropPress.current && event.target === event.currentTarget) close();
        }}>
        <button autoFocus className="booking-close" type="button" aria-label="Close booking" onClick={close}>
          <X size={22} strokeWidth={2.5} aria-hidden="true" />
        </button>
        {open ? (
          <div className="booking-window">
            {frameDoc ? (
              <>
                <iframe className="booking-frame" title="Booking calendar"
                  src={live ? embed.href : undefined} srcDoc={live ? undefined : mockHtml}
                  sandbox={live ? undefined : ""}
                  onLoad={() => setLoaded(true)} />
                {!loaded ? <span className="booking-loader" role="status" aria-label="Loading calendar" /> : null}
              </>
            ) : null}
            {live ? (
              <a className="booking-external" href={destination.href} target="_blank" rel="noreferrer">
                Open calendar in a new tab
              </a>
            ) : (
              <span className="booking-external booking-external-mock" role="note">
                {config?.mock?.note || "Calendar preview only — live booking is disabled."}
              </span>
            )}
          </div>
        ) : null}
      </dialog>
    </>
  );
}
