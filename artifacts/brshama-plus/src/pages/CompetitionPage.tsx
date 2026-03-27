import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { cn } from "@/lib/utils";
import { Trophy, Clock, ChevronLeft, CheckCircle, AlertCircle, Target, Zap } from "lucide-react";

/* ── Types ──────────────────────────────────────────────────────── */
type CQuestion = { id: number; text: string; options: string[]; difficulty?: string; hint?: string; orderIndex: number };
type Competition = { id: number; title: string; description?: string; timeLimitMinutes: number; prize?: string; questions: CQuestion[] };
type SubmissionResult = { score: string; correctAnswers: number; totalQuestions: number; timeTakenSeconds: number; rank: number; totalParticipants: number };
type LeaderEntry = { rank: number; fullName: string; score: string; correctAnswers: number; timeTakenSeconds: number; profilePhoto?: string; grade?: string };

function formatTime(s: number) {
  return `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
}

/* ── Energy Orbs (hint lives) ──────────────────────────────────── */
function EnergyOrbs({ total, used }: { total: number; used: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => {
        const spent = i < used;
        return (
          <div key={i} className="relative">
            <div
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-base transition-all duration-500 border",
                spent
                  ? "opacity-25 grayscale border-white/10 bg-white/5"
                  : "border-amber-400/60 bg-amber-500/20"
              )}
              style={!spent ? { boxShadow: "0 0 10px rgba(251,191,36,0.5), 0 0 20px rgba(251,191,36,0.25)", animation: "neon-pulse 2s ease-in-out infinite" } : {}}
            >
              {spent ? "💀" : "⚡"}
            </div>
          </div>
        );
      })}
      <span className="text-xs text-white/40 font-bold mr-1">{total - used} تلميح</span>
    </div>
  );
}

/* ── Confetti Burst ───────────────────────────────────────────── */
function ConfettiBurst({ active }: { active: boolean }) {
  if (!active) return null;
  const particles = Array.from({ length: 18 }).map((_, i) => ({
    cx: `${(Math.random() - 0.5) * 200}px`,
    cy: `${-(Math.random() * 160 + 40)}px`,
    cr: `${(Math.random() - 0.5) * 720}deg`,
    color: ["#ffd700", "#ff6b6b", "#4ecdc4", "#a855f7", "#00d4ff", "#22c55e"][i % 6],
  }));
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-30">
      {particles.map((p, i) => (
        <div
          key={i}
          className="absolute w-2 h-2 rounded-sm top-1/2 left-1/2"
          style={{
            backgroundColor: p.color,
            "--cx": p.cx,
            "--cy": p.cy,
            "--cr": p.cr,
            animation: `confetti-burst 0.8s ease-out ${i * 30}ms forwards`,
          } as any}
        />
      ))}
    </div>
  );
}

/* ── Coach Bubble ─────────────────────────────────────────────── */
function CoachBubble({ text, isCorrect }: { text: string; isCorrect: boolean }) {
  return (
    <div className="coach-bubble relative rounded-2xl p-4 border"
      style={{
        background: isCorrect ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)",
        borderColor: isCorrect ? "rgba(34,197,94,0.35)" : "rgba(239,68,68,0.35)",
        boxShadow: isCorrect ? "0 0 20px rgba(34,197,94,0.15)" : "0 0 20px rgba(239,68,68,0.15)",
      }}
    >
      {/* Character avatar */}
      <div className="flex items-start gap-3">
        <div className="text-3xl shrink-0">{isCorrect ? "🎓" : "🤔"}</div>
        <div>
          <div className={cn("text-xs font-black mb-1", isCorrect ? "text-green-400" : "text-orange-400")}>
            {isCorrect ? "ممتاز! إجابة صحيحة 🎉" : "اتعلم من غلطتك 💪"}
          </div>
          <p className="text-white/80 text-sm leading-relaxed">{text}</p>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════
   MAIN COMPONENT
════════════════════════════════════════════════════════ */
export default function CompetitionPage() {
  const [, params] = useRoute("/competitions/:id");
  const [, navigate] = useLocation();
  const competitionId = parseInt(params?.id || "0");
  const { user } = useAuth();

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
  const [hintsUsed, setHintsUsed] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderEntry[]>([]);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  // Animation state
  const [answerResult, setAnswerResult] = useState<"correct" | "wrong" | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [shakingOption, setShakingOption] = useState<number | null>(null);
  const [glitchOption, setGlitchOption] = useState<number | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const handleSubmitRef = useRef<(timeout: boolean) => void>(() => {});
  const token = typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  useEffect(() => {
    fetch(`/api/competitions/${competitionId}/take`, { headers: authHeaders as any })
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

  useEffect(() => {
    if (!started || result) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { clearInterval(timerRef.current!); handleSubmitRef.current(true); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, [started, result]);

  const MAX_HINTS = 3;

  const handleSelect = (optIdx: number) => {
    if (locked || !comp) return;
    setSelectedAnswer(optIdx);
    setLocked(true);
    const newAnswers = [...answers];
    newAnswers[currentQ] = optIdx;
    setAnswers(newAnswers);

    // No correct answer check in competition (hidden from student)
    // Just show neutral locked state — no right/wrong revealed until results
    setAnswerResult(null);
  };

  const useHint = () => {
    if (hintsUsed >= MAX_HINTS || locked || showHint) return;
    setHintsUsed(h => h + 1);
    setShowHint(true);
  };

  const nextQuestion = () => {
    if (!comp) return;
    if (currentQ < comp.questions.length - 1) {
      setCurrentQ(q => q + 1);
      setSelectedAnswer(null);
      setLocked(false);
      setShowHint(false);
      setAnswerResult(null);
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
        headers: { "Content-Type": "application/json", ...authHeaders } as any,
        body: JSON.stringify({ answers, timeTakenSeconds: timeTaken }),
      });
      const data = await res.json();
      if (res.ok) { setResult(data); loadLeaderboard(); }
      else setError(data.error || "خطأ في الإرسال");
    } catch { setError("خطأ في الاتصال"); }
    setSubmitting(false);
  };
  handleSubmitRef.current = handleSubmit;

  const loadLeaderboard = async () => {
    try {
      const res = await fetch(`/api/competitions/${competitionId}/leaderboard`, { headers: authHeaders as any });
      const data = await res.json();
      setLeaderboard(data.leaderboard || []);
    } catch { /* noop */ }
  };

  /* ── Loading ── */
  if (loading) return (
    <StudentLayout>
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-4 border-amber-500/20 animate-ping" />
          <div className="absolute inset-2 rounded-full border-4 border-transparent border-t-amber-500 animate-spin" />
        </div>
        <p className="text-white/50 text-sm">جاري تحميل المسابقة...</p>
      </div>
    </StudentLayout>
  );

  /* ── Already submitted ── */
  if (alreadySubmitted) return (
    <StudentLayout>
      <div className="max-w-lg mx-auto text-center py-16">
        <div className="text-6xl mb-4">✅</div>
        <h2 className="text-2xl font-black text-white mb-2">لقد شاركت بالفعل!</h2>
        <p className="text-white/40 mb-6">يمكنك مشاهدة الليدربورد</p>
        <button onClick={() => navigate("/home")} className="btn-primary">العودة للرئيسية</button>
      </div>
    </StudentLayout>
  );

  /* ── Error ── */
  if (error || !comp) return (
    <StudentLayout>
      <div className="max-w-lg mx-auto text-center py-16">
        <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
        <h2 className="text-xl font-black text-white mb-2">{error || "المسابقة غير متاحة"}</h2>
        <button onClick={() => navigate("/home")} className="bg-white/10 text-white px-6 py-3 rounded-2xl font-bold mt-4 hover:bg-white/15 transition-colors">العودة</button>
      </div>
    </StudentLayout>
  );

  /* ── Result screen ── */
  if (result) {
    const score = Math.round(parseFloat(result.score));
    const medals = ["🥇", "🥈", "🥉"];
    const rankMedal = result.rank <= 3 ? medals[result.rank - 1] : `#${result.rank}`;
    const bgGrad = score >= 80 ? "from-amber-500/20 to-orange-600/10" : score >= 60 ? "from-green-500/20 to-emerald-600/10" : "from-blue-500/15 to-primary/10";
    const ringColor = score >= 80 ? "#f59e0b" : score >= 60 ? "#22c55e" : "#3b82f6";
    const scoreColor = score >= 80 ? "text-amber-400" : score >= 60 ? "text-green-400" : "text-blue-400";

    return (
      <StudentLayout>
        <div className="max-w-xl mx-auto space-y-5">
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", bounce: 0.4 }}
            className={`relative rounded-[28px] overflow-hidden text-center p-8 border`}
            style={{ background: `linear-gradient(135deg, rgba(0,0,0,0.3), rgba(0,0,0,0.1))`, borderColor: ringColor + "40", boxShadow: `0 0 40px ${ringColor}25` }}
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${bgGrad}`} />
            <div className="relative">
              <div className="text-6xl mb-3">{score >= 80 ? "🏆" : score >= 60 ? "🎉" : "💪"}</div>
              <h2 className="text-2xl font-black text-white mb-1">{comp.title}</h2>
              <p className="text-white/40 text-sm mb-6">نتيجتك في المسابقة</p>

              {/* Score ring */}
              <div className="relative w-32 h-32 mx-auto mb-6">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="10" />
                  <motion.circle cx="60" cy="60" r="50" fill="none" stroke={ringColor} strokeWidth="10" strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 50}`}
                    initial={{ strokeDashoffset: 2 * Math.PI * 50 }}
                    animate={{ strokeDashoffset: (1 - score / 100) * 2 * Math.PI * 50 }}
                    transition={{ duration: 1.4, ease: "easeOut", delay: 0.3 }}
                    style={{ filter: `drop-shadow(0 0 8px ${ringColor})` }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={cn("text-4xl font-black", scoreColor)}>{score}%</span>
                  <span className="text-white/30 text-xs">{result.correctAnswers}/{result.totalQuestions}</span>
                </div>
              </div>

              {/* Rank badge */}
              <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border mb-6"
                style={{ background: "rgba(255,255,255,0.07)", borderColor: "rgba(255,255,255,0.15)" }}>
                <span className="text-2xl">{rankMedal}</span>
                <div className="text-right">
                  <div className="text-white font-black text-sm">ترتيبك</div>
                  <div className="text-white/40 text-xs">من {result.totalParticipants} مشارك</div>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-3 mb-6">
                {[
                  { icon: "✅", value: `${result.correctAnswers}/${result.totalQuestions}`, label: "صحيح" },
                  { icon: "⏱️", value: formatTime(result.timeTakenSeconds), label: "الوقت" },
                  { icon: "🏅", value: rankMedal, label: "الترتيب" },
                ].map((s, i) => (
                  <div key={i} className="rounded-2xl p-3" style={{ background: "rgba(255,255,255,0.06)" }}>
                    <div className="text-xl mb-1">{s.icon}</div>
                    <div className="text-white font-black text-sm">{s.value}</div>
                    <div className="text-white/40 text-xs">{s.label}</div>
                  </div>
                ))}
              </div>

              {comp.prize && (
                <div className="rounded-2xl p-3 mb-4 border" style={{ background: "rgba(251,191,36,0.12)", borderColor: "rgba(251,191,36,0.3)" }}>
                  <p className="text-amber-300 text-sm font-bold">🎁 الجائزة: {comp.prize}</p>
                </div>
              )}
            </div>
          </motion.div>

          {/* Leaderboard */}
          <button onClick={() => { setShowLeaderboard(!showLeaderboard); if (!showLeaderboard) loadLeaderboard(); }}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-black text-sm transition-all border"
            style={{ background: "rgba(251,191,36,0.1)", borderColor: "rgba(251,191,36,0.3)", color: "#fbbf24" }}>
            <Trophy className="w-5 h-5" />
            {showLeaderboard ? "إخفاء الليدربورد" : "عرض الليدربورد"}
          </button>

          {showLeaderboard && leaderboard.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
              {leaderboard.slice(0, 20).map((entry, i) => {
                const isMe = entry.fullName === user?.fullName;
                return (
                  <div key={i} className={cn("flex items-center gap-3 p-3 rounded-2xl border",
                    isMe ? "border-primary/40" : i === 0 ? "border-amber-500/30" : i === 1 ? "border-slate-400/20" : i === 2 ? "border-orange-500/20" : "border-white/5"
                  )}
                    style={{ background: isMe ? "rgba(124,58,237,0.12)" : i === 0 ? "rgba(245,158,11,0.08)" : "rgba(255,255,255,0.03)" }}
                  >
                    <span className="text-lg w-8 text-center font-black">{["🥇","🥈","🥉"][i] || `${i+1}`}</span>
                    <div className="w-8 h-8 rounded-xl overflow-hidden bg-primary/20 flex items-center justify-center text-xs font-black shrink-0">
                      {entry.profilePhoto ? <img src={entry.profilePhoto} alt="" className="w-full h-full object-cover" /> : entry.fullName?.[0] || "؟"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={cn("text-sm font-black truncate", isMe ? "text-primary" : "text-white")}>{entry.fullName || "—"} {isMe && "(أنت)"}</div>
                      <div className="text-white/30 text-[10px]">{entry.grade}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-green-400 font-black text-sm">{Math.round(parseFloat(entry.score))}%</div>
                      <div className="text-white/30 text-[10px]">{formatTime(entry.timeTakenSeconds)}</div>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}

          <button onClick={() => navigate("/home")} className="w-full py-3.5 rounded-2xl font-black text-white hover:bg-white/15 transition-colors" style={{ background: "rgba(255,255,255,0.07)" }}>
            العودة للرئيسية
          </button>
        </div>
      </StudentLayout>
    );
  }

  /* ── Pre-start screen ── */
  if (!started) return (
    <StudentLayout>
      <div className="max-w-lg mx-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="relative rounded-[28px] overflow-hidden text-center p-8"
          style={{ background: "rgba(245,158,11,0.07)", border: "1px solid rgba(245,158,11,0.3)", boxShadow: "0 0 40px rgba(245,158,11,0.15)" }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-orange-600/5" />
          <div className="relative">
            {/* Energy Orbs Preview */}
            <div className="flex justify-center mb-6">
              <EnergyOrbs total={MAX_HINTS} used={0} />
            </div>

            <div className="text-6xl mb-4">⚡</div>
            <h1 className="text-2xl font-black text-white mb-2">{comp.title}</h1>
            {comp.description && <p className="text-white/50 text-sm mb-4">{comp.description}</p>}

            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <Clock className="w-6 h-6 text-blue-400 mx-auto mb-1" />
                <div className="text-white font-black">{comp.timeLimitMinutes} دقيقة</div>
                <div className="text-white/40 text-xs">الوقت المسموح</div>
              </div>
              <div className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <Target className="w-6 h-6 text-green-400 mx-auto mb-1" />
                <div className="text-white font-black">{comp.questions.length} سؤال</div>
                <div className="text-white/40 text-xs">عدد الأسئلة</div>
              </div>
            </div>

            {comp.prize && (
              <div className="rounded-2xl p-3 mb-6" style={{ background: "rgba(251,191,36,0.12)", border: "1px solid rgba(251,191,36,0.3)" }}>
                <p className="text-amber-300 text-sm font-black">🎁 الجائزة: {comp.prize}</p>
              </div>
            )}

            <div className="rounded-2xl p-3 mb-6" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" }}>
              <p className="text-red-300/70 text-xs font-bold">⚠️ يمكنك المشاركة مرة واحدة فقط. بعد الضغط على ابدأ، يبدأ العد التنازلي ولا يمكن التوقف.</p>
            </div>

            <button onClick={() => setStarted(true)}
              className="w-full text-white py-4 rounded-2xl font-black text-lg transition-all hover:scale-[1.02] active:scale-[0.98]"
              style={{ background: "linear-gradient(135deg, #f59e0b, #ea580c)", boxShadow: "0 0 30px rgba(245,158,11,0.45)" }}
            >
              ⚡ ابدأ المسابقة
            </button>
          </div>
        </motion.div>
      </div>
    </StudentLayout>
  );

  /* ── Quiz screen ── */
  const q = comp.questions[currentQ];
  const progress = (currentQ / comp.questions.length) * 100;
  const timePercent = (timeLeft / totalTime) * 100;
  const timerColor = timePercent > 50 ? "#22c55e" : timePercent > 20 ? "#f59e0b" : "#ef4444";

  return (
    <StudentLayout>
      <div className="max-w-2xl mx-auto space-y-4">

        {/* ── Top HUD ── */}
        <div className="flex items-center justify-between gap-3">
          {/* Timer — Dynamic Island style */}
          <div className="flex items-center gap-2 px-4 py-2 rounded-2xl"
            style={{
              background: timeLeft < 60 ? "rgba(239,68,68,0.15)" : "rgba(0,0,0,0.35)",
              border: `1px solid ${timeLeft < 60 ? "rgba(239,68,68,0.4)" : "rgba(255,255,255,0.1)"}`,
              boxShadow: timeLeft < 60 ? "0 0 15px rgba(239,68,68,0.3)" : "none",
            }}
          >
            <Clock className="w-4 h-4" style={{ color: timerColor, animation: timeLeft < 60 ? "neon-pulse 0.8s ease-in-out infinite" : "none" }} />
            <span className="font-black text-sm tabular-nums" style={{ color: timerColor }}>{formatTime(timeLeft)}</span>
          </div>

          {/* Progress */}
          <div className="flex-1 text-center">
            <span className="text-white/50 text-xs font-bold">{currentQ + 1} / {comp.questions.length}</span>
          </div>

          {/* Competition title */}
          <div className="flex items-center gap-2 px-4 py-2 rounded-2xl max-w-[120px]" style={{ background: "rgba(0,0,0,0.35)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-white/50 text-xs font-bold truncate">{comp.title}</span>
          </div>
        </div>

        {/* ── Progress bars ── */}
        <div className="space-y-1.5">
          {/* Time bar */}
          <div className="h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.07)" }}>
            <motion.div className="h-full rounded-full transition-all duration-1000"
              style={{ width: `${timePercent}%`, background: timerColor, boxShadow: `0 0 6px ${timerColor}` }}
            />
          </div>
          {/* Question progress */}
          <div className="h-1 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.04)" }}>
            <div className="h-full rounded-full bg-amber-500 transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
        </div>

        {/* ── Energy Orbs HUD ── */}
        <div className="flex items-center justify-between px-1">
          <EnergyOrbs total={MAX_HINTS} used={hintsUsed} />
          <div className="flex items-center gap-1.5 text-xs text-white/30">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>السؤال {currentQ + 1}</span>
          </div>
        </div>

        {/* ── Question Card ── */}
        <AnimatePresence mode="wait">
          <motion.div key={currentQ} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
            transition={{ type: "spring", bounce: 0.3 }}
            className="relative rounded-[28px] overflow-hidden"
            style={{ background: "rgba(255,255,255,0.04)", backdropFilter: "blur(24px)", border: "1px solid rgba(255,255,255,0.10)", boxShadow: "0 8px 32px rgba(0,0,0,0.4)" }}
          >
            <div className="p-6">
              {/* Header row: difficulty + hint */}
              <div className="flex items-center justify-between mb-5">
                <span className={cn("text-xs font-black px-3 py-1.5 rounded-full",
                  q.difficulty === "easy" ? "bg-green-500/20 text-green-400 border border-green-500/30" :
                    q.difficulty === "hard" ? "bg-red-500/20 text-red-400 border border-red-500/30" :
                      "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                )}>
                  {q.difficulty === "easy" ? "⭐ سهل" : q.difficulty === "hard" ? "🔥 صعب" : "⚡ متوسط"}
                </span>

                {/* Hint button */}
                {q.hint && hintsUsed < MAX_HINTS && !locked && !showHint && (
                  <button onClick={useHint}
                    className="flex items-center gap-1.5 text-xs font-black px-3 py-1.5 rounded-full transition-all"
                    style={{ background: "rgba(251,191,36,0.15)", border: "1px solid rgba(251,191,36,0.4)", color: "#fbbf24" }}>
                    ⚡ تلميح
                  </button>
                )}
              </div>

              {/* Hint reveal */}
              {showHint && q.hint && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl p-3 mb-4 border"
                  style={{ background: "rgba(251,191,36,0.1)", borderColor: "rgba(251,191,36,0.3)" }}>
                  <p className="text-amber-300 text-sm">💡 {q.hint}</p>
                </motion.div>
              )}

              <p className="text-white font-bold text-lg leading-relaxed mb-6">{q.text}</p>

              {/* Answer options */}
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
                        "w-full text-right p-4 rounded-2xl font-bold text-sm transition-all duration-300 border-2",
                        !locked && !isSelected && "hover:scale-[1.01]"
                      )}
                      style={{
                        background: isSelected ? "rgba(124,58,237,0.2)" : "rgba(255,255,255,0.04)",
                        borderColor: isSelected ? "rgba(124,58,237,0.7)" : "rgba(255,255,255,0.08)",
                        color: isSelected ? "white" : "rgba(255,255,255,0.65)",
                        boxShadow: isSelected ? "0 0 20px rgba(124,58,237,0.35)" : "none",
                      }}
                    >
                      <span className="flex items-center gap-3">
                        <span className={cn(
                          "w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-black shrink-0 transition-all",
                        )}
                          style={{
                            borderColor: isSelected ? "rgba(124,58,237,0.8)" : "rgba(255,255,255,0.2)",
                            background: isSelected ? "rgba(124,58,237,0.8)" : "transparent",
                            color: isSelected ? "white" : "rgba(255,255,255,0.4)",
                          }}>
                          {isSelected ? <CheckCircle className="w-4 h-4" /> : String.fromCharCode(65 + oi)}
                        </span>
                        {opt}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* ── Next button ── */}
        {locked && (
          <motion.button
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            onClick={nextQuestion} disabled={submitting}
            className="w-full py-4 rounded-2xl font-black text-base transition-all flex items-center justify-center gap-2 text-white"
            style={currentQ < comp.questions.length - 1
              ? { background: "linear-gradient(135deg, #7c3aed, #3b82f6)", boxShadow: "0 0 25px rgba(124,58,237,0.4)" }
              : { background: "linear-gradient(135deg, #f59e0b, #ea580c)", boxShadow: "0 0 25px rgba(245,158,11,0.4)" }
            }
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
