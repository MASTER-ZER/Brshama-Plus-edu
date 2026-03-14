import { AdminLayout } from "@/components/layout/AdminLayout";
import { useGetAdminCourses, useCreateCourse } from "@workspace/api-client-react";
import { useAuthHeaders } from "@/hooks/use-auth";
import { Plus, BookOpen, Edit2 } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetAdminCoursesQueryKey } from "@workspace/api-client-react";

export default function AdminContent() {
  const headers = useAuthHeaders();
  const queryClient = useQueryClient();
  const { data: courses, isLoading } = useGetAdminCourses({ ...headers });
  const createCourse = useCreateCourse({ ...headers });

  const [showCreate, setShowCreate] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '', price: 0, grade: '', teacherName: '' });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createCourse.mutateAsync({ data: formData });
    queryClient.invalidateQueries({ queryKey: getGetAdminCoursesQueryKey() });
    setShowCreate(false);
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-white">إدارة المحتوى (المواد)</h1>
        <button onClick={() => setShowCreate(true)} className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-xl flex items-center gap-2 font-bold transition-all">
          <Plus className="w-5 h-5" /> إضافة مادة جديدة
        </button>
      </div>

      {showCreate && (
        <div className="bg-black/40 border border-white/10 rounded-2xl p-6 mb-8 animate-in fade-in">
          <h2 className="text-xl font-bold text-white mb-4">إنشاء مادة جديدة</h2>
          <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4">
            <input type="text" placeholder="اسم المادة" required className="bg-black/50 border border-white/10 rounded-lg p-3 text-white" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
            <input type="text" placeholder="الصف (مثل: الصف الأول الثانوي)" required className="bg-black/50 border border-white/10 rounded-lg p-3 text-white" value={formData.grade} onChange={e => setFormData({...formData, grade: e.target.value})} />
            <input type="text" placeholder="اسم المعلم" className="bg-black/50 border border-white/10 rounded-lg p-3 text-white" value={formData.teacherName} onChange={e => setFormData({...formData, teacherName: e.target.value})} />
            <input type="number" placeholder="السعر" required className="bg-black/50 border border-white/10 rounded-lg p-3 text-white" value={formData.price} onChange={e => setFormData({...formData, price: +e.target.value})} />
            <textarea placeholder="وصف المادة" required className="bg-black/50 border border-white/10 rounded-lg p-3 text-white col-span-2 h-24" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
            <div className="col-span-2 flex justify-end gap-3 mt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="px-6 py-2 rounded-lg text-slate-400 hover:bg-white/5">إلغاء</button>
              <button type="submit" disabled={createCourse.isPending} className="bg-primary px-6 py-2 rounded-lg text-white font-bold">حفظ</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses?.map(course => (
          <div key={course.id} className="bg-black/40 border border-white/5 rounded-2xl p-6 hover:border-white/20 transition-all group">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-primary/20 text-primary rounded-xl">
                <BookOpen className="w-6 h-6" />
              </div>
              <button className="text-slate-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity">
                <Edit2 className="w-5 h-5" />
              </button>
            </div>
            <h3 className="text-xl font-bold text-white mb-1">{course.name}</h3>
            <p className="text-slate-400 text-sm mb-4 line-clamp-2">{course.description}</p>
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="text-xs bg-white/5 border border-white/10 px-2 py-1 rounded text-slate-300">{course.grade}</span>
              <span className="text-xs bg-white/5 border border-white/10 px-2 py-1 rounded text-slate-300">{course.price} ج.م</span>
              <span className="text-xs bg-white/5 border border-white/10 px-2 py-1 rounded text-slate-300">{course.lessonsCount} درس</span>
            </div>
            <button className="w-full bg-white/5 hover:bg-white/10 text-white font-bold py-2 rounded-lg transition-colors text-sm border border-white/10">
              إدارة الفصول والدروس
            </button>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}
