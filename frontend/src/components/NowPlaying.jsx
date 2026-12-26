import { useRef, useState } from "react";
import { Play, Pause, X } from "lucide-react";
import profile from "../data/profile.js";
import PixelSticker from "./PixelSticker.jsx";

export default function NowPlaying() {
  const music = profile.music;
  const audioRef = useRef(null);
  const [dismissed, setDismissed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  if (!music?.enabled || !music.src || dismissed) return null;

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    } else {
      audio.pause();
      setPlaying(false);
    }
  };

  return (
    <aside className="now-playing" aria-label="Music player">
      <span className="now-playing-art" aria-hidden="true">
        <PixelSticker kind="cassette" />
      </span>
      <div className="now-playing-copy">
        <p className="now-playing-label">
          <span aria-hidden="true" /> Now playing
        </p>
        <p className="now-playing-title">{music.title}</p>
        <p className="now-playing-artist">{music.artist}</p>
        <span className="now-playing-bar" aria-hidden="true">
          <span style={{ width: `${Math.round(progress * 100)}%` }} />
        </span>
      </div>
      <button
        type="button"
        className="np-play"
        onClick={toggle}
        aria-label={playing ? "Pause track" : "Play track"}
      >
        {playing ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
      </button>
      <button
        type="button"
        className="np-close"
        onClick={() => {
          audioRef.current?.pause();
          setPlaying(false);
          setDismissed(true);
        }}
        aria-label="Hide player"
      >
        <X size={12} aria-hidden="true" />
      </button>
      <audio
        ref={audioRef}
        src={music.src}
        preload="none"
        onTimeUpdate={(event) => {
          const audio = event.currentTarget;
          setProgress(audio.duration ? audio.currentTime / audio.duration : 0);
        }}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
        }}
      />
    </aside>
  );
}
