import { useEffect, useState } from "react";
import { Link } from "wouter";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { useAuthHeaders } from "@/hooks/use-auth";
import { BookOpen, Calendar, ChevronLeft, GraduationCap, Loader2, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";

type Subscription = {
  id: number; courseId: number; courseName: string;
  expiresAt: string | null; isActive: boolean;
};

export default function StudentSubscriptions() {
  const headers = useAuthHeaders();
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    fetch("/api/student/subscriptions", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => { setSubs(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const formatDate = (iso: string | null) => {
    if (!iso) return "غير محدد";
    return new Date(iso).toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });
  };

  const isExpired = (iso: string | null) => iso && new Date(iso) < new Date();

  return (
    <StudentLayout>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <div className="w-14 h-14 rounded-2xl bg-primary/20 border border-primary/30 flex items-center justify-center">
            <ShoppingBag className="w-7 h-7 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-white">اشتراكاتي</h1>
            <p className="text-slate-400">المواد المشترك فيها حالياً</p>
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
          </div>
        )}

        {!loading && subs.length === 0 && (
          <div className="glass-panel rounded-3xl p-16 text-center">
            <div className="text-7xl mb-6">📚</div>
            <h2 className="text-2xl font-bold text-white mb-3">لا توجد اشتراكات بعد</h2>
            <p className="text-slate-400 mb-8">اشترك في مادة لتبدأ رحلة تعلمك</p>
            <Link href="/home" className="btn-primary px-10 py-3 inline-flex items-center gap-2">
              <BookOpen className="w-5 h-5" /> استعرض المواد
            </Link>
          </div>
        )}

        <div className="grid gap-4">
          {subs.map(sub => {
            const expired = isExpired(sub.expiresAt);
            return (
              <Link key={sub.id} href={`/courses/${sub.courseId}`}>
                <div className={cn(
                  "glass-panel rounded-2xl p-6 flex items-center justify-between gap-4 cursor-pointer hover:bg-white/5 transition-all border",
                  expired ? "border-red-500/20" : "border-white/5 hover:border-primary/30"
                )}>
                  <div className="flex items-center gap-5">
                    <div className={cn(
                      "w-14 h-14 rounded-xl flex items-center justify-center shrink-0 border",
                      expired ? "bg-red-500/10 border-red-500/20" : "bg-primary/15 border-primary/20"
                    )}>
                      <GraduationCap className={cn("w-7 h-7", expired ? "text-red-400" : "text-primary")} />
                    </div>
                    <div>
                      <h3 className="text-white font-bold text-lg">{sub.courseName}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <Calendar className="w-4 h-4 text-slate-500" />
                        <span className={cn("text-sm", expired ? "text-red-400" : "text-slate-400")}>
                          {expired ? "انتهى الاشتراك" : "ينتهي:"} {formatDate(sub.expiresAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-bold border",
                      expired ? "bg-red-500/10 text-red-400 border-red-500/20" : "bg-green-500/10 text-green-400 border-green-500/20"
                    )}>
                      {expired ? "منتهي" : "نشط ✓"}
                    </span>
                    <ChevronLeft className="w-5 h-5 text-slate-500" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </StudentLayout>
  );
}
