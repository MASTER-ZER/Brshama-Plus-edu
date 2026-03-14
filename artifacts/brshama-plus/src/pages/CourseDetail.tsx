import { useState } from "react";
import { useRoute, Link, useLocation } from "wouter";
import { PlayCircle, Lock, CheckCircle, ChevronDown, ChevronRight, Calendar, Folder, BookOpen } from "lucide-react";
import { useGetCourse } from "@workspace/api-client-react";
import { useAuthHeaders } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { formatEGP, cn } from "@/lib/utils";

type TreeNode = {
  id: number;
  name: string;
  unitType: string;
  price: number;
  semester?: number;
  isSubscribed: boolean;
  isAccessible: boolean;
  children: TreeNode[];
  lessons: {
    id: number; title: string; description?: string;
    hasQuiz: boolean; videoUrl?: string; videoThumbnail?: string;
  }[];
};

// ─── Lesson Row ────────────────────────────────────────────────────────────────

function LessonRow({ lesson, accessible }: { lesson: TreeNode["lessons"][0]; accessible: boolean }) {
  if (accessible) {
    return (
      <Link href={`/lessons/${lesson.id}`}>
        <div className="flex items-center p-3 rounded-xl hover:bg-white/5 cursor-pointer group transition-all">
          <div className="w-8 h-8 rounded-full bg-primary/20 text-primary group-hover:bg-primary group-hover:text-white flex items-center justify-center shrink-0 ml-3 transition-all">
            <PlayCircle className="w-4 h-4" />
          </div>
          <span className="text-white/90 font-medium flex-1 text-sm">{lesson.title}</span>
          {lesson.hasQuiz && (
            <span className="bg-accent/15 text-accent border border-accent/20 px-2 py-0.5 rounded-full text-xs font-bold">امتحان</span>
          )}
        </div>
      </Link>
    );
  }
  return (
    <div className="flex items-center p-3 rounded-xl opacity-50 cursor-not-allowed">
      <div className="w-8 h-8 rounded-full bg-white/5 text-white/40 flex items-center justify-center shrink-0 ml-3">
        <Lock className="w-3.5 h-3.5" />
      </div>
      <span className="text-white/50 text-sm flex-1">{lesson.title}</span>
    </div>
  );
}

// ─── Folder Node (collapsible) ─────────────────────────────────────────────────

function FolderNode({ node, accessible }: { node: TreeNode; accessible: boolean }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="border border-white/5 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-2 px-4 py-3 bg-black/20 hover:bg-black/30 transition-all text-left"
      >
        {open ? <ChevronDown className="w-4 h-4 text-white/40" /> : <ChevronRight className="w-4 h-4 text-white/40" />}
        <Folder className="w-4 h-4 text-yellow-400/70" />
        <span className="text-white/80 font-bold text-sm flex-1">{node.name}</span>
        <span className="text-white/30 text-xs">{node.lessons.length} درس</span>
      </button>
      {open && (
        <div className="px-2 py-1">
          {node.children.map(child => (
            child.unitType === "folder"
              ? <FolderNode key={child.id} node={child} accessible={accessible} />
              : null
          ))}
          {node.lessons.map(l => (
            <LessonRow key={l.id} lesson={l} accessible={accessible} />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Month Card ────────────────────────────────────────────────────────────────

function MonthCard({ month, courseId }: { month: TreeNode; courseId: number }) {
  const [, setLocation] = useLocation();
  const [expanded, setExpanded] = useState(false);
  const lessonCount = countLessons(month);

  function countLessons(n: TreeNode): number {
    return n.lessons.length + n.children.reduce((a, c) => a + countLessons(c), 0);
  }

  return (
    <div className={cn(
      "glass-card rounded-2xl overflow-hidden transition-all",
      month.isSubscribed ? "border-primary/20" : ""
    )}>
      {/* Month header */}
      <button
        onClick={() => month.isAccessible ? setExpanded(e => !e) : setLocation(`/payment/${courseId}/${month.id}`)}
        className="w-full flex items-center gap-4 p-5 text-right hover:bg-white/5 transition-all"
      >
        <div className={cn(
          "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0",
          month.isSubscribed
            ? "bg-primary/20 text-primary"
            : "bg-white/5 text-white/40"
        )}>
          {month.isSubscribed
            ? <BookOpen className="w-5 h-5" />
            : <Lock className="w-5 h-5" />
          }
        </div>

        <div className="flex-1">
          <h4 className="text-white font-bold text-lg">{month.name}</h4>
          <p className="text-white/50 text-sm mt-0.5">{lessonCount} درس</p>
        </div>

        {month.isSubscribed ? (
          expanded
            ? <ChevronDown className="w-5 h-5 text-white/40 shrink-0" />
            : <ChevronRight className="w-5 h-5 text-white/40 shrink-0" />
        ) : (
          <div className="flex flex-col items-end shrink-0">
            <span className="text-accent font-extrabold text-xl">{formatEGP(month.price)}</span>
            <span className="text-xs text-white/40 bg-white/5 px-3 py-1 rounded-full mt-1 border border-white/10">اشترك الآن</span>
          </div>
        )}
      </button>

      {/* Month content — lessons & folders */}
      {expanded && month.isAccessible && (
        <div className="px-4 pb-4 space-y-2">
          {/* Direct lessons */}
          {month.lessons.map(l => (
            <LessonRow key={l.id} lesson={l} accessible={true} />
          ))}
          {/* Sub-folders */}
          {month.children.map(child =>
            child.unitType === "folder"
              ? <FolderNode key={child.id} node={child} accessible={true} />
              : null
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function CourseDetail() {
  const [, params] = useRoute("/courses/:id");
  const courseId = parseInt(params?.id || "0");
  const headers = useAuthHeaders();
  const [activeSemester, setActiveSemester] = useState<number>(1);

  const { data: course, isLoading } = useGetCourse(courseId, { ...headers, query: { enabled: !!courseId } });

  if (isLoading) return (
    <StudentLayout>
      <div className="flex items-center justify-center py-32 text-white/40">جاري التحميل...</div>
    </StudentLayout>
  );
  if (!course) return (
    <StudentLayout>
      <div className="text-center text-white py-20">المادة غير موجودة</div>
    </StudentLayout>
  );

  // Get semesters from tree
  const tree = (course as any).tree as TreeNode[] | undefined;
  const hasSemesters = tree && tree.some(n => n.unitType === "semester");
  const semesters = hasSemesters ? tree!.filter(n => n.unitType === "semester") : [];

  // Months for active semester
  const activeSemNode = semesters.find(s => s.semester === activeSemester);
  const months = activeSemNode ? activeSemNode.children.filter(n => n.unitType === "month") : [];

  // If no semester hierarchy, fall back to flat units view
  const flatUnits = (course as any).units as any[] | undefined || [];

  return (
    <StudentLayout>
      <div className="max-w-5xl mx-auto">

        {/* Course Header */}
        <div className="glass-panel rounded-3xl p-8 mb-8 relative overflow-hidden">
          <div className="absolute -top-20 -right-20 w-56 h-56 bg-primary/20 rounded-full blur-[80px] pointer-events-none" />
          <div className="flex gap-6 items-start relative">
            {course.thumbnailUrl && (
              <img src={course.thumbnailUrl} alt={course.name}
                className="w-24 h-24 rounded-2xl object-cover border border-white/10 shrink-0 hidden sm:block" />
            )}
            <div className="flex-1">
              <h1 className="text-3xl font-extrabold text-white mb-2">{course.name}</h1>
              {course.description && (
                <p className="text-white/60 text-lg leading-relaxed mb-4">{course.description}</p>
              )}
              <div className="flex flex-wrap gap-3">
                {course.teacherName && (
                  <span className="bg-white/10 px-4 py-1.5 rounded-full text-sm text-white border border-white/5">
                    👨‍🏫 {course.teacherName}
                  </span>
                )}
                <span className="bg-white/10 px-4 py-1.5 rounded-full text-sm text-white border border-white/5">
                  📚 {course.lessonsCount} درس
                </span>
                {course.isSubscribed && (
                  <span className="bg-green-500/20 text-green-300 border border-green-500/30 px-4 py-1.5 rounded-full text-sm font-bold flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4" /> مشترك
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {hasSemesters ? (
          <>
            {/* Semester Tabs */}
            <div className="flex gap-3 mb-6">
              {semesters.map(sem => (
                <button
                  key={sem.id}
                  onClick={() => setActiveSemester(sem.semester ?? 1)}
                  className={cn(
                    "flex-1 py-3.5 px-6 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 border",
                    activeSemester === (sem.semester ?? 1)
                      ? "bg-primary/30 border-primary text-white shadow-[0_0_20px_rgba(14,165,233,0.25)]"
                      : "border-white/10 text-white/50 hover:text-white hover:border-white/30 bg-white/5"
                  )}
                >
                  <Calendar className="w-4 h-4" />
                  {sem.name}
                </button>
              ))}
            </div>

            {/* Month Cards */}
            {months.length > 0 ? (
              <div className="space-y-4">
                {months.map(month => (
                  <MonthCard key={month.id} month={month} courseId={courseId} />
                ))}
              </div>
            ) : (
              <div className="text-center text-white/40 py-16 glass-card rounded-2xl">
                لا يوجد محتوى في هذا الفصل بعد
              </div>
            )}
          </>
        ) : (
          /* Fallback: flat units view */
          <div className="space-y-4">
            {flatUnits.map((unit: any) => (
              <div key={unit.id} className="glass-card rounded-2xl overflow-hidden">
                <div className="bg-black/20 px-5 py-4 border-b border-white/5 flex items-center justify-between">
                  <h4 className="text-white font-bold text-lg">{unit.name}</h4>
                  {!course.isSubscribed && unit.price > 0 && (
                    <span className="text-accent font-bold">{formatEGP(unit.price)}</span>
                  )}
                </div>
                <div className="p-2">
                  {unit.lessons.map((lesson: any) => (
                    <LessonRow key={lesson.id} lesson={lesson} accessible={course.isSubscribed || unit.isSubscribed} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Purchase card (if not subscribed course-wide) */}
        {!course.isSubscribed && !hasSemesters && (
          <div className="glass-panel rounded-3xl p-6 mt-8">
            <div className="text-center">
              <span className="text-4xl font-extrabold text-accent">{formatEGP(course.price)}</span>
              <p className="text-white/50 mt-2 mb-5">للوصول لجميع محتوى المادة</p>
              <Link href={`/payment/${courseId}`}>
                <button className="btn-primary px-10 py-3.5 text-lg">اشترك الآن</button>
              </Link>
            </div>
          </div>
        )}

      </div>
    </StudentLayout>
  );
}
