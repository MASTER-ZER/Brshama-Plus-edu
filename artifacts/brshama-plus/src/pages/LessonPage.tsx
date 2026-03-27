import { useEffect, useRef, useState } from "react";
import { useRoute, useLocation } from "wouter";
import YouTube from "react-youtube";
import { motion, AnimatePresence } from "framer-motion";
import { useGetLesson, useSubmitQuiz } from "@workspace/api-client-react";
import { useAuth, useAuthHeaders } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { WatermarkOverlay } from "@/components/ui/watermark";
import { cn } from "@/lib/utils";
import {
  ChevronRight, ChevronLeft, CheckCircle, Clock, Video,
  Image as ImageIcon, ClipboardList, ArrowRight, Zap, Brain, BarChart2,
  AlertCircle, Trophy, RotateCcw, Lightbulb, XCircle, Target, Bookmark
} from "lucide-react";
import { authFetch } from "@/lib/authFetch";

const MAX_HINTS = 3;

// ─── Types ────────────────────────────────────────────────────────────────────

type QuizQuestion = {
  id: number;
  text: string;
  options: string[];
  correctIndex: number;
  difficulty?: string;
  hint?: string | null;
  correctExplanation?: string | null;
  incorrectExplanation?: string | null;
  hasImage?: boolean;
  imageUrl?: string | null;
  imageDescription?: string | null;
  optionsType?: "text" | "image";
};

type QuizResult = {
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  averageTimePerQuestion: number;
  comprehensionRate: number;
  hintsUsed: number;
  hardComprehension: number | null;
  perQuestion: { questionId: number; correct: boolean; timeTaken: number; text: string; selectedIndex: number; correctIndex: number; options: string[] }[];
};

// ─── Post-Exam Analytics ──────────────────────────────────────────────────────

function QuizResultsScreen({ result, quizTitle, lessonId, onRetry }: { result: QuizResult; quizTitle: string; lessonId: number; onRetry: () => void }) {
  const [, navigate] = useLocation();
  const score = Math.round(result.score);
  const isPassing = score >= 60;
  const circumference = 2 * Math.PI * 52;
  const dash = (score / 100) * circumference;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-black/20">
      <div className="w-full max-w-2xl">

        {/* Main Card */}
        <div className="glass-panel rounded-3xl p-8 mb-6 text-center">
          <div className="text-4xl mb-3">{score >= 80 ? "🏆" : score >= 60 ? "✅" : "📖"}</div>
          <h2 className="text-2xl font-extrabold text-white mb-1">{quizTitle}</h2>
          <p className="text-slate-400 text-sm mb-8">نتيجة امتحانك</p>

          {/* Circular gauge */}
          <div className="relative inline-flex items-center justify-center mb-8">
            <svg width="140" height="140" className="rotate-[-90deg]">
              <circle cx="70" cy="70" r="52" stroke="rgba(255,255,255,0.05)" strokeWidth="12" fill="none" />
              <circle
                cx="70" cy="70" r="52"
                stroke={score >= 80 ? "#22c55e" : score >= 60 ? "#f59e0b" : "#ef4444"}
                strokeWidth="12" fill="none"
                strokeDasharray={`${dash} ${circumference}`}
                strokeLinecap="round"
                style={{ transition: "stroke-dasharray 1.2s ease-out" }}
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className={cn("text-4xl font-black", score >= 80 ? "text-green-400" : score >= 60 ? "text-amber-400" : "text-red-400")}>{score}%</span>
              <span className="text-slate-400 text-xs mt-1">{result.correctAnswers}/{result.totalQuestions}</span>
            </div>
          </div>

          <div className={cn("inline-block px-5 py-2 rounded-full text-sm font-black mb-8 border", isPassing ? "bg-green-500/20 text-green-400 border-green-500/30" : "bg-red-500/20 text-red-400 border-red-500/30")}>
            {score >= 80 ? "ممتاز 🌟" : score >= 60 ? "جيد — في المسار الصحيح" : "بحاجة للمراجعة 📚"}
          </div>

          {/* Analytics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
            <div className="bg-black/30 rounded-2xl p-4 border border-white/5">
              <Clock className="w-5 h-5 text-blue-400 mx-auto mb-2" />
              <div className="text-white font-black text-xl">{Math.round(result.averageTimePerQuestion)}ث</div>
              <div className="text-slate-500 text-xs">متوسط السؤال</div>
              <div className={cn("text-xs font-bold mt-1", result.averageTimePerQuestion < 30 ? "text-green-400" : "text-amber-400")}>
                {result.averageTimePerQuestion < 20 ? "⚡ سريع جداً" : result.averageTimePerQuestion < 40 ? "جيد" : "⚠ بطيء"}
              </div>
            </div>

            <div className="bg-black/30 rounded-2xl p-4 border border-white/5">
              <Brain className="w-5 h-5 text-purple-400 mx-auto mb-2" />
              <div className="text-white font-black text-xl">{Math.round(result.comprehensionRate)}%</div>
              <div className="text-slate-500 text-xs">نسبة الفهم</div>
              <div className={cn("text-xs font-bold mt-1", result.comprehensionRate >= 70 ? "text-green-400" : "text-amber-400")}>
                {result.comprehensionRate >= 80 ? "ممتاز" : result.comprehensionRate >= 60 ? "جيد" : "راجع الدرس"}
              </div>
            </div>

            <div className="bg-black/30 rounded-2xl p-4 border border-white/5">
              <Lightbulb className="w-5 h-5 text-amber-400 mx-auto mb-2" />
              <div className="text-white font-black text-xl">{result.hintsUsed}</div>
              <div className="text-slate-500 text-xs">تلميحات استُخدمت</div>
              <div className={cn("text-xs font-bold mt-1", result.hintsUsed === 0 ? "text-green-400" : result.hintsUsed <= 1 ? "text-amber-400" : "text-red-400")}>
                {result.hintsUsed === 0 ? "بدون مساعدة 🎯" : result.hintsUsed === 1 ? "تلميح واحد" : `${result.hintsUsed} تلميحات`}
              </div>
            </div>

            <div className="bg-black/30 rounded-2xl p-4 border border-white/5">
              <Target className="w-5 h-5 text-red-400 mx-auto mb-2" />
              <div className="text-white font-black text-xl">
                {result.hardComprehension !== null ? `${result.hardComprehension}%` : "—"}
              </div>
              <div className="text-slate-500 text-xs">الأسئلة الصعبة</div>
              <div className={cn("text-xs font-bold mt-1", (result.hardComprehension ?? 0) >= 60 ? "text-green-400" : "text-amber-400")}>
                {result.hardComprehension === null ? "لا توجد" : result.hardComprehension >= 80 ? "متفوق 🔥" : result.hardComprehension >= 60 ? "جيد" : "تحتاج مراجعة"}
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={onRetry} className="flex-1 flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl transition-colors border border-white/10">
              <RotateCcw className="w-4 h-4" /> إعادة الامتحان
            </button>
            <button onClick={() => navigate(`/lessons/${lessonId}`)} className="flex-1 btn-primary py-3 flex items-center justify-center gap-2">
              <ArrowRight className="w-4 h-4" /> العودة للدرس
            </button>
          </div>
        </div>

        {/* Per-Question Review */}
        <div className="glass-panel rounded-3xl p-6">
          <h3 className="text-white font-bold mb-4 flex items-center gap-2"><BarChart2 className="w-5 h-5 text-primary" /> مراجعة الأسئلة</h3>
          <div className="space-y-3">
            {result.perQuestion.map((q, i) => (
              <div key={i} className={cn("rounded-xl p-4 border", q.correct ? "bg-green-500/5 border-green-500/20" : "bg-red-500/5 border-red-500/20")}>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <span className="text-slate-300 text-sm font-medium flex-1">{i + 1}. {q.text}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-slate-500 text-xs">{q.timeTaken}ث</span>
                    {q.correct
                      ? <CheckCircle className="w-5 h-5 text-green-400" />
                      : <AlertCircle className="w-5 h-5 text-red-400" />}
                  </div>
                </div>
                <div className="space-y-1.5 mt-3">
                  {q.options.map((opt, optIdx) => {
                    const isCorrect = optIdx === q.correctIndex;
                    const isWrong = !q.correct && optIdx === q.selectedIndex;
                    return (
                      <div
                        key={optIdx}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold"
                        style={{
                          background: isCorrect
                            ? "rgba(34,197,94,0.12)"
                            : isWrong
                              ? "rgba(239,68,68,0.10)"
                              : "rgba(255,255,255,0.03)",
                          border: `1px solid ${isCorrect ? "rgba(34,197,94,0.3)" : isWrong ? "rgba(239,68,68,0.25)" : "rgba(255,255,255,0.05)"}`,
                          color: isCorrect ? "#4ade80" : isWrong ? "#f87171" : "rgba(255,255,255,0.35)",
                        }}
                      >
                        <span className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[10px] font-black"
                          style={{
                            background: isCorrect ? "rgba(34,197,94,0.2)" : isWrong ? "rgba(239,68,68,0.2)" : "rgba(255,255,255,0.05)",
                            border: `1px solid ${isCorrect ? "rgba(34,197,94,0.4)" : isWrong ? "rgba(239,68,68,0.3)" : "rgba(255,255,255,0.1)"}`,
                          }}>
                          {isCorrect ? "✓" : isWrong ? "✗" : String.fromCharCode(0x0627 + optIdx)}
                        </span>
                        <span className="flex-1">{opt}</span>
                        {isCorrect && <span className="text-green-400 text-[10px]">الصحيح</span>}
                        {isWrong && <span className="text-red-400 text-[10px]">إجابتك</span>}
                      </div>
                    );
                  })}
                  {q.selectedIndex < 0 && !q.correct && (
                    <p className="text-xs text-amber-400 mt-1">⚠ لم تجب على هذا السؤال</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Hint Counter Badge ───────────────────────────────────────────────────────

function HintCounter({ hintsLeft }: { hintsLeft: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {[...Array(MAX_HINTS)].map((_, i) => {
        const active = i < hintsLeft;
        return (
          <div
            key={i}
            className="w-8 h-8 rounded-full flex items-center justify-center text-base transition-all duration-500 border"
            style={{
              borderColor: active ? "rgba(251,191,36,0.6)" : "rgba(255,255,255,0.08)",
              background: active ? "rgba(251,191,36,0.15)" : "rgba(255,255,255,0.03)",
              boxShadow: active ? "0 0 10px rgba(251,191,36,0.5), 0 0 20px rgba(251,191,36,0.25)" : "none",
              opacity: active ? 1 : 0.3,
              filter: active ? "none" : "grayscale(1)",
              animation: active ? "neon-pulse 2s ease-in-out infinite" : "none",
            }}
          >
            {active ? "⚡" : "💀"}
          </div>
        );
      })}
      <span className="text-xs font-black text-amber-400/70 mr-1">{hintsLeft} تلميح</span>
    </div>
  );
}

// ─── Feedback Card ────────────────────────────────────────────────────────────

function FeedbackCard({
  correct,
  explanation,
  onNext,
  isLast,
}: {
  correct: boolean;
  explanation: string | null;
  onNext: () => void;
  isLast: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
      className="rounded-2xl mt-4 overflow-hidden"
      style={{
        background: correct ? "rgba(34,197,94,0.10)" : "rgba(239,68,68,0.10)",
        border: `1px solid ${correct ? "rgba(34,197,94,0.35)" : "rgba(239,68,68,0.35)"}`,
        boxShadow: correct ? "0 0 24px rgba(34,197,94,0.18)" : "0 0 24px rgba(239,68,68,0.18)",
      }}
    >
      {/* Coach bubble header */}
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-start gap-3 mb-4">
          <div className="text-4xl shrink-0">{correct ? "🎓" : "🤔"}</div>
          <div className="flex-1">
            <p className="font-black text-base mb-1" style={{ color: correct ? "#4ade80" : "#f87171" }}>
              {correct ? "ممتاز! إجابة صحيحة 🎉" : "تعلّم من الخطأ 💪"}
            </p>
            {explanation ? (
              <p className="text-white/75 text-sm leading-relaxed">{explanation}</p>
            ) : !correct ? (
              <p className="text-white/50 text-sm">راجع الشرح في الفيديو لتفهم الإجابة الصحيحة.</p>
            ) : null}
          </div>
        </div>
      </div>
      {/* Action button */}
      <button
        onClick={onNext}
        className="w-full py-3.5 font-black text-sm transition-all flex items-center justify-center gap-2 border-t"
        style={{
          background: correct ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)",
          borderColor: correct ? "rgba(34,197,94,0.25)" : "rgba(239,68,68,0.25)",
          color: correct ? "#86efac" : "#fca5a5",
        }}
      >
        {isLast ? "إنهاء الامتحان ✓" : "السؤال التالي"}
        {!isLast && <ChevronLeft className="w-4 h-4" />}
      </button>
    </motion.div>
  );
}

// ─── Main Lesson Page ─────────────────────────────────────────────────────────

export default function LessonPage() {
  const [, params] = useRoute("/lessons/:id");
  const lessonId = parseInt(params?.id || "0");
  const { user } = useAuth();
  const headers = useAuthHeaders();

  const { data: lesson, isLoading } = useGetLesson(lessonId, { ...headers, query: { enabled: !!lessonId, queryKey: ["lesson", lessonId] } });

  const [activeTab, setActiveTab] = useState<"video" | "slides" | "quiz">("video");
  const [currentSlide, setCurrentSlide] = useState(0);
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);

  // Multiple quizzes
  const [activeQuizIndex, setActiveQuizIndex] = useState<number | null>(null);

  // Quiz state
  const [quizStarted, setQuizStarted] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [questionTimes, setQuestionTimes] = useState<Record<number, number>>({});
  const [questionStartTime, setQuestionStartTime] = useState<number>(Date.now());
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Active learning state
  const [hintsLeft, setHintsLeft] = useState(MAX_HINTS);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{ correct: boolean; explanation: string | null } | null>(null);
  const [lockedQuestions, setLockedQuestions] = useState<Set<number>>(new Set());
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [savedQIds, setSavedQIds] = useState<Set<number>>(new Set());
  const [savingQId, setSavingQId] = useState<number | null>(null);
  const [savedSlideUrls, setSavedSlideUrls] = useState<Set<string>>(new Set());
  const [savingSlide, setSavingSlide] = useState(false);
  // shuffleInfo: maps questionId → perm array where perm[displayIdx] = originalIdx
  const [shuffleInfo, setShuffleInfo] = useState<Record<number, number[]>>({});

  // examMode: lessons are never in exam mode (competitions use a separate page)
  const examMode = false;

  const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "");

  const submitQuiz = useSubmitQuiz({ ...headers });

  // Derive quizzes list and active quiz
  const quizzesList: any[] = (lesson as any)?.quizzes?.length
    ? (lesson as any).quizzes
    : lesson?.quiz ? [lesson.quiz] : [];
  const activeQuiz: any = activeQuizIndex !== null ? quizzesList[activeQuizIndex] ?? null : null;

  // Quiz timer
  useEffect(() => {
    if (!quizStarted || !activeQuiz || quizResult) return;
    setTimeLeft(activeQuiz.timeLimitMinutes * 60);
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { clearInterval(timerRef.current!); handleQuizSubmit(true); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [quizStarted]);

  const recordCurrentTime = () => {
    const elapsed = Math.round((Date.now() - questionStartTime) / 1000);
    const qId = activeQuiz!.questions[currentQuestion].id;
    setQuestionTimes(prev => ({ ...prev, [qId]: elapsed }));
    return elapsed;
  };

  const goToQuestion = (next: number) => {
    recordCurrentTime();
    setCurrentQuestion(next);
    setQuestionStartTime(Date.now());
    setShowHint(false);
    if (!activeQuiz) { setFeedback(null); return; }
    const nextQ = activeQuiz.questions[next] as QuizQuestion | undefined;
    if (nextQ && lockedQuestions.has(nextQ.id)) {
      const selectedIdx = answers[nextQ.id];
      const isCorrect = selectedIdx === nextQ.correctIndex;
      setFeedback({
        correct: isCorrect,
        explanation: isCorrect ? (nextQ.correctExplanation || null) : (nextQ.incorrectExplanation || null),
      });
    } else {
      setFeedback(null);
    }
  };

  // Fetch saved slides on mount
  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    if (!token) return;
    fetch(`${BASE}/api/student/saved-slides`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => { if (d.slides) setSavedSlideUrls(new Set((d.slides as any[]).map(s => s.slideUrl))); })
      .catch(() => {});
  }, []);

  const toggleSaveSlide = async (slideUrl: string, slideIndex: number, lessonTitle: string) => {
    if (savingSlide) return;
    setSavingSlide(true);
    const token = localStorage.getItem("auth_token");
    const isSaved = savedSlideUrls.has(slideUrl);
    try {
      if (isSaved) {
        const res = await fetch(`${BASE}/api/student/saved-slides`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
        const d = await res.json();
        const found = (d.slides as any[]).find(s => s.slideUrl === slideUrl);
        if (found) await fetch(`${BASE}/api/student/saved-slides/${found.id}`, { method: "DELETE", headers: token ? { Authorization: `Bearer ${token}` } : {} });
        setSavedSlideUrls(prev => { const s = new Set(prev); s.delete(slideUrl); return s; });
      } else {
        await fetch(`${BASE}/api/student/saved-slides`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ lessonId, slideUrl, slideIndex, lessonTitle }),
        });
        setSavedSlideUrls(prev => new Set([...prev, slideUrl]));
      }
    } catch { /* ignore */ }
    setSavingSlide(false);
  };

  const startQuiz = (quiz?: any) => {
    setQuizStarted(true);
    setCurrentQuestion(0);
    setAnswers({});
    setQuestionTimes({});
    setQuizResult(null);
    setQuestionStartTime(Date.now());
    setHintsLeft(MAX_HINTS);
    setHintsUsed(0);
    setShowHint(false);
    setFeedback(null);
    setLockedQuestions(new Set());
    // Compute shuffle permutations for all questions
    const quizToShuffle = quiz || activeQuiz;
    if (quizToShuffle?.questions) {
      const info: Record<number, number[]> = {};
      for (const q of quizToShuffle.questions) {
        const perm = q.options.map((_: string, i: number) => i);
        for (let i = perm.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [perm[i], perm[j]] = [perm[j], perm[i]];
        }
        info[q.id] = perm;
      }
      setShuffleInfo(info);
    }
    // Fetch saved question IDs for this user
    authFetch(`${BASE}/api/student/saved-questions/ids`)
      .then(r => r.json())
      .then(d => { if (d.ids) setSavedQIds(new Set(d.ids)); })
      .catch(() => {});
  };

  const toggleSaveQuestion = async (qId: number) => {
    if (savingQId) return;
    setSavingQId(qId);
    const isSaved = savedQIds.has(qId);
    try {
      if (isSaved) {
        await authFetch(`${BASE}/api/student/saved-questions/${qId}`, { method: "DELETE" });
        setSavedQIds(prev => { const s = new Set(prev); s.delete(qId); return s; });
      } else {
        await authFetch(`${BASE}/api/student/saved-questions/${qId}`, { method: "POST" });
        setSavedQIds(prev => new Set([...prev, qId]));
      }
    } catch {}
    setSavingQId(null);
  };

  const handleAnswerSelect = (qId: number, displayIdx: number) => {
    if (lockedQuestions.has(qId)) return;
    const q = activeQuiz!.questions[currentQuestion] as QuizQuestion;
    // Convert display index to original index using shuffle permutation
    const perm = shuffleInfo[qId] || q.options.map((_: string, i: number) => i);
    const originalIdx = perm[displayIdx];
    setAnswers(prev => ({ ...prev, [qId]: originalIdx }));
    const isCorrect = originalIdx === q.correctIndex;
    setFeedback({ correct: isCorrect, explanation: isCorrect ? (q.correctExplanation || null) : (q.incorrectExplanation || null) });
    setLockedQuestions(prev => new Set([...prev, qId]));
    setShowHint(false);
  };

  const handleHint = () => {
    if (hintsLeft <= 0) return;
    setHintsLeft(h => h - 1);
    setHintsUsed(u => u + 1);
    setShowHint(true);
  };

  const handleFeedbackNext = () => {
    const questions = activeQuiz!.questions;
    if (currentQuestion < questions.length - 1) {
      goToQuestion(currentQuestion + 1);
    } else {
      handleQuizSubmit();
    }
  };

  const handleQuizSubmit = async (_auto = false) => {
    if (!activeQuiz) return;
    if (timerRef.current) clearInterval(timerRef.current);
    const elapsed = Math.round((Date.now() - questionStartTime) / 1000);
    const lastQId = activeQuiz.questions[currentQuestion].id;
    const finalTimes = { ...questionTimes, [lastQId]: elapsed };
    const submission = {
      answers: activeQuiz.questions.map((q: any) => ({
        questionId: q.id,
        selectedIndex: answers[q.id] ?? -1,
        timeTaken: finalTimes[q.id] ?? 30,
      })),
      hintsUsed,
    };
    try {
      const result = await submitQuiz.mutateAsync({ quizId: activeQuiz.id, data: submission }) as any;
      const perQuestion = activeQuiz.questions.map((q: any) => ({
        questionId: q.id, text: q.text,
        correct: answers[q.id] === q.correctIndex,
        timeTaken: finalTimes[q.id] ?? 30,
        selectedIndex: answers[q.id] ?? -1,
        correctIndex: q.correctIndex, options: q.options,
      }));
      setQuizResult({
        score: result.score, totalQuestions: result.totalQuestions,
        correctAnswers: result.correctAnswers,
        averageTimePerQuestion: result.averageTimePerQuestion ?? (Object.values(finalTimes).reduce((a: number, b: number) => a + b, 0) / activeQuiz.questions.length),
        comprehensionRate: result.comprehensionRate ?? result.score,
        hintsUsed: result.hintsUsed ?? hintsUsed,
        hardComprehension: result.hardComprehension ?? null,
        perQuestion,
      });
    } catch {
      alert("حدث خطأ أثناء إرسال الامتحان");
    }
  };

  if (isLoading) return <StudentLayout><div className="text-center text-white py-20 text-xl">جاري تحميل الدرس...</div></StudentLayout>;
  if (!lesson) return <StudentLayout><div className="text-center text-white py-20">الدرس غير متاح</div></StudentLayout>;

  if (quizResult && activeQuiz) {
    return (
      <StudentLayout>
        <QuizResultsScreen
          result={quizResult}
          quizTitle={activeQuiz.title}
          lessonId={lessonId}
          onRetry={() => { setQuizResult(null); startQuiz(activeQuiz); }}
        />
        <div className="text-center mt-4 pb-8">
          <button
            onClick={() => { setQuizResult(null); setQuizStarted(false); setActiveQuizIndex(null); }}
            className="text-slate-400 hover:text-white border border-white/10 hover:border-white/30 px-6 py-2.5 rounded-xl text-sm font-bold transition-all"
          >
            العودة لقائمة الامتحانات
          </button>
        </div>
      </StudentLayout>
    );
  }

  const videoUrls: string[] = (lesson as any).videoUrls?.length
    ? (lesson as any).videoUrls
    : lesson.videoUrl ? [lesson.videoUrl] : [];
  const activeVideoUrl = videoUrls[activeVideoIndex] || "";
  const ytMatch = activeVideoUrl.match(/(?:v=|\/)([0-9A-Za-z_-]{11}).*/);
  const ytId = ytMatch ? ytMatch[1] : null;
  const formatTime = (s: number) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  const currentQ = activeQuiz?.questions[currentQuestion] as QuizQuestion | undefined;
  const qId = currentQ?.id ?? 0;
  const isQuestionLocked = lockedQuestions.has(qId);
  const isLastQuestion = currentQuestion === (activeQuiz?.questions.length ?? 1) - 1;

  return (
    <StudentLayout>

      <div className="mt-6">

        <div className="mb-6">
          <h1 className="text-2xl font-extrabold text-white mb-1">{lesson.title}</h1>
          {lesson.description && <p className="text-slate-400">{lesson.description}</p>}
        </div>
        <div className="flex gap-2 mb-6 bg-black/20 p-1.5 rounded-2xl w-fit border border-white/5">
          {[
            { id: "video", label: "الفيديو", icon: Video },
            { id: "slides", label: "المذكرات", icon: ImageIcon },
            ...(quizzesList.length > 0 ? [{ id: "quiz", label: quizzesList.length > 1 ? `الامتحانات (${quizzesList.length})` : "الامتحان", icon: ClipboardList }] : []),
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                setActiveTab(id as typeof activeTab);
                if (id === "quiz") { setActiveQuizIndex(null); setQuizStarted(false); setQuizResult(null); }
              }}
              className={cn(
                "flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold transition-all text-sm",
                activeTab === id ? (id === "quiz" ? "bg-accent text-black shadow-lg" : "bg-primary text-white shadow-lg") : "text-white/60 hover:text-white"
              )}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>

        <div className="w-full max-w-6xl mx-auto">

          {/* VIDEO TAB */}
          {activeTab === "video" && (
            <div>
              {videoUrls.length === 0 ? (
                <div className="glass-panel rounded-3xl p-16 text-center">
                  <Video className="w-16 h-16 text-slate-500 mx-auto mb-4" />
                  <p className="text-slate-400 text-lg">لم يُضف الفيديو بعد</p>
                </div>
              ) : videoUrls.length > 1 ? (
                /* Netflix-style layout: player on left, playlist on right */
                <div className="flex flex-col lg:flex-row gap-4">
                  <div className="flex-1 min-w-0">
                    {ytId ? (
                      <div className="rounded-3xl overflow-hidden bg-black shadow-2xl relative aspect-video">
                        <YouTube
                          key={ytId}
                          videoId={ytId}
                          className="w-full h-full absolute inset-0"
                          opts={{ width: "100%", height: "100%", playerVars: { autoplay: 0, modestbranding: 1, rel: 0 } }}
                          onEnd={() => { if (activeVideoIndex < videoUrls.length - 1) setActiveVideoIndex(i => i + 1); }}
                        />
                      </div>
                    ) : (
                      <div className="glass-panel rounded-3xl p-10 text-center aspect-video flex items-center justify-center">
                        <div><AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" /><p className="text-slate-400">رابط الفيديو غير صالح</p></div>
                      </div>
                    )}
                    <div className="mt-3 px-1">
                      <p className="text-white font-bold text-lg">فيديو {activeVideoIndex + 1} من {videoUrls.length}</p>
                    </div>
                  </div>
                  {/* Right sidebar playlist */}
                  <div className="lg:w-72 xl:w-80 flex-shrink-0">
                    <div className="bg-black/30 border border-white/5 rounded-3xl p-3 space-y-2 max-h-[60vh] overflow-y-auto">
                      <p className="text-slate-400 text-xs font-bold px-2 pb-1 border-b border-white/10">قائمة التشغيل</p>
                      {videoUrls.map((url, i) => {
                        const vid = url.match(/(?:v=|\/)([0-9A-Za-z_-]{11})/)?.[1];
                        return (
                          <button
                            key={i}
                            onClick={() => setActiveVideoIndex(i)}
                            className={cn(
                              "w-full flex items-center gap-3 p-2.5 rounded-2xl transition-all text-right",
                              i === activeVideoIndex ? "bg-primary/15 border border-primary/30" : "hover:bg-white/5 border border-transparent"
                            )}
                          >
                            <div className="w-16 aspect-video rounded-lg overflow-hidden flex-shrink-0 bg-black/50">
                              {vid ? (
                                <img src={`https://img.youtube.com/vi/${vid}/mqdefault.jpg`} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center"><Video className="w-4 h-4 text-slate-500" /></div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={cn("font-bold text-sm truncate", i === activeVideoIndex ? "text-primary" : "text-white")}>
                                فيديو {i + 1}
                              </p>
                              {i === activeVideoIndex && <p className="text-primary/70 text-xs flex items-center gap-1 mt-0.5"><span className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse inline-block" />يعرض الآن</p>}
                            </div>
                            <span className={cn("text-xs font-black px-2 py-0.5 rounded-full shrink-0", i === activeVideoIndex ? "bg-primary text-white" : "bg-white/10 text-white/50")}>{i + 1}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                /* Single video */
                <>
                  {ytId ? (
                    <div className="rounded-3xl overflow-hidden bg-black shadow-2xl relative aspect-video">
                      <YouTube
                        key={ytId}
                        videoId={ytId}
                        className="w-full h-full absolute inset-0"
                        opts={{ width: "100%", height: "100%", playerVars: { autoplay: 0, modestbranding: 1, rel: 0 } }}
                      />
                    </div>
                  ) : (
                    <div className="glass-panel rounded-3xl p-10 text-center">
                      <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
                      <p className="text-slate-400">رابط الفيديو غير صالح</p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* SLIDES TAB */}
          {activeTab === "slides" && (
            <div className="glass-panel p-4 md:p-8 rounded-3xl relative min-h-[60vh] flex flex-col items-center justify-center">
              {lesson.slides && lesson.slides.length > 0 ? (
                <>
                  <div
                    className="relative w-full max-w-4xl bg-black/50 rounded-2xl overflow-hidden shadow-2xl border border-white/5"
                    style={{ minHeight: "60vh" }}
                    onContextMenu={e => e.preventDefault()}
                  >
                    <WatermarkOverlay />
                    {(() => {
                      const slide = lesson.slides[currentSlide];
                      const isPdf = slide.type === "pdf" || slide.url?.startsWith("data:application/pdf") || slide.url?.toLowerCase().endsWith(".pdf");
                      if (isPdf) {
                        return (
                          <iframe
                            src={slide.url}
                            className="w-full pointer-events-none"
                            style={{ height: "70vh", border: "none" }}
                            title={`سلايد ${currentSlide + 1}`}
                          />
                        );
                      }
                      return (
                        <img
                          src={slide.url}
                          alt={`سلايد ${currentSlide + 1}`}
                          className="w-full h-full object-contain pointer-events-none"
                          style={{ minHeight: "50vh" }}
                          draggable={false}
                        />
                      );
                    })()}
                  </div>
                  <div className="flex gap-2 mt-5 overflow-x-auto pb-2 max-w-4xl w-full">
                    {lesson.slides.map((s, i) => {
                      const isPdf = s.type === "pdf" || s.url?.startsWith("data:application/pdf") || s.url?.toLowerCase().endsWith(".pdf");
                      return (
                        <button
                          key={i}
                          onClick={() => setCurrentSlide(i)}
                          className={cn("shrink-0 w-16 h-12 rounded-lg overflow-hidden border-2 transition-all flex items-center justify-center bg-black/40", i === currentSlide ? "border-primary scale-105" : "border-transparent opacity-60 hover:opacity-100")}
                        >
                          {isPdf
                            ? <span className="text-[10px] text-red-400 font-bold">PDF</span>
                            : <img src={s.url} alt={`${i + 1}`} className="w-full h-full object-cover" />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-4 mt-5">
                    <button onClick={() => setCurrentSlide(p => Math.max(0, p - 1))} disabled={currentSlide === 0} className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center disabled:opacity-30 text-white border border-white/10">
                      <ChevronRight className="w-6 h-6" />
                    </button>
                    <span className="text-white font-bold bg-black/40 px-6 py-2 rounded-full border border-white/5">
                      {currentSlide + 1} / {lesson.slides.length}
                    </span>
                    <button onClick={() => setCurrentSlide(p => Math.min(lesson.slides.length - 1, p + 1))} disabled={currentSlide === lesson.slides.length - 1} className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center disabled:opacity-30 text-white border border-white/10">
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                    {(() => {
                      const slide = lesson.slides[currentSlide];
                      const isPdf = slide?.type === "pdf" || slide?.url?.toLowerCase().endsWith(".pdf");
                      if (isPdf || !slide?.url) return null;
                      const isSaved = savedSlideUrls.has(slide.url);
                      return (
                        <button
                          onClick={() => toggleSaveSlide(slide.url, currentSlide, (lesson as any).title || "")}
                          disabled={savingSlide}
                          className={cn(
                            "flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-black transition-all border",
                            isSaved
                              ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-300"
                              : "bg-white/8 border-white/15 text-white/50 hover:border-cyan-500/40 hover:text-cyan-300"
                          )}
                        >
                          <Bookmark className={cn("w-3.5 h-3.5", isSaved && "fill-current")} />
                          {isSaved ? "محفوظ" : "احفظ"}
                        </button>
                      );
                    })()}
                  </div>
                </>
              ) : (
                <div className="text-center">
                  <ImageIcon className="w-16 h-16 text-slate-500 mx-auto mb-4" />
                  <p className="text-slate-400 text-xl">لا توجد مذكرات لهذا الدرس بعد</p>
                </div>
              )}
            </div>
          )}

          {/* QUIZ TAB */}
          {activeTab === "quiz" && quizzesList.length > 0 && (
            <div className="glass-panel p-0 max-w-4xl mx-auto rounded-3xl">

              {/* ── Quiz Selection Screen (when no quiz selected) ── */}
              {activeQuizIndex === null && (
                <div className="p-8">
                  <div className="text-center mb-8">
                    <div className="text-5xl mb-3">📝</div>
                    <h2 className="text-2xl font-bold text-white">{quizzesList.length > 1 ? "اختر الامتحان" : quizzesList[0]?.title}</h2>
                    {quizzesList.length === 1 && <p className="text-slate-400 mt-1">امتحان واحد متاح في هذا الدرس</p>}
                  </div>
                  {quizzesList.length === 1 ? (
                    <div className="text-center">
                      <div className="flex justify-center gap-10 mb-8">
                        <div className="flex flex-col items-center">
                          <div className="text-3xl font-black text-primary">{quizzesList[0]?.timeLimitMinutes}</div>
                          <div className="text-slate-400 text-sm flex items-center gap-1"><Clock className="w-4 h-4" /> دقيقة</div>
                        </div>
                        <div className="w-px bg-white/10" />
                        <div className="flex flex-col items-center">
                          <div className="text-3xl font-black text-accent">{quizzesList[0]?.questions?.length ?? 0}</div>
                          <div className="text-slate-400 text-sm flex items-center gap-1"><ClipboardList className="w-4 h-4" /> أسئلة</div>
                        </div>
                        <div className="w-px bg-white/10" />
                        <div className="flex flex-col items-center">
                          <div className="text-3xl font-black text-amber-400">{MAX_HINTS}</div>
                          <div className="text-slate-400 text-sm flex items-center gap-1"><Lightbulb className="w-4 h-4" /> تلميحات</div>
                        </div>
                      </div>
                      <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 mb-6 text-right max-w-md mx-auto">
                        <p className="text-amber-400 text-sm font-bold mb-1">⚠️ ملاحظة</p>
                        <p className="text-amber-400/70 text-sm">الوقت يبدأ بمجرد الضغط على "ابدأ". بعد اختيار الإجابة تظهر التغذية الراجعة فوراً ولا يمكن تغيير الإجابة.</p>
                      </div>
                      <button onClick={() => { setActiveQuizIndex(0); startQuiz(quizzesList[0]); }} className="btn-accent text-xl px-16 py-4 rounded-2xl shadow-[0_0_30px_rgba(245,158,11,0.3)]">
                        ابدأ الامتحان الآن 🚀
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {quizzesList.map((q: any, i: number) => (
                        <button
                          key={q.id || i}
                          onClick={() => { setActiveQuizIndex(i); startQuiz(quizzesList[i]); }}
                          className="w-full text-right bg-black/40 hover:bg-black/60 border border-white/10 hover:border-accent/40 rounded-2xl p-5 transition-all group"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <span className="text-2xl font-black text-accent bg-accent/10 w-10 h-10 rounded-xl flex items-center justify-center border border-accent/20 group-hover:bg-accent/20 transition-all">{i + 1}</span>
                              <div>
                                <p className="text-white font-bold text-lg">{q.title || `امتحان ${i + 1}`}</p>
                                <p className="text-slate-400 text-sm flex items-center gap-3 mt-0.5">
                                  <span className="flex items-center gap-1"><ClipboardList className="w-3.5 h-3.5" /> {q.questions?.length ?? 0} سؤال</span>
                                  <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {q.timeLimitMinutes} دقيقة</span>
                                </p>
                              </div>
                            </div>
                            <div className="bg-accent text-black font-black px-5 py-2.5 rounded-xl group-hover:shadow-[0_0_15px_rgba(245,158,11,0.4)] transition-all">
                              ابدأ 🚀
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Active Quiz (started) ── */}
              {activeQuizIndex !== null && quizStarted && (
                <div>

                  {/* ── Quiz Header ── */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5 pb-4">
                    {/* Left: Hint counter */}
                    <HintCounter hintsLeft={hintsLeft} />

                    {/* Center: question progress */}
                    <span className="text-white font-bold text-sm">
                      سؤال {currentQuestion + 1} / {activeQuiz?.questions.length ?? 0}
                    </span>

                    {/* Right: timer */}
                    <div className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-full border font-bold text-sm",
                      timeLeft < 60 ? "bg-red-500/20 text-red-300 border-red-500/30 animate-pulse" : "bg-white/5 text-white border-white/10"
                    )}>
                      <Clock className="w-4 h-4" />
                      {formatTime(timeLeft)}
                    </div>
                  </div>

                  {/* ── Progress bar ── */}
                  <div className="flex gap-1 px-5 pt-4">
                    {(activeQuiz?.questions ?? []).map((q: any, i: number) => {
                      const isAnswered = answers[q.id] !== undefined;
                      const isCorrectAnswer = answers[q.id] === q.correctIndex;
                      return (
                        <div
                          key={i}
                          className={cn(
                            "flex-1 h-1.5 rounded-full transition-all",
                            i === currentQuestion
                              ? "bg-primary shadow-[0_0_6px_rgba(14,165,233,0.6)]"
                              : isAnswered
                                ? isCorrectAnswer ? "bg-green-400/60" : "bg-red-400/60"
                                : "bg-white/10"
                          )}
                        />
                      );
                    })}
                  </div>

                  {/* ── Question Body ── */}
                  <div className="p-5 pt-6">

                    {/* Difficulty badge */}
                    {currentQ?.difficulty && (
                      <span className={cn(
                        "inline-block text-xs font-bold px-3 py-1 rounded-full mb-4 border",
                        currentQ.difficulty === "hard"
                          ? "bg-red-500/15 text-red-400 border-red-500/30"
                          : currentQ.difficulty === "easy"
                            ? "bg-green-500/15 text-green-400 border-green-500/30"
                            : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                      )}>
                        {currentQ.difficulty === "hard" ? "🔴 صعب" : currentQ.difficulty === "easy" ? "🟢 سهل" : "🟡 متوسط"}
                      </span>
                    )}

                    {/* Question image — liquid glass frame with watermark */}
                    {currentQ?.hasImage && currentQ.imageUrl && (
                      <div
                        className="relative mb-5 rounded-2xl overflow-hidden cursor-zoom-in border border-white/10 shadow-xl"
                        style={{ background: "rgba(255,255,255,0.04)", backdropFilter: "blur(16px)" }}
                        onClick={() => setLightboxUrl(currentQ.imageUrl!)}
                      >
                        <img
                          src={currentQ.imageUrl}
                          alt={currentQ.imageDescription || "صورة السؤال"}
                          className="w-full max-h-64 object-contain"
                          style={{ pointerEvents: "none", userSelect: "none", WebkitUserSelect: "none" }}
                          onContextMenu={e => e.preventDefault()}
                        />
                        {/* CSS watermark overlay */}
                        <div
                          className="absolute inset-0 pointer-events-none"
                          style={{ userSelect: "none", WebkitUserSelect: "none" }}
                        >
                          <div
                            className="absolute inset-[-40%] flex flex-wrap gap-8 overflow-hidden"
                            style={{ transform: "rotate(-18deg)", opacity: 0.07 }}
                          >
                            {Array.from({ length: 30 }).map((_, i) => (
                              <span key={i} className="text-white text-xs font-black whitespace-nowrap">
                                {user?.fullName || "طالب"} · {user?.phone || ""}
                              </span>
                            ))}
                          </div>
                        </div>
                        {/* Description tooltip */}
                        {currentQ.imageDescription && (
                          <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-3 py-1.5 text-xs text-slate-300 text-center backdrop-blur-sm">
                            {currentQ.imageDescription}
                          </div>
                        )}
                        {/* Expand icon */}
                        <div className="absolute top-2 right-2 bg-black/50 rounded-full p-1.5 backdrop-blur-sm">
                          <ImageIcon className="w-3.5 h-3.5 text-white/70" />
                        </div>
                      </div>
                    )}

                    <h3 className="text-2xl text-white font-bold mb-6 leading-relaxed">
                      {currentQ?.text}
                    </h3>

                    {/* Hint button */}
                    {currentQ?.hint && !isQuestionLocked && (
                      <div className="mb-5">
                        {showHint ? (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.97 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex items-start gap-3 bg-amber-500/10 border border-amber-500/25 rounded-xl p-4"
                          >
                            <Lightbulb className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                            <p className="text-amber-300 text-sm leading-relaxed">{currentQ.hint}</p>
                          </motion.div>
                        ) : (
                          <button
                            onClick={handleHint}
                            disabled={hintsLeft <= 0}
                            className={cn(
                              "flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-bold transition-all",
                              hintsLeft > 0
                                ? "bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.1)]"
                                : "bg-white/5 border-white/10 text-slate-500 opacity-40 cursor-not-allowed"
                            )}
                          >
                            <Lightbulb className="w-4 h-4" />
                            طلب تلميح
                            {hintsLeft <= 0 && <span className="text-xs">(نفدت)</span>}
                          </button>
                        )}
                      </div>
                    )}

                    {/* Save question button (normal mode only, after answering) */}
                    {!examMode && isQuestionLocked && (
                      <div className="mb-4">
                        <button
                          onClick={() => toggleSaveQuestion(qId)}
                          disabled={savingQId === qId}
                          className={cn(
                            "flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-bold transition-all",
                            savedQIds.has(qId)
                              ? "bg-violet-500/15 border-violet-500/40 text-violet-300 hover:bg-violet-500/25"
                              : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white/70"
                          )}
                        >
                          <Bookmark className={cn("w-4 h-4", savedQIds.has(qId) && "fill-current")} />
                          {savedQIds.has(qId) ? "محفوظ ✓" : "احفظ السؤال"}
                        </button>
                      </div>
                    )}

                    {/* Answer options */}
                    {currentQ?.optionsType === "image" ? (
                      /* ── Image options: 2×2 glass tile grid ── */
                      <div className="grid grid-cols-2 gap-3 mb-4">
                        {(shuffleInfo[qId] || currentQ?.options.map((_: string, i: number) => i)).map((origIdx: number, displayIdx: number) => {
                          const opt = currentQ!.options[origIdx];
                          const isSelected = answers[qId] === origIdx;
                          const isCorrectOpt = origIdx === currentQ!.correctIndex;
                          const idx = displayIdx;
                          const showResult = isQuestionLocked;
                          const isWrongSelected = showResult && isSelected && !isCorrectOpt;
                          const isGolden = showResult && isCorrectOpt;
                          return (
                            <motion.button
                              key={idx}
                              onClick={() => handleAnswerSelect(qId, idx)}
                              disabled={isQuestionLocked}
                              animate={isWrongSelected ? { x: [0, -5, 5, -3, 3, 0] } : {}}
                              transition={isWrongSelected ? { duration: 0.4 } : {}}
                              className="relative rounded-2xl overflow-hidden border-2 transition-all duration-300 aspect-square flex flex-col"
                              style={{
                                borderColor: isGolden ? "rgba(251,191,36,0.7)" : isWrongSelected ? "rgba(239,68,68,0.6)" : isSelected ? "rgba(124,58,237,0.7)" : "rgba(255,255,255,0.08)",
                                boxShadow: isGolden ? "0 0 20px rgba(251,191,36,0.3)" : isSelected ? "0 0 15px rgba(124,58,237,0.25)" : "none",
                              }}
                              onContextMenu={e => e.preventDefault()}
                            >
                              <div className="flex-1 relative">
                                <img
                                  src={opt}
                                  alt={`خيار ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                  style={{ userSelect: "none", WebkitUserSelect: "none", pointerEvents: "none" }}
                                  draggable={false}
                                />
                                {/* watermark */}
                                <div className="absolute inset-0 pointer-events-none overflow-hidden" style={{ opacity: 0.05 }}>
                                  <span className="text-white text-[8px] font-black absolute top-1 left-1 rotate-[-18deg] whitespace-nowrap">{user?.fullName}</span>
                                </div>
                                {showResult && (
                                  <div className={cn("absolute inset-0 flex items-center justify-center", isGolden ? "bg-amber-400/20" : isWrongSelected ? "bg-red-500/20" : "bg-black/30")}>
                                    {isGolden && <CheckCircle className="w-8 h-8 text-amber-400" />}
                                    {isWrongSelected && <XCircle className="w-8 h-8 text-red-400" />}
                                  </div>
                                )}
                              </div>
                              <div className={cn("text-center text-xs font-bold py-1.5 px-2 shrink-0", isGolden ? "bg-amber-400/20 text-amber-300" : isWrongSelected ? "bg-red-500/15 text-red-400" : isSelected ? "bg-violet-600/20 text-violet-300" : "bg-black/30 text-slate-400")}>
                                {String.fromCharCode(0x0627 + idx)}
                                {isGolden && " ✨"}
                              </div>
                            </motion.button>
                          );
                        })}
                      </div>
                    ) : (
                      /* ── Text options: vertical list ── */
                      <div className="space-y-3 mb-4">
                        {(shuffleInfo[qId] || currentQ?.options.map((_: string, i: number) => i)).map((origIdx: number, displayIdx: number) => {
                          const opt = currentQ!.options[origIdx];
                          const isSelected = answers[qId] === origIdx;
                          const isCorrectOpt = origIdx === currentQ!.correctIndex;
                          const idx = displayIdx;
                          const showResult = isQuestionLocked;
                          const isWrongSelected = showResult && isSelected && !isCorrectOpt;
                          const isGolden = showResult && isCorrectOpt;

                          return (
                            <motion.button
                              key={idx}
                              onClick={() => handleAnswerSelect(qId, idx)}
                              disabled={isQuestionLocked}
                              animate={isWrongSelected ? { x: [0, -6, 6, -4, 4, 0] } : {}}
                              transition={isWrongSelected ? { duration: 0.4, ease: "easeInOut" } : {}}
                              className="w-full text-right p-5 rounded-2xl font-bold text-base transition-all duration-300"
                              style={{
                                background: isGolden
                                  ? "linear-gradient(135deg, rgba(251,191,36,0.18), rgba(245,158,11,0.10))"
                                  : isWrongSelected
                                    ? "rgba(239,68,68,0.12)"
                                    : showResult && !isCorrectOpt
                                      ? "rgba(0,0,0,0.15)"
                                      : isSelected
                                        ? "rgba(124,58,237,0.18)"
                                        : "rgba(255,255,255,0.04)",
                                border: `2px solid ${
                                  isGolden ? "rgba(251,191,36,0.6)"
                                    : isWrongSelected ? "rgba(239,68,68,0.5)"
                                      : showResult && !isCorrectOpt ? "rgba(255,255,255,0.04)"
                                        : isSelected ? "rgba(124,58,237,0.7)"
                                          : "rgba(255,255,255,0.07)"
                                }`,
                                color: showResult && !isCorrectOpt && !isSelected ? "rgba(255,255,255,0.3)" : "white",
                                boxShadow: isGolden
                                  ? "0 0 20px rgba(251,191,36,0.3), 0 0 40px rgba(251,191,36,0.15)"
                                  : isWrongSelected
                                    ? "0 0 18px rgba(239,68,68,0.25)"
                                    : isSelected
                                      ? "0 0 15px rgba(124,58,237,0.25)"
                                      : "none",
                                animation: isWrongSelected ? "glitch 0.3s 0.15s 1 forwards" : "none",
                              }}
                            >
                              <span className="flex items-center gap-3">
                                <span
                                  className="w-7 h-7 rounded-full border-2 inline-flex items-center justify-center text-sm font-black shrink-0 transition-all"
                                  style={{
                                    background: isGolden ? "#fbbf24" : isWrongSelected ? "#ef4444" : isSelected ? "rgba(124,58,237,0.8)" : "transparent",
                                    borderColor: isGolden ? "#fbbf24" : isWrongSelected ? "#ef4444" : isSelected ? "rgba(124,58,237,0.9)" : "rgba(255,255,255,0.2)",
                                    color: isGolden || isWrongSelected || isSelected ? "white" : "rgba(255,255,255,0.3)",
                                  }}
                                >
                                  {showResult && isCorrectOpt
                                    ? <CheckCircle className="w-4 h-4" />
                                    : showResult && isSelected && !isCorrectOpt
                                      ? <XCircle className="w-4 h-4" />
                                      : String.fromCharCode(0x0627 + idx)
                                  }
                                </span>
                                {opt}
                                {isGolden && <span className="mr-auto text-amber-400 text-lg">✨</span>}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>
                    )}

                    {/* Feedback Card */}
                    <AnimatePresence>
                      {feedback && isQuestionLocked && (
                        <FeedbackCard
                          correct={feedback.correct}
                          explanation={feedback.explanation}
                          onNext={handleFeedbackNext}
                          isLast={isLastQuestion}
                        />
                      )}
                    </AnimatePresence>

                    {/* Navigation (only when no feedback) */}
                    {!feedback && (
                      <div className="flex justify-between mt-2">
                        <button
                          onClick={() => goToQuestion(Math.max(0, currentQuestion - 1))}
                          disabled={currentQuestion === 0}
                          className="px-6 py-3 rounded-xl bg-white/5 text-white disabled:opacity-30 font-bold"
                        >
                          السابق
                        </button>
                        {isLastQuestion ? (
                          <button
                            onClick={() => handleQuizSubmit()}
                            disabled={submitQuiz.isPending || !isQuestionLocked}
                            className="btn-accent px-10 py-3 rounded-xl disabled:opacity-50"
                          >
                            {submitQuiz.isPending ? "جاري الإرسال..." : "إنهاء الامتحان ✓"}
                          </button>
                        ) : (
                          <button
                            onClick={() => goToQuestion(currentQuestion + 1)}
                            className="btn-primary px-10 py-3 rounded-xl"
                          >
                            التالي
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {/* ── Lightbox Modal ── */}
      <AnimatePresence>
        {lightboxUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-xl p-4"
            onClick={() => setLightboxUrl(null)}
            onContextMenu={e => e.preventDefault()}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-w-3xl w-full"
              onClick={e => e.stopPropagation()}
            >
              <div className="relative rounded-2xl overflow-hidden border border-white/10">
                <img
                  src={lightboxUrl}
                  alt="question"
                  className="w-full object-contain max-h-[80vh]"
                  style={{ userSelect: "none", WebkitUserSelect: "none", pointerEvents: "none" }}
                  onContextMenu={e => e.preventDefault()}
                  draggable={false}
                />
                {/* Watermark over lightbox */}
                <div className="absolute inset-0 pointer-events-none" style={{ userSelect: "none" }}>
                  <div className="absolute inset-[-40%] flex flex-wrap gap-12 overflow-hidden" style={{ transform: "rotate(-18deg)", opacity: 0.06 }}>
                    {Array.from({ length: 40 }).map((_, i) => (
                      <span key={i} className="text-white text-sm font-black whitespace-nowrap">
                        {user?.fullName || "طالب"} · {user?.phone || ""}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setLightboxUrl(null)}
                className="absolute -top-10 right-0 text-white/60 hover:text-white text-sm"
              >
                ✕ إغلاق
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </StudentLayout>
  );
}
