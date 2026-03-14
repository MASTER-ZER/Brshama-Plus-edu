import { useState, useRef, useEffect } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { PlayCircle, CheckCircle, ChevronLeft, ChevronRight, BookOpen, Clock } from "lucide-react";
import { useGetCourses } from "@workspace/api-client-react";
import { useAuth, useAuthHeaders } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { formatEGP, cn } from "@/lib/utils";

export default function StudentHome() {
  const { user } = useAuth();
  const headers = useAuthHeaders();

  const { data: courses, isLoading } = useGetCourses(
    { grade: user?.grade || undefined },
    { ...headers, query: { enabled: !!user } }
  );

  const [activeIdx, setActiveIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const list = courses || [];
  const count = list.length;

  const prev = () => setActiveIdx(i => (i - 1 + count) % count);
  const next = () => setActiveIdx(i => (i + 1) % count);

  useEffect(() => {
    if (count <= 1) return;
    const interval = setInterval(() => setActiveIdx(i => (i + 1) % count), 5000);
    return () => clearInterval(interval);
  }, [count]);

  // keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [count]);

  const getPosition = (idx: number) => {
    const diff = ((idx - activeIdx) % count + count) % count;
    if (diff === 0) return "center";
    if (diff === 1 || diff === count - (count - 1)) return "right";
    if (diff === count - 1) return "left";
    if (diff <= count / 2) return "far-right";
    return "far-left";
  };

  return (
    <StudentLayout>
      <div className="mb-8 mt-4">
        <h2 className="text-3xl font-bold text-white mb-1">
          مواد {user?.grade?.replace(/الثالث الثانوي - |الثاني الثانوي - /g, "") || "صفك"}
        </h2>
        <p className="text-white/50">اختر المادة وابدأ رحلة التفوق</p>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <div className="w-16 h-16 rounded-full border-4 border-primary/30 border-t-primary animate-spin" />
          <p className="text-white/40">جاري تحميل المواد...</p>
        </div>
      ) : !list.length ? (
        <div className="glass-panel p-16 text-center rounded-3xl">
          <BookOpen className="w-16 h-16 text-white/20 mx-auto mb-4" />
          <p className="text-xl text-white/50">لا توجد مواد متاحة حالياً لصفك الدراسي.</p>
          <p className="text-white/30 mt-2 text-sm">سيتم إضافة المواد قريباً</p>
        </div>
      ) : list.length === 1 ? (
        // Single course — show as a big card
        <div className="flex justify-center">
          <Link href={`/courses/${list[0].id}`}>
            <CourseCard course={list[0]} position="center" />
          </Link>
        </div>
      ) : (
        <>
          {/* 3D Carousel */}
          <div
            ref={containerRef}
            className="relative h-[520px] flex items-center justify-center overflow-hidden"
            style={{ perspective: "1200px" }}
          >
            {list.map((course, idx) => {
              const pos = getPosition(idx);
              return (
                <CarouselCard
                  key={course.id}
                  course={course}
                  position={pos}
                  isActive={idx === activeIdx}
                  onClick={() => {
                    if (idx === activeIdx) return; // let Link handle it
                    setActiveIdx(idx);
                  }}
                />
              );
            })}
          </div>

          {/* Arrow Controls */}
          <div className="flex items-center justify-center gap-6 mt-2">
            <button onClick={prev}
              className="w-12 h-12 rounded-full glass-card border border-white/10 flex items-center justify-center text-white hover:border-primary/50 hover:text-primary transition-all">
              <ChevronRight className="w-6 h-6" />
            </button>

            {/* Dots */}
            <div className="flex gap-2">
              {list.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActiveIdx(i)}
                  className={cn(
                    "rounded-full transition-all",
                    i === activeIdx ? "bg-primary w-8 h-2.5" : "bg-white/20 w-2.5 h-2.5 hover:bg-white/40"
                  )}
                />
              ))}
            </div>

            <button onClick={next}
              className="w-12 h-12 rounded-full glass-card border border-white/10 flex items-center justify-center text-white hover:border-primary/50 hover:text-primary transition-all">
              <ChevronLeft className="w-6 h-6" />
            </button>
          </div>

          {/* Active course info */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeIdx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="mt-8 text-center"
            >
              <Link href={`/courses/${list[activeIdx].id}`}>
                <div className="inline-block">
                  <h3 className="text-2xl font-extrabold text-white mb-1 hover:text-primary transition-colors">
                    {list[activeIdx].name}
                  </h3>
                  {list[activeIdx].teacherName && (
                    <p className="text-white/50 text-sm mb-3">👨‍🏫 {list[activeIdx].teacherName}</p>
                  )}
                  <div className="flex items-center justify-center gap-4">
                    {list[activeIdx].isSubscribed ? (
                      <span className="flex items-center gap-2 bg-green-500/20 text-green-300 border border-green-500/30 px-5 py-2 rounded-full font-bold text-sm">
                        <CheckCircle className="w-4 h-4" /> مشترك — ابدأ التعلم
                      </span>
                    ) : (
                      <>
                        <span className="text-accent font-black text-xl">{formatEGP(list[activeIdx].price)}</span>
                        <span className="bg-primary/20 text-primary border border-primary/30 px-5 py-2 rounded-full font-bold text-sm hover:bg-primary hover:text-white transition-all">
                          اشترك الآن
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </Link>
            </motion.div>
          </AnimatePresence>
        </>
      )}
    </StudentLayout>
  );
}

// ─── Course Card Types ─────────────────────────────────────────────────────────

type CourseItem = { id: number; name: string; teacherName?: string; price: number; thumbnailUrl?: string; isSubscribed: boolean; lessonsCount?: number };
type Position = "center" | "left" | "right" | "far-left" | "far-right";

function CourseCard({ course, position }: { course: CourseItem; position: Position }) {
  return (
    <div className="glass-card rounded-2xl overflow-hidden w-64 aspect-[3/4] relative shadow-2xl">
      {course.thumbnailUrl ? (
        <img src={course.thumbnailUrl} alt={course.name} className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-tr from-primary/60 to-purple-600/60" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-5">
        {course.isSubscribed && (
          <div className="inline-flex items-center gap-1 bg-green-500/25 text-green-300 border border-green-500/30 px-2.5 py-0.5 rounded-full text-xs font-bold mb-2">
            <CheckCircle className="w-3 h-3" /> مشترك
          </div>
        )}
        <h3 className="text-xl font-bold text-white leading-tight">{course.name}</h3>
        {course.teacherName && <p className="text-white/60 text-xs mt-1">{course.teacherName}</p>}
        <div className="flex items-center justify-between mt-3">
          <span className="text-accent font-black">{formatEGP(course.price)}</span>
          <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center backdrop-blur-sm border border-white/10">
            <PlayCircle className="w-4 h-4 text-white" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Carousel Card with 3D Transform ──────────────────────────────────────────

function CarouselCard({ course, position, isActive, onClick }: {
  course: CourseItem; position: Position; isActive: boolean; onClick: () => void;
}) {
  const transforms: Record<Position, { x: number; z: number; rotY: number; scale: number; opacity: number; zIndex: number }> = {
    center:    { x: 0,     z: 0,    rotY: 0,   scale: 1,     opacity: 1,    zIndex: 10 },
    left:      { x: -280,  z: -150, rotY: 30,  scale: 0.82,  opacity: 0.7,  zIndex: 5  },
    right:     { x: 280,   z: -150, rotY: -30, scale: 0.82,  opacity: 0.7,  zIndex: 5  },
    "far-left":  { x: -500, z: -300, rotY: 45,  scale: 0.6,  opacity: 0.25, zIndex: 2  },
    "far-right": { x: 500,  z: -300, rotY: -45, scale: 0.6,  opacity: 0.25, zIndex: 2  },
  };

  const t = transforms[position];

  if (isActive) {
    return (
      <motion.div
        layout
        style={{ zIndex: t.zIndex }}
        className="absolute cursor-pointer"
        animate={{
          x: t.x, scale: t.scale, opacity: t.opacity,
          rotateY: t.rotY, translateZ: t.z,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        <Link href={`/courses/${course.id}`}>
          <div className="relative group">
            <div className="absolute -inset-3 bg-primary/25 rounded-3xl blur-xl opacity-100 transition-opacity" />
            <div className="absolute -inset-0.5 bg-gradient-to-br from-primary/60 to-purple-500/40 rounded-2xl opacity-70" />
            <CourseCard course={course} position={position} />
          </div>
        </Link>
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      style={{ zIndex: t.zIndex, cursor: "pointer" }}
      className="absolute"
      animate={{
        x: t.x, scale: t.scale, opacity: t.opacity,
        rotateY: t.rotY, translateZ: t.z,
      }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      onClick={onClick}
    >
      <CourseCard course={course} position={position} />
    </motion.div>
  );
}
