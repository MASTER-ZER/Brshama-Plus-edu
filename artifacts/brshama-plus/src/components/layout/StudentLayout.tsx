import { ReactNode, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { LogOut, User, ShieldX } from "lucide-react";
import { useAuth, useAuthHeaders } from "@/hooks/use-auth";
import { useGetCurrentUser } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

/* ── Rank helper ───────────────────────────────────────────────── */
function getRank(xp: number): { label: string; cls: string; color: string } {
  if (xp >= 5000) return { label: "💎 داياموند", cls: "rank-diamond", color: "#00d4ff" };
  if (xp >= 2000) return { label: "🥇 ذهبي",    cls: "rank-gold",    color: "#ffd700" };
  if (xp >= 500)  return { label: "🥈 فضي",     cls: "rank-silver",  color: "#c0c0c0" };
  return             { label: "🥉 برونز",    cls: "rank-bronze",  color: "#cd7f32" };
}

/* ── Animated mesh background ──────────────────────────────────── */
function MeshBackground() {
  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden>
      {/* Deep base */}
      <div className="absolute inset-0 bg-[#04071a]" />

      {/* Animated orbs */}
      <div
        className="absolute -top-32 -right-32 w-[700px] h-[700px] rounded-full opacity-30"
        style={{
          background: "radial-gradient(circle, #3b0ff5 0%, transparent 70%)",
          animation: "orb-float-1 18s ease-in-out infinite",
          filter: "blur(60px)",
        }}
      />
      <div
        className="absolute top-1/2 -left-48 w-[600px] h-[600px] rounded-full opacity-25"
        style={{
          background: "radial-gradient(circle, #00b4f5 0%, transparent 70%)",
          animation: "orb-float-2 22s ease-in-out infinite",
          filter: "blur(70px)",
        }}
      />
      <div
        className="absolute -bottom-32 right-1/3 w-[500px] h-[500px] rounded-full opacity-20"
        style={{
          background: "radial-gradient(circle, #00f5a0 0%, transparent 70%)",
          animation: "orb-float-3 26s ease-in-out infinite",
          filter: "blur(80px)",
        }}
      />

      {/* Circuit board / star overlay */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage: `
            radial-gradient(circle, rgba(255,255,255,0.8) 1px, transparent 1px),
            linear-gradient(rgba(100,200,255,0.3) 1px, transparent 1px),
            linear-gradient(90deg, rgba(100,200,255,0.3) 1px, transparent 1px)
          `,
          backgroundSize: "80px 80px, 40px 40px, 40px 40px",
        }}
      />
    </div>
  );
}

/* ── Streak Badge ──────────────────────────────────────────────── */
function StreakBadge({ streak }: { streak: number }) {
  if (!streak || streak < 1) return null;
  return (
    <div className="flex items-center gap-1 bg-orange-500/15 border border-orange-500/30 rounded-full px-2.5 py-1">
      <span
        className="text-lg leading-none streak-fire"
        style={{ filter: "drop-shadow(0 0 6px #ff6600) drop-shadow(0 0 12px #ff4400)" }}
      >
        🔥
      </span>
      <span className="text-xs font-black text-orange-400">{streak}</span>
    </div>
  );
}

/* ── Avatar with rank glow ─────────────────────────────────────── */
function RankAvatar({ photoUrl, xp }: { photoUrl?: string; xp?: number }) {
  const rank = getRank(xp ?? 0);
  return (
    <div className="relative">
      {/* Rank ring */}
      <div
        className={cn("w-11 h-11 rounded-full p-[2px]", rank.cls)}
        style={{ background: `conic-gradient(${rank.color}, transparent, ${rank.color})` }}
      >
        <div className="w-full h-full rounded-full overflow-hidden border-[1.5px] border-black/40">
          {photoUrl ? (
            <img src={photoUrl} alt="الصورة" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-primary/20 flex items-center justify-center text-primary">
              <User className="w-5 h-5" />
            </div>
          )}
        </div>
      </div>
      {/* Rank label tooltip */}
      <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap text-[9px] font-black text-white/70 bg-black/60 backdrop-blur px-1.5 py-0.5 rounded-full border border-white/10 pointer-events-none select-none">
        {rank.label}
      </div>
    </div>
  );
}

/* ── Ban Screen ────────────────────────────────────────────────── */
function BanScreen({ reason }: { reason?: string | null }) {
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center" dir="rtl">
      <MeshBackground />
      <div className="relative z-10 max-w-md w-full mx-4">
        {/* Red glow */}
        <div className="absolute inset-0 rounded-3xl blur-3xl opacity-40"
          style={{ background: "radial-gradient(circle, #ef4444 0%, transparent 70%)" }} />

        <div className="relative bg-red-950/60 border-2 border-red-500/60 rounded-3xl p-8 text-center space-y-5 shadow-2xl"
          style={{ backdropFilter: "blur(24px)" }}>

          {/* Icon */}
          <div className="w-20 h-20 rounded-full bg-red-500/20 border-2 border-red-500/40 flex items-center justify-center mx-auto"
            style={{ boxShadow: "0 0 40px rgba(239,68,68,0.5)" }}>
            <ShieldX className="w-10 h-10 text-red-400" />
          </div>

          {/* Title */}
          <div>
            <h1 className="text-2xl font-black text-white mb-2">تم حظر حسابك</h1>
            <div className="h-0.5 w-20 bg-red-500/40 rounded-full mx-auto" />
          </div>

          {/* Reason */}
          {reason ? (
            <div className="bg-black/30 border border-red-500/20 rounded-2xl p-4">
              <p className="text-red-300/80 text-xs font-bold mb-1 uppercase tracking-widest">سبب الحظر</p>
              <p className="text-white text-sm leading-relaxed">{reason}</p>
            </div>
          ) : (
            <p className="text-white/50 text-sm">تواصل مع الإدارة لمعرفة سبب الحظر.</p>
          )}

          <p className="text-white/40 text-xs">
            للاستفسار أو الاعتراض، تواصل مع الدعم الفني
          </p>
        </div>
      </div>
    </div>
  );
}

/* ── Main Layout ───────────────────────────────────────────────── */
export function StudentLayout({ children, hideNav = false }: { children: ReactNode; hideNav?: boolean }) {
  const [, setLocation] = useLocation();
  const { token, logout, setUser } = useAuth();
  const headers = useAuthHeaders();

  const { data: user, isLoading, isError } = useGetCurrentUser({
    query: { enabled: !!token, retry: false },
    ...headers,
  });

  useEffect(() => {
    if (isError || (!token && !isLoading)) logout();
    if (user) {
      setUser(user);
      const banned = (user as any).isBanned;
      if (!banned && !user.onboardingCompleted && window.location.pathname !== "/onboarding") {
        setLocation("/onboarding");
      }
    }
  }, [user, isError, token, isLoading, setLocation, logout, setUser]);

  if (isLoading && token) {
    return (
      <div className="min-h-screen flex items-center justify-center relative">
        <MeshBackground />
        <div className="relative z-10 flex flex-col items-center gap-4">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 rounded-full border-2 border-primary/20 animate-ping" />
            <div className="absolute inset-1 rounded-full border-2 border-t-primary border-transparent animate-spin" />
          </div>
          <p className="text-white/50 text-sm">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  const profilePhoto = (user as any)?.profilePhoto;
  const xp = (user as any)?.xp ?? 0;
  const streak = (user as any)?.streak ?? 3;
  const isBanned = (user as any)?.isBanned ?? false;
  const banReason = (user as any)?.banReason ?? null;

  if (isBanned) {
    return <BanScreen reason={banReason} />;
  }

  return (
    <div className="min-h-screen relative flex flex-col font-sans" dir="rtl">
      <MeshBackground />

      {!hideNav && (
        <header className="sticky top-0 z-40 mx-3 mt-3 mb-4">
          <div
            className="flex items-center justify-between px-5 py-3 rounded-[28px]"
            style={{
              background: "rgba(255,255,255,0.04)",
              backdropFilter: "blur(32px) saturate(180%)",
              WebkitBackdropFilter: "blur(32px) saturate(180%)",
              border: "1px solid rgba(255,255,255,0.10)",
              boxShadow: "0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.06)",
            }}
          >
            {/* Logo */}
            <Link href="/home" className="flex items-center gap-2.5 group">
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-primary/40 blur-md group-hover:blur-lg transition-all" />
                <img
                  src={`${import.meta.env.BASE_URL}images/logo.png`}
                  alt="Logo"
                  className="w-9 h-9 relative z-10 group-hover:scale-110 transition-transform"
                />
              </div>
              <span className="text-lg font-black hidden sm:block"
                style={{
                  background: "linear-gradient(135deg, #fff 0%, #a78bfa 50%, #00d4ff 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                برشامة بلس
              </span>
            </Link>

            {/* Right actions */}
            <div className="flex items-center gap-3">
              <StreakBadge streak={streak} />

              <div className="w-px h-6 bg-white/10" />

              <div className="hidden sm:flex flex-col items-end">
                <span className="text-sm font-black text-white leading-tight">{user?.fullName || "طالب"}</span>
                <span className="text-[10px] text-white/40">{user?.grade || ""}</span>
              </div>

              <RankAvatar photoUrl={profilePhoto} xp={xp} />

              <button
                onClick={logout}
                className="p-2 text-white/30 hover:text-red-400 transition-colors rounded-xl hover:bg-red-500/10"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>
      )}

      <main className={cn("flex-1 relative z-10", !hideNav && "container mx-auto px-4 pb-16")}>
        {children}
      </main>
    </div>
  );
}
