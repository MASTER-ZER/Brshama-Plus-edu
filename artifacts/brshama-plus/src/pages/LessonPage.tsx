import { useEffect, useRef, useState } from "react";
import { useRoute, useLocation } from "wouter";
import YouTube from "react-youtube";
import { useGetLesson, useSubmitQuiz } from "@workspace/api-client-react";
import { useAuth, useAuthHeaders } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { WatermarkOverlay } from "@/components/ui/watermark";
import { cn } from "@/lib/utils";
import {
  ChevronRight, ChevronLeft, CheckCircle, Clock, Video,
  Image as ImageIcon, ClipboardList, ArrowRight, Zap, Brain, BarChart2,
  AlertCircle, Trophy, RotateCcw
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type QuizResult = {
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  averageTimePerQuestion: number;
  comprehensionRate: number;
  perQuestion: { questionId: number; correct: boolean; timeTaken: number; text: string; selectedIndex: number; correctIndex: number; options: string[] }[];
};

// ─── Post-Exam Analytics ──────────────────────────────────────────────────────

function QuizResultsScreen({ result, quizTitle, onRetry }: { result: QuizResult; quizTitle: string; onRetry: () => void }) {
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
          <div className="grid grid-cols-3 gap-4 mb-8">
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
              <Zap className="w-5 h-5 text-amber-400 mx-auto mb-2" />
              <div className="text-white font-black text-xl">{result.correctAnswers}</div>
              <div className="text-slate-500 text-xs">إجابات صحيحة</div>
              <div className="text-xs font-bold mt-1 text-slate-400">{result.totalQuestions - result.correctAnswers} خطأ</div>
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={onRetry} className="flex-1 flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl transition-colors border border-white/10">
              <RotateCcw className="w-4 h-4" /> إعادة الامتحان
            </button>
            <button onClick={() => navigate("/")} className="flex-1 btn-primary py-3 flex items-center justify-center gap-2">
              <ArrowRight className="w-4 h-4" /> العودة للمنهج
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
                {!q.correct && (
                  <div className="space-y-1 mt-2">
                    <p className="text-xs text-red-400">إجابتك: <span className="font-bold">{q.options[q.selectedIndex]}</span></p>
                    <p className="text-xs text-green-400">الصحيح: <span className="font-bold">{q.options[q.correctIndex]}</span></p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Lesson Page ─────────────────────────────────────────────────────────

export default function LessonPage() {
  const [, params] = useRoute("/lessons/:id");
  const lessonId = parseInt(params?.id || "0");
  const headers = useAuthHeaders();

  const { data: lesson, isLoading } = useGetLesson(lessonId, { ...headers, query: { enabled: !!lessonId } });

  const [isFocusMode, setIsFocusMode] = useState(false);
  const [activeTab, setActiveTab] = useState<"video" | "slides" | "quiz">("video");
  const [currentSlide, setCurrentSlide] = useState(0);

  // Quiz state
  const [quizStarted, setQuizStarted] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [questionTimes, setQuestionTimes] = useState<Record<number, number>>({});
  const [questionStartTime, setQuestionStartTime] = useState<number>(Date.now());
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const submitQuiz = useSubmitQuiz({ ...headers });

  // Quiz timer
  useEffect(() => {
    if (!quizStarted || !lesson?.quiz || quizResult) return;
    setTimeLeft(lesson.quiz.timeLimitMinutes * 60);
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { clearInterval(timerRef.current!); handleQuizSubmit(true); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [quizStarted]);

  // Track time when moving between questions
  const goToQuestion = (next: number) => {
    const elapsed = Math.round((Date.now() - questionStartTime) / 1000);
    const qId = lesson!.quiz!.questions[currentQuestion].id;
    setQuestionTimes(prev => ({ ...prev, [qId]: elapsed }));
    setCurrentQuestion(next);
    setQuestionStartTime(Date.now());
  };

  const startQuiz = () => {
    setQuizStarted(true);
    setCurrentQuestion(0);
    setAnswers({});
    setQuestionTimes({});
    setQuizResult(null);
    setQuestionStartTime(Date.now());
  };

  const handleQuizSubmit = async (auto = false) => {
    if (!lesson?.quiz) return;
    if (timerRef.current) clearInterval(timerRef.current);

    // Record time for last question
    const elapsed = Math.round((Date.now() - questionStartTime) / 1000);
    const lastQId = lesson.quiz.questions[currentQuestion].id;
    const finalTimes = { ...questionTimes, [lastQId]: elapsed };

    const submission = {
      answers: lesson.quiz.questions.map(q => ({
        questionId: q.id,
        selectedIndex: answers[q.id] ?? -1,
        timeTaken: finalTimes[q.id] ?? 30,
      })),
    };

    try {
      const result = await submitQuiz.mutateAsync({ quizId: lesson.quiz.id, data: submission });

      // Build per-question review using correctIndex from SERVER response (not exposed before submit)
      const answerResultMap = new Map<number, { isCorrect: boolean; correctIndex: number }>(
        (result.answers ?? []).map((a: { questionId: number; isCorrect: boolean; correctIndex: number }) => [a.questionId, a])
      );

      const perQuestion = lesson.quiz.questions.map(q => {
        const serverAnswer = answerResultMap.get(q.id);
        return {
          questionId: q.id,
          text: q.text,
          correct: serverAnswer?.isCorrect ?? false,
          timeTaken: finalTimes[q.id] ?? 30,
          selectedIndex: answers[q.id] ?? -1,
          correctIndex: serverAnswer?.correctIndex ?? -1,  // revealed only after submission
          options: q.options,
        };
      });

      setQuizResult({
        score: result.score,
        totalQuestions: result.totalQuestions,
        correctAnswers: result.correctAnswers,
        averageTimePerQuestion: result.averageTimePerQuestion ?? (Object.values(finalTimes).reduce((a: number, b: number) => a + b, 0) / lesson.quiz.questions.length),
        comprehensionRate: result.comprehensionRate ?? result.score,
        perQuestion,
      });
    } catch {
      alert("حدث خطأ أثناء إرسال الامتحان");
    }
  };

  if (isLoading) return <StudentLayout><div className="text-center text-white py-20 text-xl">جاري تحميل الدرس...</div></StudentLayout>;
  if (!lesson) return <StudentLayout><div className="text-center text-white py-20">الدرس غير متاح</div></StudentLayout>;

  // If quiz results, show analytics
  if (quizResult && lesson.quiz) {
    return (
      <StudentLayout>
        <QuizResultsScreen
          result={quizResult}
          quizTitle={lesson.quiz.title}
          onRetry={startQuiz}
        />
      </StudentLayout>
    );
  }

  const ytMatch = lesson.videoUrl?.match(/(?:v=|\/)([0-9A-Za-z_-]{11}).*/);
  const ytId = ytMatch ? ytMatch[1] : null;

  const formatTime = (s: number) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  return (
    <StudentLayout hideNav={isFocusMode}>

      {isFocusMode && <div className="fixed inset-0 bg-black z-40 transition-opacity duration-500" />}

      <div className={cn("transition-all duration-500", isFocusMode ? "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black" : "mt-6")}>

        {!isFocusMode && (
          <>
            <div className="mb-6">
              <h1 className="text-2xl font-extrabold text-white mb-1">{lesson.title}</h1>
              {lesson.description && <p className="text-slate-400">{lesson.description}</p>}
            </div>
            <div className="flex gap-2 mb-6 bg-black/20 p-1.5 rounded-2xl w-fit border border-white/5">
              {[
                { id: "video", label: "الفيديو", icon: Video },
                { id: "slides", label: "المذكرات", icon: ImageIcon },
                ...(lesson.quiz ? [{ id: "quiz", label: "الامتحان", icon: ClipboardList }] : []),
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id as typeof activeTab)}
                  className={cn(
                    "flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold transition-all text-sm",
                    activeTab === id ? (id === "quiz" ? "bg-accent text-black shadow-lg" : "bg-primary text-white shadow-lg") : "text-white/60 hover:text-white"
                  )}
                >
                  <Icon className="w-4 h-4" /> {label}
                </button>
              ))}
            </div>
          </>
        )}

        <div className={cn("w-full max-w-6xl mx-auto", isFocusMode && "h-full w-full max-w-[100vw] px-0")}>

          {/* VIDEO TAB */}
          {activeTab === "video" && (
            <div>
              {ytId ? (
                <div className={cn("rounded-3xl overflow-hidden bg-black shadow-2xl relative transition-all duration-500", isFocusMode ? "h-full w-full rounded-none" : "aspect-video")}>
                  <YouTube
                    videoId={ytId}
                    className="w-full h-full absolute inset-0"
                    opts={{ width: "100%", height: "100%", playerVars: { autoplay: 0, modestbranding: 1, rel: 0 } }}
                    onPlay={() => setIsFocusMode(true)}
                    onPause={() => setIsFocusMode(false)}
                    onEnd={() => setIsFocusMode(false)}
                  />
                  {isFocusMode && (
                    <button onClick={() => setIsFocusMode(false)} className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white backdrop-blur px-4 py-2 rounded-lg z-50 border border-white/20 text-sm font-bold">
                      ✕ إنهاء وضع التركيز
                    </button>
                  )}
                </div>
              ) : (
                <div className="glass-panel rounded-3xl p-16 text-center">
                  <Video className="w-16 h-16 text-slate-500 mx-auto mb-4" />
                  <p className="text-slate-400 text-lg">لم يُضف الفيديو بعد</p>
                </div>
              )}
            </div>
          )}

          {/* SLIDES TAB */}
          {activeTab === "slides" && (
            <div className="glass-panel p-4 md:p-8 rounded-3xl relative min-h-[60vh] flex flex-col items-center justify-center">
              {lesson.slides && lesson.slides.length > 0 ? (
                <>
                  <div
                    className="relative w-full max-w-4xl aspect-[4/3] bg-black/50 rounded-2xl overflow-hidden shadow-2xl border border-white/5"
                    onContextMenu={e => e.preventDefault()}
                    style={{ WebkitUserDrag: "none" as "none", userSelect: "none" }}
                  >
                    <WatermarkOverlay />
                    <img
                      src={lesson.slides[currentSlide].url}
                      alt={`سلايد ${currentSlide + 1}`}
                      className="w-full h-full object-contain pointer-events-none"
                      draggable={false}
                    />
                  </div>

                  {/* Thumbnails strip */}
                  <div className="flex gap-2 mt-5 overflow-x-auto pb-2 max-w-4xl w-full">
                    {lesson.slides.map((s, i) => (
                      <button
                        key={i}
                        onClick={() => setCurrentSlide(i)}
                        className={cn("shrink-0 w-16 h-12 rounded-lg overflow-hidden border-2 transition-all", i === currentSlide ? "border-primary scale-105" : "border-transparent opacity-60 hover:opacity-100")}
                      >
                        <img src={s.url} alt={`${i + 1}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-6 mt-5">
                    <button onClick={() => setCurrentSlide(p => Math.max(0, p - 1))} disabled={currentSlide === 0} className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center disabled:opacity-30 text-white border border-white/10">
                      <ChevronRight className="w-6 h-6" />
                    </button>
                    <span className="text-white font-bold bg-black/40 px-6 py-2 rounded-full border border-white/5">
                      {currentSlide + 1} / {lesson.slides.length}
                    </span>
                    <button onClick={() => setCurrentSlide(p => Math.min(lesson.slides.length - 1, p + 1))} disabled={currentSlide === lesson.slides.length - 1} className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center disabled:opacity-30 text-white border border-white/10">
                      <ChevronLeft className="w-6 h-6" />
                    </button>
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
          {activeTab === "quiz" && lesson.quiz && (
            <div className="glass-panel p-8 rounded-3xl max-w-3xl mx-auto">
              {!quizStarted ? (
                <div className="text-center py-12">
                  <div className="text-6xl mb-6">📝</div>
                  <h2 className="text-3xl font-bold text-white mb-4">{lesson.quiz.title}</h2>
                  <div className="flex justify-center gap-8 mb-10">
                    <div className="flex flex-col items-center">
                      <div className="text-3xl font-black text-primary">{lesson.quiz.timeLimitMinutes}</div>
                      <div className="text-slate-400 text-sm flex items-center gap-1"><Clock className="w-4 h-4" /> دقيقة</div>
                    </div>
                    <div className="w-px bg-white/10" />
                    <div className="flex flex-col items-center">
                      <div className="text-3xl font-black text-accent">{lesson.quiz.questions.length}</div>
                      <div className="text-slate-400 text-sm flex items-center gap-1"><ClipboardList className="w-4 h-4" /> أسئلة</div>
                    </div>
                  </div>
                  <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 mb-8 text-right">
                    <p className="text-amber-400 text-sm font-bold mb-1">⚠️ ملاحظة</p>
                    <p className="text-amber-400/70 text-sm">الوقت يبدأ بمجرد الضغط على "ابدأ". لا يمكن إيقاف المؤقت.</p>
                  </div>
                  <button onClick={startQuiz} className="btn-accent text-xl px-16 py-4 rounded-2xl shadow-[0_0_30px_rgba(245,158,11,0.3)]">
                    ابدأ الامتحان الآن 🚀
                  </button>
                </div>
              ) : (
                <div>
                  {/* Timer Bar */}
                  <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/10">
                    <span className="text-white font-bold">سؤال {currentQuestion + 1} / {lesson.quiz.questions.length}</span>
                    <div className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-full border font-bold",
                      timeLeft < 60 ? "bg-red-500/20 text-red-300 border-red-500/30 animate-pulse" : "bg-white/5 text-white border-white/10"
                    )}>
                      <Clock className="w-4 h-4" />
                      {formatTime(timeLeft)}
                    </div>
                  </div>

                  {/* Progress dots */}
                  <div className="flex gap-1.5 mb-6">
                    {lesson.quiz.questions.map((q, i) => (
                      <div key={i} className={cn(
                        "flex-1 h-1.5 rounded-full transition-all",
                        i === currentQuestion ? "bg-primary" : answers[q.id] !== undefined ? "bg-primary/40" : "bg-white/10"
                      )} />
                    ))}
                  </div>

                  <h3 className="text-2xl text-white font-bold mb-8 leading-relaxed">
                    {lesson.quiz.questions[currentQuestion].text}
                  </h3>

                  <div className="space-y-3 mb-10">
                    {lesson.quiz.questions[currentQuestion].options.map((opt, idx) => {
                      const qId = lesson.quiz!.questions[currentQuestion].id;
                      const isSelected = answers[qId] === idx;
                      return (
                        <button
                          key={idx}
                          onClick={() => setAnswers(prev => ({ ...prev, [qId]: idx }))}
                          className={cn(
                            "w-full text-right p-5 rounded-xl border-2 transition-all font-bold text-lg group",
                            isSelected ? "bg-primary/20 border-primary text-white shadow-[0_0_15px_rgba(14,165,233,0.2)]" : "bg-black/20 border-white/5 text-white/80 hover:bg-white/5 hover:border-white/20"
                          )}
                        >
                          <span className={cn("ml-3 w-7 h-7 rounded-full border-2 inline-flex items-center justify-center text-sm font-black transition-all", isSelected ? "bg-primary border-primary text-white" : "border-white/20 text-slate-500")}>
                            {String.fromCharCode(0x0627 + idx)}
                          </span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex justify-between">
                    <button onClick={() => goToQuestion(Math.max(0, currentQuestion - 1))} disabled={currentQuestion === 0} className="px-6 py-3 rounded-xl bg-white/5 text-white disabled:opacity-30 font-bold">
                      السابق
                    </button>
                    {currentQuestion === lesson.quiz.questions.length - 1 ? (
                      <button onClick={() => handleQuizSubmit()} disabled={submitQuiz.isPending} className="btn-accent px-10 py-3 rounded-xl">
                        {submitQuiz.isPending ? "جاري الإرسال..." : "إنهاء الامتحان ✓"}
                      </button>
                    ) : (
                      <button onClick={() => goToQuestion(currentQuestion + 1)} className="btn-primary px-10 py-3 rounded-xl">
                        التالي
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </StudentLayout>
  );
}
