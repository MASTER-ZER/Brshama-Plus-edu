import { ReactNode, createContext, useContext, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { LogOut, User, ShieldX, MessageSquarePlus, X, Loader2, CheckCircle, Bell } from "lucide-react";
import { useAuth, useAuthHeaders } from "@/hooks/use-auth";
import { useGetCurrentUser } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { authFetch } from "@/lib/authFetch";
import { BottomNav, type BottomTab } from "@/components/layout/BottomNav";

/* ── Tab Context ───────────────────────────────────────────────── */
interface TabCtx { activeTab: BottomTab; setActiveTab: (t: BottomTab) => void; }
const TabContext = createContext<TabCtx>({ activeTab: "feed", setActiveTab: () => {} });
export function useTabContext() { return useContext(TabContext); }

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
  const [location, setLocation] = useLocation();
  const { token, logout, setUser } = useAuth();
  const headers = useAuthHeaders();

  /* Tab state – persisted so it survives page navigation */
  const [activeTab, setActiveTabState] = useState<BottomTab>(
    () => (sessionStorage.getItem("activeTab") as BottomTab) || "feed"
  );
  const setActiveTab = (t: BottomTab) => {
    sessionStorage.setItem("activeTab", t);
    setActiveTabState(t);
    if (!location.startsWith("/home")) setLocation("/home");
  };

  /* Streak for BottomNav badge */
  const [streak, setStreak] = useState(0);

  /* Notifications */
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);
  const notifsRef = useRef<HTMLDivElement>(null);

  const { data: user, isLoading, isError } = useGetCurrentUser({
    query: { enabled: !!token, retry: false, queryKey: ["currentUser"] },
    ...headers,
  });

  useEffect(() => {
    if (isError || (!token && !isLoading)) logout();
    if (user) {
      setUser(user);
      const banned = (user as any).isBanned;
      if (!banned && !user.onboardingCompleted && window.location.pathname.indexOf("/onboarding") === -1) {
        setLocation("/onboarding");
      }
    }
  }, [user, isError, token, isLoading, setLocation, logout, setUser]);

  useEffect(() => {
    if (!token) return;
    const t = localStorage.getItem("auth_token");
    const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "");
    fetch(`${BASE}/api/student/my-stats`, { headers: t ? { Authorization: `Bearer ${t}` } : {} })
      .then(r => r.json())
      .then(d => { if (d.streak) setStreak(d.streak); })
      .catch(() => {});
    // Fetch notifications
    fetch(`${BASE}/api/student/notifications`, { headers: t ? { Authorization: `Bearer ${t}` } : {} })
      .then(r => r.json())
      .then(d => { if (d.notifications) { setNotifications(d.notifications); setUnreadCount(d.unreadCount || 0); } })
      .catch(() => {});
  }, [token]);

  // Close notifs dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifsRef.current && !notifsRef.current.contains(e.target as Node)) setShowNotifs(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const markAllRead = async () => {
    const t = localStorage.getItem("auth_token");
    const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "");
    await fetch(`${BASE}/api/student/notifications/read-all`, { method: "PATCH", headers: t ? { Authorization: `Bearer ${t}` } : {} }).catch(() => {});
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };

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
  const isBanned = (user as any)?.isBanned ?? false;
  const banReason = (user as any)?.banReason ?? null;
  const userStreak = (user as any)?.streak ?? streak;

  if (isBanned) {
    return <BanScreen reason={banReason} />;
  }

  return (
    <TabContext.Provider value={{ activeTab, setActiveTab }}>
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
                <StreakBadge streak={userStreak} />

                {/* Notifications Bell */}
                <div className="relative" ref={notifsRef}>
                  <button
                    onClick={() => { setShowNotifs(v => !v); if (!showNotifs && unreadCount > 0) markAllRead(); }}
                    className="relative p-2 rounded-xl transition-colors text-white/40 hover:text-white hover:bg-white/8"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </button>
                  {showNotifs && (
                    <div
                      className="absolute left-0 top-full mt-2 w-80 rounded-2xl shadow-2xl z-50 overflow-hidden"
                      style={{ background: "rgba(20,20,35,0.97)", border: "1px solid rgba(255,255,255,0.10)", backdropFilter: "blur(20px)" }}
                    >
                      <div className="flex items-center justify-between px-4 py-3 border-b border-white/8">
                        <span className="text-white font-black text-sm">الإشعارات</span>
                        {unreadCount > 0 && (
                          <button onClick={markAllRead} className="text-emerald-400 text-xs font-bold hover:text-emerald-300">
                            تحديد الكل كمقروء
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
                        {notifications.length === 0 ? (
                          <div className="py-10 text-center text-white/30 text-sm">لا توجد إشعارات</div>
                        ) : notifications.map(n => (
                          <div key={n.id} className={cn("px-4 py-3 flex items-start gap-3", !n.read && "bg-emerald-500/5")}>
                            <div className={cn("w-2 h-2 rounded-full mt-1.5 shrink-0", n.read ? "bg-white/20" : "bg-emerald-400")} />
                            <div className="flex-1 min-w-0">
                              <p className="text-white/80 text-sm leading-relaxed">{n.message}</p>
                              {n.createdAt && (
                                <p className="text-white/30 text-[10px] mt-1">
                                  {new Date(n.createdAt).toLocaleDateString("ar-EG")}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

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

        <main className={cn("flex-1 relative z-10", !hideNav && "container mx-auto px-4 pb-28")}>
          {children}
        </main>

        {/* ── Persistent Bottom Nav (all student pages) ── */}
        {!hideNav && (
          <BottomNav active={activeTab} onChange={setActiveTab} streak={userStreak} />
        )}

        {/* Suggestions floating button */}
        {!hideNav && <SuggestionsButton />}
      </div>
    </TabContext.Provider>
  );
}

/* ── Suggestions / Complaints floating button + modal ──────────────────────── */
const SUGGESTION_TYPES = [
  { value: "suggestion", label: "اقتراح", emoji: "💡" },
  { value: "complaint",  label: "شكوى",   emoji: "😤" },
  { value: "question",   label: "استفسار", emoji: "❓" },
];

function SuggestionsButton() {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("suggestion");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "");

  const submit = async () => {
    if (!subject.trim() || !body.trim()) return;
    setLoading(true);
    try {
      await authFetch(`${BASE}/api/student/suggestions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, subject: subject.trim(), body: body.trim() }),
      });
      setDone(true);
      setTimeout(() => { setDone(false); setOpen(false); setSubject(""); setBody(""); setType("suggestion"); }, 2000);
    } catch {
      alert("حدث خطأ، حاول مرة أخرى");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-20 left-4 z-50 w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all hover:scale-110 active:scale-95"
        style={{
          background: "linear-gradient(135deg, #7c3aed, #ec4899)",
          boxShadow: "0 4px 20px rgba(124,58,237,0.5)",
        }}
        title="اقتراح / شكوى"
      >
        <MessageSquarePlus className="w-5 h-5 text-white" />
      </button>

      {/* Modal */}
      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl p-6 space-y-4"
            style={{
              background: "linear-gradient(135deg, rgba(12,10,35,0.98), rgba(20,15,50,0.98))",
              border: "1px solid rgba(255,255,255,0.1)",
              boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
            }}
            onClick={e => e.stopPropagation()}
          >
            {done ? (
              <div className="text-center py-8 space-y-3">
                <CheckCircle className="w-14 h-14 text-green-400 mx-auto" />
                <p className="text-white font-black text-xl">تم الإرسال!</p>
                <p className="text-white/50 text-sm">شكراً، سنراجع رسالتك قريباً</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <h3 className="text-white font-black text-lg">راسلنا 💬</h3>
                  <button onClick={() => setOpen(false)} className="text-white/30 hover:text-white/70 transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Type selector */}
                <div className="flex gap-2">
                  {SUGGESTION_TYPES.map(t => (
                    <button
                      key={t.value}
                      onClick={() => setType(t.value)}
                      className="flex-1 py-2.5 rounded-xl text-sm font-black transition-all"
                      style={{
                        background: type === t.value ? "rgba(124,58,237,0.3)" : "rgba(255,255,255,0.05)",
                        border: `1.5px solid ${type === t.value ? "rgba(124,58,237,0.7)" : "rgba(255,255,255,0.08)"}`,
                        color: type === t.value ? "#c4b5fd" : "rgba(255,255,255,0.4)",
                      }}
                    >
                      {t.emoji} {t.label}
                    </button>
                  ))}
                </div>

                {/* Subject */}
                <input
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="الموضوع..."
                  className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder-white/30 focus:outline-none"
                  style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)" }}
                />

                {/* Body */}
                <textarea
                  value={body}
                  onChange={e => setBody(e.target.value)}
                  placeholder="اكتب رسالتك هنا..."
                  rows={4}
                  className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder-white/30 focus:outline-none resize-none"
                  style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)" }}
                />

                <button
                  onClick={submit}
                  disabled={!subject.trim() || !body.trim() || loading}
                  className="w-full py-3.5 rounded-2xl font-black text-white flex items-center justify-center gap-2 transition-all disabled:opacity-40"
                  style={{
                    background: "linear-gradient(135deg, #7c3aed, #ec4899)",
                    boxShadow: "0 4px 20px rgba(124,58,237,0.4)",
                  }}
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "إرسال 🚀"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
