import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useGetAdminUsers, useUnbanUser, getGetAdminUsersQueryKey } from "@workspace/api-client-react";
import { useAuthHeaders, useAuth } from "@/hooks/use-auth";
import { ShieldBan, ShieldCheck, X, AlertTriangle } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

interface BanDialogProps {
  userName: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
  loading: boolean;
}

function BanDialog({ userName, onConfirm, onCancel, loading }: BanDialogProps) {
  const [reason, setReason] = useState("");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" dir="rtl">
      <div className="bg-[#0f1729] border border-red-500/30 rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/20 border border-red-500/30 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h3 className="text-white font-black">حظر الطالب</h3>
              <p className="text-white/40 text-xs">{userName}</p>
            </div>
          </div>
          <button onClick={onCancel} className="text-white/30 hover:text-white/70 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-white/70 text-sm font-bold mb-2">سبب الحظر</label>
            <textarea
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="مثال: انتهاك شروط الاستخدام، أو نشاط مشبوه..."
              rows={3}
              className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-red-500/50 transition-colors placeholder:text-white/30 resize-none"
            />
            <p className="text-white/30 text-xs mt-1">اختياري — سيظهر هذا السبب للطالب عند محاولة دخوله</p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => onConfirm(reason)}
              disabled={loading}
              className="flex-1 bg-red-500/20 hover:bg-red-500 text-red-400 hover:text-white border border-red-500/40 px-4 py-2.5 rounded-xl font-black text-sm transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <ShieldBan className="w-4 h-4" />
              )}
              تأكيد الحظر
            </button>
            <button
              onClick={onCancel}
              className="px-4 py-2.5 rounded-xl font-bold text-sm text-white/50 hover:text-white bg-white/5 hover:bg-white/10 transition-colors border border-white/10"
            >
              إلغاء
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminUsers() {
  const headers = useAuthHeaders();
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const { data: users, isLoading } = useGetAdminUsers({}, { ...headers });

  const unbanMutation = useUnbanUser({ ...headers });

  const [banTarget, setBanTarget] = useState<{ id: number; name: string } | null>(null);
  const [banLoading, setBanLoading] = useState(false);

  const handleBan = async (reason: string) => {
    if (!banTarget) return;
    setBanLoading(true);
    try {
      const t = (headers as any).Authorization?.replace("Bearer ", "") || token;
      await fetch(`/api/admin/users/${banTarget.id}/ban`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}` },
        body: JSON.stringify({ reason: reason.trim() || null }),
      });
      queryClient.invalidateQueries({ queryKey: getGetAdminUsersQueryKey() });
      setBanTarget(null);
    } catch {
      alert("حدث خطأ");
    } finally {
      setBanLoading(false);
    }
  };

  const handleUnban = async (id: number) => {
    try {
      await unbanMutation.mutateAsync({ userId: id });
      queryClient.invalidateQueries({ queryKey: getGetAdminUsersQueryKey() });
    } catch {
      alert("حدث خطأ");
    }
  };

  return (
    <AdminLayout>
      {banTarget && (
        <BanDialog
          userName={banTarget.name}
          onConfirm={handleBan}
          onCancel={() => setBanTarget(null)}
          loading={banLoading}
        />
      )}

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
            {isLoading && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-500">جاري التحميل...</td>
              </tr>
            )}
            {users?.map(u => (
              <tr key={u.id} className={`hover:bg-white/5 transition-colors ${u.isBanned ? 'opacity-60' : ''}`}>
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
                    <span className="text-red-400 text-sm font-bold flex items-center gap-1">
                      <ShieldBan className="w-3.5 h-3.5" /> محظور
                    </span>
                  ) : (
                    <span className="text-green-400 text-sm font-bold">نشط</span>
                  )}
                </td>
                <td className="p-4">
                  {u.isBanned ? (
                    <button
                      onClick={() => handleUnban(u.id)}
                      className="p-2 rounded-lg transition-colors flex items-center gap-2 text-sm font-bold bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white"
                    >
                      <ShieldCheck className="w-4 h-4" /> فك الحظر
                    </button>
                  ) : (
                    <button
                      onClick={() => setBanTarget({ id: u.id, name: u.fullName || u.email })}
                      className="p-2 rounded-lg transition-colors flex items-center gap-2 text-sm font-bold bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white"
                    >
                      <ShieldBan className="w-4 h-4" /> حظر
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
