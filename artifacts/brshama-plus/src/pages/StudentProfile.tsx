import { useEffect, useState } from "react";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { useAuth } from "@/hooks/use-auth";
import {
  User, Phone, MapPin, Calendar, GraduationCap, Brain,
  Clock, Trophy, BookOpen, BarChart2, CheckCircle, XCircle,
  Loader2, Zap, TrendingUp
} from "lucide-react";
import { cn } from "@/lib/utils";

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

export default function StudentProfile() {
  const { user } = useAuth();
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    fetch("/api/student/progress", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" });

  const birthYear = user?.birthDate ? new Date(user.birthDate).getFullYear() : null;
  const age = birthYear ? new Date().getFullYear() - birthYear : null;

  const genderLabel = user?.gender === "male" ? "ذكر" : user?.gender === "female" ? "أنثى" : "";
  const genderEmoji = user?.gender === "male" ? "👦" : user?.gender === "female" ? "👧" : "👤";

  return (
    <StudentLayout>
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Profile Card */}
        <div className="glass-panel rounded-3xl p-8 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-l from-primary/10 to-transparent pointer-events-none" />
          <div className="relative flex flex-col sm:flex-row items-center sm:items-start gap-6">
            {/* Avatar */}
            <div className="w-24 h-24 rounded-2xl bg-primary/20 border-2 border-primary/40 flex items-center justify-center text-4xl shrink-0">
              {genderEmoji}
            </div>
            <div className="flex-1 text-center sm:text-right">
              <h1 className="text-3xl font-extrabold text-white mb-2">{user?.fullName || "الطالب"}</h1>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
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
                {age && (
                  <div className="flex items-center gap-2 text-slate-300 bg-white/5 rounded-xl px-3 py-2 border border-white/5">
                    <Calendar className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-sm">{age} سنة</span>
                  </div>
                )}
                {user?.email && (
                  <div className="col-span-2 sm:col-span-1 flex items-center gap-2 text-slate-300 bg-white/5 rounded-xl px-3 py-2 border border-white/5">
                    <span className="text-xs text-slate-500 truncate">{user.email}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
          </div>
        )}

        {!loading && data && (
          <>
            {/* Stats Grid */}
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

            {/* Progress Level */}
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
                  {data.stats.averageScore >= 80
                    ? "أداؤك رائع! استمر على هذا المستوى"
                    : data.stats.averageScore >= 60
                      ? "أداء جيد، مع مراجعة إضافية ستصل للامتياز"
                      : "راجع الدروس وحاول مرة أخرى، أنت قادر!"}
                </p>
              </div>
            )}

            {/* Recent Attempts */}
            {data.recentAttempts.length > 0 && (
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
                        a.score >= 80 ? "bg-green-500/10 text-green-400 border-green-500/20" :
                          a.score >= 60 ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                            "bg-red-500/10 text-red-400 border-red-500/20"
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
                      <ScoreBar score={a.score} />
                      <span className="text-slate-600 text-xs shrink-0 hidden sm:block">{formatDate(a.completedAt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {data.recentAttempts.length === 0 && (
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
