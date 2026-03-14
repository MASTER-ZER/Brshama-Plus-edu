import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useGetAdminPaymentMethods, useCreatePaymentMethod, useUpdatePaymentMethod } from "@workspace/api-client-react";
import { useAuthHeaders } from "@/hooks/use-auth";
import { Plus, Edit2, Check, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetAdminPaymentMethodsQueryKey } from "@workspace/api-client-react";

export default function AdminPaymentMethods() {
  const headers = useAuthHeaders();
  const queryClient = useQueryClient();
  const { data: methods, isLoading } = useGetAdminPaymentMethods({ ...headers });

  const createMutation = useCreatePaymentMethod({ ...headers });
  const updateMutation = useUpdatePaymentMethod({ ...headers });

  const [showCreate, setShowCreate] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", number: "", isActive: true });

  const refresh = () => queryClient.invalidateQueries({ queryKey: getGetAdminPaymentMethodsQueryKey() });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createMutation.mutateAsync({ data: form });
    refresh();
    setShowCreate(false);
    setForm({ name: "", number: "", isActive: true });
  };

  const handleUpdate = async (id: number) => {
    await updateMutation.mutateAsync({ methodId: id, data: form });
    refresh();
    setEditId(null);
  };

  const startEdit = (m: { id: number; name: string; number: string; isActive: boolean }) => {
    setEditId(m.id);
    setForm({ name: m.name, number: m.number, isActive: m.isActive });
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-white">طرق الدفع</h1>
        <button
          onClick={() => { setShowCreate(true); setForm({ name: "", number: "", isActive: true }); }}
          className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-xl flex items-center gap-2 font-bold transition-all"
        >
          <Plus className="w-5 h-5" /> إضافة طريقة دفع
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="bg-black/40 border border-white/10 rounded-2xl p-6 mb-6 grid grid-cols-2 gap-4">
          <h2 className="col-span-2 text-lg font-bold text-white mb-2">طريقة دفع جديدة</h2>
          <input
            type="text" placeholder="الاسم (مثل: فودافون كاش)" required
            className="bg-black/50 border border-white/10 rounded-lg p-3 text-white placeholder:text-slate-500"
            value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
          />
          <input
            type="text" placeholder="الرقم (مثل: 01012345678)" required
            className="bg-black/50 border border-white/10 rounded-lg p-3 text-white placeholder:text-slate-500"
            value={form.number} onChange={e => setForm({ ...form, number: e.target.value })}
          />
          <div className="col-span-2 flex justify-end gap-3">
            <button type="button" onClick={() => setShowCreate(false)} className="px-5 py-2 rounded-lg text-slate-400 hover:bg-white/5">إلغاء</button>
            <button type="submit" disabled={createMutation.isPending} className="bg-primary px-6 py-2 rounded-lg text-white font-bold">حفظ</button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="text-slate-400">جاري التحميل...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {methods?.map(m => (
            <div key={m.id} className="bg-black/40 border border-white/5 rounded-2xl p-6 hover:border-white/20 transition-all">
              {editId === m.id ? (
                <div className="space-y-3">
                  <input
                    className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-white text-sm"
                    value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                  />
                  <input
                    className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-white text-sm"
                    value={form.number} onChange={e => setForm({ ...form, number: e.target.value })}
                  />
                  <label className="flex items-center gap-2 text-slate-300 text-sm cursor-pointer">
                    <input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} className="accent-primary" />
                    نشط
                  </label>
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => handleUpdate(m.id)} className="flex-1 bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white py-2 rounded-lg font-bold text-sm transition-colors flex items-center justify-center gap-1">
                      <Check className="w-4 h-4" /> حفظ
                    </button>
                    <button onClick={() => setEditId(null)} className="flex-1 bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white py-2 rounded-lg font-bold text-sm transition-colors flex items-center justify-center gap-1">
                      <X className="w-4 h-4" /> إلغاء
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-white">{m.name}</h3>
                      <p className="text-slate-400 font-mono text-sm mt-1" dir="ltr">{m.number}</p>
                    </div>
                    <button onClick={() => startEdit(m)} className="text-slate-500 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className={`text-xs font-bold px-3 py-1 rounded-full inline-block ${m.isActive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                    {m.isActive ? "نشط" : "معطل"}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
