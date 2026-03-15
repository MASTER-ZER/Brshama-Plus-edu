import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { cn } from "@/lib/utils";
import {
  Trophy, Clock, ChevronLeft, CheckCircle,
  Lightbulb, AlertCircle, Target
} from "lucide-react";

type CQuestion = {
  id: number; text: string; options: string[];
  difficulty?: string; hint?: string; orderIndex: number;
};

type Competition = {
  id: number; title: string; description?: string;
  timeLimitMinutes: number; prize?: string;
  questions: CQuestion[];
};

type SubmissionResult = {
  score: string; correctAnswers: number; totalQuestions: number;
  timeTakenSeconds: number; rank: number; totalParticipants: number;
};

type LeaderEntry = {
  rank: number; fullName: string; score: string;
  correctAnswers: number; timeTakenSeconds: number;
  profilePhoto?: string; grade?: string;
};

function formatTime(s: number) {
  return `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
}

export default function CompetitionPage() {
  const [, params] = useRoute("/competitions/:id");
  const [, navigate] = useLocation();
  const competitionId = parseInt(params?.id || "0");
  const { user } = useAuth();
  const headers = useAuthHeaders();

  const [comp, setComp] = useState<Competition | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);

  // Quiz state
  const [started, setStarted] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);
  const [hintUsed, setHintUsed] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderEntry[]>([]);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const token = typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  useEffect(() => {
    fetch(`/api/competitions/${competitionId}/take`, { headers: authHeaders })
      .then(async r => {
        if (r.status === 409) { setAlreadySubmitted(true); setLoading(false); return; }
        if (!r.ok) { const d = await r.json(); setError(d.error || "خطأ"); setLoading(false); return; }
        const data = await r.json();
        setComp(data);
        setAnswers(new Array(data.questions.length).fill(null));
        setTimeLeft(data.timeLimitMinutes * 60);
        setTotalTime(data.timeLimitMinutes * 60);
        setLoading(false);
      })
      .catch(() => { setError("تعذر تحميل المسابقة"); setLoading(false); });
  }, [competitionId]);

  // Timer
  useEffect(() => {
    if (!started || result) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { clearInterval(timerRef.current!); handleSubmit(true); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, [started, result]);

  const handleSelect = (optIdx: number) => {
    if (locked) return;
    setSelectedAnswer(optIdx);
    setLocked(true);
    const newAnswers = [...answers];
    newAnswers[currentQ] = optIdx;
    setAnswers(newAnswers);
  };

  const nextQuestion = () => {
    if (currentQ < (comp?.questions.length || 0) - 1) {
      setCurrentQ(q => q + 1);
      setSelectedAnswer(null);
      setLocked(false);
      setHintUsed(false);
      setShowHint(false);
    } else {
      handleSubmit(false);
    }
  };

  const handleSubmit = async (timeout: boolean) => {
    if (submitting) return;
    setSubmitting(true);
    const timeTaken = totalTime - timeLeft;
    try {
      const res = await fetch(`/api/competitions/${competitionId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({ answers, timeTakenSeconds: timeTaken }),
      });
      const data = await res.json();
      if (res.ok) {
        setResult(data);
        loadLeaderboard();
      } else {
        setError(data.error || "خطأ في الإرسال");
      }
    } catch {
      setError("خطأ في الاتصال");
    }
    setSubmitting(false);
  };

  const loadLeaderboard = async () => {
    try {
      const res = await fetch(`/api/competitions/${competitionId}/leaderboard`, { headers: authHeaders });
      const data = await res.json();
      setLeaderboard(data.leaderboard || []);
    } catch { /* noop */ }
  };

  // ── Loading ──
  if (loading) {
    return (
      <StudentLayout>
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 rounded-full border-4 border-amber-500/20 animate-ping" />
            <div className="absolute inset-2 rounded-full border-4 border-t-amber-500 border-r-transparent border-b-transparent border-l-transparent animate-spin" />
          </div>
          <p className="text-white/50 text-sm">جاري تحميل المسابقة...</p>
        </div>
      </StudentLayout>
    );
  }

  // ── Already submitted ──
  if (alreadySubmitted) {
    return (
      <StudentLayout>
        <div className="max-w-lg mx-auto text-center py-16">
          <div className="text-6xl mb-4">✅</div>
          <h2 className="text-2xl font-black text-white mb-2">لقد شاركت بالفعل!</h2>
          <p className="text-white/50 mb-6">يمكنك مشاهدة الليدربورد للمسابقة</p>
          <button onClick={() => navigate("/home")} className="bg-primary text-white px-6 py-3 rounded-2xl font-black">
            العودة للرئيسية
          </button>
        </div>
      </StudentLayout>
    );
  }

  // ── Error ──
  if (error || !comp) {
    return (
      <StudentLayout>
        <div className="max-w-lg mx-auto text-center py-16">
          <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-black text-white mb-2">{error || "المسابقة غير متاحة"}</h2>
          <button onClick={() => navigate("/home")} className="bg-white/10 text-white px-6 py-3 rounded-2xl font-bold mt-4">
            العودة
          </button>
        </div>
      </StudentLayout>
    );
  }

  // ── Result screen ──
  if (result) {
    const score = Math.round(parseFloat(result.score));
    const isPassing = score >= 60;
    const medals = ["🥇", "🥈", "🥉"];
    const rankMedal = result.rank <= 3 ? medals[result.rank - 1] : `#${result.rank}`;

    return (
      <StudentLayout>
        <div className="max-w-xl mx-auto space-y-5">
          {/* Result card */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", bounce: 0.4 }}
            className="relative rounded-3xl overflow-hidden border border-white/10 text-center p-8"
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${score >= 80 ? "from-amber-500/20 to-orange-600/10" : score >= 60 ? "from-green-500/20 to-emerald-600/10" : "from-blue-500/15 to-primary/10"}`} />
            <div className="relative">
              <div className="text-6xl mb-3">{score >= 80 ? "🏆" : score >= 60 ? "🎉" : "💪"}</div>
              <h2 className="text-2xl font-black text-white mb-1">{comp.title}</h2>
              <p className="text-white/50 text-sm mb-6">نتيجتك في المسابقة</p>

              {/* Score ring */}
              <div className="relative w-28 h-28 mx-auto mb-6">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
                  <motion.circle
                    cx="60" cy="60" r="50" fill="none"
                    stroke={score >= 80 ? "#f59e0b" : score >= 60 ? "#22c55e" : "#3b82f6"}
                    strokeWidth="10" strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 50}`}
                    initial={{ strokeDashoffset: 2 * Math.PI * 50 }}
                    animate={{ strokeDashoffset: (1 - score / 100) * 2 * Math.PI * 50 }}
                    transition={{ duration: 1.2, ease: "easeOut" }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={`text-3xl font-black ${score >= 80 ? "text-amber-400" : score >= 60 ? "text-green-400" : "text-blue-400"}`}>{score}%</span>
                </div>
              </div>

              {/* Rank */}
              <div className="inline-flex items-center gap-2 bg-white/10 px-5 py-2 rounded-full border border-white/20 mb-6">
                <span className="text-2xl">{rankMedal}</span>
                <div className="text-right">
                  <div className="text-white font-black text-sm">ترتيبك</div>
                  <div className="text-white/50 text-xs">من {result.totalParticipants} مشارك</div>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-3 mb-6">
                {[
                  { icon: "✅", value: `${result.correctAnswers}/${result.totalQuestions}`, label: "صحيح" },
                  { icon: "⏱️", value: formatTime(result.timeTakenSeconds), label: "الوقت" },
                  { icon: "🏅", value: rankMedal, label: "الترتيب" },
                ].map((s, i) => (
                  <div key={i} className="bg-white/5 rounded-2xl p-3">
                    <div className="text-xl mb-1">{s.icon}</div>
                    <div className="text-white font-black text-sm">{s.value}</div>
                    <div className="text-white/40 text-xs">{s.label}</div>
                  </div>
                ))}
              </div>

              {comp.prize && (
                <div className="bg-amber-500/15 border border-amber-500/30 rounded-2xl p-3 mb-4">
                  <p className="text-amber-300 text-sm font-bold">🎁 الجائزة: {comp.prize}</p>
                </div>
              )}
            </div>
          </motion.div>

          {/* Leaderboard toggle */}
          <button
            onClick={() => { setShowLeaderboard(!showLeaderboard); if (!showLeaderboard) loadLeaderboard(); }}
            className="w-full flex items-center justify-center gap-2 py-3.5 bg-amber-500/15 border border-amber-500/30 text-amber-300 rounded-2xl font-black text-sm hover:bg-amber-500/25 transition-all"
          >
            <Trophy className="w-5 h-5" />
            {showLeaderboard ? "إخفاء الليدربورد" : "عرض الليدربورد"}
          </button>

          {showLeaderboard && leaderboard.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
              {leaderboard.slice(0, 20).map((entry, i) => {
                const isMe = entry.fullName === user?.fullName;
                return (
                  <div key={i} className={cn(
                    "flex items-center gap-3 p-3 rounded-2xl border transition-all",
                    isMe ? "bg-primary/15 border-primary/30" :
                      i === 0 ? "bg-amber-500/10 border-amber-500/20" :
                        i === 1 ? "bg-slate-400/10 border-slate-400/15" :
                          i === 2 ? "bg-orange-600/10 border-orange-500/15" :
                            "bg-white/3 border-white/5"
                  )}>
                    <span className="text-lg w-8 text-center">{["🥇", "🥈", "🥉"][i] || `${i + 1}`}</span>
                    <div className="w-8 h-8 rounded-xl bg-primary/20 flex items-center justify-center text-xs font-black text-white shrink-0">
                      {entry.profilePhoto
                        ? <img src={entry.profilePhoto} alt="" className="w-full h-full object-cover rounded-xl" />
                        : entry.fullName?.[0] || "؟"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={cn("text-sm font-black truncate", isMe ? "text-primary" : "text-white")}>
                        {entry.fullName || "—"} {isMe && "(أنت)"}
                      </div>
                      <div className="text-white/40 text-[10px]">{entry.grade}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-green-400 font-black text-sm">{Math.round(parseFloat(entry.score))}%</div>
                      <div className="text-white/40 text-[10px]">{formatTime(entry.timeTakenSeconds)}</div>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}

          <button onClick={() => navigate("/home")} className="w-full bg-white/10 text-white py-3.5 rounded-2xl font-bold hover:bg-white/15 transition-colors">
            العودة للرئيسية
          </button>
        </div>
      </StudentLayout>
    );
  }

  // ── Pre-start screen ──
  if (!started) {
    return (
      <StudentLayout>
        <div className="max-w-lg mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative rounded-3xl overflow-hidden border border-amber-500/30 text-center p-8">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/15 to-orange-600/10" />
            <div className="relative">
              <div className="text-6xl mb-4">⚡</div>
              <h1 className="text-2xl font-black text-white mb-2">{comp.title}</h1>
              {comp.description && <p className="text-white/60 text-sm mb-4">{comp.description}</p>}

              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                  <Clock className="w-6 h-6 text-blue-400 mx-auto mb-1" />
                  <div className="text-white font-black">{comp.timeLimitMinutes} دقيقة</div>
                  <div className="text-white/40 text-xs">الوقت المسموح</div>
                </div>
                <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                  <Target className="w-6 h-6 text-green-400 mx-auto mb-1" />
                  <div className="text-white font-black">{comp.questions.length} سؤال</div>
                  <div className="text-white/40 text-xs">عدد الأسئلة</div>
                </div>
              </div>

              {comp.prize && (
                <div className="bg-amber-500/15 border border-amber-500/30 rounded-2xl p-3 mb-6">
                  <p className="text-amber-300 text-sm font-bold">🎁 الجائزة: {comp.prize}</p>
                </div>
              )}

              <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-3 mb-6 text-right">
                <p className="text-red-300/80 text-xs font-bold">⚠️ تنبيه: يمكنك المشاركة مرة واحدة فقط. بعد الضغط على ابدأ، سيبدأ العد التنازلي ولا يمكن التوقف.</p>
              </div>

              <button
                onClick={() => setStarted(true)}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-600 text-white py-4 rounded-2xl font-black text-lg shadow-lg shadow-amber-500/30 hover:scale-[1.02] transition-all active:scale-[0.98]"
              >
                ⚡ ابدأ المسابقة
              </button>
            </div>
          </motion.div>
        </div>
      </StudentLayout>
    );
  }

  // ── Quiz screen ──
  const q = comp.questions[currentQ];
  const progress = ((currentQ) / comp.questions.length) * 100;
  const timePercent = (timeLeft / totalTime) * 100;

  return (
    <StudentLayout>
      <div className="max-w-2xl mx-auto space-y-4">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 bg-black/30 border border-white/10 rounded-2xl px-4 py-2">
            <Clock className={cn("w-4 h-4", timeLeft < 60 ? "text-red-400 animate-pulse" : "text-white/60")} />
            <span className={cn("font-black text-sm tabular-nums", timeLeft < 60 ? "text-red-400" : "text-white")}>{formatTime(timeLeft)}</span>
          </div>
          <div className="text-white/60 text-sm font-bold">{currentQ + 1} / {comp.questions.length}</div>
          <div className="flex items-center gap-2 bg-black/30 border border-white/10 rounded-2xl px-4 py-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span className="text-white/60 text-xs font-bold">{comp.title}</span>
          </div>
        </div>

        {/* Timer bar */}
        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
          <motion.div
            className={cn("h-full rounded-full transition-all", timePercent > 50 ? "bg-green-500" : timePercent > 20 ? "bg-amber-500" : "bg-red-500")}
            style={{ width: `${timePercent}%` }}
          />
        </div>

        {/* Progress bar */}
        <div className="h-1 rounded-full bg-white/5 overflow-hidden">
          <div className="h-full bg-amber-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
        </div>

        {/* Question card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQ}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            className="glass-panel rounded-3xl p-6 border border-white/10"
          >
            <div className="flex items-start justify-between mb-4">
              <span className={cn(
                "text-xs font-black px-3 py-1 rounded-full",
                q.difficulty === "easy" ? "bg-green-500/20 text-green-400" :
                  q.difficulty === "hard" ? "bg-red-500/20 text-red-400" :
                    "bg-amber-500/20 text-amber-400"
              )}>
                {q.difficulty === "easy" ? "سهل" : q.difficulty === "hard" ? "صعب" : "متوسط"}
              </span>
              {q.hint && !locked && (
                <button
                  onClick={() => { setHintUsed(true); setShowHint(true); }}
                  className={cn("flex items-center gap-1 text-xs font-bold rounded-full px-3 py-1 transition-all", showHint ? "bg-amber-500/20 text-amber-300" : "bg-white/10 text-white/50 hover:bg-amber-500/10 hover:text-amber-400")}
                >
                  <Lightbulb className="w-3.5 h-3.5" /> تلميح
                </button>
              )}
            </div>

            <p className="text-white font-bold text-lg leading-relaxed mb-6">{q.text}</p>

            {showHint && q.hint && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3 mb-4">
                <p className="text-amber-300 text-sm">💡 {q.hint}</p>
              </motion.div>
            )}

            <div className="space-y-3">
              {q.options.map((opt, oi) => {
                const isSelected = selectedAnswer === oi;
                return (
                  <motion.button
                    key={oi}
                    onClick={() => handleSelect(oi)}
                    disabled={locked}
                    whileTap={!locked ? { scale: 0.98 } : {}}
                    className={cn(
                      "w-full text-right p-4 rounded-2xl border-2 font-bold text-sm transition-all",
                      !locked && !isSelected && "border-white/10 bg-white/5 hover:border-primary/50 hover:bg-primary/5",
                      isSelected ? "border-primary bg-primary/20 text-white" : "text-white/70",
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <span className={cn(
                        "w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-black shrink-0 transition-all",
                        isSelected ? "border-primary bg-primary text-white" : "border-white/20 text-white/50"
                      )}>
                        {isSelected ? <CheckCircle className="w-4 h-4" /> : String.fromCharCode(65 + oi)}
                      </span>
                      {opt}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Next button */}
        {locked && (
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={nextQuestion}
            disabled={submitting}
            className={cn(
              "w-full py-4 rounded-2xl font-black text-base transition-all flex items-center justify-center gap-2",
              currentQ < comp.questions.length - 1
                ? "bg-gradient-to-r from-primary to-blue-500 text-white shadow-lg shadow-primary/30 hover:scale-[1.02]"
                : "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/30 hover:scale-[1.02]"
            )}
          >
            {submitting ? (
              <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> جاري الإرسال...</>
            ) : currentQ < comp.questions.length - 1 ? (
              <><ChevronLeft className="w-5 h-5" /> السؤال التالي</>
            ) : (
              <>⚡ إنهاء المسابقة</>
            )}
          </motion.button>
        )}
      </div>
    </StudentLayout>
  );
}
