import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Shuffle, Check, X, Loader2, BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import { authFetch } from "@/lib/authFetch";

const BASE = (import.meta.env.BASE_URL || "").replace(/\/$/, "");

type Question = {
  id: number; questionId: number; text: string; imageUrl: string | null;
  options: string[]; correctIndex: number; difficulty: number;
  hint: string | null; correctExplanation: string | null; incorrectExplanation: string | null;
  lessonTitle?: string;
};

export default function SavedQuestionsQuizPage() {
  const [, navigate] = useLocation();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [shuffled, setShuffled] = useState(false);
  const [started, setStarted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [locked, setLocked] = useState<Set<number>>(new Set());
  const [done, setDone] = useState(false);

  useEffect(() => {
    authFetch(`${BASE}/api/student/saved-questions`)
      .then(r => r.json())
      .then(d => setQuestions(d.questions || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const start = () => {
    let qs = [...questions];
    if (shuffled) qs = qs.sort(() => Math.random() - 0.5);
    setQuestions(qs);
    setStarted(true);
    setCurrent(0);
    setAnswers({});
    setLocked(new Set());
    setDone(false);
  };

  const pick = (idx: number) => {
    const q = questions[current];
    if (locked.has(current)) return;
    setAnswers(prev => ({ ...prev, [current]: idx }));
    setLocked(prev => new Set([...prev, current]));
  };

  const next = () => { if (current < questions.length - 1) setCurrent(c => c + 1); else setDone(true); };
  const prev = () => { if (current > 0) setCurrent(c => c - 1); };

  const correctCount = Object.entries(answers).filter(([i, a]) => questions[parseInt(i)]?.correctIndex === a).length;

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "linear-gradient(160deg,#0a0618,#0d0a2e)" }}>
      <Loader2 className="w-8 h-8 animate-spin text-violet-400" />
    </div>
  );

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(160deg,#0a0618 0%,#0d0a2e 100%)" }} dir="rtl">
      {/* Header */}
      <div className="sticky top-0 z-10 px-4 pt-safe pb-3 flex items-center gap-3"
        style={{ background: "rgba(10,6,24,0.85)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <button onClick={() => navigate("/home")} className="w-9 h-9 rounded-full bg-white/8 flex items-center justify-center">
          <ArrowRight className="w-4 h-4 text-white/70" />
        </button>
        <div className="flex-1">
          <h1 className="text-white font-black text-base">اختبر نفسك على المحفوظات</h1>
          {started && !done && (
            <p className="text-white/40 text-xs">{current + 1} / {questions.length}</p>
          )}
        </div>
        {started && !done && (
          <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-black"
            style={{ background: "rgba(139,92,246,0.15)", border: "1px solid rgba(139,92,246,0.3)", color: "#a78bfa" }}>
            {Object.keys(answers).length}
          </div>
        )}
      </div>

      <div className="px-4 py-6 max-w-lg mx-auto">

        {/* Empty state */}
        {questions.length === 0 && (
          <div className="text-center py-24 space-y-4">
            <div className="text-6xl">🔖</div>
            <p className="text-white/40 font-bold text-lg">لا توجد أسئلة محفوظة</p>
            <p className="text-white/25 text-sm">احفظ بعض الأسئلة من الاختبارات أولاً</p>
            <button onClick={() => navigate("/home")} className="mt-4 px-6 py-2.5 rounded-2xl font-black text-sm text-white" style={{ background: "linear-gradient(135deg,#7c3aed,#a855f7)" }}>
              العودة للرئيسية
            </button>
          </div>
        )}

        {/* Start screen */}
        {questions.length > 0 && !started && !done && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="rounded-3xl p-6 text-center" style={{ background: "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.15)" }}>
              <div className="text-5xl mb-4">🎯</div>
              <h2 className="text-white font-black text-xl mb-2">{questions.length} سؤال محفوظ</h2>
              <p className="text-white/40 text-sm">ستختبر نفسك على جميع أسئلتك المحفوظة</p>
            </div>
            <div className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
              <label className="flex items-center gap-3 cursor-pointer">
                <div onClick={() => setShuffled(s => !s)}
                  className={`w-12 h-6 rounded-full transition-all relative ${shuffled ? "bg-violet-600" : "bg-white/10"}`}>
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${shuffled ? "right-1" : "right-7"}`} />
                </div>
                <div>
                  <p className="text-white font-bold text-sm">خلط الأسئلة</p>
                  <p className="text-white/35 text-xs">يعرض الأسئلة بترتيب عشوائي</p>
                </div>
                <Shuffle className={`w-4 h-4 mr-auto ${shuffled ? "text-violet-400" : "text-white/25"}`} />
              </label>
            </div>
            <button onClick={start} className="w-full py-4 rounded-2xl font-black text-white text-base" style={{ background: "linear-gradient(135deg,#7c3aed,#a855f7)", boxShadow: "0 8px 24px rgba(124,58,237,0.35)" }}>
              ابدأ الاختبار
            </button>
          </motion.div>
        )}

        {/* Quiz */}
        {started && !done && questions[current] && (() => {
          const q = questions[current];
          const picked = answers[current];
          const isLocked = locked.has(current);
          const isCorrect = picked === q.correctIndex;
          return (
            <motion.div key={current} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
              {/* Progress */}
              <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
                <div className="h-full bg-violet-500 rounded-full transition-all" style={{ width: `${((current + 1) / questions.length) * 100}%` }} />
              </div>

              {/* Question */}
              <div className="rounded-2xl p-5 space-y-3" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}>
                {q.imageUrl && <img src={q.imageUrl} alt="سؤال" className="w-full rounded-xl object-cover max-h-40" />}
                <p className="text-white font-bold text-base leading-relaxed">{q.text}</p>
              </div>

              {/* Options */}
              <div className="space-y-2.5">
                {q.options.map((opt, i) => {
                  let style: React.CSSProperties = { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" };
                  let textColor = "text-white/80";
                  if (isLocked) {
                    if (i === q.correctIndex) { style = { background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.3)" }; textColor = "text-emerald-300"; }
                    else if (i === picked) { style = { background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)" }; textColor = "text-red-300"; }
                  } else if (!isLocked) {
                    style = { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", cursor: "pointer" };
                  }
                  return (
                    <button key={i} onClick={() => pick(i)} disabled={isLocked}
                      className={`w-full flex items-center gap-3 rounded-xl px-4 py-3 text-right transition-all ${textColor}`}
                      style={style}>
                      <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0"
                        style={{ background: isLocked && i === q.correctIndex ? "rgba(16,185,129,0.2)" : "rgba(255,255,255,0.1)" }}>
                        {isLocked && i === q.correctIndex ? <Check className="w-3 h-3" /> : isLocked && i === picked && i !== q.correctIndex ? <X className="w-3 h-3 text-red-400" /> : String.fromCharCode(0x0041 + i)}
                      </span>
                      <span className="flex-1 text-sm font-bold">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {/* Explanation */}
              {isLocked && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl p-4" style={{ background: isCorrect ? "rgba(16,185,129,0.08)" : "rgba(239,68,68,0.08)", border: `1px solid ${isCorrect ? "rgba(16,185,129,0.2)" : "rgba(239,68,68,0.2)"}` }}>
                  <p className={`text-sm font-bold mb-1 ${isCorrect ? "text-emerald-400" : "text-red-400"}`}>{isCorrect ? "✅ إجابة صحيحة!" : "❌ إجابة خاطئة"}</p>
                  {!isCorrect && q.incorrectExplanation && <p className="text-white/60 text-xs mb-1">{q.incorrectExplanation}</p>}
                  {q.correctExplanation && <p className="text-white/60 text-xs">{q.correctExplanation}</p>}
                </motion.div>
              )}

              {/* Navigation */}
              <div className="flex gap-2">
                <button onClick={prev} disabled={current === 0} className="w-12 h-12 rounded-xl bg-white/8 flex items-center justify-center disabled:opacity-30 text-white hover:bg-white/15 transition-colors">
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button onClick={next} disabled={!isLocked}
                  className="flex-1 py-3 rounded-xl font-black text-sm text-white disabled:opacity-30 transition-all"
                  style={{ background: isLocked ? "linear-gradient(135deg,#7c3aed,#a855f7)" : "rgba(255,255,255,0.06)" }}>
                  {current === questions.length - 1 ? "إنهاء الاختبار" : "التالي"}
                </button>
              </div>
            </motion.div>
          );
        })()}

        {/* Results */}
        {done && (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6 text-center">
            <div className="rounded-3xl p-8 space-y-4" style={{ background: "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.2)" }}>
              <div className="text-6xl">{correctCount === questions.length ? "🏆" : correctCount > questions.length / 2 ? "⭐" : "💪"}</div>
              <h2 className="text-white font-black text-2xl">{correctCount} / {questions.length}</h2>
              <p className="text-violet-300 font-bold">{Math.round((correctCount / questions.length) * 100)}% صحيح</p>
              <p className="text-white/40 text-sm">
                {correctCount === questions.length ? "ممتاز! أجبت على كل الأسئلة صح 🎉" : correctCount > questions.length / 2 ? "عظيم! نتيجة جيدة" : "مش بأس، راجع المحفوظات وحاول تاني"}
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={start} className="flex-1 py-3 rounded-2xl font-black text-white text-sm" style={{ background: "linear-gradient(135deg,#7c3aed,#a855f7)" }}>
                أعد الاختبار
              </button>
              <button onClick={() => navigate("/home")} className="flex-1 py-3 rounded-2xl font-black text-white/70 text-sm bg-white/8">
                الرئيسية
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
