import { useState, useEffect } from "react";
import { useRoute, Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlayCircle, Lock, CheckCircle, Clock, BookOpen,
  Zap, ChevronLeft, Trophy, Star, Flame, Target, Shield, Loader2
} from "lucide-react";
import { useGetCourse } from "@workspace/api-client-react";
import { useAuthHeaders } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { formatEGP, cn } from "@/lib/utils";

const UNIT_COLORS = [
  { from: "from-blue-600", to: "to-primary", border: "border-blue-500/30", glow: "shadow-blue-500/20", dot: "bg-blue-500", ring: "ring-blue-500/30" },
  { from: "from-purple-600", to: "to-pink-600", border: "border-purple-500/30", glow: "shadow-purple-500/20", dot: "bg-purple-500", ring: "ring-purple-500/30" },
  { from: "from-amber-500", to: "to-orange-600", border: "border-amber-500/30", glow: "shadow-amber-500/20", dot: "bg-amber-500", ring: "ring-amber-500/30" },
  { from: "from-emerald-500", to: "to-teal-600", border: "border-emerald-500/30", glow: "shadow-emerald-500/20", dot: "bg-emerald-500", ring: "ring-emerald-500/30" },
  { from: "from-rose-500", to: "to-pink-600", border: "border-rose-500/30", glow: "shadow-rose-500/20", dot: "bg-rose-500", ring: "ring-rose-500/30" },
];

export default function CourseDetail() {
  const [, params] = useRoute("/courses/:id");
  const courseId = parseInt(params?.id || "0");
  const headers = useAuthHeaders();
  const [, navigate] = useLocation();
  const [expandedUnit, setExpandedUnit] = useState<number | null>(0);
  const [enrolling, setEnrolling] = useState(false);

  const { data: course, isLoading, refetch } = useGetCourse(courseId, { ...headers, query: { enabled: !!courseId, queryKey: ["course", courseId] } });

  const handleFreeEnroll = async () => {
    setEnrolling(true);
    try {
      const token = localStorage.getItem("auth_token");
      const res = await fetch("/api/payments/request", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ courseId, paymentMethodId: 0, couponCode: undefined }),
      });
      const data = await res.json();
      if (data.freeEnrollment || res.ok) {
        await refetch();
      } else {
        console.error("Free enrollment failed:", data);
      }
    } catch (err) {
      console.error("Free enrollment error:", err);
    } finally { setEnrolling(false); }
  };

  // Auto-enroll free courses when page loads — student enters directly without any extra step
  useEffect(() => {
    if (!course) return;
    if (course.isSubscribed) return;
    if (Number(course.price) !== 0) return;
    handleFreeEnroll();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course?.id, course?.isSubscribed, course?.price]);

  if (isLoading) {
    return (
      <StudentLayout>
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 rounded-full border-4 border-primary/20 animate-ping" />
            <div className="absolute inset-2 rounded-full border-4 border-t-primary border-r-transparent border-b-transparent border-l-transparent animate-spin" />
          </div>
          <p className="text-white/50 text-sm animate-pulse">جاري تحميل المادة...</p>
        </div>
      </StudentLayout>
    );
  }

  if (!course) {
    return (
      <StudentLayout>
        <div className="text-center py-20 text-white/60">المادة غير موجودة</div>
      </StudentLayout>
    );
  }

  const totalLessons = course.units?.reduce((a: number, u: any) => a + u.lessons.length, 0) || 0;

  return (
    <StudentLayout>
      <div className="max-w-2xl mx-auto space-y-6">

        {/* ── Course Hero ── */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative rounded-3xl overflow-hidden border border-white/10"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-primary/25 via-blue-600/10 to-transparent" />
          {course.thumbnailUrl && (
            <img src={course.thumbnailUrl} alt={course.name} className="absolute inset-0 w-full h-full object-cover opacity-20" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/80" />
          {/* Decorative blobs */}
          <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-primary/20 blur-3xl" />
          <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-blue-500/15 blur-3xl" />

          <div className="relative p-6">
            {/* Top row */}
            <div className="flex items-start justify-between mb-6">
              <div className="flex-1">
                <h1 className="text-2xl font-black text-white mb-1 leading-tight">{course.name}</h1>
                {course.teacherName && (
                  <p className="text-white/50 text-sm">👨‍🏫 {course.teacherName}</p>
                )}
              </div>
              {course.isSubscribed && (
                <div className="flex items-center gap-1.5 bg-green-500/20 text-green-300 border border-green-500/30 px-3 py-1.5 rounded-full text-xs font-black backdrop-blur">
                  <CheckCircle className="w-3.5 h-3.5" />
                  مشترك
                </div>
              )}
            </div>

            {/* Stats row */}
            <div className="flex gap-3 mb-5">
              {[
                { icon: BookOpen, value: `${totalLessons}`, label: "درس", color: "text-blue-400" },
                { icon: Trophy, value: "0", label: "مكتمل", color: "text-amber-400" },
                { icon: Zap, value: "0 XP", label: "مكتسب", color: "text-purple-400" },
              ].map(({ icon: Icon, value, label, color }, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 bg-white/5 rounded-2xl p-3 border border-white/5">
                  <Icon className={cn("w-4 h-4", color)} />
                  <span className={cn("text-sm font-black", color)}>{value}</span>
                  <span className="text-[10px] text-white/40">{label}</span>
                </div>
              ))}
            </div>

            {/* Subscribe / Status */}
            {course.isSubscribed ? (
              <div className="flex items-center justify-center gap-2 bg-green-500/15 border border-green-500/30 rounded-2xl py-3 text-green-300 font-bold text-sm">
                <Shield className="w-4 h-4" />
                وصول كامل للمحتوى
              </div>
            ) : Number(course.price) === 0 ? (
              <div className="space-y-3">
                <div className="flex items-center justify-center gap-2 bg-emerald-500/10 border border-emerald-400/25 rounded-2xl py-2.5">
                  <span className="text-2xl">🎁</span>
                  <div className="text-center">
                    <p className="text-emerald-300 font-black text-sm">هذه المادة مجانية 100%</p>
                    <p className="text-white/35 text-xs">لا يلزم أي دفع</p>
                  </div>
                </div>
                <button
                  onClick={handleFreeEnroll}
                  disabled={enrolling}
                  className="w-full flex items-center justify-center gap-2 text-white py-3.5 rounded-2xl font-black text-base transition-all active:scale-[0.98] disabled:opacity-60"
                  style={{ background: "linear-gradient(135deg,#10b981,#059669)", boxShadow: "0 6px 20px rgba(16,185,129,0.35)" }}
                >
                  {enrolling ? <Loader2 className="w-5 h-5 animate-spin" /> : <PlayCircle className="w-5 h-5" />}
                  {enrolling ? "جاري التسجيل..." : "ادخل مجاناً الآن 🎁"}
                </button>
                <div className="flex justify-center gap-4 text-[11px] text-white/40">
                  <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-emerald-500" /> تسجيل فوري</span>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> وصول لامحدود</span>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-center">
                  <span className="text-3xl font-black text-white">{formatEGP(course.price)}</span>
                </div>
                <Link href={`/payment/${course.id}`}>
                  <button className="w-full bg-gradient-to-r from-primary to-blue-500 text-white py-3.5 rounded-2xl font-black text-base shadow-lg shadow-primary/30 hover:scale-[1.02] hover:shadow-primary/50 transition-all active:scale-[0.98]">
                    🚀 اشترك وابدأ رحلتك الآن
                  </button>
                </Link>
                <div className="flex justify-center gap-4 text-[11px] text-white/40">
                  <span className="flex items-center gap-1"><Lock className="w-3 h-3" /> دفع آمن</span>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> وصول لامحدود</span>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {/* ── Content Map ── */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Target className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-black text-white">خريطة الدراسة</h2>
          </div>

          <div className="space-y-4">
            {course.units?.map((unit: any, unitIdx: number) => {
              const colors = UNIT_COLORS[unitIdx % UNIT_COLORS.length];
              const isOpen = expandedUnit === unitIdx;

              return (
                <motion.div
                  key={unit.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: unitIdx * 0.1, type: "spring", bounce: 0.2 }}
                >
                  {/* Unit Header */}
                  <button
                    onClick={() => setExpandedUnit(isOpen ? null : unitIdx)}
                    className={cn(
                      "w-full flex items-center gap-4 p-4 rounded-3xl border transition-all duration-300 group",
                      isOpen
                        ? `bg-gradient-to-r ${colors.from} ${colors.to} bg-opacity-20 ${colors.border} shadow-lg ${colors.glow}`
                        : "bg-white/5 border-white/10 hover:border-white/20 hover:bg-white/8"
                    )}
                  >
                    {/* Unit Number */}
                    <div className={cn(
                      "w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg text-white shrink-0 transition-all",
                      isOpen
                        ? `bg-gradient-to-br ${colors.from} ${colors.to} shadow-md`
                        : "bg-white/10 group-hover:bg-white/15"
                    )}>
                      {unitIdx + 1}
                    </div>

                    <div className="flex-1 text-right">
                      <div className="font-black text-white text-sm">{unit.name}</div>
                      <div className="text-[11px] text-white/40 mt-0.5">{unit.lessons.length} درس</div>
                    </div>

                    {/* Progress dots */}
                    <div className="flex gap-1">
                      {unit.lessons.slice(0, 5).map((_: any, i: number) => (
                        <div key={i} className={cn("w-2 h-2 rounded-full", i === 0 && course.isSubscribed ? colors.dot : "bg-white/20")} />
                      ))}
                    </div>

                    <ChevronLeft className={cn("w-4 h-4 text-white/40 transition-transform duration-300", isOpen ? "-rotate-90" : "")} />
                  </button>

                  {/* Lessons Road Map */}
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="overflow-hidden"
                      >
                        <div className="relative pt-2 pb-2 pr-6">
                          {/* Vertical connector line */}
                          <div className={cn("absolute right-[2.75rem] top-0 bottom-0 w-0.5 bg-gradient-to-b opacity-40", colors.from, colors.to)} />

                          {unit.lessons.map((lesson: any, lessonIdx: number) => {
                            const isAccessible = course.isSubscribed;
                            const isQuiz = lesson.hasQuiz;
                            const isFirst = lessonIdx === 0;

                            return (
                              <motion.div
                                key={lesson.id}
                                initial={{ opacity: 0, x: -15 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: lessonIdx * 0.06, type: "spring", bounce: 0.3 }}
                                className="relative flex items-center gap-3 py-2"
                              >
                                {/* Node on line */}
                                <div className={cn(
                                  "relative z-10 shrink-0 flex items-center justify-center rounded-2xl text-white font-black transition-all duration-300",
                                  isQuiz
                                    ? "w-12 h-12 bg-gradient-to-br from-amber-400 to-orange-600 shadow-lg shadow-amber-500/30 text-lg"
                                    : isFirst && isAccessible
                                      ? `w-11 h-11 bg-gradient-to-br ${colors.from} ${colors.to} shadow-md ring-4 ${colors.ring}`
                                      : isAccessible
                                        ? "w-10 h-10 bg-white/15 border border-white/20 hover:bg-white/25"
                                        : "w-10 h-10 bg-white/5 border border-white/10 opacity-50"
                                )}>
                                  {isQuiz ? "⚡" : isAccessible ? (lessonIdx + 1) : <Lock className="w-4 h-4 text-white/40" />}
                                </div>

                                {/* Lesson card */}
                                {isAccessible ? (
                                  <Link href={`/lessons/${lesson.id}`} className="flex-1">
                                    <div className={cn(
                                      "flex items-center gap-3 p-3 rounded-2xl border transition-all duration-200 cursor-pointer group/lesson",
                                      isQuiz
                                        ? "bg-amber-500/10 border-amber-500/25 hover:bg-amber-500/20 hover:border-amber-500/40"
                                        : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20"
                                    )}>
                                      <div className="flex-1 min-w-0">
                                        <h5 className="text-white font-bold text-sm truncate">
                                          {isQuiz && <span className="text-amber-400 ml-1">⚡</span>}
                                          {lesson.title}
                                        </h5>
                                        <div className="flex items-center gap-2 mt-0.5">
                                          {lesson.videoUrl && <span className="text-[10px] text-blue-400/80 font-bold">▶ فيديو</span>}
                                          {isQuiz && <span className="text-[10px] text-amber-400/80 font-bold">اختبار</span>}
                                        </div>
                                      </div>
                                      <PlayCircle className={cn("w-5 h-5 shrink-0 opacity-0 group-hover/lesson:opacity-100 transition-all", isQuiz ? "text-amber-400" : "text-white")} />
                                    </div>
                                  </Link>
                                ) : (
                                  <div className="flex-1 flex items-center gap-3 p-3 rounded-2xl bg-white/3 border border-white/5 opacity-50 cursor-not-allowed">
                                    <div className="flex-1">
                                      <h5 className="text-white/60 font-bold text-sm truncate">{lesson.title}</h5>
                                    </div>
                                    <Lock className="w-4 h-4 text-white/30 shrink-0" />
                                  </div>
                                )}
                              </motion.div>
                            );
                          })}

                          {/* Unit completion badge at bottom */}
                          {!course.isSubscribed && (
                            <div className="flex items-center gap-2 mt-2 pr-2 text-xs text-white/30">
                              <Lock className="w-3 h-3" />
                              <span>اشترك للوصول لهذه الوحدة</span>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}
