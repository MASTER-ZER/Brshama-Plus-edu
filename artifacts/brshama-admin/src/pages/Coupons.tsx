import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { useAdminAuth } from "@/hooks/use-admin-auth";
import {
  Tag, Plus, Trash2, Edit2, Check, X, Loader2,
  Percent, Users, Calendar, ToggleLeft, ToggleRight, Copy, RefreshCw
} from "lucide-react";

type Coupon = {
  id: number;
  code: string;
  discountPercent: number;
  maxUses: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
  createdAt: string;
};

const EMPTY_FORM = { code: "", discountPercent: "10", maxUses: "", expiresAt: "" };

export default function Coupons() {
  const { token } = useAdminAuth();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const api = async (path: string, opts?: RequestInit) => {
    const res = await fetch(`/api/admin${path}`, {
      ...opts,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...opts?.headers },
    });
    if (!res.ok) { const e = await res.json(); throw new Error(e.error || "خطأ"); }
    return res.json();
  };

  const load = async () => {
    setLoading(true);
    try { setCoupons(await api("/coupons")); } catch { /* noop */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSave = async () => {
    if (!form.code || !form.discountPercent) return alert("الكود والنسبة مطلوبان");
    setSaving(true);
    try {
      const body = {
        code: form.code.toUpperCase().trim(),
        discountPercent: parseInt(form.discountPercent),
        maxUses: form.maxUses ? parseInt(form.maxUses) : null,
        expiresAt: form.expiresAt || null,
      };
      if (editingId) {
        await api(`/coupons/${editingId}`, { method: "PUT", body: JSON.stringify(body) });
      } else {
        await api("/coupons", { method: "POST", body: JSON.stringify(body) });
      }
      setShowAdd(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await load();
    } catch (e: any) { alert(e.message); }
    setSaving(false);
  };

  const handleToggle = async (c: Coupon) => {
    try {
      await api(`/coupons/${c.id}`, { method: "PUT", body: JSON.stringify({ isActive: !c.isActive }) });
      await load();
    } catch { /* noop */ }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("حذف هذا الكوبون؟")) return;
    try { await api(`/coupons/${id}`, { method: "DELETE" }); await load(); } catch { /* noop */ }
  };

  const handleEdit = (c: Coupon) => {
    setEditingId(c.id);
    setForm({
      code: c.code,
      discountPercent: String(c.discountPercent),
      maxUses: c.maxUses ? String(c.maxUses) : "",
      expiresAt: c.expiresAt ? c.expiresAt.slice(0, 16) : "",
    });
    setShowAdd(true);
  };

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  };

  const isExpired = (c: Coupon) => c.expiresAt && new Date() > new Date(c.expiresAt);
  const isExhausted = (c: Coupon) => c.maxUses !== null && c.usedCount >= c.maxUses;

  const getStatus = (c: Coupon) => {
    if (!c.isActive) return { label: "معطّل", color: "text-slate-400 bg-slate-400/10 border-slate-400/20" };
    if (isExpired(c)) return { label: "منتهي الصلاحية", color: "text-red-400 bg-red-400/10 border-red-400/20" };
    if (isExhausted(c)) return { label: "مستنفذ", color: "text-orange-400 bg-orange-400/10 border-orange-400/20" };
    return { label: "فعال", color: "text-green-400 bg-green-400/10 border-green-400/20" };
  };

  return (
    <AdminLayout>
      <div className="space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-foreground flex items-center gap-2">
              <Tag className="w-6 h-6 text-primary" /> كوبونات الخصم
            </h1>
            <p className="text-muted-foreground text-sm mt-1">إنشاء وإدارة كوبونات الخصم للطلاب</p>
          </div>
          <div className="flex gap-2">
            <button onClick={load} className="p-2 rounded-xl border border-border hover:bg-accent transition-colors" title="تحديث">
              <RefreshCw className="w-4 h-4 text-muted-foreground" />
            </button>
            <button
              onClick={() => { setShowAdd(true); setEditingId(null); setForm(EMPTY_FORM); }}
              className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-xl text-sm font-bold hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-4 h-4" /> كوبون جديد
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "إجمالي الكوبونات", value: coupons.length, icon: Tag, color: "text-primary" },
            { label: "فعّال", value: coupons.filter(c => c.isActive && !isExpired(c) && !isExhausted(c)).length, icon: Check, color: "text-green-500" },
            { label: "استخدامات اليوم", value: coupons.reduce((a, c) => a + c.usedCount, 0), icon: Users, color: "text-blue-500" },
            { label: "منتهي الصلاحية", value: coupons.filter(c => isExpired(c) || isExhausted(c)).length, icon: Calendar, color: "text-orange-500" },
          ].map((s, i) => (
            <div key={i} className="bg-card border border-border rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <s.icon className={`w-4 h-4 ${s.color}`} />
                <span className="text-muted-foreground text-xs">{s.label}</span>
              </div>
              <div className="text-2xl font-black text-foreground">{s.value}</div>
            </div>
          ))}
        </div>

        {/* Add/Edit Form */}
        {showAdd && (
          <div className="bg-card border border-border rounded-2xl p-6 shadow-lg">
            <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
              {editingId ? <Edit2 className="w-5 h-5 text-primary" /> : <Plus className="w-5 h-5 text-primary" />}
              {editingId ? "تعديل الكوبون" : "إضافة كوبون جديد"}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-1">كود الخصم *</label>
                <input
                  value={form.code}
                  onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                  placeholder="مثال: SUMMER2025"
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-foreground font-mono text-sm focus:outline-none focus:border-primary transition-colors"
                />
                <p className="text-xs text-muted-foreground mt-1">سيُحوَّل تلقائياً لحروف كبيرة</p>
              </div>
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-1">نسبة الخصم (%) *</label>
                <div className="relative">
                  <input
                    type="number"
                    min="1" max="100"
                    value={form.discountPercent}
                    onChange={e => setForm(f => ({ ...f, discountPercent: e.target.value }))}
                    className="w-full bg-background border border-border rounded-xl px-3 py-2 text-foreground text-sm focus:outline-none focus:border-primary transition-colors"
                  />
                  <Percent className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-1">
                  <Users className="w-3 h-3 inline ml-1" />
                  عدد الاستخدامات (اتركه فارغاً = غير محدود)
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.maxUses}
                  onChange={e => setForm(f => ({ ...f, maxUses: e.target.value }))}
                  placeholder="مثال: 50"
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-foreground text-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-muted-foreground mb-1">
                  <Calendar className="w-3 h-3 inline ml-1" />
                  تاريخ الانتهاء (اتركه فارغاً = بلا انتهاء)
                </label>
                <input
                  type="datetime-local"
                  value={form.expiresAt}
                  onChange={e => setForm(f => ({ ...f, expiresAt: e.target.value }))}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-foreground text-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
            </div>

            {/* Preview */}
            {form.discountPercent && (
              <div className="mt-4 p-3 bg-primary/5 border border-primary/20 rounded-xl flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/15 rounded-xl flex items-center justify-center">
                  <Percent className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <div className="font-black text-foreground font-mono">{form.code || "COUPON"}</div>
                  <div className="text-sm text-muted-foreground">
                    خصم {form.discountPercent}%
                    {form.maxUses ? ` · حد أقصى ${form.maxUses} استخدام` : " · غير محدود"}
                    {form.expiresAt ? ` · حتى ${new Date(form.expiresAt).toLocaleDateString("ar-EG")}` : " · بلا انتهاء"}
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-3 mt-4">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2 rounded-xl text-sm font-bold hover:bg-primary/90 transition-colors disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {editingId ? "حفظ التعديلات" : "إنشاء الكوبون"}
              </button>
              <button
                onClick={() => { setShowAdd(false); setEditingId(null); setForm(EMPTY_FORM); }}
                className="flex items-center gap-2 bg-accent text-foreground px-4 py-2 rounded-xl text-sm font-bold hover:bg-accent/80 transition-colors"
              >
                <X className="w-4 h-4" /> إلغاء
              </button>
            </div>
          </div>
        )}

        {/* Coupons List */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : coupons.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Tag className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-lg font-bold">لا توجد كوبونات بعد</p>
            <p className="text-sm">أنشئ أول كوبون خصم الآن</p>
          </div>
        ) : (
          <div className="grid gap-3">
            {coupons.map(c => {
              const status = getStatus(c);
              const usagePercent = c.maxUses ? (c.usedCount / c.maxUses) * 100 : 0;
              return (
                <div
                  key={c.id}
                  className={`bg-card border rounded-2xl p-4 transition-all ${c.isActive && !isExpired(c) && !isExhausted(c) ? "border-border hover:border-primary/30" : "border-border opacity-70"}`}
                >
                  <div className="flex items-center gap-3 flex-wrap">
                    {/* Code */}
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="bg-primary/10 text-primary font-black font-mono text-sm px-3 py-1.5 rounded-lg tracking-wider border border-primary/20">
                        {c.code}
                      </div>
                      <button
                        onClick={() => handleCopy(c.code)}
                        className="text-muted-foreground hover:text-foreground transition-colors p-1"
                        title="نسخ الكود"
                      >
                        {copied === c.code ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* Discount */}
                    <div className="flex items-center gap-1 bg-amber-400/10 text-amber-400 border border-amber-400/20 px-3 py-1.5 rounded-lg text-sm font-bold">
                      <Percent className="w-3.5 h-3.5" />
                      {c.discountPercent}%
                    </div>

                    {/* Status */}
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${status.color}`}>
                      {status.label}
                    </span>

                    <div className="flex-1" />

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggle(c)}
                        className="text-muted-foreground hover:text-foreground transition-colors"
                        title={c.isActive ? "تعطيل" : "تفعيل"}
                      >
                        {c.isActive
                          ? <ToggleRight className="w-6 h-6 text-green-500" />
                          : <ToggleLeft className="w-6 h-6" />}
                      </button>
                      <button onClick={() => handleEdit(c)} className="text-muted-foreground hover:text-primary transition-colors p-1">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(c.id)} className="text-muted-foreground hover:text-red-500 transition-colors p-1">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Details row */}
                  <div className="flex flex-wrap gap-4 mt-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {c.usedCount} استخدام
                      {c.maxUses !== null && ` / ${c.maxUses}`}
                    </span>
                    {c.expiresAt && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        ينتهي: {new Date(c.expiresAt).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" })}
                      </span>
                    )}
                    <span>أُنشئ: {new Date(c.createdAt).toLocaleDateString("ar-EG")}</span>
                  </div>

                  {/* Usage bar */}
                  {c.maxUses !== null && (
                    <div className="mt-3">
                      <div className="flex justify-between text-xs text-muted-foreground mb-1">
                        <span>نسبة الاستخدام</span>
                        <span>{Math.round(usagePercent)}%</span>
                      </div>
                      <div className="h-1.5 bg-border rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${usagePercent >= 100 ? "bg-red-500" : usagePercent >= 70 ? "bg-orange-500" : "bg-primary"}`}
                          style={{ width: `${Math.min(usagePercent, 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
