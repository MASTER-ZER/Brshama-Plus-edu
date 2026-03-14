import { useAuth } from "@/hooks/use-auth";

export function WatermarkOverlay() {
  const { user } = useAuth();
  if (!user) return null;

  const text = `${user.fullName || "طالب"} - ${user.phone || ""}`;
  const rows = Array.from({ length: 15 });
  const cols = Array.from({ length: 15 });

  return (
    <div 
      className="absolute inset-0 pointer-events-none overflow-hidden z-50 flex flex-col justify-between opacity-[0.04] mix-blend-overlay"
      style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
    >
      {rows.map((_, i) => (
        <div key={i} className="flex justify-between whitespace-nowrap -rotate-12">
          {cols.map((_, j) => (
            <span key={j} className="text-white text-2xl font-bold mx-8">
              {text}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
