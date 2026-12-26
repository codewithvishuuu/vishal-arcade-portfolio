export function PixelVK({ variant = "default" }) {
  const wink = variant === "wink";
  return (
    <svg
      viewBox="0 0 32 32"
      className="vk-avatar-svg"
      shapeRendering="crispEdges"
      role="img"
      aria-label={wink ? "Illustrated VK avatar, smiling" : variant === "mask" ? "Illustrated VK avatar, masked" : "Illustrated VK avatar"}
    >
      <rect width="32" height="32" fill="#17141d" />
      <rect x="0" y="0" width="32" height="3" fill="#221d2b" />
      <rect x="0" y="29" width="32" height="3" fill="#100e15" />
      <rect x="2" y="2" width="28" height="28" fill="none" stroke="#3a3044" strokeWidth="1" />
      <rect x="4" y="4" width="2" height="2" fill="#f59e0b" />
      <rect x="26" y="4" width="2" height="2" fill="#22d3ee" />
      {/* hoodie */}
      <rect x="4" y="23" width="24" height="7" fill="#2c2536" />
      <rect x="7" y="23" width="18" height="2" fill="#3a3044" />
      <rect x="13" y="24" width="6" height="1" fill="#f59e0b" />
      <rect x="14" y="26" width="4" height="1" fill="#6b5a83" />
      {/* neck */}
      <rect x="13" y="21" width="6" height="3" fill="#c98b62" />
      <rect x="13" y="21" width="6" height="1" fill="#a9704d" />
      {/* head */}
      <rect x="9" y="9" width="14" height="13" fill="#d99a6c" />
      <rect x="10" y="8" width="12" height="1" fill="#d99a6c" />
      <rect x="8" y="11" width="1" height="8" fill="#b97b53" />
      <rect x="23" y="11" width="1" height="8" fill="#b97b53" />
      {/* hair */}
      <rect x="9" y="6" width="14" height="4" fill="#201a26" />
      <rect x="8" y="8" width="2" height="5" fill="#201a26" />
      <rect x="22" y="8" width="2" height="5" fill="#201a26" />
      <rect x="11" y="5" width="10" height="2" fill="#2c2433" />
      <rect x="10" y="5" width="2" height="1" fill="#2c2433" />
      <rect x="20" y="5" width="2" height="1" fill="#2c2433" />
      <rect x="12" y="6" width="4" height="1" fill="#352b3e" />
      {/* ears */}
      <rect x="8" y="14" width="1" height="3" fill="#c98b62" />
      <rect x="23" y="14" width="1" height="3" fill="#c98b62" />
      {/* glasses */}
      <rect x="10" y="13" width="5" height="4" fill="#101018" />
      <rect x="17" y="13" width="5" height="4" fill="#101018" />
      <rect x="11" y="14" width="3" height="2" fill="#22d3ee" />
      <rect x="18" y="14" width="3" height="2" fill="#22d3ee" />
      <rect x="15" y="14" width="2" height="1" fill="#f59e0b" />
      <rect x="10" y="13" width="5" height="1" fill="#3a3044" />
      <rect x="17" y="13" width="5" height="1" fill="#3a3044" />
      {/* nose */}
      <rect x="16" y="17" width="1" height="2" fill="#b97b53" />
      {/* mouth */}
      {wink ? (
        <>
          <rect x="14" y="19" width="5" height="1" fill="#7a3f35" />
          <rect x="13" y="18" width="1" height="1" fill="#7a3f35" />
          <rect x="19" y="18" width="1" height="1" fill="#7a3f35" />
        </>
      ) : (
        <>
          <rect x="14" y="19" width="4" height="1" fill="#7a3f35" />
          <rect x="13" y="18" width="1" height="1" fill="#7a3f35" />
        </>
      )}
      {/* wink eye */}
      {variant === "mask" && (
        <path fill="#262432" d="M8 4l4 4h8l4-4v12l-4 2-4-3-4 3-4-2zm3 9v2h3v-2zm7 0v2h3v-2z" fillRule="evenodd" />
      )}
      {wink ? (
        <>
          <rect x="11" y="15" width="3" height="1" fill="#d99a6c" />
          <rect x="12" y="14" width="2" height="1" fill="#17141d" />
        </>
      ) : null}
    </svg>
  );
}

export default function VKAvatar({ photo, variant = "default", className = "" }) {
  return (
    <span className={`vk-avatar ${className}`}>
      <PixelVK variant={variant} />
      {photo ? <img src={photo} alt="" className="vk-avatar-photo" /> : null}
    </span>
  );
}
