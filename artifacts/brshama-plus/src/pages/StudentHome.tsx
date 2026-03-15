import { useState, useRef, useEffect } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlayCircle, CheckCircle, BookOpen, User,
  Phone, MapPin, Camera, Loader2, Save, Zap,
  Clock, Trophy, Shield, ChevronLeft, Sparkles, Lock, Target, Medal
} from "lucide-react";
import { useGetCourses } from "@workspace/api-client-react";
import { useAuth, useAuthHeaders } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { formatEGP, cn } from "@/lib/utils";

const EGYPTIAN_GOVERNORATES = [
  "القاهرة", "الجيزة", "الإسكندرية", "الدقهلية", "البحيرة", "الفيوم",
  "الغربية", "الإسماعيلية", "المنوفية", "المنيا", "القليوبية", "الوادي الجديد",
  "السويس", "أسوان", "أسيوط", "بني سويف", "بورسعيد", "دمياط",
  "الشرقية", "جنوب سيناء", "كفر الشيخ", "مطروح", "الأقصر",
  "قنا", "شمال سيناء", "سوهاج", "البحر الأحمر"
];

type Tab = "courses" | "subscriptions" | "competitions" | "profile";

const TABS = [
  { key: "courses" as Tab, label: "المواد", icon: BookOpen, color: "from-primary to-blue-500" },
  { key: "subscriptions" as Tab, label: "رحلاتي", icon: Trophy, color: "from-amber-500 to-orange-500" },
  { key: "competitions" as Tab, label: "مسابقات", icon: Medal, color: "from-rose-500 to-pink-600" },
  { key: "profile" as Tab, label: "بطاقتي", icon: Shield, color: "from-purple-500 to-pink-500" },
];

export default function StudentHome() {
  const { user, setUser } = useAuth();
  const headers = useAuthHeaders();
  const [activeTab, setActiveTab] = useState<Tab>("courses");

  const { data: courses, isLoading: coursesLoading } = useGetCourses(
    { grade: user?.grade || undefined },
    { ...headers, query: { enabled: !!user } }
  );

  return (
    <StudentLayout>
      {/* ── Gamer Tab Bar ── */}
      <div className="flex gap-2 mb-8">
        {TABS.map(({ key, label, icon: Icon, color }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={cn(
              "relative flex-1 flex flex-col items-center gap-1.5 py-3 px-2 rounded-2xl font-bold text-xs transition-all duration-300 overflow-hidden border",
              activeTab === key
                ? "border-white/20 text-white shadow-lg scale-105"
                : "border-white/5 text-white/40 hover:text-white/70 hover:border-white/10 bg-white/3"
            )}
          >
            {activeTab === key && (
              <motion.div
                layoutId="tab-bg"
                className={`absolute inset-0 bg-gradient-to-br ${color} opacity-20`}
                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
              />
            )}
            <Icon className={cn("w-5 h-5 relative z-10", activeTab === key ? "text-white" : "")} />
            <span className="relative z-10">{label}</span>
            {activeTab === key && (
              <motion.div
                layoutId="tab-dot"
                className={`absolute bottom-1.5 w-1.5 h-1.5 rounded-full bg-gradient-to-r ${color}`}
              />
            )}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === "courses" && (
          <motion.div key="courses" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.25 }}>
            <CoursesTab courses={courses} isLoading={coursesLoading} user={user} />
          </motion.div>
        )}
        {activeTab === "subscriptions" && (
          <motion.div key="subscriptions" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.25 }}>
            <SubscriptionsTab headers={headers} />
          </motion.div>
        )}
        {activeTab === "competitions" && (
          <motion.div key="competitions" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.25 }}>
            <CompetitionsTab />
          </motion.div>
        )}
        {activeTab === "profile" && (
          <motion.div key="profile" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.25 }}>
            <ProfileTab user={user} headers={headers} setUser={setUser} />
          </motion.div>
        )}
      </AnimatePresence>
    </StudentLayout>
  );
}

// ─── Courses Tab ───────────────────────────────────────────────────────────────

function CoursesTab({ courses, isLoading, user }: { courses: any[] | undefined; isLoading: boolean; user: any }) {
  const gradientPairs = [
    ["from-blue-600 to-primary", "shadow-blue-500/30"],
    ["from-purple-600 to-pink-600", "shadow-purple-500/30"],
    ["from-amber-500 to-orange-600", "shadow-amber-500/30"],
    ["from-emerald-500 to-teal-600", "shadow-emerald-500/30"],
    ["from-rose-500 to-pink-600", "shadow-rose-500/30"],
    ["from-cyan-500 to-blue-600", "shadow-cyan-500/30"],
  ];

  return (
    <>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <Sparkles className="w-6 h-6 text-amber-400 animate-pulse" />
          <h2 className="text-2xl font-black text-white">اختر مادتك</h2>
        </div>
        <p className="text-white/50 text-sm">كل مادة = مغامرة جديدة 🎯</p>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 rounded-full border-4 border-primary/20 animate-ping" />
            <div className="absolute inset-2 rounded-full border-4 border-t-primary border-r-transparent border-b-transparent border-l-transparent animate-spin" />
          </div>
          <p className="text-white/50 text-sm">جاري تحميل المواد...</p>
        </div>
      ) : !courses?.length ? (
        <div className="glass-panel p-12 text-center rounded-3xl border border-white/5">
          <div className="text-6xl mb-4">📚</div>
          <p className="text-xl text-white/60">لا توجد مواد متاحة حالياً</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((course: any, idx: number) => {
            const [gradFrom, gradShadow] = gradientPairs[idx % gradientPairs.length];
            return (
              <motion.div
                key={course.id}
                initial={{ opacity: 0, y: 30, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.4, delay: idx * 0.07, type: "spring", bounce: 0.3 }}
              >
                <Link href={`/courses/${course.id}`}>
                  <div className={cn(
                    "relative rounded-3xl overflow-hidden cursor-pointer group transition-all duration-500 border border-white/10",
                    `hover:shadow-2xl hover:${gradShadow} hover:-translate-y-2 hover:scale-[1.02]`
                  )}>
                    {/* Background */}
                    <div className={`absolute inset-0 bg-gradient-to-br ${gradFrom} opacity-${course.thumbnailUrl ? "10" : "20"}`} />
                    {course.thumbnailUrl && (
                      <img src={course.thumbnailUrl} alt={course.name} className="absolute inset-0 w-full h-full object-cover opacity-30 group-hover:opacity-40 transition-opacity" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

                    {/* Glow pulse on hover */}
                    <div className={`absolute inset-0 bg-gradient-to-br ${gradFrom} opacity-0 group-hover:opacity-10 transition-opacity duration-500`} />

                    <div className="relative p-6 pt-16 pb-5">
                      {/* Top badges */}
                      <div className="absolute top-4 right-4 left-4 flex items-start justify-between">
                        {course.isSubscribed ? (
                          <span className="flex items-center gap-1 bg-green-500/25 text-green-300 border border-green-500/40 px-2.5 py-1 rounded-full text-xs font-bold backdrop-blur">
                            <CheckCircle className="w-3 h-3" /> مشترك
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 bg-white/10 text-white/60 border border-white/10 px-2.5 py-1 rounded-full text-xs backdrop-blur">
                            <Lock className="w-3 h-3" /> {formatEGP(course.price)}
                          </span>
                        )}
                        <div className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${gradFrom} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                          <BookOpen className="w-5 h-5 text-white" />
                        </div>
                      </div>

                      <h3 className="text-xl font-black text-white mb-1 drop-shadow leading-tight">{course.name}</h3>
                      {course.teacherName && (
                        <p className="text-white/50 text-xs mb-4">المعلم: {course.teacherName}</p>
                      )}

                      {/* XP-style progress bar */}
                      <div className="mt-4">
                        <div className="flex justify-between text-[10px] text-white/40 mb-1">
                          <span>التقدم</span>
                          <span>{course.isSubscribed ? "0 / " + (course.lessonsCount || "?") + " درس" : "غير مشترك"}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <motion.div
                            className={`h-full rounded-full bg-gradient-to-r ${gradFrom}`}
                            initial={{ width: 0 }}
                            animate={{ width: course.isSubscribed ? "5%" : "0%" }}
                            transition={{ delay: idx * 0.07 + 0.3, duration: 0.6 }}
                          />
                        </div>
                      </div>

                      {/* Play button */}
                      <div className={cn(
                        "mt-4 flex items-center justify-center gap-2 py-2.5 rounded-2xl text-sm font-black transition-all",
                        course.isSubscribed
                          ? `bg-gradient-to-r ${gradFrom} text-white shadow-lg`
                          : "bg-white/10 text-white/60 group-hover:bg-white/15"
                      )}>
                        <PlayCircle className="w-4 h-4" />
                        {course.isSubscribed ? "استكمل التعلم" : "اشترك الآن"}
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}
    </>
  );
}

// ─── Subscriptions Tab ─────────────────────────────────────────────────────────

function SubscriptionsTab({ headers }: { headers: any }) {
  const [subs, setSubs] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    fetch("/api/student/subscriptions", {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then(r => r.json())
      .then(data => { setSubs(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-4 border-amber-500/20 animate-ping" />
          <div className="absolute inset-2 rounded-full border-4 border-t-amber-500 border-r-transparent border-b-transparent border-l-transparent animate-spin" />
        </div>
        <p className="text-white/50 text-sm">جاري تحميل رحلاتك...</p>
      </div>
    );
  }

  if (!subs?.length) {
    return (
      <div className="text-center py-16">
        <div className="relative w-24 h-24 mx-auto mb-6">
          <div className="absolute inset-0 rounded-full bg-amber-500/10 animate-pulse" />
          <div className="w-full h-full flex items-center justify-center text-5xl">🏆</div>
        </div>
        <h3 className="text-xl font-black text-white mb-2">لا توجد رحلات بعد!</h3>
        <p className="text-white/50 mb-6 text-sm">اشترك في مادة وابدأ رحلة التفوق</p>
        <Link href="/home" className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-6 py-3 rounded-2xl font-black shadow-lg shadow-amber-500/30 hover:scale-105 transition-transform">
          <Sparkles className="w-4 h-4" />
          استكشف المواد
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <Trophy className="w-6 h-6 text-amber-400" />
        <div>
          <h2 className="text-xl font-black text-white">رحلاتي النشطة</h2>
          <p className="text-white/50 text-xs">{subs.length} مادة مشترك فيها</p>
        </div>
      </div>

      <div className="space-y-4">
        {subs.map((sub: any, idx: number) => (
          <motion.div
            key={sub.id}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.08, type: "spring", bounce: 0.2 }}
            className="relative rounded-3xl overflow-hidden border border-amber-500/20 group hover:border-amber-500/40 transition-all"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-orange-500/5" />
            <div className="relative p-5 flex items-center gap-5">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-2xl shadow-lg shadow-amber-500/30 shrink-0">
                📖
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-black text-white mb-1 truncate">{sub.courseName}</h3>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-xs text-green-400 bg-green-500/15 border border-green-500/30 px-2 py-0.5 rounded-full font-bold">✓ نشط</span>
                  {sub.expiresAt && (
                    <span className="text-[11px] text-white/40 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(sub.expiresAt).toLocaleDateString("ar-EG")}
                    </span>
                  )}
                </div>
                {/* Fake progress */}
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full w-[8%] rounded-full bg-gradient-to-r from-amber-400 to-orange-500" />
                </div>
              </div>
              <Link href={`/courses/${sub.courseId}`} className="shrink-0 w-10 h-10 rounded-xl bg-amber-500/20 hover:bg-amber-500/40 flex items-center justify-center transition-all group-hover:scale-110">
                <ChevronLeft className="w-5 h-5 text-amber-400" />
              </Link>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── Competitions Tab ──────────────────────────────────────────────────────────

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

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-4 border-rose-500/20 animate-ping" />
          <div className="absolute inset-2 rounded-full border-4 border-t-rose-500 border-r-transparent border-b-transparent border-l-transparent animate-spin" />
        </div>
        <p className="text-white/50 text-sm">جاري تحميل المسابقات...</p>
      </div>
    );
  }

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
          <p className="text-white/50 text-sm">ترقب! ستُضاف مسابقات قريباً</p>
        </div>
      ) : (
        <div className="space-y-4">
          {comps.map((comp, idx) => (
            <motion.div
              key={comp.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08, type: "spring", bounce: 0.2 }}
              className="relative rounded-3xl overflow-hidden border border-rose-500/20 group hover:border-rose-500/40 transition-all"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-rose-500/8 to-pink-600/5" />
              <div className="relative p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0 ml-3">
                    <h3 className="text-base font-black text-white mb-1 truncate">{comp.title}</h3>
                    {comp.description && <p className="text-white/50 text-xs line-clamp-2">{comp.description}</p>}
                  </div>
                  {comp.hasSubmitted ? (
                    <span className="shrink-0 text-xs bg-green-500/20 text-green-400 border border-green-500/30 px-2.5 py-1 rounded-full font-bold">✓ شاركت</span>
                  ) : (
                    <span className="shrink-0 text-xs bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2.5 py-1 rounded-full font-bold animate-pulse">🔴 نشطة</span>
                  )}
                </div>

                <div className="flex items-center gap-4 mb-4">
                  <span className="flex items-center gap-1.5 text-xs text-white/40">
                    <Clock className="w-3.5 h-3.5" /> {comp.timeLimitMinutes} دقيقة
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-white/40">
                    <Target className="w-3.5 h-3.5" /> {comp.questionCount} سؤال
                  </span>
                  {comp.prize && (
                    <span className="flex items-center gap-1.5 text-xs text-amber-400/80">
                      🎁 {comp.prize}
                    </span>
                  )}
                </div>

                {comp.hasSubmitted && comp.mySubmission ? (
                  <div className="flex items-center gap-3">
                    <div className="flex-1 bg-green-500/10 border border-green-500/20 rounded-2xl p-3 text-center">
                      <div className="text-green-400 font-black text-lg">{Math.round(parseFloat(comp.mySubmission.score))}%</div>
                      <div className="text-white/40 text-xs">نتيجتك</div>
                    </div>
                    <Link href={`/competitions/${comp.id}`} className="flex-1">
                      <button className="w-full bg-white/10 hover:bg-white/15 text-white py-2.5 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-1.5">
                        <Trophy className="w-4 h-4 text-amber-400" /> الليدربورد
                      </button>
                    </Link>
                  </div>
                ) : (
                  <Link href={`/competitions/${comp.id}`}>
                    <button className="w-full bg-gradient-to-r from-rose-500 to-pink-600 text-white py-3 rounded-2xl font-black text-sm shadow-lg shadow-rose-500/20 hover:scale-[1.02] transition-all active:scale-[0.98]">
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

// ─── Profile Tab ───────────────────────────────────────────────────────────────

function ProfileTab({ user, headers, setUser }: { user: any; headers: any; setUser: any }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(user?.profilePhoto || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
        const msg = data.message || data.error || `خطأ ${res.status}`;
        alert(`فشل رفع الصورة: ${msg}`);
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
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        setUser({ ...user, ...data });
        setEditing(false);
      } else {
        alert(data.message || "فشل حفظ البيانات");
      }
    } catch {
      alert("حدث خطأ في الحفظ");
    } finally {
      setSaving(false);
    }
  };

  const levelXP = 120;
  const maxXP = 500;
  const level = 1;

  return (
    <div className="max-w-xl mx-auto space-y-5">

      {/* ── Hero Profile Card ── */}
      <div className="relative rounded-3xl overflow-hidden border border-white/10">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-600/20 via-pink-500/10 to-transparent" />
        {/* Decorative circles */}
        <div className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-purple-500/10 blur-2xl" />
        <div className="absolute -bottom-10 -right-10 w-40 h-40 rounded-full bg-pink-500/10 blur-2xl" />

        <div className="relative p-6">
          <div className="flex items-center gap-5 mb-6">
            {/* Avatar */}
            <div className="relative cursor-pointer group" onClick={() => fileInputRef.current?.click()}>
              <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-purple-500/50 shadow-lg shadow-purple-500/20">
                {profilePhoto ? (
                  <img src={profilePhoto} alt="صورة الملف الشخصي" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-3xl">
                    {user?.fullName?.[0] || "؟"}
                  </div>
                )}
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl">
                  {photoUploading ? <Loader2 className="w-5 h-5 text-white animate-spin" /> : <Camera className="w-5 h-5 text-white" />}
                </div>
              </div>
              {/* Level badge */}
              <div className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-xs font-black text-white border-2 border-black shadow">
                {level}
              </div>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && handlePhotoUpload(e.target.files[0])} />
            </div>

            <div className="flex-1">
              <h3 className="text-xl font-black text-white">{user?.fullName || "الطالب"}</h3>
              <p className="text-white/50 text-xs mb-3">{user?.email}</p>
              <div className="flex flex-wrap gap-2">
                <span className="bg-purple-500/20 text-purple-300 text-xs px-3 py-1 rounded-full border border-purple-500/30 font-bold">
                  {user?.grade || "غير محدد"}
                </span>
                {user?.governorate && (
                  <span className="bg-white/10 text-white/50 text-xs px-3 py-1 rounded-full font-bold">
                    📍 {user.governorate}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* XP Bar */}
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="text-white/60 flex items-center gap-1"><Zap className="w-3 h-3 text-amber-400" /> المستوى {level}</span>
            <span className="text-amber-400 font-bold">{levelXP} / {maxXP} XP</span>
          </div>
          <div className="h-3 rounded-full bg-white/10 overflow-hidden relative">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 relative"
              initial={{ width: 0 }}
              animate={{ width: `${(levelXP / maxXP) * 100}%` }}
              transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
            >
              <div className="absolute inset-0 bg-white/20 animate-pulse rounded-full" />
            </motion.div>
          </div>
          <p className="text-white/30 text-[10px] mt-1 text-left">{maxXP - levelXP} XP للمستوى التالي</p>
        </div>
      </div>

      {/* ── Stats Row ── */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: "🔥", value: "0", label: "أيام متواصلة", color: "from-orange-500/20 to-red-500/20", border: "border-orange-500/20" },
          { icon: "⭐", value: "0", label: "نجمة مكتسبة", color: "from-amber-500/20 to-yellow-500/20", border: "border-amber-500/20" },
          { icon: "🏆", value: "0", label: "امتحان ناجح", color: "from-green-500/20 to-emerald-500/20", border: "border-green-500/20" },
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: i * 0.1 + 0.2, type: "spring", bounce: 0.4 }}
            className={`rounded-2xl bg-gradient-to-br ${stat.color} border ${stat.border} p-4 text-center`}
          >
            <div className="text-2xl mb-1">{stat.icon}</div>
            <div className="text-xl font-black text-white">{stat.value}</div>
            <div className="text-[10px] text-white/50 mt-0.5">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      {/* ── Achievements ── */}
      <div className="rounded-3xl border border-white/10 overflow-hidden">
        <div className="p-4 border-b border-white/5 flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-400" />
          <span className="text-sm font-black text-white">الإنجازات</span>
        </div>
        <div className="p-4 grid grid-cols-4 gap-3">
          {[
            { emoji: "🚀", label: "بداية", locked: false },
            { emoji: "📚", label: "قارئ", locked: true },
            { emoji: "⚡", label: "سريع", locked: true },
            { emoji: "💎", label: "متميز", locked: true },
          ].map((ach, i) => (
            <div key={i} className={cn("flex flex-col items-center gap-1 p-3 rounded-2xl text-center transition-all", ach.locked ? "opacity-40 bg-white/5" : "bg-amber-500/15 border border-amber-500/30")}>
              <div className={cn("text-2xl", ach.locked ? "grayscale" : "")}>{ach.emoji}</div>
              <span className="text-[10px] text-white/60 font-bold">{ach.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Info Card ── */}
      <div className="rounded-3xl border border-white/10 overflow-hidden">
        <div className="p-4 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-purple-400" />
            <span className="text-sm font-black text-white">بياناتي</span>
          </div>
          {!editing && (
            <button onClick={() => setEditing(true)} className="text-xs text-purple-400 hover:text-purple-300 font-bold bg-purple-500/10 hover:bg-purple-500/20 px-3 py-1 rounded-full transition-all">
              تعديل
            </button>
          )}
        </div>

        <div className="p-4">
          {editing ? (
            <div className="space-y-3">
              <div>
                <label className="block text-white/50 text-xs font-bold mb-1.5">الاسم الرباعي</label>
                <input type="text" className="glass-input w-full text-sm" value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} />
              </div>
              <div>
                <label className="block text-white/50 text-xs font-bold mb-1.5">رقم الهاتف</label>
                <input type="tel" className="glass-input w-full text-sm" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} dir="ltr" />
              </div>
              <div>
                <label className="block text-white/50 text-xs font-bold mb-1.5">النوع</label>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setForm(f => ({ ...f, gender: "male" }))} className={cn("flex-1 py-2.5 rounded-xl border-2 font-bold text-sm transition-all", form.gender === "male" ? "bg-blue-500/20 border-blue-400 text-blue-300" : "border-white/10 text-white/40")}>
                    👦 ذكر
                  </button>
                  <button type="button" onClick={() => setForm(f => ({ ...f, gender: "female" }))} className={cn("flex-1 py-2.5 rounded-xl border-2 font-bold text-sm transition-all", form.gender === "female" ? "bg-pink-500/20 border-pink-400 text-pink-300" : "border-white/10 text-white/40")}>
                    👧 أنثى
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-white/50 text-xs font-bold mb-1.5">المحافظة</label>
                <select className="glass-input w-full text-sm appearance-none" value={form.governorate} onChange={e => setForm(f => ({ ...f, governorate: e.target.value }))}>
                  <option value="">اختر المحافظة</option>
                  {EGYPTIAN_GOVERNORATES.map(g => <option key={g} value={g} className="bg-gray-900">{g}</option>)}
                </select>
              </div>
              <div className="flex gap-2 pt-1">
                <button onClick={handleSave} disabled={saving} className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-2.5 rounded-xl font-black text-sm flex items-center justify-center gap-2 shadow-lg">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  حفظ
                </button>
                <button onClick={() => setEditing(false)} className="flex-1 bg-white/10 text-white py-2.5 rounded-xl font-bold text-sm hover:bg-white/15 transition-colors">
                  إلغاء
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {[
                { icon: User, label: "الاسم", value: user?.fullName, color: "text-purple-400" },
                { icon: Phone, label: "الهاتف", value: user?.phone, color: "text-blue-400" },
                { icon: MapPin, label: "المحافظة", value: user?.governorate, color: "text-green-400" },
              ].map(({ icon: Icon, label, value, color }) => (
                <div key={label} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                  <Icon className={cn("w-4 h-4 shrink-0", color)} />
                  <div>
                    <div className="text-[10px] text-white/30 font-bold">{label}</div>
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
