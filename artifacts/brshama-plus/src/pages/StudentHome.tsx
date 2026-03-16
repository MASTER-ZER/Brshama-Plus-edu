import { useState, useRef, useEffect } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlayCircle, CheckCircle, BookOpen, User,
  Phone, MapPin, Camera, Loader2, Save, Zap,
  Clock, Trophy, Shield, ChevronLeft, Sparkles, Lock, Target, Medal,
  Star, Atom, FlaskConical, Globe, Calculator, Brain, Music, Palette,
  Download, Smartphone
} from "lucide-react";
import { useGetCourses } from "@workspace/api-client-react";
import { useAuth, useAuthHeaders } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { formatEGP, cn } from "@/lib/utils";
import { usePWAInstall } from "@/hooks/use-pwa-install";
import { PWAInstallModal } from "@/components/PWAInstallModal";
import { BottomNav, type BottomTab } from "@/components/layout/BottomNav";
import { FeedTab } from "./tabs/FeedTab";
import { LeaderboardTab } from "./tabs/LeaderboardTab";
import { CommunityTab } from "./tabs/CommunityTab";

const EGYPTIAN_GOVERNORATES = [
  "القاهرة", "الجيزة", "الإسكندرية", "الدقهلية", "البحيرة", "الفيوم",
  "الغربية", "الإسماعيلية", "المنوفية", "المنيا", "القليوبية", "الوادي الجديد",
  "السويس", "أسوان", "أسيوط", "بني سويف", "بورسعيد", "دمياط",
  "الشرقية", "جنوب سيناء", "كفر الشيخ", "مطروح", "الأقصر",
  "قنا", "شمال سيناء", "سوهاج", "البحر الأحمر",
];

type Tab = BottomTab | "courses" | "subscriptions";

/* ── Subject Power themes (neon per subject) ─── */
const POWER_THEMES = [
  {
    gradient: "from-blue-600 via-blue-500 to-cyan-400",
    glow: "0 0 30px rgba(59,130,246,0.6), 0 0 60px rgba(59,130,246,0.3)",
    border: "rgba(59,130,246,0.5)",
    icon: Calculator,
    particle: "#3b82f6",
    badge: "bg-blue-500/20 text-blue-300 border-blue-500/40",
  },
  {
    gradient: "from-purple-600 via-violet-500 to-pink-400",
    glow: "0 0 30px rgba(139,92,246,0.6), 0 0 60px rgba(139,92,246,0.3)",
    border: "rgba(139,92,246,0.5)",
    icon: Brain,
    particle: "#8b5cf6",
    badge: "bg-purple-500/20 text-purple-300 border-purple-500/40",
  },
  {
    gradient: "from-emerald-500 via-green-500 to-teal-400",
    glow: "0 0 30px rgba(16,185,129,0.6), 0 0 60px rgba(16,185,129,0.3)",
    border: "rgba(16,185,129,0.5)",
    icon: Atom,
    particle: "#10b981",
    badge: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  },
  {
    gradient: "from-rose-600 via-pink-500 to-fuchsia-400",
    glow: "0 0 30px rgba(244,63,94,0.6), 0 0 60px rgba(244,63,94,0.3)",
    border: "rgba(244,63,94,0.5)",
    icon: FlaskConical,
    particle: "#f43f5e",
    badge: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  },
  {
    gradient: "from-amber-500 via-orange-500 to-yellow-400",
    glow: "0 0 30px rgba(245,158,11,0.6), 0 0 60px rgba(245,158,11,0.3)",
    border: "rgba(245,158,11,0.5)",
    icon: Globe,
    particle: "#f59e0b",
    badge: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  },
  {
    gradient: "from-cyan-500 via-sky-500 to-blue-400",
    glow: "0 0 30px rgba(6,182,212,0.6), 0 0 60px rgba(6,182,212,0.3)",
    border: "rgba(6,182,212,0.5)",
    icon: Music,
    particle: "#06b6d4",
    badge: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",
  },
];

export default function StudentHome() {
  const { user, setUser } = useAuth();
  const headers = useAuthHeaders();
  const [activeTab, setActiveTab] = useState<BottomTab>("feed");

  const { data: courses, isLoading: coursesLoading } = useGetCourses(
    { grade: user?.grade || undefined },
    { ...headers, query: { enabled: !!user } }
  );

  // Fetch streak for bottom nav badge
  const [streak, setStreak] = useState(0);
  useEffect(() => {
    if (!user) return;
    fetch(`${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/student/my-stats`, { headers })
      .then(r => r.json())
      .then(d => { if (d.streak) setStreak(d.streak); })
      .catch(() => {});
  }, [user]);

  return (
    <StudentLayout>
      {/* ── Main scrollable content ── */}
      <div className="pb-28">
        <AnimatePresence mode="wait">
          {activeTab === "feed" && (
            <motion.div key="feed" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.22 }}>
              <FeedTab />
            </motion.div>
          )}
          {activeTab === "leaderboard" && (
            <motion.div key="leaderboard" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.22 }}>
              <LeaderboardTab />
            </motion.div>
          )}
          {activeTab === "profile" && (
            <motion.div key="profile" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.22 }}>
              <ProfileHomeTab user={user} headers={headers} setUser={setUser} courses={courses} coursesLoading={coursesLoading} />
            </motion.div>
          )}
          {activeTab === "community" && (
            <motion.div key="community" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.22 }}>
              <CommunityTab />
            </motion.div>
          )}
          {activeTab === "competitions" && (
            <motion.div key="competitions" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.22 }}>
              <CompetitionsTab />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Bottom Nav ── */}
      <BottomNav active={activeTab} onChange={setActiveTab} streak={streak} />
    </StudentLayout>
  );
}

/* ═══════════════════════════════════════════════════════════
   PROFILE HOME TAB — combines Profile + Courses + Subscriptions
═══════════════════════════════════════════════════════════ */
function ProfileHomeTab({ user, headers, setUser, courses, coursesLoading }: {
  user: any; headers: any; setUser: any; courses: any[] | undefined; coursesLoading: boolean;
}) {
  const [section, setSection] = useState<"profile" | "courses" | "subscriptions">("profile");

  return (
    <div className="space-y-4">
      {/* Sub-tab pills */}
      <div className="flex gap-2">
        {[
          { key: "profile" as const,       label: "بروفايلي",    color: "#8b5cf6", bg: "rgba(139,92,246,0.12)" },
          { key: "courses" as const,        label: "المواد",      color: "#3b82f6", bg: "rgba(59,130,246,0.12)" },
          { key: "subscriptions" as const,  label: "رحلاتي",     color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
        ].map(({ key, label, color, bg }) => (
          <button
            key={key}
            onClick={() => setSection(key)}
            className="flex-1 py-2.5 rounded-2xl font-black text-xs transition-all duration-200"
            style={{
              background: section === key ? bg : "rgba(255,255,255,0.03)",
              color: section === key ? color : "rgba(255,255,255,0.35)",
              border: `1px solid ${section === key ? color + "40" : "rgba(255,255,255,0.06)"}`,
              boxShadow: section === key ? `0 0 16px ${color}20` : "none",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {section === "profile" && (
          <motion.div key="s-profile" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <ProfileTab user={user} headers={headers} setUser={setUser} />
          </motion.div>
        )}
        {section === "courses" && (
          <motion.div key="s-courses" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <CoursesTab courses={courses} isLoading={coursesLoading} user={user} />
          </motion.div>
        )}
        {section === "subscriptions" && (
          <motion.div key="s-subs" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <SubscriptionsTab headers={headers} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   COURSES TAB — Power-Up Cards with 3D hover
═══════════════════════════════════════════════════════════ */
function CoursesTab({ courses, isLoading, user }: { courses: any[] | undefined; isLoading: boolean; user: any }) {
  return (
    <>
      <div className="mb-7">
        <div className="flex items-center gap-2.5 mb-1">
          <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
          <h2 className="text-2xl font-black"
            style={{
              background: "linear-gradient(135deg, #fff 0%, #a78bfa 60%, #00d4ff 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            اختر مادتك
          </h2>
        </div>
        <p className="text-white/40 text-sm">كل مادة = مغامرة جديدة ⚡</p>
      </div>

      {isLoading ? (
        <LoadingSpinner color="#a855f7" />
      ) : !courses?.length ? (
        <div className="glass-panel p-12 text-center rounded-[28px]">
          <div className="text-6xl mb-4">📚</div>
          <p className="text-xl text-white/50">لا توجد مواد متاحة حالياً</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course: any, idx: number) => (
            <PowerUpCard key={course.id} course={course} idx={idx} />
          ))}
        </div>
      )}
    </>
  );
}

function PowerUpCard({ course, idx }: { course: any; idx: number }) {
  const theme = POWER_THEMES[idx % POWER_THEMES.length];
  const Icon = theme.icon;
  const [hovered, setHovered] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rx = ((e.clientY - cy) / (rect.height / 2)) * -8;
    const ry = ((e.clientX - cx) / (rect.width / 2)) * 8;
    setTilt({ x: rx, y: ry });
  };

  const resetTilt = () => {
    setTilt({ x: 0, y: 0 });
    setHovered(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, delay: idx * 0.07, type: "spring", bounce: 0.35 }}
      className="perspective-800"
    >
      <Link href={`/courses/${course.id}`}>
        <div
          ref={cardRef}
          onMouseMove={handleMouseMove}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={resetTilt}
          className="relative rounded-[28px] overflow-hidden cursor-pointer transition-all duration-300"
          style={{
            transform: `perspective(800px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) ${hovered ? "translateY(-8px)" : "translateY(0)"}`,
            boxShadow: hovered ? theme.glow : "0 4px 24px rgba(0,0,0,0.4)",
            border: `1px solid ${hovered ? theme.border : "rgba(255,255,255,0.08)"}`,
            transition: "transform 0.15s ease, box-shadow 0.3s ease, border-color 0.3s ease",
          }}
        >
          {/* Background gradient */}
          <div className={`absolute inset-0 bg-gradient-to-br ${theme.gradient} opacity-${course.thumbnailUrl ? "10" : "18"}`} />

          {/* Thumbnail */}
          {course.thumbnailUrl && (
            <img
              src={course.thumbnailUrl}
              alt={course.name}
              className="absolute inset-0 w-full h-full object-cover opacity-25 transition-opacity duration-300"
              style={{ opacity: hovered ? 0.35 : 0.2 }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-black/10" />

          {/* Hover shimmer */}
          {hovered && (
            <div
              className="absolute inset-0 opacity-10 pointer-events-none"
              style={{
                background: `linear-gradient(135deg, transparent 30%, ${theme.particle}60 50%, transparent 70%)`,
                animation: "golden-shimmer 2s linear infinite",
                backgroundSize: "200% auto",
              }}
            />
          )}

          {/* Floating Icon — pops out on hover */}
          <div className="relative p-5 pt-14 pb-4">
            <div className="absolute top-4 right-4 left-4 flex items-start justify-between">
              {/* Status badge */}
              {course.isSubscribed ? (
                <span className={cn("flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black backdrop-blur border", "bg-green-500/20 text-green-300 border-green-400/40")}>
                  <CheckCircle className="w-3 h-3" /> مشترك
                </span>
              ) : (
                <span className="flex items-center gap-1 bg-black/40 text-white/50 border border-white/10 px-2.5 py-1 rounded-full text-xs backdrop-blur">
                  <Lock className="w-3 h-3" /> {formatEGP(course.price)}
                </span>
              )}

              {/* 3D Floating subject icon */}
              <div
                className={cn(
                  "w-12 h-12 rounded-2xl flex items-center justify-center shadow-xl transition-all duration-300",
                  `bg-gradient-to-br ${theme.gradient}`
                )}
                style={{
                  transform: hovered ? "translateY(-8px) scale(1.15) rotate(5deg)" : "translateY(0) scale(1) rotate(0deg)",
                  boxShadow: hovered ? theme.glow : "0 4px 12px rgba(0,0,0,0.4)",
                  transition: "transform 0.3s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.3s ease",
                }}
              >
                <Icon className="w-6 h-6 text-white" />
              </div>
            </div>

            <h3 className="text-xl font-black text-white mb-0.5 drop-shadow leading-tight">{course.name}</h3>
            {course.teacherName && (
              <p className="text-white/40 text-xs mb-4">المعلم: {course.teacherName}</p>
            )}

            {/* Progress Ring + Level Bar */}
            <div className="mt-3">
              <div className="flex justify-between text-[10px] text-white/35 mb-1.5">
                <span className="flex items-center gap-1"><Zap className="w-3 h-3 text-amber-400" /> التقدم</span>
                <span>{course.isSubscribed ? `0 / ${course.lessonsCount || "?"} درس` : "غير مشترك"}</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.07)" }}>
                <motion.div
                  className={`h-full rounded-full bg-gradient-to-r ${theme.gradient}`}
                  initial={{ width: 0 }}
                  animate={{ width: course.isSubscribed ? "5%" : "0%" }}
                  transition={{ delay: 0.3, duration: 0.8 }}
                  style={{ boxShadow: `0 0 6px ${theme.particle}` }}
                />
              </div>
            </div>

            {/* CTA Button */}
            <div
              className="mt-4 flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-black transition-all"
              style={{
                background: course.isSubscribed
                  ? `linear-gradient(135deg, ${theme.particle}dd, ${theme.particle}99)`
                  : "rgba(255,255,255,0.07)",
                color: "white",
                boxShadow: course.isSubscribed && hovered ? theme.glow : "none",
              }}
            >
              <PlayCircle className="w-4 h-4" />
              {course.isSubscribed ? "استكمل رحلتك 🚀" : "اشترك الآن"}
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════
   SUBSCRIPTIONS TAB
═══════════════════════════════════════════════════════════ */
function SubscriptionsTab({ headers }: { headers: any }) {
  const [subs, setSubs] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    fetch("/api/student/subscriptions", { headers: token ? { Authorization: `Bearer ${token}` } : undefined })
      .then(r => r.json()).then(setSubs).catch(() => null).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner color="#f59e0b" />;

  if (!subs?.length) {
    return (
      <div className="text-center py-16">
        <div className="relative w-24 h-24 mx-auto mb-6">
          <div className="absolute inset-0 rounded-full bg-amber-500/10 animate-pulse" />
          <div className="w-full h-full flex items-center justify-center text-5xl">🏆</div>
        </div>
        <h3 className="text-xl font-black text-white mb-2">لا توجد رحلات بعد!</h3>
        <p className="text-white/40 mb-6 text-sm">اشترك في مادة وابدأ رحلة التفوق</p>
        <Link href="/home" className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-white"
          style={{ background: "linear-gradient(135deg, #f59e0b, #ea580c)", boxShadow: "0 0 20px rgba(245,158,11,0.4)" }}>
          <Sparkles className="w-4 h-4" /> استكشف المواد
        </Link>
        <Link href="/my-orders" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-amber-400 text-sm font-bold bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 transition-colors">
          <Clock className="w-4 h-4" /> تتبع طلب قائم
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Trophy className="w-6 h-6 text-amber-400" />
          <div>
            <h2 className="text-xl font-black text-white">رحلاتي النشطة</h2>
            <p className="text-white/40 text-xs">{subs.length} مادة مشترك فيها</p>
          </div>
        </div>
        <Link href="/my-orders" className="flex items-center gap-1.5 text-xs font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-xl hover:bg-amber-500/20 transition-colors">
          <Clock className="w-3.5 h-3.5" />
          تتبع الطلبات
        </Link>
      </div>
      <div className="space-y-4">
        {subs.map((sub: any, idx: number) => (
          <motion.div key={sub.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.08, type: "spring", bounce: 0.2 }}
            className="relative rounded-3xl overflow-hidden border border-amber-500/20 hover:border-amber-500/40 transition-all group"
            style={{ background: "rgba(245,158,11,0.04)" }}
          >
            <div className="relative p-5 flex items-center gap-5">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shrink-0"
                style={{ background: "linear-gradient(135deg, #f59e0b, #ea580c)", boxShadow: "0 4px 16px rgba(245,158,11,0.35)" }}>
                📖
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-black text-white mb-1 truncate">{sub.courseName}</h3>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-xs text-green-400 bg-green-500/15 border border-green-500/30 px-2 py-0.5 rounded-full font-black">✓ نشط</span>
                  {sub.expiresAt && (
                    <span className="text-[11px] text-white/40 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {new Date(sub.expiresAt).toLocaleDateString("ar-EG")}
                    </span>
                  )}
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.07)" }}>
                  <div className="h-full w-[8%] rounded-full bg-gradient-to-r from-amber-400 to-orange-500" style={{ boxShadow: "0 0 6px #f59e0b" }} />
                </div>
              </div>
              <Link href={`/courses/${sub.courseId}`} className="shrink-0 w-10 h-10 rounded-xl bg-amber-500/15 hover:bg-amber-500/30 flex items-center justify-center transition-all group-hover:scale-110 group-hover:shadow-[0_0_12px_rgba(245,158,11,0.4)]">
                <ChevronLeft className="w-5 h-5 text-amber-400" />
              </Link>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   COMPETITIONS TAB
═══════════════════════════════════════════════════════════ */
type CompetitionBrief = {
  id: number; title: string; description?: string; timeLimitMinutes: number;
  prize?: string; questionCount: number; hasSubmitted: boolean;
  mySubmission: { score: string; timeTakenSeconds: number } | null;
};

function CompetitionsTab() {
  const [comps, setComps] = useState<CompetitionBrief[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    fetch("/api/competitions", { headers: token ? { Authorization: `Bearer ${token}` } : undefined })
      .then(r => r.json()).then(setComps).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner color="#f43f5e" />;

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <Medal className="w-6 h-6 text-rose-400" />
        <div>
          <h2 className="text-xl font-black text-white">المسابقات النشطة</h2>
          <p className="text-white/40 text-xs">تنافس مع زملائك واحصل على المراكز الأولى</p>
        </div>
      </div>

      {!comps?.length ? (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">🏆</div>
          <h3 className="text-xl font-black text-white mb-2">لا توجد مسابقات نشطة</h3>
          <p className="text-white/40 text-sm">ترقب! ستُضاف مسابقات قريباً</p>
        </div>
      ) : (
        <div className="space-y-4">
          {comps.map((comp, idx) => (
            <motion.div key={comp.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08, type: "spring", bounce: 0.2 }}
              className="relative rounded-3xl overflow-hidden border border-rose-500/20 hover:border-rose-500/40 transition-all group"
              style={{ background: "rgba(244,63,94,0.04)" }}
            >
              <div className="relative p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0 ml-3">
                    <h3 className="text-base font-black text-white mb-1 truncate">{comp.title}</h3>
                    {comp.description && <p className="text-white/40 text-xs line-clamp-2">{comp.description}</p>}
                  </div>
                  {comp.hasSubmitted ? (
                    <span className="shrink-0 text-xs bg-green-500/20 text-green-400 border border-green-500/30 px-2.5 py-1 rounded-full font-black">✓ شاركت</span>
                  ) : (
                    <span className="shrink-0 text-xs bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2.5 py-1 rounded-full font-black animate-pulse">🔴 نشطة</span>
                  )}
                </div>
                <div className="flex items-center gap-4 mb-4">
                  <span className="flex items-center gap-1.5 text-xs text-white/40"><Clock className="w-3.5 h-3.5" /> {comp.timeLimitMinutes} دقيقة</span>
                  <span className="flex items-center gap-1.5 text-xs text-white/40"><Target className="w-3.5 h-3.5" /> {comp.questionCount} سؤال</span>
                  {comp.prize && <span className="flex items-center gap-1.5 text-xs text-amber-400">🎁 {comp.prize}</span>}
                </div>
                {comp.hasSubmitted && comp.mySubmission ? (
                  <div className="flex items-center gap-3">
                    <div className="flex-1 bg-green-500/10 border border-green-500/20 rounded-2xl p-3 text-center">
                      <div className="text-green-400 font-black text-lg">{Math.round(parseFloat(comp.mySubmission.score))}%</div>
                      <div className="text-white/40 text-xs">نتيجتك</div>
                    </div>
                    <Link href={`/competitions/${comp.id}`} className="flex-1">
                      <button className="w-full bg-white/10 hover:bg-white/15 text-white py-2.5 rounded-2xl font-black text-sm transition-all flex items-center justify-center gap-1.5">
                        <Trophy className="w-4 h-4 text-amber-400" /> الليدربورد
                      </button>
                    </Link>
                  </div>
                ) : (
                  <Link href={`/competitions/${comp.id}`}>
                    <button className="w-full text-white py-3 rounded-2xl font-black text-sm transition-all active:scale-[0.98] hover:scale-[1.02]"
                      style={{ background: "linear-gradient(135deg, #f43f5e, #db2777)", boxShadow: "0 0 20px rgba(244,63,94,0.35)" }}>
                      ⚡ خوض المسابقة
                    </button>
                  </Link>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   PROFILE TAB
═══════════════════════════════════════════════════════════ */
type MyStats = {
  totalXP: number; level: number; xpInLevel: number; xpPerLevel: number;
  totalQuizzes: number; passingQuizzes: number; starsEarned: number;
  streak: number; activeSubscriptions: number;
};

function ProfileTab({ user, headers, setUser }: { user: any; headers: any; setUser: any }) {
  const { isInstallable, isInstalled, showModal, install, dismiss } = usePWAInstall();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(user?.profilePhoto || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [myStats, setMyStats] = useState<MyStats | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    fetch("/api/student/my-stats", { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then(r => r.json())
      .then(setMyStats)
      .catch(() => {});
  }, []);

  const [form, setForm] = useState({
    fullName: user?.fullName || "",
    phone: user?.phone || "",
    gender: user?.gender || "male",
    governorate: user?.governorate || "",
  });

  const handlePhotoUpload = async (file: File) => {
    setPhotoUploading(true);
    try {
      const formData = new FormData();
      formData.append("photo", file);
      const token = localStorage.getItem("auth_token");
      const res = await fetch("/api/student/profile/photo", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      let data: { profilePhoto?: string; message?: string; error?: string } = {};
      try { data = await res.json(); } catch { /* not JSON */ }
      if (res.ok && data.profilePhoto) {
        setProfilePhoto(data.profilePhoto);
        setUser({ ...user, profilePhoto: data.profilePhoto });
      } else {
        alert(`فشل رفع الصورة: ${data.message || data.error || `خطأ ${res.status}`}`);
      }
    } catch (err) {
      console.error("Photo upload error:", err);
      alert("فشل رفع الصورة: تعذّر الاتصال بالخادم");
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem("auth_token");
      const res = await fetch("/api/student/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) { setUser({ ...user, ...data }); setEditing(false); }
      else alert(data.message || "فشل حفظ البيانات");
    } catch { alert("حدث خطأ في الحفظ"); }
    finally { setSaving(false); }
  };

  const level    = myStats?.level    ?? 1;
  const levelXP  = myStats?.xpInLevel  ?? 0;
  const maxXP    = myStats?.xpPerLevel  ?? 200;

  return (
    <div className="max-w-xl mx-auto space-y-5">

      {/* ── Hero Profile Card ── */}
      <div
        className="relative rounded-[28px] overflow-hidden"
        style={{ border: "1px solid rgba(139,92,246,0.25)", background: "rgba(139,92,246,0.06)", boxShadow: "0 0 40px rgba(139,92,246,0.12)" }}
      >
        <div className="absolute -top-12 -left-12 w-48 h-48 rounded-full bg-purple-600/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-8 -right-8 w-40 h-40 rounded-full bg-pink-500/10 blur-2xl pointer-events-none" />

        <div className="relative p-6">
          <div className="flex items-center gap-5 mb-6">
            {/* Avatar with upload */}
            <div className="relative cursor-pointer group" onClick={() => fileInputRef.current?.click()}>
              <div
                className="w-22 h-22 rounded-2xl overflow-hidden"
                style={{
                  width: "88px", height: "88px",
                  border: "2px solid rgba(139,92,246,0.6)",
                  boxShadow: "0 0 20px rgba(139,92,246,0.4), 0 0 40px rgba(139,92,246,0.2)",
                }}
              >
                {profilePhoto ? (
                  <img src={profilePhoto} alt="صورة الملف الشخصي" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-3xl font-black"
                    style={{ background: "linear-gradient(135deg, #7c3aed, #ec4899)" }}>
                    {user?.fullName?.[0] || "؟"}
                  </div>
                )}
              </div>
              {/* Upload overlay */}
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl">
                {photoUploading ? <Loader2 className="w-5 h-5 text-white animate-spin" /> : <Camera className="w-5 h-5 text-white" />}
              </div>
              {/* Level badge */}
              <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full flex items-center justify-center text-xs font-black text-white border-2 border-black"
                style={{ background: "linear-gradient(135deg, #fbbf24, #f59e0b)", boxShadow: "0 0 10px rgba(251,191,36,0.5)" }}>
                {level}
              </div>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && handlePhotoUpload(e.target.files[0])} />
            </div>

            <div className="flex-1">
              <h3 className="text-xl font-black text-white">{user?.fullName || "الطالب"}</h3>
              <p className="text-white/40 text-xs mb-3">{user?.email}</p>
              <div className="flex flex-wrap gap-2">
                <span className="bg-purple-500/20 text-purple-300 text-xs px-3 py-1 rounded-full border border-purple-500/30 font-black">{user?.grade || "غير محدد"}</span>
                {user?.governorate && (
                  <span className="bg-white/8 text-white/50 text-xs px-3 py-1 rounded-full font-bold">📍 {user.governorate}</span>
                )}
              </div>
            </div>
          </div>

          {/* XP Bar */}
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="text-white/50 flex items-center gap-1.5"><Zap className="w-3 h-3 text-amber-400" /> المستوى {level} · {myStats?.totalXP ?? 0} XP إجمالي</span>
            <span className="text-amber-400 font-black">{levelXP} / {maxXP} XP</span>
          </div>
          <div className="h-3 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.07)" }}>
            <motion.div
              className="h-full rounded-full relative"
              initial={{ width: 0 }}
              animate={{ width: `${(levelXP / maxXP) * 100}%` }}
              transition={{ duration: 1.2, delay: 0.3, ease: "easeOut" }}
              style={{ background: "linear-gradient(90deg, #fbbf24, #f97316)", boxShadow: "0 0 8px #fbbf24" }}
            >
              <div className="absolute inset-0 bg-white/20 animate-pulse rounded-full" />
            </motion.div>
          </div>
          <p className="text-white/25 text-[10px] mt-1 text-left">{maxXP - levelXP} XP للمستوى التالي</p>
        </div>
      </div>

      {/* ── Stats Row — real data ── */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: "🔥", value: myStats?.streak       ?? "…", label: "أيام متواصلة", grad: "from-orange-600/20 to-red-600/15",   border: "border-orange-500/25" },
          { icon: "⭐", value: myStats?.starsEarned  ?? "…", label: "نجمة مكتسبة",  grad: "from-amber-500/20 to-yellow-500/15",  border: "border-amber-500/25" },
          { icon: "🏆", value: myStats?.passingQuizzes ?? "…", label: "امتحان ناجح", grad: "from-green-600/20 to-emerald-600/15", border: "border-green-500/25" },
        ].map((stat, i) => (
          <motion.div key={i} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: i * 0.1 + 0.2, type: "spring", bounce: 0.4 }}
            className={`rounded-2xl bg-gradient-to-br ${stat.grad} border ${stat.border} p-4 text-center`}
          >
            <div className="text-2xl mb-1">{stat.icon}</div>
            <div className="text-xl font-black text-white">{String(stat.value)}</div>
            <div className="text-[10px] text-white/40 mt-0.5">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      {/* ── Achievements — unlocked by real data ── */}
      <div className="rounded-3xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(255,255,255,0.02)" }}>
        <div className="p-4 border-b border-white/5 flex items-center gap-2">
          <Star className="w-4 h-4 text-amber-400" />
          <span className="text-sm font-black text-white">الإنجازات</span>
        </div>
        <div className="p-4 grid grid-cols-4 gap-3">
          {[
            { emoji: "🚀", label: "بداية",  locked: false,                                            tip: "مبروك! انضممت للمنصة" },
            { emoji: "📚", label: "قارئ",   locked: (myStats?.totalQuizzes   ?? 0) < 5,               tip: `${myStats?.totalQuizzes ?? 0}/5 اختبارات` },
            { emoji: "⚡", label: "سريع",   locked: (myStats?.streak         ?? 0) < 3,               tip: `${myStats?.streak ?? 0}/3 أيام متواصلة` },
            { emoji: "💎", label: "متميز",  locked: (myStats?.passingQuizzes ?? 0) < 10,              tip: `${myStats?.passingQuizzes ?? 0}/10 ناجح` },
          ].map((ach, i) => (
            <div key={i}
              className={cn("flex flex-col items-center gap-1 p-3 rounded-2xl text-center transition-all", ach.locked ? "opacity-35" : "border border-amber-500/30")}
              style={!ach.locked ? { background: "rgba(251,191,36,0.12)", boxShadow: "0 0 12px rgba(251,191,36,0.2)" } : {}}
              title={ach.tip}
            >
              <div className={cn("text-2xl", ach.locked ? "grayscale" : "")}>{ach.emoji}</div>
              <span className="text-[10px] text-white/50 font-black">{ach.label}</span>
              {!ach.locked && <span className="text-[9px] text-amber-400 font-bold">✓ مكتسب</span>}
            </div>
          ))}
        </div>
      </div>

      {/* ── PWA Install Card ── */}
      {isInstallable && !isInstalled && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl overflow-hidden relative"
          style={{
            border: "1px solid rgba(59,11,245,0.35)",
            background: "linear-gradient(135deg, rgba(59,11,245,0.08) 0%, rgba(0,180,245,0.06) 100%)",
            boxShadow: "0 0 30px rgba(59,11,245,0.12)",
          }}
        >
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full opacity-20"
              style={{ background: "radial-gradient(circle, #3b0ff5, transparent)", filter: "blur(20px)" }} />
          </div>
          <div className="relative p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
              style={{ background: "linear-gradient(135deg, #3b0ff5, #00b4f5)", boxShadow: "0 0 16px rgba(59,11,245,0.4)" }}>
              <Smartphone className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-black text-sm">تثبيت التطبيق على الجهاز</p>
              <p className="text-white/40 text-xs mt-0.5">مذاكرة أسرع حتى بدون إنترنت</p>
            </div>
            <button
              onClick={install}
              className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl font-black text-white text-xs"
              style={{ background: "linear-gradient(135deg, #3b0ff5, #00b4f5)", boxShadow: "0 4px 12px rgba(59,11,245,0.4)" }}
            >
              <Download className="w-3.5 h-3.5" />
              تثبيت
            </button>
          </div>
        </motion.div>
      )}

      {isInstalled && (
        <div className="rounded-3xl p-4 flex items-center gap-3"
          style={{ border: "1px solid rgba(34,197,94,0.25)", background: "rgba(34,197,94,0.06)" }}>
          <Smartphone className="w-5 h-5 text-green-400 shrink-0" />
          <p className="text-green-400 text-sm font-bold">التطبيق مثبّت على جهازك ✓</p>
        </div>
      )}

      <PWAInstallModal show={showModal} onInstall={install} onDismiss={dismiss} />

      {/* ── Info Card ── */}
      <div className="rounded-3xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(255,255,255,0.02)" }}>
        <div className="p-4 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-purple-400" />
            <span className="text-sm font-black text-white">بياناتي</span>
          </div>
          {!editing && (
            <button onClick={() => setEditing(true)} className="text-xs text-purple-400 hover:text-purple-300 font-black px-3 py-1 rounded-full transition-all"
              style={{ background: "rgba(139,92,246,0.12)" }}>
              تعديل
            </button>
          )}
        </div>

        <div className="p-4">
          {editing ? (
            <div className="space-y-3">
              {[
                { label: "الاسم الرباعي", field: "fullName" as const, type: "text", dir: "rtl" },
                { label: "رقم الهاتف",    field: "phone" as const,     type: "tel",  dir: "ltr" },
              ].map(({ label, field, type, dir }) => (
                <div key={field}>
                  <label className="block text-white/40 text-xs font-black mb-1.5">{label}</label>
                  <input type={type} dir={dir} className="glass-input text-sm" value={form[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))} />
                </div>
              ))}
              <div>
                <label className="block text-white/40 text-xs font-black mb-1.5">النوع</label>
                <div className="flex gap-2">
                  {[{ v: "male", l: "👦 ذكر", c: "blue" }, { v: "female", l: "👧 أنثى", c: "pink" }].map(({ v, l, c }) => (
                    <button key={v} type="button" onClick={() => setForm(f => ({ ...f, gender: v }))}
                      className={cn("flex-1 py-2.5 rounded-xl border-2 font-black text-sm transition-all",
                        form.gender === v ? `bg-${c}-500/20 border-${c}-400 text-${c}-300` : "border-white/10 text-white/35"
                      )}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-white/40 text-xs font-black mb-1.5">المحافظة</label>
                <select className="glass-input text-sm appearance-none" value={form.governorate} onChange={e => setForm(f => ({ ...f, governorate: e.target.value }))}>
                  <option value="">اختر المحافظة</option>
                  {EGYPTIAN_GOVERNORATES.map(g => <option key={g} value={g} className="bg-gray-900">{g}</option>)}
                </select>
              </div>
              <div className="flex gap-2 pt-1">
                <button onClick={handleSave} disabled={saving} className="flex-1 text-white py-2.5 rounded-2xl font-black text-sm flex items-center justify-center gap-2"
                  style={{ background: "linear-gradient(135deg, #7c3aed, #db2777)", boxShadow: "0 0 20px rgba(124,58,237,0.3)" }}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} حفظ
                </button>
                <button onClick={() => setEditing(false)} className="flex-1 bg-white/8 text-white py-2.5 rounded-2xl font-black text-sm hover:bg-white/12 transition-colors">
                  إلغاء
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {[
                { icon: User,  label: "الاسم",      value: user?.fullName,   color: "#a855f7" },
                { icon: Phone, label: "الهاتف",     value: user?.phone,      color: "#3b82f6" },
                { icon: MapPin, label: "المحافظة",  value: user?.governorate, color: "#22c55e" },
              ].map(({ icon: Icon, label, value, color }) => (
                <div key={label} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: "rgba(255,255,255,0.04)" }}>
                  <Icon className="w-4 h-4 shrink-0" style={{ color }} />
                  <div>
                    <div className="text-[10px] text-white/25 font-black">{label}</div>
                    <div className="text-white text-sm font-bold">{value || "—"}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Shared loading spinner ───────────────────────────── */
function LoadingSpinner({ color }: { color: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-64 gap-4">
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 rounded-full border-4 animate-ping" style={{ borderColor: `${color}20` }} />
        <div className="absolute inset-1 rounded-full border-4 border-transparent animate-spin" style={{ borderTopColor: color }} />
      </div>
      <p className="text-white/40 text-sm">جاري التحميل...</p>
    </div>
  );
}
