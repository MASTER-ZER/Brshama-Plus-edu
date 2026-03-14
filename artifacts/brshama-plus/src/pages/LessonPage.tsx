import { useState } from "react";
import { useRoute } from "wouter";
import YouTube from "react-youtube";
import { useGetLesson, useSubmitQuiz } from "@workspace/api-client-react";
import { useAuthHeaders } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { WatermarkOverlay } from "@/components/ui/watermark";
import { cn } from "@/lib/utils";
import { ChevronRight, ChevronLeft, CheckCircle, Clock } from "lucide-react";

export default function LessonPage() {
  const [, params] = useRoute("/lessons/:id");
  const lessonId = parseInt(params?.id || "0");
  const headers = useAuthHeaders();

  const { data: lesson, isLoading } = useGetLesson(lessonId, { ...headers, query: { enabled: !!lessonId } });
  
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [activeTab, setActiveTab] = useState<'video' | 'slides' | 'quiz'>('video');
  const [currentSlide, setCurrentSlide] = useState(0);

  // Quiz State
  const [quizStarted, setQuizStarted] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const submitQuiz = useSubmitQuiz({ ...headers });

  if (isLoading) return <StudentLayout><div className="text-center text-white py-20">جاري التحميل...</div></StudentLayout>;
  if (!lesson) return <StudentLayout><div className="text-center text-white py-20">الدرس غير متاح</div></StudentLayout>;

  // Extract YT ID safely
  const ytMatch = lesson.videoUrl?.match(/(?:v=|\/)([0-9A-Za-z_-]{11}).*/);
  const ytId = ytMatch ? ytMatch[1] : null;

  const handleQuizSubmit = async () => {
    if (!lesson.quiz) return;
    const submission = {
      answers: Object.entries(answers).map(([qId, ans]) => ({
        questionId: parseInt(qId),
        selectedIndex: ans,
        timeTaken: 10 // Mock time taken per question for UI simplicity
      }))
    };
    try {
      const result = await submitQuiz.mutateAsync({ quizId: lesson.quiz.id, data: submission });
      alert(`نتيجتك: ${result.score}%`);
      // In a real app, transition to a dedicated result view
    } catch {
      alert("حدث خطأ أثناء الإرسال");
    }
  };

  return (
    <StudentLayout hideNav={isFocusMode}>
      
      {/* Focus Mode Overlay Background */}
      {isFocusMode && (
        <div className="fixed inset-0 bg-black z-40 transition-opacity duration-500" />
      )}

      <div className={cn("transition-all duration-500", isFocusMode ? "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black" : "mt-6")}>
        
        {!isFocusMode && (
          <div className="flex gap-4 mb-6 bg-black/20 p-2 rounded-2xl w-fit mx-auto border border-white/5">
            <button onClick={() => setActiveTab('video')} className={cn("px-6 py-2.5 rounded-xl font-bold transition-all", activeTab === 'video' ? 'bg-primary text-white shadow-lg' : 'text-white/60 hover:text-white')}>الفيديو</button>
            <button onClick={() => setActiveTab('slides')} className={cn("px-6 py-2.5 rounded-xl font-bold transition-all", activeTab === 'slides' ? 'bg-primary text-white shadow-lg' : 'text-white/60 hover:text-white')}>المذكرات</button>
            {lesson.quiz && (
              <button onClick={() => setActiveTab('quiz')} className={cn("px-6 py-2.5 rounded-xl font-bold transition-all", activeTab === 'quiz' ? 'bg-accent text-black shadow-lg' : 'text-white/60 hover:text-white')}>الامتحان</button>
            )}
          </div>
        )}

        <div className={cn("w-full max-w-6xl mx-auto", isFocusMode && "h-full w-full max-w-[100vw] px-0")}>
          
          {/* VIDEO TAB */}
          {activeTab === 'video' && ytId && (
            <div className={cn("rounded-3xl overflow-hidden bg-black shadow-2xl relative transition-all duration-500", isFocusMode ? "h-full w-full rounded-none" : "aspect-video")}>
              <YouTube 
                videoId={ytId}
                className="w-full h-full absolute inset-0"
                opts={{ width: '100%', height: '100%', playerVars: { autoplay: 0, modestbranding: 1, rel: 0 } }}
                onPlay={() => setIsFocusMode(true)}
                onPause={() => setIsFocusMode(false)}
                onEnd={() => setIsFocusMode(false)}
              />
              {isFocusMode && (
                <button onClick={() => setIsFocusMode(false)} className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white backdrop-blur px-4 py-2 rounded-lg z-50 border border-white/20">
                  إنهاء وضع التركيز
                </button>
              )}
            </div>
          )}

          {/* SLIDES TAB (PROTECTED) */}
          {activeTab === 'slides' && (
            <div className="glass-panel p-4 md:p-8 rounded-3xl relative min-h-[60vh] flex flex-col items-center justify-center">
              {lesson.slides && lesson.slides.length > 0 ? (
                <>
                  <div 
                    className="relative w-full max-w-4xl aspect-[4/3] bg-black/50 rounded-xl overflow-hidden shadow-2xl"
                    onContextMenu={e => e.preventDefault()}
                    style={{ WebkitUserDrag: 'none', userSelect: 'none' }}
                  >
                    <WatermarkOverlay />
                    <img 
                      src={lesson.slides[currentSlide].url} 
                      alt={`Slide ${currentSlide + 1}`}
                      className="w-full h-full object-contain pointer-events-none"
                    />
                  </div>
                  
                  <div className="flex items-center gap-6 mt-8">
                    <button 
                      onClick={() => setCurrentSlide(prev => Math.max(0, prev - 1))}
                      disabled={currentSlide === 0}
                      className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center disabled:opacity-30 text-white border border-white/10"
                    >
                      <ChevronRight className="w-6 h-6" />
                    </button>
                    <span className="text-white font-bold bg-black/40 px-6 py-2 rounded-full border border-white/5">
                      {currentSlide + 1} / {lesson.slides.length}
                    </span>
                    <button 
                      onClick={() => setCurrentSlide(prev => Math.min(lesson.slides.length - 1, prev + 1))}
                      disabled={currentSlide === lesson.slides.length - 1}
                      className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center disabled:opacity-30 text-white border border-white/10"
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-white/50 text-xl">لا توجد مذكرات لهذا الدرس</div>
              )}
            </div>
          )}

          {/* QUIZ TAB */}
          {activeTab === 'quiz' && lesson.quiz && (
            <div className="glass-panel p-8 rounded-3xl max-w-3xl mx-auto">
              {!quizStarted ? (
                <div className="text-center py-12">
                  <h2 className="text-3xl font-bold text-white mb-4">{lesson.quiz.title}</h2>
                  <div className="flex justify-center gap-6 mb-8">
                    <div className="flex items-center gap-2 text-white/70"><Clock className="w-5 h-5"/> {lesson.quiz.timeLimitMinutes} دقيقة</div>
                    <div className="flex items-center gap-2 text-white/70"><CheckCircle className="w-5 h-5"/> {lesson.quiz.questions.length} أسئلة</div>
                  </div>
                  <button onClick={() => setQuizStarted(true)} className="btn-accent text-xl px-12">ابدأ الامتحان الآن</button>
                </div>
              ) : (
                <div>
                  <div className="flex justify-between items-center mb-8 border-b border-white/10 pb-4">
                    <span className="text-white font-bold text-lg">سؤال {currentQuestion + 1} من {lesson.quiz.questions.length}</span>
                    <span className="bg-red-500/20 text-red-300 px-4 py-1.5 rounded-full font-bold border border-red-500/30 flex items-center gap-2">
                      <Clock className="w-4 h-4"/> مؤقت شغال
                    </span>
                  </div>

                  <h3 className="text-2xl text-white font-bold mb-8 leading-relaxed">
                    {lesson.quiz.questions[currentQuestion].text}
                  </h3>

                  <div className="space-y-4">
                    {lesson.quiz.questions[currentQuestion].options.map((opt, idx) => {
                      const qId = lesson.quiz!.questions[currentQuestion].id;
                      const isSelected = answers[qId] === idx;
                      return (
                        <button
                          key={idx}
                          onClick={() => setAnswers(prev => ({...prev, [qId]: idx}))}
                          className={cn(
                            "w-full text-right p-5 rounded-xl border-2 transition-all font-bold text-lg",
                            isSelected 
                              ? "bg-primary/20 border-primary text-white" 
                              : "bg-black/20 border-white/5 text-white/80 hover:bg-white/5 hover:border-white/20"
                          )}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-10 flex justify-between">
                    <button 
                      onClick={() => setCurrentQuestion(p => Math.max(0, p - 1))}
                      disabled={currentQuestion === 0}
                      className="px-6 py-3 rounded-xl bg-white/5 text-white disabled:opacity-30 font-bold"
                    >
                      السابق
                    </button>
                    
                    {currentQuestion === lesson.quiz.questions.length - 1 ? (
                      <button onClick={handleQuizSubmit} disabled={submitQuiz.isPending} className="btn-accent px-10">
                        {submitQuiz.isPending ? 'جاري الإرسال...' : 'إنهاء الامتحان'}
                      </button>
                    ) : (
                      <button onClick={() => setCurrentQuestion(p => p + 1)} className="btn-primary px-10">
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
