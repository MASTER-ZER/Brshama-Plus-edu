import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState } from "react";

export function WatermarkOverlay() {
  const { user } = useAuth();
  const [pos, setPos] = useState({ x: 0, y: 0 });

  // Slowly drift the watermark position
  useEffect(() => {
    let frame: number;
    let t = 0;
    const animate = () => {
      t += 0.003;
      setPos({ x: Math.sin(t) * 8, y: Math.cos(t * 0.7) * 6 });
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  if (!user) return null;

  const text = `${user.fullName || "طالب"} • ${user.phone || ""}`;

  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden z-50"
      style={{ userSelect: "none", WebkitUserSelect: "none" }}
      onContextMenu={e => e.preventDefault()}
    >
      {/* Diagonal repeated text */}
      <div
        className="absolute inset-[-50%] flex flex-col gap-10"
        style={{ transform: `translate(${pos.x}px, ${pos.y}px) rotate(-18deg)`, opacity: 0.055 }}
      >
        {Array.from({ length: 20 }).map((_, i) => (
          <div key={i} className="flex gap-16 whitespace-nowrap">
            {Array.from({ length: 12 }).map((_, j) => (
              <span key={j} className="text-white text-xl font-black tracking-widest">
                {text}
              </span>
            ))}
          </div>
        ))}
      </div>

      {/* Corner stamp */}
      <div
        className="absolute bottom-3 left-3 text-white/25 text-xs font-bold font-mono"
        style={{ direction: "ltr" }}
      >
        {text}
      </div>
    </div>
  );
}
