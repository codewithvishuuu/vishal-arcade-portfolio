import { useReducedMotion } from "../lib/hooks.js";

const WINDMILL_IMAGE = typeof __WINDMILL_IMAGE__ === "string" ? __WINDMILL_IMAGE__ : "/banner/windmill.jpg";
const WINDMILL_VIDEO = typeof __WINDMILL_VIDEO__ === "string" ? __WINDMILL_VIDEO__ : null;
const WINDMILL_POSTER = "/banner/windmill.jpg";

export default function WindmillBanner() {
  const reduced = useReducedMotion();

  return (
    <div className="banner banner-windmill">
      <div className="banner-art" aria-hidden="true">
        {WINDMILL_VIDEO && !reduced ? (
          <video
            key={WINDMILL_VIDEO}
            className="banner-media"
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            poster={WINDMILL_POSTER}
          >
            <source src={WINDMILL_VIDEO} type={WINDMILL_VIDEO.endsWith(".webm") ? "video/webm" : "video/mp4"} />
          </video>
        ) : (
          <img
            className="banner-media"
            src={reduced ? WINDMILL_POSTER : WINDMILL_IMAGE}
            alt=""
            draggable="false"
            decoding="async"
            fetchPriority="high"
          />
        )}
      </div>
    </div>
  );
}
