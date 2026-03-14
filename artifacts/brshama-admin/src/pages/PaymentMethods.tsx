import { useState } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { useAdminHeaders } from "@/hooks/use-admin-auth";
import {
  useGetAdminPaymentMethods, useCreatePaymentMethod, useUpdatePaymentMethod,
  getGetAdminPaymentMethodsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Edit2, Check, X, Wallet } from "lucide-react";

export default function PaymentMethods() {
  const headers = useAdminHeaders();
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
          className="bg-primary hover:bg-primary/90 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 font-bold text-sm transition-all shadow-lg shadow-primary/20"
        >
          <Plus className="w-5 h-5" /> إضافة طريقة دفع
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="bg-black/50 border border-white/10 rounded-2xl p-6 mb-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          <h2 className="col-span-1 md:col-span-2 text-lg font-bold text-white mb-1">طريقة دفع جديدة</h2>
          <input
            type="text" placeholder="الاسم (مثل: فودافون كاش)" required
            className="bg-black/40 border border-white/10 rounded-xl p-3.5 text-white placeholder:text-slate-500 focus:outline-none focus:border-primary/50"
            value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <input
            type="text" placeholder="الرقم (مثل: 01012345678)" required
            className="bg-black/40 border border-white/10 rounded-xl p-3.5 text-white placeholder:text-slate-500 focus:outline-none focus:border-primary/50 font-mono"
            value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })}
            dir="ltr"
          />
          <div className="col-span-1 md:col-span-2 flex justify-end gap-3">
            <button type="button" onClick={() => setShowCreate(false)} className="px-5 py-2.5 rounded-xl text-slate-400 hover:bg-white/5 text-sm">إلغاء</button>
            <button type="submit" disabled={createMutation.isPending} className="bg-primary px-7 py-2.5 rounded-xl text-white font-bold text-sm disabled:opacity-60">حفظ</button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(3)].map((_, i) => <div key={i} className="h-40 bg-white/5 rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {methods?.map((m) => (
            <div key={m.id} className="bg-black/40 border border-white/5 hover:border-white/15 rounded-2xl p-6 transition-all">
              {editId === m.id ? (
                <div className="space-y-3">
                  <input
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-primary/50"
                    value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="الاسم"
                  />
                  <input
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-primary/50 font-mono"
                    value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })}
                    placeholder="الرقم" dir="ltr"
                  />
                  <label className="flex items-center gap-2 text-slate-300 text-sm cursor-pointer">
                    <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-primary w-4 h-4" />
                    نشط
                  </label>
                  <div className="flex gap-2 pt-1">
                    <button onClick={() => handleUpdate(m.id)} className="flex-1 bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white py-2 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-1">
                      <Check className="w-4 h-4" /> حفظ
                    </button>
                    <button onClick={() => setEditId(null)} className="flex-1 bg-white/5 text-slate-400 hover:bg-white/10 py-2 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-1">
                      <X className="w-4 h-4" /> إلغاء
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-3 bg-primary/15 text-primary rounded-xl border border-primary/20">
                      <Wallet className="w-5 h-5" />
                    </div>
                    <button onClick={() => startEdit(m)} className="text-slate-600 hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </div>
                  <h3 className="text-lg font-bold text-white mb-1">{m.name}</h3>
                  <p className="text-slate-400 font-mono text-sm mb-4" dir="ltr">{m.number}</p>
                  <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${m.isActive ? "bg-green-500/15 text-green-400 border border-green-500/20" : "bg-red-500/15 text-red-400 border border-red-500/20"}`}>
                    {m.isActive ? "● نشط" : "○ معطل"}
                  </span>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {!isLoading && methods?.length === 0 && (
        <div className="text-center py-20 text-slate-500">
          <Wallet className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p>لا توجد طرق دفع. أضف أول طريقة!</p>
        </div>
      )}
    </AdminLayout>
  );
}
