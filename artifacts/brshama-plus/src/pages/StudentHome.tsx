import { Link } from "wouter";
import { motion } from "framer-motion";
import { PlayCircle, CheckCircle } from "lucide-react";
import { useGetCourses } from "@workspace/api-client-react";
import { useAuth, useAuthHeaders } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { formatEGP } from "@/lib/utils";

export default function StudentHome() {
  const { user } = useAuth();
  const headers = useAuthHeaders();
  
  const { data: courses, isLoading } = useGetCourses(
    { grade: user?.grade || undefined },
    { ...headers, query: { enabled: !!user } }
  );

  return (
    <StudentLayout>
      <div className="mb-10 mt-4">
        <h2 className="text-3xl font-bold text-white mb-2">مواد {user?.grade || "صفك"}</h2>
        <p className="text-white/60">اختر المادة وابدأ رحلة التفوق</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64 text-white">جاري تحميل المواد...</div>
      ) : !courses?.length ? (
        <div className="glass-panel p-12 text-center rounded-3xl">
          <p className="text-xl text-white/60">لا توجد مواد متاحة حالياً لصفك الدراسي.</p>
        </div>
      ) : (
        <div className="relative w-full overflow-hidden pb-12 pt-8">
          {/* Netflix 3D Carousel Simulation via horizontal scroll and scale */}
          <div className="flex gap-6 lg:gap-10 overflow-x-auto snap-x snap-mandatory px-4 pb-16 pt-8 scrollbar-hide perspective-1000">
            {courses.map((course, idx) => (
              <motion.div
                key={course.id}
                initial={{ opacity: 0, y: 50, rotateY: 20 }}
                animate={{ opacity: 1, y: 0, rotateY: 0 }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="snap-center shrink-0 w-72 lg:w-80 relative group cursor-pointer preserve-3d"
              >
                <Link href={`/courses/${course.id}`}>
                  <div className="glass-card rounded-2xl overflow-hidden aspect-[3/4] relative transform transition-all duration-500 group-hover:scale-110 group-hover:-translate-y-4 group-hover:z-50 shadow-black/50 shadow-2xl">
                    
                    {course.thumbnailUrl ? (
                      <img src={course.thumbnailUrl} alt={course.name} className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-80 group-hover:opacity-100 transition-opacity" />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-tr from-primary to-blue-600 mix-blend-overlay opacity-50" />
                    )}
                    
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                    
                    <div className="absolute bottom-0 left-0 right-0 p-6">
                      {course.isSubscribed && (
                        <div className="inline-flex items-center gap-1.5 bg-green-500/20 text-green-300 border border-green-500/30 px-3 py-1 rounded-full text-xs font-bold mb-3 backdrop-blur-md">
                          <CheckCircle className="w-3.5 h-3.5" />
                          مشترك
                        </div>
                      )}
                      
                      <h3 className="text-2xl font-bold text-white mb-1 shadow-black drop-shadow-md">{course.name}</h3>
                      <p className="text-white/70 text-sm mb-4 line-clamp-2">{course.teacherName}</p>
                      
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-accent text-lg drop-shadow-md">{formatEGP(course.price)}</span>
                        <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-md group-hover:bg-primary group-hover:text-white transition-colors text-white">
                          <PlayCircle className="w-5 h-5" />
                        </div>
                      </div>
                    </div>

                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </StudentLayout>
  );
}
