import { useState } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { useAdminHeaders } from "@/hooks/use-admin-auth";
import {
  useGetAdminCourses, useCreateCourse, getGetAdminCoursesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, BookOpen, GraduationCap, DollarSign } from "lucide-react";
import { formatEGP } from "@/lib/utils";

const GRADES = [
  { label: "الصف الرابع الابتدائي", value: "grade4_primary" },
  { label: "الصف الخامس الابتدائي", value: "grade5_primary" },
  { label: "الصف السادس الابتدائي", value: "grade6_primary" },
  { label: "الصف الأول الإعدادي", value: "grade1_middle" },
  { label: "الصف الثاني الإعدادي", value: "grade2_middle" },
  { label: "الصف الثالث الإعدادي", value: "grade3_middle" },
  { label: "الصف الأول الثانوي", value: "grade1_high" },
  { label: "الصف الثاني الثانوي", value: "grade2_high" },
  { label: "الصف الثالث الثانوي", value: "grade3_high" },
];

const gradeLabel = (v: string) => GRADES.find((g) => g.value === v)?.label ?? v;

export default function Content() {
  const headers = useAdminHeaders();
  const queryClient = useQueryClient();
  const { data: courses, isLoading } = useGetAdminCourses({ ...headers });
  const createMutation = useCreateCourse({ ...headers });

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", price: 0, grade: "", teacherName: "" });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createMutation.mutateAsync({ data: form });
    queryClient.invalidateQueries({ queryKey: getGetAdminCoursesQueryKey() });
    setShowCreate(false);
    setForm({ name: "", description: "", price: 0, grade: "", teacherName: "" });
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-white">إدارة المحتوى</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="bg-primary hover:bg-primary/90 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 font-bold text-sm transition-all shadow-lg shadow-primary/20"
        >
          <Plus className="w-5 h-5" /> إضافة مادة
        </button>
      </div>

      {showCreate && (
        <div className="bg-black/50 border border-white/10 rounded-2xl p-6 mb-8">
          <h2 className="text-lg font-bold text-white mb-5">مادة جديدة</h2>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text" required placeholder="اسم المادة"
              className="bg-black/40 border border-white/10 rounded-xl p-3.5 text-white placeholder:text-slate-500 focus:outline-none focus:border-primary/50"
              value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <select
              required
              className="bg-black/40 border border-white/10 rounded-xl p-3.5 text-white focus:outline-none focus:border-primary/50"
              value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })}
            >
              <option value="" disabled>اختر الصف</option>
              {GRADES.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
            <input
              type="text" placeholder="اسم المعلم"
              className="bg-black/40 border border-white/10 rounded-xl p-3.5 text-white placeholder:text-slate-500 focus:outline-none focus:border-primary/50"
              value={form.teacherName} onChange={(e) => setForm({ ...form, teacherName: e.target.value })}
            />
            <input
              type="number" required placeholder="السعر (جنيه)" min={0}
              className="bg-black/40 border border-white/10 rounded-xl p-3.5 text-white placeholder:text-slate-500 focus:outline-none focus:border-primary/50"
              value={form.price} onChange={(e) => setForm({ ...form, price: +e.target.value })}
            />
            <textarea
              required placeholder="وصف المادة"
              className="bg-black/40 border border-white/10 rounded-xl p-3.5 text-white placeholder:text-slate-500 focus:outline-none focus:border-primary/50 col-span-1 md:col-span-2 h-24 resize-none"
              value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <div className="col-span-1 md:col-span-2 flex justify-end gap-3">
              <button type="button" onClick={() => setShowCreate(false)} className="px-5 py-2.5 rounded-xl text-slate-400 hover:bg-white/5 text-sm">إلغاء</button>
              <button type="submit" disabled={createMutation.isPending} className="bg-primary px-7 py-2.5 rounded-xl text-white font-bold text-sm disabled:opacity-60">حفظ</button>
            </div>
          </form>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => <div key={i} className="h-48 bg-white/5 rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses?.map((c) => (
            <div key={c.id} className="bg-black/40 border border-white/5 hover:border-white/15 rounded-2xl p-6 transition-all group">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-primary/15 text-primary rounded-xl border border-primary/20">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div className="text-right">
                  <div className="text-xl font-extrabold text-emerald-400">{formatEGP(c.price)}</div>
                </div>
              </div>
              <h3 className="text-lg font-bold text-white mb-1">{c.name}</h3>
              {c.teacherName && <p className="text-xs text-slate-500 mb-2">معلم: {c.teacherName}</p>}
              <p className="text-slate-400 text-sm mb-4 line-clamp-2">{c.description}</p>
              <div className="flex flex-wrap gap-2">
                <span className="text-xs bg-white/5 border border-white/10 px-2.5 py-1 rounded-full text-slate-300 flex items-center gap-1">
                  <GraduationCap className="w-3 h-3" /> {gradeLabel(c.grade ?? "")}
                </span>
                <span className="text-xs bg-white/5 border border-white/10 px-2.5 py-1 rounded-full text-slate-300">
                  {c.lessonsCount ?? 0} درس
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && courses?.length === 0 && (
        <div className="text-center py-20 text-slate-500">
          <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p>لا توجد مواد بعد. أضف أول مادة!</p>
        </div>
      )}
    </AdminLayout>
  );
}
