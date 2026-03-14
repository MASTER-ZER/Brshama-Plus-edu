import { useState } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import {
  Ticket, Plus, Trash2, ToggleLeft, ToggleRight, Copy,
  CheckCircle, Clock, Infinity, Users, Percent, Edit2, X, Check, Loader2
} from "lucide-react";
import { useAdminHeaders } from "@/hooks/use-admin-auth";

function apiHeaders(token: string | null) {
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function apiFetch(path: string, opts: RequestInit = {}, token: string | null = null) {
  const t = token || localStorage.getItem("admin_token");
  const headers: Record<string, string> = {
    ...(opts.body && !(opts.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
    ...(t ? { Authorization: `Bearer ${t}` } : {}),
  };
  const res = await fetch(`/api${path}`, { ...opts, headers: { ...headers, ...(opts.headers as Record<string, string> || {}) } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

type DiscountCode = {
  id: number; code: string; name: string;
  discountPercent: number; maxUses: number | null;
  usedCount: number; expiresAt: string | null;
  isActive: boolean; createdAt: string;
};

const EMPTY_FORM = { code: "", name: "", discountPercent: "10", maxUses: "", expiresAt: "", isActive: true };

function CodeBadge({ percent }: { percent: number }) {
  const color = percent >= 50 ? "text-green-400 bg-green-500/10 border-green-500/20"
    : percent >= 25 ? "text-amber-400 bg-amber-500/10 border-amber-500/20"
      : "text-blue-400 bg-blue-500/10 border-blue-500/20";
  return (
    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border text-sm font-black ${color}`}>
      <Percent className="w-3 h-3" />{percent}% خصم
    </span>
  );
}

export default function DiscountCodes() {
  const adminHeaders = useAdminHeaders();
  const [codes, setCodes] = useState<DiscountCode[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [creating, setCreating] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Partial<typeof EMPTY_FORM>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const token = adminHeaders.request?.headers?.Authorization?.replace("Bearer ", "") || null;

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiFetch("/admin/discount-codes", {}, token);
      setCodes(data);
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  };

  if (codes === null && !loading) load();

  const createCode = async () => {
    if (!form.code || !form.name || !form.discountPercent) return;
    setCreating(true);
    setError(null);
    try {
      await apiFetch("/admin/discount-codes", {
        method: "POST",
        body: JSON.stringify({
          code: form.code.toUpperCase(),
          name: form.name,
          discountPercent: parseFloat(form.discountPercent),
          maxUses: form.maxUses ? parseInt(form.maxUses) : null,
          expiresAt: form.expiresAt || null,
          isActive: form.isActive,
        }),
      }, token);
      setShowCreate(false);
      setForm(EMPTY_FORM);
      await load();
    } catch (e: any) { setError(e.message || "حدث خطأ"); }
    setCreating(false);
  };

  const updateCode = async (id: number) => {
    try {
      await apiFetch(`/admin/discount-codes/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          ...editForm,
          ...(editForm.maxUses !== undefined && { maxUses: editForm.maxUses === "" ? null : parseInt(editForm.maxUses as string) }),
          ...(editForm.expiresAt !== undefined && { expiresAt: editForm.expiresAt || null }),
          ...(editForm.discountPercent !== undefined && { discountPercent: parseFloat(editForm.discountPercent as string) }),
        }),
      }, token);
      setEditId(null);
      setEditForm({});
      await load();
    } catch (e: any) { setError(e.message || "حدث خطأ"); }
  };

  const toggleActive = async (code: DiscountCode) => {
    await apiFetch(`/admin/discount-codes/${code.id}`, { method: "PUT", body: JSON.stringify({ isActive: !code.isActive }) }, token);
    await load();
  };

  const deleteCode = async (id: number) => {
    if (!confirm("حذف هذا الكود؟")) return;
    await apiFetch(`/admin/discount-codes/${id}`, { method: "DELETE" }, token);
    await load();
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  };

  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString("ar-EG") : null;
  const isExpired = (d: string | null) => d ? new Date(d) < new Date() : false;
  const isExhausted = (c: DiscountCode) => c.maxUses !== null && c.usedCount >= c.maxUses;

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">كودات الخصم</h1>
          <p className="text-slate-500 text-sm">{codes?.length || 0} كود · اضغط على الكود لنسخه</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-5 py-3 rounded-xl font-bold transition-all shadow-[0_0_20px_rgba(14,165,233,0.3)]">
          <Plus className="w-5 h-5" /> كود جديد
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-4 mb-6 text-sm font-bold">{error}</div>
      )}

      {/* Create Form */}
      {showCreate && (
        <div className="bg-black/50 border border-white/10 rounded-2xl p-6 mb-6 space-y-4 backdrop-blur">
          <h2 className="text-white font-bold text-lg flex items-center gap-2"><Ticket className="w-5 h-5 text-primary" /> إنشاء كود خصم جديد</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-slate-400 text-sm font-bold mb-2 block">الكود (بالإنجليزية)</label>
              <input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="SUMMER25" dir="ltr"
                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white font-mono text-lg tracking-widest focus:outline-none focus:border-primary/50 uppercase" />
            </div>
            <div>
              <label className="text-slate-400 text-sm font-bold mb-2 block">اسم الكود (وصف داخلي)</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="خصم الصيف"
                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-primary/50" />
            </div>
            <div>
              <label className="text-slate-400 text-sm font-bold mb-2 block">نسبة الخصم (%)</label>
              <input type="number" value={form.discountPercent} onChange={e => setForm(f => ({ ...f, discountPercent: e.target.value }))}
                min={1} max={100} placeholder="25"
                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-accent font-bold text-xl focus:outline-none focus:border-accent/50" />
            </div>
            <div>
              <label className="text-slate-400 text-sm font-bold mb-2 flex items-center gap-2 block">
                <Users className="w-4 h-4" /> حد الاستخدامات (اتركه فارغاً = غير محدود)
              </label>
              <input type="number" value={form.maxUses} onChange={e => setForm(f => ({ ...f, maxUses: e.target.value }))}
                min={1} placeholder="غير محدود"
                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-primary/50" />
            </div>
            <div>
              <label className="text-slate-400 text-sm font-bold mb-2 flex items-center gap-2 block">
                <Clock className="w-4 h-4" /> تاريخ الانتهاء (اتركه فارغاً = لا ينتهي)
              </label>
              <input type="date" value={form.expiresAt} onChange={e => setForm(f => ({ ...f, expiresAt: e.target.value }))}
                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-primary/50" dir="ltr" />
            </div>
            <div className="flex items-center gap-3 pt-6">
              <button onClick={() => setForm(f => ({ ...f, isActive: !f.isActive }))}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-bold text-sm transition-all ${form.isActive ? "bg-green-500/20 border-green-500/30 text-green-400" : "bg-white/5 border-white/10 text-slate-400"}`}>
                {form.isActive ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                {form.isActive ? "مفعّل" : "معطّل"}
              </button>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={createCode} disabled={creating || !form.code || !form.name}
              className="flex items-center gap-2 bg-primary hover:bg-primary/90 disabled:opacity-50 text-white px-6 py-3 rounded-xl font-bold transition-all">
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              إنشاء الكود
            </button>
            <button onClick={() => { setShowCreate(false); setForm(EMPTY_FORM); setError(null); }}
              className="px-6 py-3 rounded-xl bg-white/5 text-slate-400 font-bold hover:bg-white/10 transition-all">
              إلغاء
            </button>
          </div>
        </div>
      )}

      {/* Codes Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : codes?.length === 0 ? (
        <div className="text-center py-20">
          <Ticket className="w-16 h-16 text-slate-700 mx-auto mb-4" />
          <p className="text-slate-500 text-lg font-bold">لا توجد كودات خصم بعد</p>
          <p className="text-slate-600 text-sm mt-1">اضغط "كود جديد" لإنشاء أول كود</p>
        </div>
      ) : (
        <div className="space-y-3">
          {codes?.map(code => {
            const expired = isExpired(code.expiresAt);
            const exhausted = isExhausted(code);
            const statusOk = code.isActive && !expired && !exhausted;

            return (
              <div key={code.id} className={`bg-black/40 border rounded-2xl p-5 transition-all ${statusOk ? "border-white/10 hover:border-white/20" : "border-red-500/10 opacity-70"}`}>
                {editId === code.id ? (
                  /* Edit row */
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                    <div>
                      <label className="text-slate-500 text-xs mb-1 block">الاسم</label>
                      <input value={editForm.name ?? code.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                        className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-white text-sm focus:outline-none focus:border-primary/50" />
                    </div>
                    <div>
                      <label className="text-slate-500 text-xs mb-1 block">الخصم %</label>
                      <input type="number" value={editForm.discountPercent ?? String(code.discountPercent)} onChange={e => setEditForm(f => ({ ...f, discountPercent: e.target.value }))}
                        min={1} max={100}
                        className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-accent font-bold text-sm focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-slate-500 text-xs mb-1 block">الحد (فارغ=غير محدود)</label>
                      <input type="number" value={editForm.maxUses ?? (code.maxUses !== null ? String(code.maxUses) : "")} onChange={e => setEditForm(f => ({ ...f, maxUses: e.target.value }))}
                        className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-white text-sm focus:outline-none" />
                    </div>
                    <div>
                      <label className="text-slate-500 text-xs mb-1 block">الانتهاء</label>
                      <input type="date" value={editForm.expiresAt ?? (code.expiresAt ? code.expiresAt.split("T")[0] : "")} onChange={e => setEditForm(f => ({ ...f, expiresAt: e.target.value }))}
                        className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-white text-sm focus:outline-none" dir="ltr" />
                    </div>
                    <div className="flex gap-2 col-span-full">
                      <button onClick={() => updateCode(code.id)} className="flex items-center gap-1 bg-green-500/20 text-green-400 px-4 py-2 rounded-lg text-sm font-bold hover:bg-green-500/30"><Check className="w-3.5 h-3.5" /> حفظ</button>
                      <button onClick={() => { setEditId(null); setEditForm({}); }} className="flex items-center gap-1 bg-white/5 text-slate-400 px-4 py-2 rounded-lg text-sm font-bold hover:bg-white/10"><X className="w-3.5 h-3.5" /> إلغاء</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col md:flex-row md:items-center gap-4">
                    {/* Code + Name */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <button onClick={() => copyCode(code.code)}
                          className="font-mono text-2xl font-black text-white bg-white/5 hover:bg-white/10 px-4 py-1.5 rounded-xl border border-white/10 hover:border-primary/30 transition-all tracking-widest flex items-center gap-2">
                          {code.code}
                          {copied === code.code ? <CheckCircle className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 text-slate-500" />}
                        </button>
                        <CodeBadge percent={code.discountPercent} />
                      </div>
                      <p className="text-slate-400 text-sm font-medium">{code.name}</p>
                    </div>

                    {/* Stats */}
                    <div className="flex items-center gap-6 text-center">
                      <div>
                        <div className="text-white font-black text-xl">{code.usedCount}</div>
                        <div className="text-slate-500 text-xs flex items-center gap-1 justify-center">
                          <Users className="w-3 h-3" />
                          {code.maxUses !== null ? `/ ${code.maxUses}` : <Infinity className="w-3 h-3" />}
                        </div>
                      </div>
                      <div className="w-px h-8 bg-white/10" />
                      <div>
                        <div className={`font-black text-sm ${expired ? "text-red-400" : code.expiresAt ? "text-amber-400" : "text-slate-400"}`}>
                          {code.expiresAt ? formatDate(code.expiresAt) : <Infinity className="w-4 h-4 inline" />}
                        </div>
                        <div className="text-slate-600 text-xs flex items-center gap-1 justify-center"><Clock className="w-3 h-3" /> الانتهاء</div>
                      </div>

                      {/* Status badges */}
                      <div className="flex flex-col gap-1">
                        {expired && <span className="text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full">منتهي</span>}
                        {exhausted && <span className="text-xs font-bold text-orange-400 bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded-full">نفدت</span>}
                        {!expired && !exhausted && code.isActive && <span className="text-xs font-bold text-green-400 bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded-full">فعّال</span>}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      <button onClick={() => toggleActive(code)} title={code.isActive ? "تعطيل" : "تفعيل"}
                        className={`p-2.5 rounded-xl border transition-all ${code.isActive ? "bg-green-500/10 border-green-500/20 text-green-400 hover:bg-green-500/20" : "bg-white/5 border-white/10 text-slate-500 hover:bg-white/10"}`}>
                        {code.isActive ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                      </button>
                      <button onClick={() => { setEditId(code.id); setEditForm({}); }} className="p-2.5 rounded-xl border border-white/10 text-slate-400 hover:text-white hover:bg-white/5 transition-all">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => deleteCode(code.id)} className="p-2.5 rounded-xl border border-red-500/10 text-red-500/50 hover:text-red-400 hover:bg-red-500/10 transition-all">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
