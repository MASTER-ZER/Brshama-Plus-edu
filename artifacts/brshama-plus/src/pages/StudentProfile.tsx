import { useEffect, useRef, useState } from "react";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { useAuth } from "@/hooks/use-auth";
import {
  User, Phone, MapPin, Calendar, GraduationCap, Brain,
  Clock, Trophy, BookOpen, BarChart2, CheckCircle, XCircle,
  Loader2, Zap, TrendingUp, Edit2, Save, X, Camera, Trash2
} from "lucide-react";
import { cn } from "@/lib/utils";

const GOVERNORATES = [
  "القاهرة","الجيزة","الإسكندرية","الدقهلية","البحر الأحمر","البحيرة","الفيوم","الغربية",
  "الإسماعيلية","المنوفية","المنيا","القليوبية","الوادي الجديد","السويس","أسوان","أسيوط",
  "بني سويف","بورسعيد","دمياط","الشرقية","جنوب سيناء","كفر الشيخ","مطروح","الأقصر",
  "قنا","شمال سيناء","سوهاج",
];

type Attempt = {
  id: number; quizTitle: string; lessonTitle: string;
  score: number; totalQuestions: number; correctAnswers: number;
  averageTimePerQuestion: number; comprehensionRate: number; completedAt: string;
};

type ProgressData = {
  stats: { totalAttempts: number; averageScore: number; enrolledCourses: number };
  recentAttempts: Attempt[];
  enrolledCourses: { courseId: number; courseName: string; teacherName: string; thumbnailUrl?: string; expiresAt: string | null }[];
};

function ScoreBar({ score }: { score: number }) {
  return (
    <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
      <div
        className={cn("h-full rounded-full transition-all duration-700", score >= 80 ? "bg-green-400" : score >= 60 ? "bg-amber-400" : "bg-red-400")}
        style={{ width: `${score}%` }}
      />
    </div>
  );
}

function authFetch(path: string, opts: RequestInit = {}) {
  const token = localStorage.getItem("auth_token");
  return fetch(path, {
    ...opts,
    headers: {
      ...(opts.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });
}

export default function StudentProfile() {
  const { user, setUser } = useAuth();
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    governorate: "",
    gender: "",
    birthDate: "",
  });

  useEffect(() => {
    if (user) {
      setForm({
        fullName: user.fullName || "",
        phone: user.phone || "",
        governorate: user.governorate || "",
        gender: user.gender || "",
        birthDate: user.birthDate || "",
      });
    }
  }, [user]);

  useEffect(() => {
    authFetch("/api/student/progress")
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const saveProfile = async () => {
    setSaving(true);
    try {
      const res = await authFetch("/api/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setUser({ ...user!, ...updated });
      setEditing(false);
    } catch {
      alert("حدث خطأ أثناء الحفظ");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarUploading(true);
    try {
      const fd = new FormData();
      fd.append("avatar", file);
      const res = await authFetch("/api/auth/avatar", { method: "POST", body: fd });
      if (!res.ok) throw new Error();
      const { avatarUrl } = await res.json();
      setUser({ ...user!, avatarUrl });
    } catch {
      alert("فشل رفع الصورة");
    } finally {
      setAvatarUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const removeAvatar = async () => {
    if (!confirm("حذف صورة الملف الشخصي؟")) return;
    await authFetch("/api/auth/avatar", { method: "DELETE" });
    setUser({ ...user!, avatarUrl: null });
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" });

  const genderLabel = user?.gender === "male" ? "ذكر" : user?.gender === "female" ? "أنثى" : "";
  const avatarSrc = user?.avatarUrl ? `/api${user.avatarUrl}` : null;

  return (
    <StudentLayout>
      <div className="max-w-4xl mx-auto space-y-6">

        {/* ─── Profile Card ─────────────────────────────────────── */}
        <div className="glass-panel rounded-3xl p-8 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-l from-primary/10 to-transparent pointer-events-none" />

          <div className="relative flex flex-col sm:flex-row items-center sm:items-start gap-6">

            {/* Avatar */}
            <div className="relative shrink-0 group">
              <div className="w-28 h-28 rounded-2xl border-2 border-primary/40 overflow-hidden bg-primary/20 flex items-center justify-center">
                {avatarUploading ? (
                  <Loader2 className="w-8 h-8 text-primary animate-spin" />
                ) : avatarSrc ? (
                  <img src={avatarSrc} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-5xl select-none">
                    {user?.gender === "male" ? "👦" : user?.gender === "female" ? "👧" : "👤"}
                  </span>
                )}
              </div>

              {/* Hover overlay */}
              <div
                className="absolute inset-0 rounded-2xl bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 cursor-pointer"
                onClick={() => fileRef.current?.click()}
              >
                <Camera className="w-5 h-5 text-white" />
                <span className="text-white text-[10px] font-bold">تغيير الصورة</span>
              </div>

              {/* Delete avatar btn */}
              {avatarSrc && !avatarUploading && (
                <button
                  onClick={removeAvatar}
                  className="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center shadow-lg hover:bg-red-600 transition-colors z-10"
                >
                  <X className="w-3 h-3" />
                </button>
              )}

              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </div>

            {/* Info / Edit */}
            <div className="flex-1 w-full text-center sm:text-right">
              {editing ? (
                /* ── Edit Form ── */
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-slate-400 text-xs font-bold block mb-1">الاسم بالكامل</label>
                      <input
                        value={form.fullName}
                        onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}
                        className="glass-input text-sm py-2"
                        placeholder="الاسم بالكامل"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 text-xs font-bold block mb-1">رقم الهاتف</label>
                      <input
                        value={form.phone}
                        onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                        className="glass-input text-sm py-2"
                        placeholder="01xxxxxxxxx"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 text-xs font-bold block mb-1">المحافظة</label>
                      <select
                        value={form.governorate}
                        onChange={e => setForm(f => ({ ...f, governorate: e.target.value }))}
                        className="glass-input text-sm py-2"
                      >
                        <option value="">اختر المحافظة</option>
                        {GOVERNORATES.map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-slate-400 text-xs font-bold block mb-1">الجنس</label>
                      <select
                        value={form.gender}
                        onChange={e => setForm(f => ({ ...f, gender: e.target.value }))}
                        className="glass-input text-sm py-2"
                      >
                        <option value="">اختر</option>
                        <option value="male">ذكر</option>
                        <option value="female">أنثى</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-slate-400 text-xs font-bold block mb-1">تاريخ الميلاد</label>
                      <input
                        type="date"
                        value={form.birthDate}
                        onChange={e => setForm(f => ({ ...f, birthDate: e.target.value }))}
                        className="glass-input text-sm py-2"
                        dir="ltr"
                      />
                    </div>
                  </div>

                  {/* Grade (read-only) */}
                  <div className="flex items-center gap-2 bg-white/5 rounded-xl px-3 py-2 border border-white/5">
                    <GraduationCap className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-sm text-slate-400">{user?.grade || "—"}</span>
                    <span className="text-xs text-slate-600 mr-auto">السنة الدراسية (لا يمكن تغييرها)</span>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={saveProfile}
                      disabled={saving}
                      className="btn-primary flex items-center gap-2 py-2 px-5 text-sm"
                    >
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      حفظ التغييرات
                    </button>
                    <button
                      onClick={() => setEditing(false)}
                      className="flex items-center gap-2 py-2 px-4 text-sm text-slate-400 hover:text-white bg-white/5 rounded-xl transition-colors"
                    >
                      <X className="w-4 h-4" /> إلغاء
                    </button>
                  </div>
                </div>
              ) : (
                /* ── View Mode ── */
                <>
                  <div className="flex items-center justify-center sm:justify-start gap-3 mb-3">
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{user?.fullName || "الطالب"}</h1>
                    <button
                      onClick={() => setEditing(true)}
                      className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-primary hover:border-primary/30 transition-all"
                      title="تعديل البيانات"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-slate-500 text-sm mb-4">{user?.email}</p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {user?.grade && (
                      <div className="flex items-center gap-2 text-slate-300 bg-white/5 rounded-xl px-3 py-2 border border-white/5">
                        <GraduationCap className="w-4 h-4 text-primary shrink-0" />
                        <span className="text-sm truncate">{user.grade}</span>
                      </div>
                    )}
                    {user?.governorate && (
                      <div className="flex items-center gap-2 text-slate-300 bg-white/5 rounded-xl px-3 py-2 border border-white/5">
                        <MapPin className="w-4 h-4 text-primary shrink-0" />
                        <span className="text-sm">{user.governorate}</span>
                      </div>
                    )}
                    {user?.phone && (
                      <div className="flex items-center gap-2 text-slate-300 bg-white/5 rounded-xl px-3 py-2 border border-white/5">
                        <Phone className="w-4 h-4 text-primary shrink-0" />
                        <span className="text-sm" dir="ltr">{user.phone}</span>
                      </div>
                    )}
                    {genderLabel && (
                      <div className="flex items-center gap-2 text-slate-300 bg-white/5 rounded-xl px-3 py-2 border border-white/5">
                        <User className="w-4 h-4 text-primary shrink-0" />
                        <span className="text-sm">{genderLabel}</span>
                      </div>
                    )}
                    {user?.birthDate && (
                      <div className="flex items-center gap-2 text-slate-300 bg-white/5 rounded-xl px-3 py-2 border border-white/5">
                        <Calendar className="w-4 h-4 text-primary shrink-0" />
                        <span className="text-sm">{user.birthDate}</span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => fileRef.current?.click()}
                    className="mt-4 flex items-center gap-2 text-xs text-slate-500 hover:text-primary transition-colors mx-auto sm:mx-0"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {avatarSrc ? "تغيير الصورة الشخصية" : "رفع صورة شخصية (اختياري)"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ─── Stats ────────────────────────────────────────────── */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
          </div>
        )}

        {!loading && data && (
          <>
            <div className="grid grid-cols-3 gap-4">
              {[
                { icon: Trophy, color: "text-amber-400", bg: "bg-amber-400/10 border-amber-400/20", label: "متوسط الدرجات", value: `${data.stats.averageScore}%` },
                { icon: BookOpen, color: "text-primary", bg: "bg-primary/10 border-primary/20", label: "المواد المشترك فيها", value: data.stats.enrolledCourses },
                { icon: Brain, color: "text-purple-400", bg: "bg-purple-400/10 border-purple-400/20", label: "اختبارات مكتملة", value: data.stats.totalAttempts },
              ].map(({ icon: Icon, color, bg, label, value }) => (
                <div key={label} className={cn("glass-panel rounded-2xl p-5 text-center border", bg)}>
                  <Icon className={cn("w-7 h-7 mx-auto mb-3", color)} />
                  <div className={cn("text-3xl font-black mb-1", color)}>{value}</div>
                  <div className="text-slate-400 text-xs font-medium">{label}</div>
                </div>
              ))}
            </div>

            {data.stats.totalAttempts > 0 && (
              <div className="glass-panel rounded-2xl p-6 border border-white/5">
                <div className="flex items-center gap-3 mb-4">
                  <TrendingUp className="w-5 h-5 text-primary" />
                  <h3 className="text-white font-bold">مستوى التقدم</h3>
                  <span className={cn("mr-auto text-sm font-bold px-3 py-1 rounded-full border",
                    data.stats.averageScore >= 80 ? "bg-green-500/10 text-green-400 border-green-500/20" :
                      data.stats.averageScore >= 60 ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                        "bg-red-500/10 text-red-400 border-red-500/20")}>
                    {data.stats.averageScore >= 80 ? "🌟 ممتاز" : data.stats.averageScore >= 60 ? "✅ جيد" : "📖 يحتاج مراجعة"}
                  </span>
                </div>
                <ScoreBar score={data.stats.averageScore} />
                <p className="text-slate-500 text-xs mt-2">
                  {data.stats.averageScore >= 80 ? "أداؤك رائع! استمر على هذا المستوى"
                    : data.stats.averageScore >= 60 ? "أداء جيد، مع مراجعة إضافية ستصل للامتياز"
                      : "راجع الدروس وحاول مرة أخرى، أنت قادر!"}
                </p>
              </div>
            )}

            {data.recentAttempts.length > 0 ? (
              <div className="glass-panel rounded-3xl p-6 border border-white/5">
                <div className="flex items-center gap-3 mb-5">
                  <BarChart2 className="w-5 h-5 text-primary" />
                  <h3 className="text-white font-bold text-lg">سجل الاختبارات</h3>
                </div>
                <div className="space-y-3">
                  {data.recentAttempts.map(a => (
                    <div key={a.id} className="flex items-center gap-4 p-4 bg-black/20 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                      <div className={cn(
                        "w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-sm font-black border",
                        a.score >= 80 ? "bg-green-500/10 text-green-400 border-green-500/20"
                          : a.score >= 60 ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                            : "bg-red-500/10 text-red-400 border-red-500/20"
                      )}>
                        {a.score}%
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-bold text-sm truncate">{a.quizTitle || a.lessonTitle}</p>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-slate-500 text-xs flex items-center gap-1">
                            {a.correctAnswers}/{a.totalQuestions}
                            {a.correctAnswers === a.totalQuestions ? <CheckCircle className="w-3 h-3 text-green-400" /> : <XCircle className="w-3 h-3 text-red-400" />}
                          </span>
                          <span className="text-slate-500 text-xs flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {a.averageTimePerQuestion}ث
                          </span>
                          <span className="text-slate-500 text-xs flex items-center gap-1">
                            <Zap className="w-3 h-3" /> {a.comprehensionRate}% فهم
                          </span>
                        </div>
                      </div>
                      <div className="w-20 hidden sm:block"><ScoreBar score={a.score} /></div>
                      <span className="text-slate-600 text-xs shrink-0 hidden sm:block">{formatDate(a.completedAt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="glass-panel rounded-2xl p-10 text-center border border-white/5">
                <div className="text-5xl mb-4">🎯</div>
                <p className="text-slate-400">لم تكمل أي اختبار بعد</p>
                <p className="text-slate-600 text-sm mt-1">ابدأ بدرس لتبدأ تتبع تقدمك</p>
              </div>
            )}
          </>
        )}
      </div>
    </StudentLayout>
  );
}
