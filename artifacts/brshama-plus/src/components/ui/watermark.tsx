import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState } from "react";

/* ── Drone-style holographic watermark ────────────────────────────
   Floats across the screen like a hologram drone, cycling hue,
   making it unmistakably the student's identity while fitting the
   "Active Tech" aesthetic perfectly.
─────────────────────────────────────────────────────────────────── */
export function WatermarkOverlay() {
  const { user } = useAuth();
  const [pos, setPos] = useState({ x: 10, y: 20 });
  const [hue, setHue] = useState(0);

  useEffect(() => {
    let frame: number;
    let t = 0;

    const animate = () => {
      t += 0.004;
      // Figure-8 / Lissajous path for a "drone" feel
      const x = 10 + (Math.sin(t * 0.7) * 0.5 + 0.5) * 70;
      const y = 10 + (Math.sin(t * 1.1 + 1) * 0.5 + 0.5) * 80;
      setPos({ x, y });
      setHue(h => (h + 0.4) % 360);
      frame = requestAnimationFrame(animate);
    };

    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  // Diagonal tiled text (faint, always present)
  useEffect(() => {}, []);

  if (!user) return null;

  const text = `${user.fullName || "طالب"} · ${user.phone || ""}`;
  const shortId = user.phone ? `ID: ${user.phone.slice(-4)}` : "طالب";

  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden z-50"
      style={{ userSelect: "none", WebkitUserSelect: "none" }}
      onContextMenu={e => e.preventDefault()}
    >
      {/* ── Tiled diagonal text (very faint) ── */}
      <div
        className="absolute inset-[-60%]"
        style={{
          opacity: 0.03,
          transform: "rotate(-18deg)",
        }}
      >
        {Array.from({ length: 24 }).map((_, i) => (
          <div key={i} className="flex gap-20 whitespace-nowrap mb-10">
            {Array.from({ length: 14 }).map((_, j) => (
              <span key={j} className="text-white text-lg font-black tracking-widest">
                {text}
              </span>
            ))}
          </div>
        ))}
      </div>

      {/* ── Holographic drone badge ── */}
      <div
        className="absolute"
        style={{
          left: `${pos.x}%`,
          top: `${pos.y}%`,
          transform: "translate(-50%, -50%)",
          transition: "left 0.8s ease-out, top 0.8s ease-out",
          filter: `hue-rotate(${hue}deg) drop-shadow(0 0 8px rgba(0,212,255,0.7)) drop-shadow(0 0 16px rgba(168,85,247,0.5))`,
        }}
      >
        <div
          className="px-3 py-1.5 rounded-xl text-xs font-black tracking-wider select-none"
          style={{
            background: "linear-gradient(135deg, rgba(0,212,255,0.25), rgba(168,85,247,0.25))",
            border: "1px solid rgba(0,212,255,0.4)",
            color: "rgba(255,255,255,0.7)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            boxShadow: "0 0 12px rgba(0,212,255,0.3), inset 0 1px 0 rgba(255,255,255,0.15)",
            textShadow: "0 0 8px rgba(0,212,255,0.8)",
            direction: "ltr",
            whiteSpace: "nowrap",
          }}
        >
          ◈ {shortId} ◈
        </div>
      </div>
    </div>
  );
}
