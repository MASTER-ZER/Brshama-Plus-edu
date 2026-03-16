import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Medal, Users, Home, Flame } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";

export type BottomTab = "feed" | "leaderboard" | "profile" | "community" | "competitions";

interface BottomNavProps {
  active: BottomTab;
  onChange: (tab: BottomTab) => void;
  streak?: number;
}

const LEFT_TABS: { key: BottomTab; label: string; icon: React.FC<any>; color: string; glow: string }[] = [
  { key: "competitions", label: "مسابقات",   icon: Medal,  color: "#f43f5e", glow: "rgba(244,63,94,0.6)" },
  { key: "leaderboard",  label: "المتصدرين", icon: Trophy, color: "#f59e0b", glow: "rgba(245,158,11,0.6)" },
];

const RIGHT_TABS: { key: BottomTab; label: string; icon: React.FC<any>; color: string; glow: string }[] = [
  { key: "community", label: "المجتمع", icon: Users, color: "#00b4f5", glow: "rgba(0,180,245,0.6)" },
  { key: "feed",      label: "الساحة",  icon: Home,  color: "#00f5a0", glow: "rgba(0,245,160,0.6)" },
];

export function BottomNav({ active, onChange, streak = 0 }: BottomNavProps) {
  const { user } = useAuth();

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 flex items-end justify-center pb-safe"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 8px)" }}
    >
      <div
        className="relative mx-3 mb-2 flex items-center justify-between px-2 py-2 rounded-[28px] w-full max-w-md"
        style={{
          background: "rgba(4,7,26,0.75)",
          backdropFilter: "blur(30px)",
          WebkitBackdropFilter: "blur(30px)",
          border: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 8px 32px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06)",
        }}
      >
        {/* Left tabs */}
        <div className="flex gap-1">
          {LEFT_TABS.map(tab => (
            <NavItem key={tab.key} tab={tab} active={active === tab.key} onClick={() => onChange(tab.key)} />
          ))}
        </div>

        {/* Center — Profile */}
        <button
          onClick={() => onChange("profile")}
          className="relative flex flex-col items-center gap-0.5 -mt-5"
        >
          <div
            className="relative w-16 h-16 rounded-full flex items-center justify-center"
            style={{
              background: active === "profile"
                ? "linear-gradient(135deg, #3b0ff5 0%, #00b4f5 100%)"
                : "linear-gradient(135deg, rgba(59,11,245,0.6) 0%, rgba(0,180,245,0.6) 100%)",
              boxShadow: active === "profile"
                ? "0 0 0 3px rgba(59,11,245,0.3), 0 0 30px rgba(59,11,245,0.6), 0 0 60px rgba(0,180,245,0.3)"
                : "0 0 0 2px rgba(59,11,245,0.2), 0 4px 20px rgba(0,0,0,0.5)",
              transition: "all 0.3s ease",
              border: "2px solid rgba(255,255,255,0.2)",
            }}
          >
            {user?.profilePhoto ? (
              <img src={user.profilePhoto} alt="" className="w-full h-full rounded-full object-cover" />
            ) : (
              <span className="text-white font-black text-xl">
                {user?.fullName?.[0]?.toUpperCase() || "؟"}
              </span>
            )}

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

            {/* Active ring pulse */}
            {active === "profile" && (
              <motion.div
                className="absolute inset-0 rounded-full"
                style={{ border: "2px solid rgba(59,11,245,0.5)" }}
                animate={{ scale: [1, 1.2, 1], opacity: [0.8, 0, 0.8] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
            )}
          </div>
          <span
            className="text-[10px] font-black"
            style={{ color: active === "profile" ? "#fff" : "rgba(255,255,255,0.4)" }}
          >
            بروفايلي
          </span>
        </button>

        {/* Right tabs */}
        <div className="flex gap-1">
          {RIGHT_TABS.map(tab => (
            <NavItem key={tab.key} tab={tab} active={active === tab.key} onClick={() => onChange(tab.key)} />
          ))}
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
      className="relative flex flex-col items-center gap-0.5 w-14 py-2 rounded-[18px] overflow-hidden transition-all duration-300"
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
        className="text-[10px] font-black relative z-10 transition-all duration-300"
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
