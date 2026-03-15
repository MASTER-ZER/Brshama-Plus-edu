import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { Plus, Trash2, Check, X, Shield, Eye, EyeOff, Loader2, RefreshCw, UserCheck } from "lucide-react";

async function apiFetch(path: string, opts: RequestInit = {}) {
  const t = localStorage.getItem("admin_token");
  const headers: Record<string, string> = {
    ...(opts.body ? { "Content-Type": "application/json" } : {}),
    ...(t ? { Authorization: `Bearer ${t}` } : {}),
  };
  const res = await fetch(`/api${path}`, { ...opts, headers });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

type Admin = { id: number; email: string; fullName?: string; createdAt: string };

export default function AdminManagement() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [form, setForm] = useState({ email: "", fullName: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    try { setAdmins(await apiFetch("/admin/admins")); } catch { /* noop */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const create = async () => {
    setError("");
    if (!form.email.trim() || !form.password.trim()) return setError("البريد وكلمة المرور مطلوبان");
    if (form.password !== form.confirmPassword) return setError("كلمة المرور غير متطابقة");
    if (form.password.length < 8) return setError("كلمة المرور يجب أن تكون 8 أحرف على الأقل");
    setSaving(true);
    try {
      const admin = await apiFetch("/admin/admins", {
        method: "POST",
        body: JSON.stringify({ email: form.email, password: form.password, fullName: form.fullName }),
      });
      setAdmins(prev => [...prev, admin]);
      setForm({ email: "", fullName: "", password: "", confirmPassword: "" });
      setAdding(false);
    } catch (e: any) {
      setError(e.message || "حدث خطأ");
    }
    setSaving(false);
  };

  const deleteAdmin = async (id: number) => {
    if (!confirm("هل تريد حذف هذا المشرف؟")) return;
    try {
      await apiFetch(`/admin/admins/${id}`, { method: "DELETE" });
      setAdmins(prev => prev.filter(a => a.id !== id));
    } catch { alert("حدث خطأ"); }
  };

  return (
    <AdminLayout>
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black text-white flex items-center gap-3">
              <Shield className="w-8 h-8 text-primary" /> إدارة المشرفين
            </h1>
            <p className="text-slate-400 text-sm mt-1">أضف مشرفين للوصول للوحة التحكم</p>
          </div>
          <button onClick={load} className="text-slate-400 hover:text-white p-2"><RefreshCw className="w-5 h-5" /></button>
        </div>

        {/* Add Admin Card */}
        {adding ? (
          <div className="bg-[#111120] border border-primary/30 rounded-3xl p-6 mb-6 space-y-4">
            <h3 className="text-white font-black text-base flex items-center gap-2">
              <Plus className="w-5 h-5 text-primary" /> إضافة مشرف جديد
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-white/50 text-xs font-bold block mb-1.5">البريد الإلكتروني *</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  placeholder="email@example.com"
                  dir="ltr"
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-primary/50"
                />
              </div>
              <div>
                <label className="text-white/50 text-xs font-bold block mb-1.5">الاسم</label>
                <input
                  value={form.fullName}
                  onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}
                  placeholder="اسم المشرف"
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-primary/50"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-white/50 text-xs font-bold block mb-1.5">كلمة المرور *</label>
                <div className="relative">
                  <input
                    type={showPw ? "text" : "password"}
                    value={form.password}
                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="كلمة المرور (8+ أحرف)"
                    dir="ltr"
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-primary/50 pr-10"
                  />
                  <button onClick={() => setShowPw(!showPw)} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-white/50 text-xs font-bold block mb-1.5">تأكيد كلمة المرور *</label>
                <input
                  type="password"
                  value={form.confirmPassword}
                  onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))}
                  placeholder="تأكيد كلمة المرور"
                  dir="ltr"
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-primary/50"
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm font-bold">
                ⚠️ {error}
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={create} disabled={saving} className="flex-1 bg-primary hover:bg-primary/80 text-white py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2 transition-colors">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                إضافة المشرف
              </button>
              <button onClick={() => { setAdding(false); setError(""); }} className="flex-1 bg-white/10 text-white py-3 rounded-xl font-bold text-sm hover:bg-white/15 transition-colors">
                إلغاء
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="w-full flex items-center justify-center gap-2 py-4 border-2 border-dashed border-primary/30 rounded-3xl text-primary/70 hover:text-primary hover:border-primary/50 transition-all font-black text-sm mb-6 hover:bg-primary/5"
          >
            <Plus className="w-5 h-5" /> إضافة مشرف جديد
          </button>
        )}

        {/* Admins List */}
        <div className="space-y-3">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : admins.length === 0 ? (
            <div className="text-center py-12 text-white/30">
              <Shield className="w-16 h-16 mx-auto mb-4 opacity-20" />
              <p>لا يوجد مشرفين</p>
            </div>
          ) : (
            admins.map(admin => (
              <div key={admin.id} className="flex items-center gap-4 p-4 bg-[#111120] border border-white/5 rounded-2xl group hover:border-white/10 transition-all">
                <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center shrink-0">
                  <UserCheck className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-white font-black text-sm">{admin.fullName || "—"}</div>
                  <div className="text-white/40 text-xs mt-0.5" dir="ltr">{admin.email}</div>
                  <div className="text-white/20 text-[10px] mt-0.5">
                    {new Date(admin.createdAt).toLocaleDateString("ar-EG")}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs bg-primary/15 text-primary border border-primary/20 px-2 py-1 rounded-full font-bold">مشرف</span>
                  <button
                    onClick={() => deleteAdmin(admin.id)}
                    className="opacity-0 group-hover:opacity-100 text-red-500/50 hover:text-red-500 p-2 transition-all"
                    title="حذف المشرف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
