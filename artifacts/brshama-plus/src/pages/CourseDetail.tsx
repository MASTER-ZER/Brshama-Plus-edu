import { useRoute, Link } from "wouter";
import { PlayCircle, Lock, CheckCircle, Clock } from "lucide-react";
import { useGetCourse } from "@workspace/api-client-react";
import { useAuthHeaders } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { formatEGP } from "@/lib/utils";

export default function CourseDetail() {
  const [, params] = useRoute("/courses/:id");
  const courseId = parseInt(params?.id || "0");
  const headers = useAuthHeaders();

  const { data: course, isLoading } = useGetCourse(courseId, { ...headers, query: { enabled: !!courseId } });

  if (isLoading) return <StudentLayout><div className="text-center text-white py-20">جاري التحميل...</div></StudentLayout>;
  if (!course) return <StudentLayout><div className="text-center text-white py-20">المادة غير موجودة</div></StudentLayout>;

  return (
    <StudentLayout>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Right Content - Units & Lessons */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel p-8 rounded-3xl mb-8">
            <h1 className="text-4xl font-bold text-white mb-4">{course.name}</h1>
            <p className="text-white/70 text-lg leading-relaxed mb-6">{course.description}</p>
            <div className="flex gap-4">
              <span className="bg-white/10 px-4 py-2 rounded-lg text-sm text-white border border-white/5">المعلم: {course.teacherName}</span>
              <span className="bg-white/10 px-4 py-2 rounded-lg text-sm text-white border border-white/5">الدروس: {course.lessonsCount}</span>
            </div>
          </div>

          <h3 className="text-2xl font-bold text-white mb-6">محتوى المادة</h3>
          
          <div className="space-y-4">
            {course.units.map(unit => (
              <div key={unit.id} className="glass-card rounded-2xl overflow-hidden">
                <div className="bg-black/20 p-5 border-b border-white/5">
                  <h4 className="text-xl font-bold text-white">{unit.name}</h4>
                </div>
                <div className="p-2">
                  {unit.lessons.map((lesson, idx) => {
                    const isAccessible = course.isSubscribed;
                    const LessonWrapper = isAccessible ? Link : "div";
                    
                    return (
                      <LessonWrapper
                        key={lesson.id}
                        href={`/lessons/${lesson.id}`}
                        className={`flex items-center p-4 rounded-xl transition-all ${isAccessible ? 'hover:bg-white/5 cursor-pointer group' : 'opacity-60 cursor-not-allowed'}`}
                      >
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ml-4 ${isAccessible ? 'bg-primary/20 text-primary group-hover:bg-primary group-hover:text-white' : 'bg-white/5 text-white/40'}`}>
                          {isAccessible ? <PlayCircle className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                        </div>
                        <div className="flex-1">
                          <h5 className="text-white font-bold text-lg mb-1">{idx + 1}. {lesson.title}</h5>
                          {lesson.description && <p className="text-white/50 text-sm line-clamp-1">{lesson.description}</p>}
                        </div>
                        {lesson.hasQuiz && (
                          <div className="bg-accent/10 text-accent border border-accent/20 px-3 py-1 rounded-full text-xs font-bold">
                            امتحان
                          </div>
                        )}
                      </LessonWrapper>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Left Content - Sticky Purchase Card */}
        <div className="lg:col-span-1">
          <div className="sticky top-28 glass-panel p-6 rounded-3xl">
            <div className="aspect-video rounded-xl bg-black/40 overflow-hidden mb-6 relative">
              {course.thumbnailUrl ? (
                <img src={course.thumbnailUrl} alt={course.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-primary/50 to-blue-600/50" />
              )}
            </div>
            
            <div className="text-center mb-6">
              <span className="text-3xl font-extrabold text-accent">{formatEGP(course.price)}</span>
            </div>

            {course.isSubscribed ? (
              <div className="bg-green-500/20 text-green-300 border border-green-500/30 rounded-xl p-4 flex items-center justify-center gap-2 font-bold text-lg">
                <CheckCircle className="w-6 h-6" />
                أنت مشترك في هذه المادة
              </div>
            ) : (
              <Link href={`/payment/${course.id}`}>
                <button className="btn-primary w-full text-xl shadow-[0_0_20px_rgba(124,58,237,0.4)]">
                  اشترك الآن
                </button>
              </Link>
            )}

            <div className="mt-6 space-y-3 text-sm text-white/60">
              <div className="flex items-center gap-2"><Clock className="w-4 h-4" /> وصول لامحدود للمحتوى حتى الامتحان</div>
              <div className="flex items-center gap-2"><Lock className="w-4 h-4" /> دفع آمن عبر فودافون كاش / إنستاباي</div>
            </div>
          </div>
        </div>

      </div>
    </StudentLayout>
  );
}
