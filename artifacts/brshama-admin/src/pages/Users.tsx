import { AdminLayout } from "@/components/AdminLayout";
import { useAdminHeaders } from "@/hooks/use-admin-auth";
import { useGetAdminUsers, useBanUser, useUnbanUser, getGetAdminUsersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ShieldBan, ShieldCheck, Search } from "lucide-react";
import { useState } from "react";

export default function Users() {
  const headers = useAdminHeaders();
  const queryClient = useQueryClient();
  const { data: users, isLoading } = useGetAdminUsers({}, { ...headers });
  const banMutation = useBanUser({ ...headers });
  const unbanMutation = useUnbanUser({ ...headers });
  const [search, setSearch] = useState("");

  const toggleBan = async (id: number, banned: boolean) => {
    try {
      if (banned) await unbanMutation.mutateAsync({ userId: id });
      else await banMutation.mutateAsync({ userId: id });
      queryClient.invalidateQueries({ queryKey: getGetAdminUsersQueryKey() });
    } catch { alert("حدث خطأ"); }
  };

  const filtered = users?.filter((u) =>
    !search || u.fullName?.includes(search) || u.email?.includes(search) || u.phone?.includes(search)
  );

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <h1 className="text-3xl font-bold text-white">إدارة الطلاب</h1>
        <div className="relative">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="بحث باسم أو إيميل أو موبايل..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-black/40 border border-white/10 rounded-xl py-2 pr-10 pl-4 text-white placeholder:text-slate-500 text-sm focus:outline-none focus:border-primary/50 w-72"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-white/5 rounded-xl animate-pulse" />)}</div>
      ) : (
        <div className="bg-black/40 border border-white/5 rounded-2xl overflow-hidden">
          <table className="w-full text-right">
            <thead className="bg-white/5 text-slate-400 text-xs uppercase tracking-wider">
              <tr>
                <th className="p-4 font-medium">الطالب</th>
                <th className="p-4 font-medium hidden md:table-cell">الصف</th>
                <th className="p-4 font-medium hidden lg:table-cell">الاشتراكات</th>
                <th className="p-4 font-medium hidden lg:table-cell">تاريخ التسجيل</th>
                <th className="p-4 font-medium">الحالة</th>
                <th className="p-4 font-medium">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered?.map((u) => (
                <tr key={u.id} className={`hover:bg-white/[0.03] transition-colors ${u.isBanned ? "opacity-50" : ""}`}>
                  <td className="p-4">
                    <div className="font-bold text-white text-sm">{u.fullName || "بدون اسم"}</div>
                    <div className="text-xs text-slate-500">{u.email} • {u.phone}</div>
                  </td>
                  <td className="p-4 text-slate-300 text-sm hidden md:table-cell">{u.grade || "—"}</td>
                  <td className="p-4 hidden lg:table-cell">
                    <span className="bg-primary/20 text-primary px-2 py-1 rounded-full text-xs font-bold border border-primary/30">
                      {u.subscriptionsCount} مواد
                    </span>
                  </td>
                  <td className="p-4 text-slate-500 text-xs hidden lg:table-cell">
                    {new Date(u.createdAt).toLocaleDateString("ar-EG")}
                  </td>
                  <td className="p-4">
                    {u.isBanned ? (
                      <span className="text-red-400 text-xs font-bold bg-red-500/10 px-2 py-1 rounded-full">محظور</span>
                    ) : (
                      <span className="text-green-400 text-xs font-bold bg-green-500/10 px-2 py-1 rounded-full">نشط</span>
                    )}
                  </td>
                  <td className="p-4">
                    <button
                      onClick={() => toggleBan(u.id, u.isBanned)}
                      className={`p-2 rounded-lg transition-all flex items-center gap-1.5 text-xs font-bold ${
                        u.isBanned
                          ? "bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white"
                          : "bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white"
                      }`}
                    >
                      {u.isBanned ? <><ShieldCheck className="w-4 h-4" /> فك الحظر</> : <><ShieldBan className="w-4 h-4" /> حظر</>}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered?.length === 0 && (
            <div className="text-center py-12 text-slate-500">لا توجد نتائج</div>
          )}
        </div>
      )}
    </AdminLayout>
  );
}
