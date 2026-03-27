import { motion } from "framer-motion";
import { Trophy, Medal, Users, Home, Flame } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export type BottomTab = "feed" | "leaderboard" | "profile" | "community" | "competitions";

interface BottomNavProps {
  active: BottomTab;
  onChange: (tab: BottomTab) => void;
  streak?: number;
}

const TABS: { key: BottomTab; label: string; icon: React.FC<any>; color: string; glow: string; side: "left" | "right" }[] = [
  { key: "competitions", label: "مسابقات",   icon: Medal,  color: "#f43f5e", glow: "rgba(244,63,94,0.6)",   side: "left" },
  { key: "leaderboard",  label: "المتصدرين", icon: Trophy, color: "#f59e0b", glow: "rgba(245,158,11,0.6)",  side: "left" },
  { key: "community",    label: "المجتمع",   icon: Users,  color: "#00b4f5", glow: "rgba(0,180,245,0.6)",   side: "right" },
  { key: "feed",         label: "الرئيسية",  icon: Home,   color: "#00f5a0", glow: "rgba(0,245,160,0.6)",   side: "right" },
];

const LEFT  = TABS.filter(t => t.side === "left");
const RIGHT = TABS.filter(t => t.side === "right");

export function BottomNav({ active, onChange, streak = 0 }: BottomNavProps) {
  const { user } = useAuth();

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 flex justify-center"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 6px)" }}
    >
      <div
        className="relative mx-3 mb-2 w-full max-w-md"
        style={{
          background: "rgba(4,7,26,0.82)",
          backdropFilter: "blur(32px)",
          WebkitBackdropFilter: "blur(32px)",
          border: "1px solid rgba(255,255,255,0.09)",
          boxShadow: "0 8px 40px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.07)",
          borderRadius: "28px",
        }}
      >
        {/* inner row */}
        <div className="flex items-end px-2 py-2" style={{ minHeight: 68 }}>
          {/* ── Left 2 tabs ── */}
          <div className="flex flex-1 gap-1 justify-start">
            {LEFT.map(tab => (
              <NavItem key={tab.key} tab={tab} active={active === tab.key} onClick={() => onChange(tab.key)} />
            ))}
          </div>

          {/* ── Center Profile ── */}
          <button
            onClick={() => onChange("profile")}
            className="relative flex flex-col items-center gap-0.5 mx-2 shrink-0"
            style={{ marginTop: -20, width: 64 }}
          >
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center relative overflow-hidden"
              style={{
                background: active === "profile"
                  ? "linear-gradient(135deg, #3b0ff5 0%, #00b4f5 100%)"
                  : "linear-gradient(135deg, rgba(59,11,245,0.55) 0%, rgba(0,180,245,0.55) 100%)",
                boxShadow: active === "profile"
                  ? "0 0 0 3px rgba(59,11,245,0.35), 0 0 32px rgba(59,11,245,0.65), 0 0 60px rgba(0,180,245,0.3)"
                  : "0 0 0 2px rgba(59,11,245,0.2), 0 6px 24px rgba(0,0,0,0.55)",
                border: "2.5px solid rgba(255,255,255,0.22)",
                transition: "all 0.3s ease",
              }}
            >
              {(user as any)?.profilePhoto ? (
                <img src={(user as any).profilePhoto} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-white font-black text-xl">
                  {user?.fullName?.[0]?.toUpperCase() || "؟"}
                </span>
              )}

              {active === "profile" && (
                <motion.div
                  className="absolute inset-0 rounded-full"
                  style={{ border: "2px solid rgba(59,11,245,0.5)" }}
                  animate={{ scale: [1, 1.25, 1], opacity: [0.7, 0, 0.7] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
              )}
            </div>

            {/* Streak badge */}
            {streak > 0 && (
              <div
                className="absolute -top-1 -right-1 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-black"
                style={{ background: "linear-gradient(135deg, #ff6b00, #ff0050)", boxShadow: "0 2px 8px rgba(255,107,0,0.5)" }}
              >
                <Flame className="w-2.5 h-2.5 text-white" />
                <span className="text-white">{streak}</span>
              </div>
            )}

            <span
              className="text-[10px] font-black mt-0.5"
              style={{ color: active === "profile" ? "#fff" : "rgba(255,255,255,0.4)" }}
            >
              بروفايلي
            </span>
          </button>

          {/* ── Right 2 tabs ── */}
          <div className="flex flex-1 gap-1 justify-end">
            {RIGHT.map(tab => (
              <NavItem key={tab.key} tab={tab} active={active === tab.key} onClick={() => onChange(tab.key)} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function NavItem({ tab, active, onClick }: {
  tab: { key: BottomTab; label: string; icon: React.FC<any>; color: string; glow: string };
  active: boolean;
  onClick: () => void;
}) {
  const Icon = tab.icon;
  return (
    <button
      onClick={onClick}
      className="relative flex flex-col items-center gap-0.5 py-2 rounded-[18px] overflow-hidden transition-all duration-300 flex-1"
      style={active ? { background: `${tab.color}18` } : {}}
    >
      {active && (
        <motion.div
          layoutId="tab-active-bg"
          className="absolute inset-0 rounded-[18px]"
          style={{ background: `${tab.color}15` }}
          transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
        />
      )}
      <Icon
        className="w-5 h-5 relative z-10 transition-all duration-300"
        style={{ color: active ? tab.color : "rgba(255,255,255,0.35)", filter: active ? `drop-shadow(0 0 6px ${tab.glow})` : "none" }}
      />
      <span
        className="text-[10px] font-black relative z-10 transition-all duration-300 whitespace-nowrap"
        style={{ color: active ? tab.color : "rgba(255,255,255,0.35)" }}
      >
        {tab.label}
      </span>
      {active && (
        <motion.div
          layoutId="tab-dot"
          className="absolute top-1 w-1 h-1 rounded-full"
          style={{ background: tab.color, boxShadow: `0 0 4px ${tab.color}` }}
          transition={{ type: "spring", bounce: 0.3 }}
        />
      )}
    </button>
  );
}
