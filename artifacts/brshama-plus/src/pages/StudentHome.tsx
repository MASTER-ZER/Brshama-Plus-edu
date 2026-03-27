import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlayCircle, CheckCircle, BookOpen, User,
  Phone, MapPin, Camera, Loader2, Save, Zap,
  Clock, Trophy, Shield, ChevronLeft, Sparkles, Lock, Target, Medal,
  Star, Atom, FlaskConical, Globe, Calculator, Brain, Music, Palette,
  Download, Smartphone, X, Lightbulb, Bell, BellDot
} from "lucide-react";
import { useGetCourses } from "@workspace/api-client-react";
import { useAuth, useAuthHeaders } from "@/hooks/use-auth";
import { StudentLayout, useTabContext } from "@/components/layout/StudentLayout";
import { formatEGP, cn } from "@/lib/utils";
import { usePWAInstall } from "@/hooks/use-pwa-install";
import { PWAInstallModal } from "@/components/PWAInstallModal";
import { type BottomTab } from "@/components/layout/BottomNav";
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
  const { activeTab } = useTabContext();

  const { data: courses, isLoading: coursesLoading } = useGetCourses(
    { grade: user?.grade || undefined },
    { ...headers, query: { enabled: !!user, queryKey: ["courses", user?.grade] } }
  );

  return (
    <StudentLayout>
      <AnimatePresence mode="wait">
        {activeTab === "feed" && (
          <motion.div key="feed" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.22 }}>
            <HomeTab user={user} courses={courses} coursesLoading={coursesLoading} headers={headers} />
          </motion.div>
        )}
        {activeTab === "leaderboard" && (
          <motion.div key="leaderboard" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.22 }}>
            <LeaderboardTab />
          </motion.div>
        )}
        {activeTab === "profile" && (
          <motion.div key="profile" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.22 }}>
            <ProfileTab user={user} headers={headers} setUser={setUser} />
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
    </StudentLayout>
  );
}

/* ═══════════════════════════════════════════════════════════
   HOME TAB — الصفحة الرئيسية الشاملة
   Shows: greeting + courses + quick links + social feed
═══════════════════════════════════════════════════════════ */
function HomeTab({ user, courses, coursesLoading, headers }: {
  user: any; courses: any[] | undefined; coursesLoading: boolean; headers: any;
}) {
  const [, navigate] = useLocation();
  const [myStats, setMyStats] = useState<any>(null);

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    fetch("/api/student/my-stats", { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then(r => r.json()).then(setMyStats).catch(() => {});
  }, []);

  const GRADE_LABELS: Record<string, string> = {
    "1": "الأول الثانوي", "2": "الثاني الثانوي", "3": "الثالث الثانوي",
    "prep1": "الأول الإعدادي", "prep2": "الثاني الإعدادي", "prep3": "الثالث الإعدادي",
  };

  return (
    <div className="space-y-6 pb-4">

      {/* ── Greeting ── */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-white/40 text-xs font-bold">أهلاً بك 👋</p>
          <h2 className="text-xl font-black text-white mt-0.5">{user?.fullName?.split(" ")[0] || "الطالب"}</h2>
          {user?.grade && (
            <span className="text-xs text-violet-300/70 font-bold">{GRADE_LABELS[user.grade] || user.grade}</span>
          )}
        </div>
        {myStats && (
          <div className="flex items-center gap-2">
            <div className="flex flex-col items-center px-3 py-2 rounded-2xl"
              style={{ background: "rgba(251,191,36,0.1)", border: "1px solid rgba(251,191,36,0.2)" }}>
              <span className="text-amber-400 font-black text-base leading-none">{myStats.starsEarned ?? 0}</span>
              <span className="text-[10px] text-amber-400/60 font-bold mt-0.5">⭐ نجمة</span>
            </div>
            <div className="flex flex-col items-center px-3 py-2 rounded-2xl"
              style={{ background: "rgba(255,107,0,0.1)", border: "1px solid rgba(255,107,0,0.2)" }}>
              <span className="text-orange-400 font-black text-base leading-none">{myStats.streak ?? 0}</span>
              <span className="text-[10px] text-orange-400/60 font-bold mt-0.5">🔥 يوم</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Quick Access Cards ── */}
      <div className="grid grid-cols-3 gap-2.5">
        {[
          { icon: "🔖", label: "محفوظاتي", sub: `${myStats?.savedQuestions ?? 0} سؤال`, color: "#10b981", border: "rgba(16,185,129,0.25)", bg: "rgba(16,185,129,0.08)", onClick: () => navigate((myStats?.savedQuestions ?? 0) > 0 ? "/quiz/saved" : "/home") },
          { icon: "🎯", label: "اختبر نفسك", sub: "على المحفوظات", color: "#8b5cf6", border: "rgba(139,92,246,0.25)", bg: "rgba(139,92,246,0.08)", onClick: () => navigate("/quiz/saved") },
          { icon: "📋", label: "رحلاتي", sub: "اشتراكاتي", color: "#f59e0b", border: "rgba(245,158,11,0.25)", bg: "rgba(245,158,11,0.08)", onClick: () => navigate("/my-orders") },
        ].map((card) => (
          <button key={card.label} onClick={card.onClick}
            className="flex flex-col items-center gap-1.5 rounded-2xl p-3 text-center active:scale-[0.97] transition-transform"
            style={{ background: card.bg, border: `1px solid ${card.border}` }}>
            <span className="text-2xl">{card.icon}</span>
            <span className="text-white font-black text-xs">{card.label}</span>
            <span className="font-bold text-[10px]" style={{ color: card.color + "99" }}>{card.sub}</span>
          </button>
        ))}
      </div>

      {/* ── My Active Courses ── only shown if enrolled in any */}
      {(() => {
        const enrolled = courses?.filter((c: any) => c.isSubscribed) ?? [];
        if (!enrolled.length) return null;
        return (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <PlayCircle className="w-4 h-4 text-green-400" />
              <h3 className="text-sm font-black text-white">مادتي النشطة</h3>
              <span className="text-white/30 text-xs mr-auto">{enrolled.length} مادة</span>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
              {enrolled.map((course: any, idx: number) => {
                const theme = POWER_THEMES[idx % POWER_THEMES.length];
                const Icon = theme.icon;
                return (
                  <Link key={course.id} href={`/courses/${course.id}`}>
                    <div
                      className="shrink-0 w-36 rounded-2xl p-3 flex flex-col gap-2 cursor-pointer active:scale-[0.97] transition-transform"
                      style={{
                        background: `linear-gradient(135deg,${theme.particle}18,${theme.particle}08)`,
                        border: `1px solid ${theme.border}`,
                      }}
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center bg-gradient-to-br ${theme.gradient} shrink-0`}>
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <p className="text-white font-black text-xs leading-tight line-clamp-2">{course.name}</p>
                      <div className="flex items-center gap-1 mt-auto">
                        <CheckCircle className="w-3 h-3 text-green-400 shrink-0" />
                        <span className="text-green-400 text-[10px] font-black">مشترك</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* ── All Courses Section ── */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <h3 className="text-base font-black text-white">كل المواد</h3>
          <span className="text-white/30 text-xs mr-auto">{courses?.length ?? 0} مادة</span>
        </div>

        {coursesLoading ? (
          <LoadingSpinner color="#a855f7" />
        ) : !courses?.length ? (
          <div className="rounded-2xl p-8 text-center" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <div className="text-4xl mb-3">📚</div>
            <p className="text-white/40 font-bold text-sm">لا توجد مواد متاحة حالياً</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {courses.map((course: any, idx: number) => (
              <PowerUpCard key={course.id} course={course} idx={idx} />
            ))}
          </div>
        )}
      </div>

      {/* ── Social Feed ── */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "16px" }}>
        <FeedTab />
      </div>

    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   PROFILE HOME TAB — combines Profile + Courses + Subscriptions
═══════════════════════════════════════════════════════════ */
function ProfileHomeTab({ user, headers, setUser, courses, coursesLoading }: {
  user: any; headers: any; setUser: any; courses: any[] | undefined; coursesLoading: boolean;
}) {
  const [section, setSection] = useState<"profile" | "courses" | "subscriptions" | "saved">("profile");

  return (
    <div className="space-y-4">
      {/* Sub-tab pills — scrollable row */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {[
          { key: "profile" as const,       label: "بروفايلي",    color: "#8b5cf6", bg: "rgba(139,92,246,0.12)" },
          { key: "courses" as const,        label: "المواد",      color: "#3b82f6", bg: "rgba(59,130,246,0.12)" },
          { key: "subscriptions" as const,  label: "رحلاتي",     color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
          { key: "saved" as const,          label: "محفوظاتي 🔖", color: "#10b981", bg: "rgba(16,185,129,0.12)" },
        ].map(({ key, label, color, bg }) => (
          <button
            key={key}
            onClick={() => setSection(key)}
            className="shrink-0 py-2.5 px-3 rounded-2xl font-black text-xs transition-all duration-200"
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
        {section === "saved" && (
          <motion.div key="s-saved" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <SavedContentTab />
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
              ) : (Number(course.price) === 0) ? (
                <span className="flex items-center gap-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 px-2.5 py-1 rounded-full text-xs font-black backdrop-blur">
                  🎁 مجاني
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
                  : Number(course.price) === 0
                  ? "linear-gradient(135deg,rgba(16,185,129,0.7),rgba(5,150,105,0.6))"
                  : "rgba(255,255,255,0.07)",
                color: "white",
                boxShadow: course.isSubscribed && hovered ? theme.glow : Number(course.price) === 0 && hovered ? "0 0 20px rgba(16,185,129,0.4)" : "none",
              }}
            >
              <PlayCircle className="w-4 h-4" />
              {course.isSubscribed ? "استكمل رحلتك 🚀" : Number(course.price) === 0 ? "ادخل مجاناً 🎁" : "اشترك الآن"}
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════
   SAVED CONTENT TAB (wrapper for questions + slides)
═══════════════════════════════════════════════════════════ */
function SavedContentTab() {
  const [view, setView] = useState<"questions" | "slides">("questions");
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {[
          { key: "questions" as const, label: "🔖 أسئلة", color: "#10b981" },
          { key: "slides"    as const, label: "🖼️ سلايدات", color: "#06b6d4" },
        ].map(({ key, label, color }) => (
          <button key={key} onClick={() => setView(key)}
            className="flex-1 py-2.5 rounded-xl font-black text-xs transition-all"
            style={{
              background: view === key ? `${color}15` : "rgba(255,255,255,0.03)",
              border: `1px solid ${view === key ? color + "40" : "rgba(255,255,255,0.07)"}`,
              color: view === key ? color : "rgba(255,255,255,0.35)",
            }}>
            {label}
          </button>
        ))}
      </div>
      {view === "questions" ? <SavedQuestionsTab /> : <SavedSlidesTab />}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   SAVED SLIDES TAB
═══════════════════════════════════════════════════════════ */
function SavedSlidesTab() {
  const [slides, setSlides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [fullscreen, setFullscreen] = useState<string | null>(null);
  const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "");

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    fetch(`${BASE}/api/student/saved-slides`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then(r => r.json())
      .then(d => setSlides(d.slides || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const remove = async (id: number) => {
    setRemovingId(id);
    const token = localStorage.getItem("auth_token");
    await fetch(`${BASE}/api/student/saved-slides/${id}`, { method: "DELETE", headers: token ? { Authorization: `Bearer ${token}` } : {} }).catch(() => {});
    setSlides(prev => prev.filter(s => s.id !== id));
    setRemovingId(null);
  };

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-cyan-400" /></div>;

  if (slides.length === 0) return (
    <div className="text-center py-16 space-y-3">
      <div className="text-5xl">🖼️</div>
      <p className="text-white/30 font-bold">لا توجد سلايدات محفوظة</p>
      <p className="text-white/20 text-sm">اضغط أيقونة الحفظ على أي سلايد لتضيفه هنا</p>
    </div>
  );

  return (
    <div className="space-y-3">
      {fullscreen && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4" onClick={() => setFullscreen(null)}>
          <img src={fullscreen} alt="سلايد" className="max-w-full max-h-full object-contain rounded-xl" />
          <button className="absolute top-4 left-4 text-white/60 hover:text-white"><X className="w-6 h-6" /></button>
        </div>
      )}
      <div className="flex items-center gap-2 mb-2">
        <div className="w-2 h-2 rounded-full bg-cyan-400" />
        <p className="text-cyan-400 font-black text-sm">{slides.length} سلايد محفوظ</p>
      </div>
      {/* Group by lesson */}
      {Object.entries(slides.reduce((acc: Record<string, any[]>, s) => {
        const key = s.lessonTitle || `درس ${s.lessonId}`;
        acc[key] = [...(acc[key] || []), s];
        return acc;
      }, {})).map(([lessonTitle, lessonSlides]) => (
        <div key={lessonTitle} className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <div className="px-4 py-2.5 border-b border-white/5 flex items-center gap-2">
            <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
            <p className="text-white/60 text-xs font-black">{lessonTitle}</p>
          </div>
          <div className="grid grid-cols-3 gap-2 p-3">
            {(lessonSlides as any[]).map((s: any) => (
              <div key={s.id} className="relative group rounded-xl overflow-hidden aspect-video bg-black/30">
                <img src={s.slideUrl} alt={`سلايد ${s.slideIndex + 1}`} className="w-full h-full object-cover cursor-pointer" onClick={() => setFullscreen(s.slideUrl)} />
                <button
                  onClick={() => remove(s.id)}
                  disabled={removingId === s.id}
                  className="absolute top-1 left-1 w-5 h-5 rounded-full bg-red-500/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  {removingId === s.id ? <Loader2 className="w-2.5 h-2.5 animate-spin text-white" /> : <X className="w-2.5 h-2.5 text-white" />}
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   SAVED QUESTIONS TAB
═══════════════════════════════════════════════════════════ */
function SavedQuestionsTab() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [, navigate] = useLocation();
  const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "");

  const load = () => {
    setLoading(true);
    const token = localStorage.getItem("auth_token");
    fetch(`${BASE}/api/student/saved-questions`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then(r => r.json())
      .then(d => setQuestions(d.questions || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const removeQuestion = async (questionId: number) => {
    setRemovingId(questionId);
    const token = localStorage.getItem("auth_token");
    await fetch(`${BASE}/api/student/saved-questions/${questionId}`, {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }).catch(() => {});
    setQuestions(prev => prev.filter(q => q.questionId !== questionId));
    setRemovingId(null);
  };

  if (loading) return (
    <div className="flex items-center justify-center py-16">
      <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
    </div>
  );

  if (questions.length === 0) return (
    <div className="text-center py-16 space-y-3">
      <div className="text-5xl">🔖</div>
      <p className="text-white/30 font-bold">لا توجد أسئلة محفوظة بعد</p>
      <p className="text-white/20 text-sm">احفظ الأسئلة أثناء حل الاختبارات في الوضع العادي</p>
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400" />
          <p className="text-emerald-400 font-black text-sm">{questions.length} سؤال محفوظ</p>
        </div>
        <button
          onClick={() => navigate("/quiz/saved")}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black text-white"
          style={{ background: "linear-gradient(135deg,#7c3aed,#a855f7)", boxShadow: "0 4px 12px rgba(124,58,237,0.3)" }}
        >
          🎯 اختبر نفسك
        </button>
      </div>
      {questions.map((q, i) => {
        const isOpen = expanded === q.questionId;
        const DIFF: Record<string, string> = { easy: "سهل", medium: "متوسط", hard: "صعب" };
        const DIFF_COLOR: Record<string, string> = { easy: "text-emerald-400", medium: "text-amber-400", hard: "text-red-400" };
        return (
          <div key={q.questionId} className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <button
              className="w-full text-right p-4 flex items-start gap-3"
              onClick={() => setExpanded(isOpen ? null : q.questionId)}
            >
              <span className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-black"
                style={{ background: "rgba(16,185,129,0.15)", color: "#10b981" }}>
                {i + 1}
              </span>
              <div className="flex-1 text-right min-w-0">
                <p className="text-white text-sm font-bold leading-relaxed line-clamp-2">{q.text}</p>
                {q.difficulty && (
                  <span className={`text-xs font-black ${DIFF_COLOR[q.difficulty] || "text-white/40"}`}>
                    {DIFF[q.difficulty] || q.difficulty}
                  </span>
                )}
              </div>
              <button
                onClick={e => { e.stopPropagation(); removeQuestion(q.questionId); }}
                disabled={removingId === q.questionId}
                className="shrink-0 p-1.5 rounded-lg text-white/20 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              >
                {removingId === q.questionId ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
              </button>
            </button>
            {isOpen && (
              <div className="px-4 pb-4 space-y-3 border-t border-white/5 pt-3">
                {/* Options */}
                <div className="grid grid-cols-1 gap-2">
                  {q.options?.map((opt: string, idx: number) => (
                    <div key={idx} className={cn(
                      "flex items-center gap-2.5 p-3 rounded-xl text-sm",
                      idx === q.correctIndex
                        ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-bold"
                        : "bg-white/3 border border-white/6 text-white/50"
                    )}>
                      <span className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-xs font-black"
                        style={{ background: idx === q.correctIndex ? "rgba(16,185,129,0.3)" : "rgba(255,255,255,0.06)" }}>
                        {["أ", "ب", "ج", "د"][idx]}
                      </span>
                      {opt}
                      {idx === q.correctIndex && <CheckCircle className="w-3.5 h-3.5 ml-auto shrink-0 text-emerald-400" />}
                    </div>
                  ))}
                </div>
                {q.correctExplanation && (
                  <div className="flex items-start gap-2 bg-emerald-500/8 border border-emerald-500/20 rounded-xl p-3">
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <p className="text-emerald-300 text-xs leading-relaxed">{q.correctExplanation}</p>
                  </div>
                )}
                {q.hint && (
                  <div className="flex items-start gap-2 bg-amber-500/8 border border-amber-500/20 rounded-xl p-3">
                    <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-amber-300 text-xs leading-relaxed">{q.hint}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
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
  totalCorrect: number; totalWrong: number; totalAttempts: number;
  savedQuestions: number; savedSlides: number;
};

const EGYPTIAN_GOVERNORATES_PROFILE = [
  "القاهرة","الجيزة","الإسكندرية","الدقهلية","البحيرة","الفيوم","الغربية",
  "الإسماعيلية","المنوفية","المنيا","القليوبية","الوادي الجديد","السويس",
  "أسوان","أسيوط","بني سويف","بورسعيد","دمياط","الشرقية","جنوب سيناء",
  "كفر الشيخ","مطروح","الأقصر","قنا","شمال سيناء","سوهاج","البحر الأحمر",
];

function ProfileTab({ user, headers, setUser }: { user: any; headers: any; setUser: any }) {
  const { logout } = useAuth();
  const { isInstallable, isInstalled, showModal, install, dismiss, isIOS } = usePWAInstall();
  const [, navigate] = useLocation();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(user?.profilePhoto || null);
  const [photoMode, setPhotoMode] = useState<"idle" | "choose">("idle");
  const fileInputRef   = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [myStats, setMyStats] = useState<MyStats | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    fetch("/api/student/my-stats", { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then(r => r.json())
      .then(setMyStats)
      .catch(() => {});
  }, []);

  const [form, setForm] = useState({
    fullName:    user?.fullName    || "",
    phone:       user?.phone       || "",
    gender:      user?.gender      || "male",
    governorate: user?.governorate || "",
  });

  const uploadPhoto = async (file: File) => {
    setPhotoUploading(true);
    setPhotoMode("idle");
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
      try { data = await res.json(); } catch { /**/ }
      if (res.ok && data.profilePhoto) {
        setProfilePhoto(data.profilePhoto);
        setUser({ ...user, profilePhoto: data.profilePhoto });
      } else {
        alert(`فشل رفع الصورة: ${data.message || data.error || `خطأ ${res.status}`}`);
      }
    } catch { alert("فشل رفع الصورة: تعذّر الاتصال بالخادم"); }
    finally { setPhotoUploading(false); }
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

  const level   = myStats?.level      ?? 1;
  const levelXP = myStats?.xpInLevel  ?? 0;
  const maxXP   = myStats?.xpPerLevel ?? 200;

  /* Weekly streak dots (last 7 days placeholder) */
  const weekDays  = ["أح", "إث", "ث", "أر", "خ", "ج", "س"];
  const todayIdx  = new Date().getDay();
  const streakVal = myStats?.streak ?? 0;

  return (
    <div className="max-w-xl mx-auto space-y-4">

      {/* ── Hero Profile Card ── */}
      <div className="relative rounded-[28px] overflow-hidden"
        style={{ border: "1px solid rgba(139,92,246,0.3)", background: "rgba(139,92,246,0.06)", boxShadow: "0 0 50px rgba(139,92,246,0.14)" }}>
        <div className="absolute -top-16 -left-16 w-56 h-56 rounded-full bg-purple-600/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -right-10 w-44 h-44 rounded-full bg-pink-500/10 blur-2xl pointer-events-none" />

        <div className="relative p-5">
          <div className="flex items-start gap-4 mb-5">
            {/* Avatar + photo actions */}
            <div className="relative shrink-0">
              <div className="w-24 h-24 rounded-2xl overflow-hidden"
                style={{ border: "2.5px solid rgba(139,92,246,0.7)", boxShadow: "0 0 24px rgba(139,92,246,0.45),0 0 48px rgba(139,92,246,0.2)" }}>
                {profilePhoto ? (
                  <img src={profilePhoto} alt="الصورة الشخصية" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-4xl font-black"
                    style={{ background: "linear-gradient(135deg,#7c3aed,#ec4899)" }}>
                    {user?.fullName?.[0] || "؟"}
                  </div>
                )}
              </div>

              {/* Level badge */}
              <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full flex items-center justify-center text-xs font-black text-white border-2 border-black"
                style={{ background: "linear-gradient(135deg,#fbbf24,#f97316)", boxShadow: "0 0 12px rgba(251,191,36,0.6)" }}>
                {level}
              </div>

              {photoUploading && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center rounded-2xl">
                  <Loader2 className="w-6 h-6 text-white animate-spin" />
                </div>
              )}
            </div>

            {/* Name + info */}
            <div className="flex-1 min-w-0 pt-1">
              <h3 className="text-xl font-black text-white leading-tight truncate">{user?.fullName || "الطالب"}</h3>
              <p className="text-white/35 text-xs mb-2 truncate">{user?.email}</p>
              <div className="flex flex-wrap gap-1.5">
                {user?.grade && (
                  <span className="bg-purple-500/18 text-purple-300 text-[11px] px-2.5 py-1 rounded-full border border-purple-500/30 font-black">🎓 {user.grade}</span>
                )}
                {user?.governorate && (
                  <span className="bg-white/6 text-white/45 text-[11px] px-2.5 py-1 rounded-full font-bold">📍 {user.governorate}</span>
                )}
                {user?.gender && (
                  <span className="bg-white/6 text-white/45 text-[11px] px-2.5 py-1 rounded-full font-bold">
                    {user.gender === "male" ? "👦 ذكر" : "👧 أنثى"}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Photo action buttons */}
          <div className="flex gap-2 mb-5">
            <button
              onClick={() => cameraInputRef.current?.click()}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-black text-xs text-white transition-all active:scale-95"
              style={{ background: "linear-gradient(135deg,rgba(124,58,237,0.25),rgba(236,72,153,0.15))", border: "1px solid rgba(124,58,237,0.35)" }}
            >
              <Camera className="w-3.5 h-3.5" /> التقط صورة
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-black text-xs text-white transition-all active:scale-95"
              style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)" }}
            >
              <Download className="w-3.5 h-3.5 rotate-180" /> ارفع صورة
            </button>
          </div>

          {/* Hidden inputs */}
          <input ref={cameraInputRef} type="file" accept="image/*" capture="user" className="hidden" onChange={e => e.target.files?.[0] && uploadPhoto(e.target.files[0])} />
          <input ref={fileInputRef}   type="file" accept="image/*"                className="hidden" onChange={e => e.target.files?.[0] && uploadPhoto(e.target.files[0])} />

          {/* XP Bar */}
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-white/45 flex items-center gap-1"><Zap className="w-3 h-3 text-amber-400" /> المستوى {level} · {myStats?.totalXP ?? 0} XP</span>
            <span className="text-amber-400 font-black">{levelXP}/{maxXP}</span>
          </div>
          <div className="h-2.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.07)" }}>
            <motion.div
              className="h-full rounded-full relative overflow-hidden"
              initial={{ width: 0 }}
              animate={{ width: `${Math.min((levelXP / maxXP) * 100, 100)}%` }}
              transition={{ duration: 1.3, delay: 0.2, ease: "easeOut" }}
              style={{ background: "linear-gradient(90deg,#fbbf24,#f97316)", boxShadow: "0 0 8px #fbbf24" }}
            >
              <div className="absolute inset-0 bg-white/20 animate-pulse" />
            </motion.div>
          </div>
          <p className="text-white/20 text-[10px] mt-1">{maxXP - levelXP} XP للمستوى التالي</p>
        </div>
      </div>

      {/* ── Weekly Streak Calendar ── */}
      <div className="rounded-3xl p-4" style={{ background: "rgba(255,107,0,0.06)", border: "1px solid rgba(255,107,0,0.2)" }}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🔥</span>
            <div>
              <p className="text-white font-black text-sm">سلسلة المذاكرة</p>
              <p className="text-orange-400/70 text-xs">{streakVal} يوم متواصل</p>
            </div>
          </div>
          <span className="text-2xl font-black text-orange-400">{streakVal}</span>
        </div>
        <div className="flex gap-1.5 justify-between">
          {weekDays.map((day, i) => {
            const isToday = i === todayIdx;
            const isActive = i <= todayIdx && i > todayIdx - Math.min(streakVal, 7);
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className="w-full aspect-square rounded-lg flex items-center justify-center text-xs font-black transition-all"
                  style={{
                    background: isActive
                      ? (isToday ? "linear-gradient(135deg,#ff6b00,#ff0050)" : "rgba(255,107,0,0.35)")
                      : "rgba(255,255,255,0.05)",
                    border: isToday ? "1.5px solid #ff6b00" : "1px solid rgba(255,255,255,0.08)",
                    boxShadow: isToday ? "0 0 12px rgba(255,107,0,0.5)" : "none",
                    color: isActive ? "#fff" : "rgba(255,255,255,0.2)",
                  }}
                >
                  {isActive ? "🔥" : "·"}
                </div>
                <span className="text-[9px] text-white/30 font-black">{day}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Stats Row ── */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { emoji: "🔥", value: myStats?.streak ?? 0,          label: "يوم",     color: "#f97316" },
          { emoji: "⭐", value: myStats?.starsEarned ?? 0,     label: "نجمة",    color: "#fbbf24" },
          { emoji: "🏆", value: myStats?.passingQuizzes ?? 0,  label: "ناجح",    color: "#22c55e" },
          { emoji: "📝", value: myStats?.totalQuizzes ?? 0,    label: "اختبار",  color: "#a855f7" },
        ].map((stat, i) => (
          <motion.div key={i}
            initial={{ scale: 0.75, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: i * 0.07 + 0.15, type: "spring", bounce: 0.45 }}
            className="rounded-2xl p-3 text-center"
            style={{ background: `${stat.color}12`, border: `1px solid ${stat.color}25` }}
          >
            <div className="text-xl mb-0.5">{stat.emoji}</div>
            <div className="text-lg font-black text-white leading-none">{stat.value}</div>
            <div className="text-[9px] mt-0.5 font-black" style={{ color: `${stat.color}90` }}>{stat.label}</div>
          </motion.div>
        ))}
      </div>

      {/* ── Detailed Stats ── */}
      <div className="rounded-2xl p-4 space-y-3" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
        <p className="text-white/40 text-xs font-black tracking-wider">إحصائيات تفصيلية</p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "إجابات صحيحة",   value: myStats?.totalCorrect ?? 0,    color: "#10b981", emoji: "✅" },
            { label: "إجابات خاطئة",   value: myStats?.totalWrong ?? 0,      color: "#ef4444", emoji: "❌" },
            { label: "أسئلة محفوظة",   value: myStats?.savedQuestions ?? 0,  color: "#8b5cf6", emoji: "🔖" },
            { label: "سلايدات محفوظة", value: myStats?.savedSlides ?? 0,     color: "#06b6d4", emoji: "🖼️" },
          ].map((s, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl px-3 py-2.5" style={{ background: `${s.color}0d`, border: `1px solid ${s.color}20` }}>
              <span className="text-lg">{s.emoji}</span>
              <div>
                <div className="text-white font-black text-base leading-none">{s.value}</div>
                <div className="text-[10px] mt-0.5 font-bold" style={{ color: `${s.color}90` }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Achievements ── */}
      <div className="rounded-3xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(255,255,255,0.02)" }}>
        <div className="p-4 border-b border-white/5 flex items-center gap-2">
          <Star className="w-4 h-4 text-amber-400" />
          <span className="text-sm font-black text-white">الإنجازات</span>
          <span className="mr-auto text-[10px] text-white/25 font-bold">
            {[false, (myStats?.totalQuizzes ?? 0) >= 5, (myStats?.streak ?? 0) >= 3, (myStats?.passingQuizzes ?? 0) >= 10, (myStats?.starsEarned ?? 0) >= 20, (myStats?.totalXP ?? 0) >= 500].filter(v => !v).length === 0 ? "كل الإنجازات ✓" : ""}
          </span>
        </div>
        <div className="p-3 grid grid-cols-3 gap-2">
          {[
            { emoji: "🚀", label: "البداية",      locked: false,                                    tip: "انضممت للمنصة",         xp: "0 XP"   },
            { emoji: "📚", label: "قارئ نشيط",   locked: (myStats?.totalQuizzes   ?? 0) < 5,       tip: `${myStats?.totalQuizzes ?? 0}/5 اختبارات`,  xp: "50 XP"  },
            { emoji: "⚡", label: "مواظب",        locked: (myStats?.streak         ?? 0) < 3,       tip: `${myStats?.streak ?? 0}/3 أيام`,           xp: "30 XP"  },
            { emoji: "💎", label: "متفوق",        locked: (myStats?.passingQuizzes ?? 0) < 10,      tip: `${myStats?.passingQuizzes ?? 0}/10 ناجح`,   xp: "100 XP" },
            { emoji: "⭐", label: "جامع النجوم",  locked: (myStats?.starsEarned    ?? 0) < 20,      tip: `${myStats?.starsEarned ?? 0}/20 نجمة`,      xp: "75 XP"  },
            { emoji: "🦁", label: "الأسد",        locked: (myStats?.totalXP        ?? 0) < 500,     tip: `${myStats?.totalXP ?? 0}/500 XP`,           xp: "200 XP" },
          ].map((ach, i) => (
            <div key={i}
              className={cn("flex flex-col items-center gap-1 p-3 rounded-2xl text-center transition-all relative", ach.locked ? "opacity-30" : "")}
              style={!ach.locked ? { background: "rgba(251,191,36,0.1)", border: "1px solid rgba(251,191,36,0.3)", boxShadow: "0 0 10px rgba(251,191,36,0.15)" } : { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
              title={ach.tip}
            >
              <div className={cn("text-2xl", ach.locked ? "grayscale" : "")}>{ach.emoji}</div>
              <span className="text-[9px] text-white/60 font-black leading-tight text-center">{ach.label}</span>
              {!ach.locked
                ? <span className="text-[8px] text-amber-400 font-black">✓ مكتسب</span>
                : <span className="text-[8px] text-white/20 font-bold">{ach.xp}</span>
              }
            </div>
          ))}
        </div>
      </div>

      {/* ── PWA Install ── always visible until installed ── */}
      {!isInstalled ? (
        <>
          <div
            className="rounded-3xl p-4 flex items-center gap-3 cursor-pointer active:scale-[0.98] transition-transform"
            style={{ background: "linear-gradient(135deg,rgba(59,11,245,0.1),rgba(0,180,245,0.07))", border: "1px solid rgba(59,11,245,0.3)" }}
            onClick={() => isInstallable ? install() : setShowIOSGuide(true)}
          >
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: "linear-gradient(135deg,#3b0ff5,#00b4f5)", boxShadow: "0 0 14px rgba(59,11,245,0.4)" }}>
              <Smartphone className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-black text-sm">ثبّت التطبيق 📲</p>
              <p className="text-white/40 text-xs">{isIOS ? "اضغط لعرض طريقة التثبيت" : "اشتغل بدون إنترنت وأسرع تحميل"}</p>
            </div>
            <div className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg,#3b0ff5,#00b4f5)" }}>
              <Download className="w-4 h-4 text-white" />
            </div>
          </div>

          {/* iOS install guide sheet */}
          <AnimatePresence>
            {showIOSGuide && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[200] flex items-end justify-center bg-black/70 backdrop-blur-sm p-4"
                onClick={() => setShowIOSGuide(false)}
              >
                <motion.div
                  initial={{ y: 60, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 60, opacity: 0 }}
                  transition={{ type: "spring", bounce: 0.25 }}
                  className="w-full max-w-sm rounded-3xl p-6 space-y-4"
                  style={{ background: "rgba(16,16,28,0.97)", border: "1px solid rgba(255,255,255,0.1)" }}
                  onClick={e => e.stopPropagation()}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "linear-gradient(135deg,#3b0ff5,#00b4f5)" }}>
                      <Smartphone className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-white font-black text-base">تثبيت التطبيق على iPhone</p>
                      <p className="text-white/40 text-xs">3 خطوات بسيطة</p>
                    </div>
                  </div>
                  {[
                    { step: "١", icon: "⬆️", text: 'اضغط على زر المشاركة (Share) في الأسفل' },
                    { step: "٢", icon: "📌", text: 'اختر "إضافة إلى الشاشة الرئيسية" (Add to Home Screen)' },
                    { step: "٣", icon: "✅", text: 'اضغط "إضافة" وهيظهر على الشاشة زي أي تطبيق' },
                  ].map(s => (
                    <div key={s.step} className="flex items-start gap-3">
                      <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0" style={{ background: "rgba(59,11,245,0.25)", color: "#7c8ff5", border: "1px solid rgba(59,11,245,0.4)" }}>{s.step}</span>
                      <p className="text-white/80 text-sm leading-relaxed pt-0.5">{s.icon} {s.text}</p>
                    </div>
                  ))}
                  <button
                    onClick={() => setShowIOSGuide(false)}
                    className="w-full py-3 rounded-2xl font-black text-white text-sm mt-2"
                    style={{ background: "linear-gradient(135deg,#3b0ff5,#00b4f5)" }}
                  >
                    فهمت ✓
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      ) : (
        <div className="rounded-2xl p-3 flex items-center gap-2"
          style={{ background: "rgba(34,197,94,0.07)", border: "1px solid rgba(34,197,94,0.2)" }}>
          <Smartphone className="w-4 h-4 text-green-400 shrink-0" />
          <p className="text-green-400 text-sm font-bold">التطبيق مثبّت ✓</p>
        </div>
      )}
      <PWAInstallModal show={showModal} onInstall={install} onDismiss={dismiss} />

      {/* ── Personal Info ── */}
      <div className="rounded-3xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(255,255,255,0.02)" }}>
        <div className="p-4 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-purple-400" />
            <span className="text-sm font-black text-white">بياناتي</span>
          </div>
          {!editing && (
            <button onClick={() => setEditing(true)} className="text-xs text-purple-400 font-black px-3 py-1 rounded-full"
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
                { label: "رقم الهاتف",    field: "phone"    as const, type: "tel",  dir: "ltr" },
              ].map(({ label, field, type, dir }) => (
                <div key={field}>
                  <label className="block text-white/40 text-xs font-black mb-1.5">{label}</label>
                  <input type={type} dir={dir} className="glass-input text-sm" value={form[field]}
                    onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))} />
                </div>
              ))}
              <div>
                <label className="block text-white/40 text-xs font-black mb-1.5">النوع</label>
                <div className="flex gap-2">
                  {[{ v: "male", l: "👦 ذكر" }, { v: "female", l: "👧 أنثى" }].map(({ v, l }) => (
                    <button key={v} type="button"
                      onClick={() => setForm(f => ({ ...f, gender: v }))}
                      className={cn("flex-1 py-2.5 rounded-xl border-2 font-black text-sm transition-all",
                        form.gender === v ? "bg-purple-500/20 border-purple-400 text-purple-300" : "border-white/10 text-white/35"
                      )}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-white/40 text-xs font-black mb-1.5">المحافظة</label>
                <select className="glass-input text-sm appearance-none" value={form.governorate}
                  onChange={e => setForm(f => ({ ...f, governorate: e.target.value }))}>
                  <option value="">اختر المحافظة</option>
                  {EGYPTIAN_GOVERNORATES_PROFILE.map(g => <option key={g} value={g} className="bg-gray-900">{g}</option>)}
                </select>
              </div>
              <div className="flex gap-2 pt-1">
                <button onClick={handleSave} disabled={saving}
                  className="flex-1 text-white py-2.5 rounded-2xl font-black text-sm flex items-center justify-center gap-2"
                  style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)", boxShadow: "0 0 20px rgba(124,58,237,0.3)" }}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} حفظ
                </button>
                <button onClick={() => setEditing(false)}
                  className="flex-1 bg-white/8 text-white py-2.5 rounded-2xl font-black text-sm transition-colors">
                  إلغاء
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {[
                { icon: "👤", label: "الاسم",      value: user?.fullName },
                { icon: "📞", label: "الهاتف",     value: user?.phone },
                { icon: "📍", label: "المحافظة",   value: user?.governorate },
                { icon: "🎓", label: "الصف",       value: user?.grade },
                { icon: "📅", label: "الفصل",      value: user?.semester === "first" ? "التيرم الأول" : user?.semester === "second" ? "التيرم الثاني" : null },
                { icon: "🎂", label: "تاريخ الميلاد", value: user?.birthDate ? new Date(user.birthDate).toLocaleDateString("ar-EG") : null },
              ].filter(r => r.value).map(({ icon, label, value }) => (
                <div key={label} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: "rgba(255,255,255,0.04)" }}>
                  <span className="text-base shrink-0">{icon}</span>
                  <div className="min-w-0">
                    <div className="text-[10px] text-white/25 font-black">{label}</div>
                    <div className="text-white text-sm font-bold truncate">{value}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Logout ── */}
      <button
        onClick={logout}
        className="w-full py-3.5 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all active:scale-98"
        style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", color: "rgba(239,68,68,0.9)" }}
      >
        <Shield className="w-4 h-4" />
        تسجيل الخروج
      </button>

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
