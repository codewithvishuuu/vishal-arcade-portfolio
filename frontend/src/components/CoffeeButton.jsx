import { useRef, useState } from "react";
import { X } from "lucide-react";
import { play } from "../lib/sound.js";
import { useReducedMotion } from "../lib/hooks.js";

const BMC_LOGO_SVG = "/assets/bmc-logo.svg";
const BMC_LOGO_FALLBACK = "/assets/bmc-logo-no-background.webp";
const BMC_CUP_ANIMATED = "/assets/bmc-cup.webp";
const BMC_CUP_STATIC = "/assets/bmc-cup-static.webp";

/**
 * Footer coffee button. In live mode it is the existing external link; while
 * `integration.live` is false it keeps the same button and opens a local mock
 * preview dialog instead of navigating to the payment provider.
 */
export default function CoffeeButton({ integration }) {
  const dialog = useRef(null);
  const backdropPress = useRef(false);
  const closeTimer = useRef(null);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [logoFallback, setLogoFallback] = useState(false);
  const [gifFailed, setGifFailed] = useState(false);
  const [staticFailed, setStaticFailed] = useState(false);
  const [wiggle, setWiggle] = useState(0);
  const reducedMotion = useReducedMotion();

  let destination;
  try {
    const url = new URL(integration?.url);
    if (["https:", "http:"].includes(url.protocol)) destination = url;
  } catch {
    return null;
  }
  if (!destination) return null;

  const live = Boolean(integration.live);
  const mock = integration.mock || {};
  const label = "Buy me a coffee";
  const logoSrc = logoFallback ? BMC_LOGO_FALLBACK : BMC_LOGO_SVG;
  const useFallback = () => setLogoFallback(true);
  const cupSrc = (!reducedMotion && !gifFailed)
    ? BMC_CUP_ANIMATED
    : (staticFailed ? BMC_LOGO_FALLBACK : BMC_CUP_STATIC);
  const useCupFallback = () => {
    if (!reducedMotion && !gifFailed) setGifFailed(true);
    else setStaticFailed(true);
  };

  const activate = (event) => {
    if (live) return;
    event.preventDefault();
    clearTimeout(closeTimer.current);
    setClosing(false);
    dialog.current?.showModal();
    setOpen(true);
    play("bookingOpen");
  };
  const handleClick = (event) => {
    setWiggle((count) => count + 1);
    activate(event);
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
      <a
        className="footer-coffee"
        href={live ? destination.href : "#coffee-preview"}
        target={live ? "_blank" : undefined}
        rel={live ? "noreferrer" : undefined}
        aria-haspopup={live ? undefined : "dialog"}
        aria-label={live ? undefined : "Buy me a coffee — preview only"}
        data-integration-mode={live ? "live" : "mock"}
        title={live ? undefined : "Preview only — live payments are disabled"}
        onClick={handleClick}
      >
        <span className="bmc-cup" aria-hidden="true">
          <img
            key={`${wiggle}-${cupSrc}`}
            className={`bmc-logo footer-coffee-logo${wiggle ? " is-wiggling" : ""}`}
            src={cupSrc}
            width="58"
            height="104"
            alt=""
            aria-hidden="true"
            draggable="false"
            loading="lazy"
            decoding="async"
            data-animated={!reducedMotion && !gifFailed ? "true" : "false"}
            onError={useCupFallback}
          />
        </span>
        <span className="bmc-lettering" aria-hidden="true" />
        <span className="bmc-label">{label}</span>
      </a>
      {!live ? (
        <dialog
          className={`booking-dialog coffee-dialog${closing ? " is-closing" : ""}`}
          ref={dialog}
          aria-label="Buy me a coffee preview"
          onClose={() => {
            clearTimeout(closeTimer.current);
            setOpen(false);
            setClosing(false);
          }}
          onCancel={(event) => { event.preventDefault(); close(); }}
          onKeyDown={(event) => {
            if (event.key !== "Tab") return;
            event.preventDefault();
            event.currentTarget.querySelector(".booking-close")?.focus();
          }}
          onPointerDown={(event) => { backdropPress.current = event.target === event.currentTarget; }}
          onClick={(event) => {
            if (backdropPress.current && event.target === event.currentTarget) close();
          }}
        >
          <button autoFocus className="booking-close" type="button" aria-label="Close coffee preview" onClick={close}>
            <X size={22} strokeWidth={2.5} aria-hidden="true" />
          </button>
          {open ? (
            <div className="booking-window coffee-window">
              <div className="coffee-mock-card" role="document">
                <span className="coffee-mock-icon" aria-hidden="true">
                  <img
                    className="bmc-logo coffee-mock-logo"
                    src={logoSrc}
                    alt=""
                    aria-hidden="true"
                    draggable="false"
                    onError={useFallback}
                  />
                </span>
                <p className="coffee-mock-provider">{integration.provider}</p>
                <h2>{mock.title || label}</h2>
                <p>{mock.note}</p>
                {mock.hint ? <p className="coffee-mock-hint">{mock.hint}</p> : null}
                <span className="coffee-mock-badge">{mock.badge || "Preview only"}</span>
              </div>
            </div>
          ) : null}
        </dialog>
      ) : null}
    </>
  );
}
