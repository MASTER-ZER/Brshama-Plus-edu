import { AdminLayout } from "@/components/layout/AdminLayout";
import { useGetAdminUsers, useBanUser, useUnbanUser, getGetAdminUsersQueryKey } from "@workspace/api-client-react";
import { useAuthHeaders } from "@/hooks/use-auth";
import { ShieldBan, ShieldCheck } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export default function AdminUsers() {
  const headers = useAuthHeaders();
  const queryClient = useQueryClient();
  const { data: users, isLoading } = useGetAdminUsers({}, { ...headers });
  
  const banMutation = useBanUser({ ...headers });
  const unbanMutation = useUnbanUser({ ...headers });

  const toggleBan = async (id: number, currentlyBanned: boolean) => {
    try {
      if (currentlyBanned) await unbanMutation.mutateAsync({ userId: id });
      else await banMutation.mutateAsync({ userId: id });
      queryClient.invalidateQueries({ queryKey: getGetAdminUsersQueryKey() });
    } catch {
      alert("حدث خطأ");
    }
  };

  return (
    <AdminLayout>
      <h1 className="text-3xl font-bold text-white mb-8">إدارة الطلاب</h1>
      
      <div className="bg-black/40 border border-white/5 rounded-2xl overflow-hidden">
        <table className="w-full text-right">
          <thead className="bg-white/5 text-slate-400 text-sm">
            <tr>
              <th className="p-4 font-medium">الطالب</th>
              <th className="p-4 font-medium">الصف</th>
              <th className="p-4 font-medium">الاشتراكات</th>
              <th className="p-4 font-medium">تاريخ التسجيل</th>
              <th className="p-4 font-medium">الحالة</th>
              <th className="p-4 font-medium">إجراء</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {users?.map(u => (
              <tr key={u.id} className={`hover:bg-white/5 transition-colors ${u.isBanned ? 'opacity-50' : ''}`}>
                <td className="p-4">
                  <div className="font-bold text-white">{u.fullName || "بدون اسم"}</div>
                  <div className="text-xs text-slate-500">{u.email} • {u.phone}</div>
                </td>
                <td className="p-4 text-slate-300">{u.grade || "-"}</td>
                <td className="p-4">
                  <span className="bg-primary/20 text-primary px-3 py-1 rounded-full text-sm font-bold border border-primary/30">
                    {u.subscriptionsCount} مواد
                  </span>
                </td>
                <td className="p-4 text-slate-400 text-sm">{new Date(u.createdAt).toLocaleDateString('ar-EG')}</td>
                <td className="p-4">
                  {u.isBanned ? (
                    <span className="text-red-400 text-sm font-bold">محظور</span>
                  ) : (
                    <span className="text-green-400 text-sm font-bold">نشط</span>
                  )}
                </td>
                <td className="p-4">
                  <button 
                    onClick={() => toggleBan(u.id, u.isBanned)}
                    className={`p-2 rounded-lg transition-colors flex items-center gap-2 text-sm font-bold ${
                      u.isBanned 
                        ? 'bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white' 
                        : 'bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white'
                    }`}
                  >
                    {u.isBanned ? <><ShieldCheck className="w-4 h-4"/> فك الحظر</> : <><ShieldBan className="w-4 h-4"/> حظر</>}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
