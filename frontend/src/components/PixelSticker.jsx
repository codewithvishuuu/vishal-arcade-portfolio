import { useEffect, useRef, useState } from "react";

const SPRITES = [
  {
    name: "invader",
    palette: { a: "#8b5cf6", e: "#1e1b4b" },
    frames: [
      ["..a.....a..", "...a...a...", "..aaaaaaa..", ".aaeaaaeaa.", "aaaaaaaaaaa", "a.aaaaaaa.a", "a.a.....a.a", "...aa.aa..."],
      ["..a.....a..", "a..a...a..a", "a.aaaaaaa.a", "aaaeaaaeaaa", "aaaaaaaaaaa", ".aaaaaaaaa.", "..a.....a..", ".a.......a."],
    ],
  },
  {
    name: "ufo",
    palette: { d: "#67e8f9", b: "#0e7490", l: "#fde047", y: "#fef9c3" },
    frames: [
      ["....ddd....", "...ddddd...", ".bbbbbbbbb.", "bblbblbblbb", ".bbbbbbbbb.", "....y.y....", "...y...y...", "..y.....y.."],
      ["....ddd....", "...ddddd...", ".bbbbbbbbb.", "bbblbblbblb", ".bbbbbbbbb.", "...y.y.y...", "..y..y..y..", ".y...y...y."],
    ],
  },
  {
    name: "bug",
    palette: { g: "#22c55e", k: "#14532d", w: "#f0fdf4" },
    frames: [
      ["..k.....k..", "...k...k...", "...ggggg...", "k.gwgggwg.k", ".kgggkgggk.", "k.gggkggg.k", ".kgggkgggk.", "...ggggg..."],
      ["...k...k...", "..k.....k..", "...ggggg...", ".kgwgggwgk.", "k.gggkggg.k", ".kgggkgggk.", "k.gggkggg.k", "...ggggg..."],
    ],
  },
  {
    name: "rocket",
    palette: { s: "#e5e7eb", r: "#ef4444", w: "#38bdf8", f: "#f97316", y: "#facc15" },
    frames: [
      ["....r....", "...sss...", "...sws...", "...sss...", "..rsssr..", ".rrsssrr.", "...f.f...", "....y...."],
      ["....r....", "...sss...", "...sws...", "...sss...", "..rsssr..", ".rrsssrr.", "...yfy...", "...f.f..."],
    ],
  },
  {
    name: "coffee",
    palette: { c: "#a16207", m: "#fef3c7", s: "#d4d4d8" },
    frames: [
      [".s..s....", "..s..s...", ".s..s....", "mmmmmmm..", "mcccccmmm", "mcccccm.m", "mcccccmmm", ".mmmmm..."],
      ["..s..s...", ".s..s....", "..s..s...", "mmmmmmm..", "mcccccmmm", "mcccccm.m", "mcccccmmm", ".mmmmm..."],
    ],
  },
  {
    name: "heart",
    palette: { r: "#f43f5e", p: "#fecdd3" },
    frames: [
      [".rr...rr.", "rprr.rrrr", "rprrrrrrr", "rrrrrrrrr", ".rrrrrrr.", "..rrrrr..", "...rrr...", "....r...."],
      [".........", ".rr...rr.", "rprr.rrrr", "rrrrrrrrr", ".rrrrrrr.", "..rrrrr..", "...rrr...", "....r...."],
    ],
  },
  {
    name: "floppy",
    palette: { b: "#3b82f6", s: "#cbd5e1", w: "#f8fafc", d: "#1e3a8a" },
    frames: [
      ["bbsssssbb", "bbssdssbb", "bbsssssbb", "bbbbbbbbb", "bwwwwwwwb", "bwdddddwb", "bwwwwwwwb", "bbbbbbbbb"],
      ["bbsssssbb", "bbsssdsbb", "bbsssssbb", "bbbbbbbbb", "bwwwwwwwb", "bwddddwwb", "bwwwwwwwb", "bbbbbbbbb"],
    ],
  },
];

const SPRITE_NAMES = ["alien", ...SPRITES.map(({ name }) => name)];
const SPRITE_BY_NAME = new Map(SPRITES.map((sprite) => [sprite.name, sprite]));
const STICKER_FILTER = "drop-shadow(2.5px 0 0 white) drop-shadow(-2.5px 0 0 white) drop-shadow(0 2.5px 0 white) drop-shadow(0 -2.5px 0 white) drop-shadow(0 6px 8px rgba(0,0,0,0.35))";

// These legacy sprites are used by the existing music cards and terminal easter egg.
const LEGACY_ART = {
  cassette: { w: 18, h: 14, rects: [
    ["#8b5cf6", 1, 2, 16, 10], ["#a78bfa", 2, 3, 14, 2], ["#2b1b4d", 3, 5, 12, 4],
    ["#f3ede3", 5, 6, 2, 2], ["#f3ede3", 11, 6, 2, 2], ["#17141d", 6, 7, 1, 1],
    ["#17141d", 11, 7, 1, 1], ["#8b5cf6", 7, 9, 4, 1], ["#2b1b4d", 2, 11, 14, 1],
    ["#a78bfa", 4, 1, 2, 1], ["#a78bfa", 12, 1, 2, 1],
  ]},
};

function SpriteSvg({ sprite, frame = 0, color = "", className = "" }) {
  const rows = sprite.frames[frame % sprite.frames.length];
  const width = rows[0].length;
  return (
    <svg
      className={className}
      viewBox={`0 0 ${width} ${rows.length}`}
      width={width * 6}
      height={rows.length * 6}
      shapeRendering="crispEdges"
      style={{ filter: STICKER_FILTER }}
      aria-hidden="true"
    >
      {rows.flatMap((row, y) => [...row].map((pixel, x) => pixel === "." ? null : (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={color || sprite.palette[pixel]} />
      )))}
    </svg>
  );
}

export default function PixelSticker({ kind = "cat", className = "", color = "" }) {
  const sprite = SPRITE_BY_NAME.get(kind);
  if (sprite) return <SpriteSvg sprite={sprite} color={color} className={className} />;
  const art = LEGACY_ART[kind] || LEGACY_ART.cassette;
  return (
    <svg
      className={`pixel-sticker ${className}`}
      viewBox={`0 0 ${art.w} ${art.h}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {art.rects.map((rect, index) => (
        <rect key={index} x={rect[1]} y={rect[2]} width={rect[3]} height={rect[4]} fill={rect[0]} />
      ))}
    </svg>
  );
}

function Alien() {
  return <span className="sticker-alien" aria-hidden="true">👾</span>;
}

function springState(from, to, elapsed) {
  const stiffness = 300;
  const damping = 15;
  const mass = 1;
  const naturalFrequency = Math.sqrt(stiffness / mass);
  const dampingRatio = damping / (2 * Math.sqrt(stiffness * mass));
  const time = elapsed / 1000;
  const displacement = from - to;

  if (dampingRatio < 1) {
    const dampedFrequency = naturalFrequency * Math.sqrt(1 - dampingRatio ** 2);
    const envelope = Math.exp(-dampingRatio * naturalFrequency * time);
    const wave = Math.cos(dampedFrequency * time)
      + ((dampingRatio * naturalFrequency) / dampedFrequency) * Math.sin(dampedFrequency * time);
    const velocity = displacement * envelope
      * -((naturalFrequency ** 2) / dampedFrequency)
      * Math.sin(dampedFrequency * time);
    return { value: to + displacement * envelope * wave, velocity };
  }
  return {
    value: to + displacement * Math.exp(-naturalFrequency * time),
    velocity: -displacement * naturalFrequency * Math.exp(-naturalFrequency * time),
  };
}

function AnimatedSwap({ sprite, frame, side, color, phase, onDone }) {
  const ref = useRef(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const tilt = side === "left" ? -10 : 10;
  const initial = phase === "enter"
    ? { scale: 0, rotate: tilt - 50, y: 20 }
    : { scale: 1, rotate: tilt, y: 0 };
  const target = phase === "enter"
    ? { scale: 1, rotate: tilt, y: 0 }
    : { scale: 0, rotate: tilt + 50, y: -10 };

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    let frameId = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const started = performance.now();
    const render = (now) => {
      const elapsed = reduced ? 1000 : now - started;
      const scaleState = springState(initial.scale, target.scale, elapsed);
      const rotateState = springState(initial.rotate, target.rotate, elapsed);
      const yState = springState(initial.y, target.y, elapsed);
      const scale = scaleState.value;
      const rotate = rotateState.value;
      const y = yState.value;
      element.style.transform = `translateY(${y}px) scale(${scale}) rotate(${rotate}deg)`;
      const settled = reduced
        || (Math.abs(scale - target.scale) <= 0.01
          && Math.abs((rotate - target.rotate) / (initial.rotate - target.rotate || 1)) <= 0.01
          && Math.abs(y - target.y) <= 0.3
          && Math.abs(scaleState.velocity) <= 0.01
          && Math.abs(rotateState.velocity / (initial.rotate - target.rotate || 1)) <= 0.01);
      if (settled) {
        element.style.transform = `translateY(${target.y}px) scale(${target.scale}) rotate(${target.rotate}deg)`;
        doneRef.current?.();
        return;
      }
      frameId = requestAnimationFrame(render);
    };
    element.style.transform = `translateY(${initial.y}px) scale(${initial.scale}) rotate(${initial.rotate}deg)`;
    frameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frameId);
  }, [phase, sprite, side]);

  return (
    <span ref={ref} className="sticker-swap">
      <span className="sticker-float">
        {sprite ? <SpriteSvg sprite={sprite} frame={frame} color={color} /> : <Alien />}
      </span>
    </span>
  );
}

function StickerArtwork({ spriteName, frame, side, color }) {
  const [currentSprite, setCurrentSprite] = useState(spriteName);
  const [phase, setPhase] = useState("enter");
  const pendingSprite = useRef(spriteName);

  useEffect(() => {
    if (spriteName === currentSprite) return;
    pendingSprite.current = spriteName;
    setPhase("exit");
  }, [spriteName, currentSprite]);

  const finish = () => {
    if (phase === "exit") {
      setCurrentSprite(pendingSprite.current);
      setPhase("enter");
    }
  };

  return (
    <AnimatedSwap
      key={`${currentSprite}-${phase}`}
      sprite={SPRITE_BY_NAME.get(currentSprite)}
      frame={frame}
      side={side}
      color={color}
      phase={phase}
      onDone={finish}
    />
  );
}

export function StickerButton({ kind = "invader", color = "", side = "left", index = null }) {
  const [frame, setFrame] = useState(0);
  const [clickOffset, setClickOffset] = useState(0);
  const [burst, setBurst] = useState(0);
  const burstTimer = useRef(null);
  const sequenceIndex = Number.isInteger(index) ? index + clickOffset : null;
  const spriteName = sequenceIndex === null ? kind : SPRITE_NAMES[sequenceIndex % SPRITE_NAMES.length];
  const sprite = SPRITE_BY_NAME.get(spriteName);
  const isNarrow = Boolean(sprite && sprite.frames[0][0].length === 9);
  const palette = sprite ? Object.values(sprite.palette) : ["#8b5cf6", "#a78bfa", "#ddd6fe"];

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let interval = null;
    const sync = () => {
      window.clearInterval(interval);
      interval = null;
      if (!motion.matches) interval = window.setInterval(() => setFrame((value) => value + 1), side === "left" ? 520 : 610);
    };
    sync();
    motion.addEventListener("change", sync);
    return () => {
      window.clearInterval(interval);
      motion.removeEventListener("change", sync);
      window.clearTimeout(burstTimer.current);
    };
  }, [side]);

  const poke = () => {
    setClickOffset((value) => value + 1);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setBurst((value) => value + 1);
    window.clearTimeout(burstTimer.current);
    burstTimer.current = window.setTimeout(() => setBurst(0), 800);
  };

  return (
    <button
      type="button"
      className={`sticker-button sticker-button-${side}${isNarrow ? " is-narrow" : ""}`}
      data-sticker={spriteName}
      aria-label="Poke the sticker"
      title="Poke the sticker"
      onClick={poke}
    >
      <span className="sticker-reaction">
        <StickerArtwork spriteName={spriteName} frame={frame} side={side} color={color} />
      </span>
      {burst ? (
        <span className="sticker-particles" key={burst} aria-hidden="true">
          {Array.from({ length: 12 }, (_, particle) => {
            const angle = particle / 12 * Math.PI * 2;
            return (
              <span
                key={particle}
                className="sticker-particle"
                style={{
                  "--particle-x": `${48 * Math.cos(angle)}px`,
                  "--particle-y": `${48 * Math.sin(angle)}px`,
                  background: palette[particle % palette.length],
                }}
              />
            );
          })}
        </span>
      ) : null}
    </button>
  );
}
