import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { Pencil, Loader2, Check, X } from "lucide-react";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "");
const authHeaders = () => {
  const t = localStorage.getItem("admin_token");
  return t ? { Authorization: `Bearer ${t}`, "Content-Type": "application/json" } : { "Content-Type": "application/json" };
};

type StaticPage = { id: number; slug: string; title: string; content: string; updatedAt: string };

const SLUG_LABELS: Record<string, string> = {
  terms: "الشروط والأحكام",
  privacy: "سياسة الخصوصية",
  about: "من نحن",
};

export default function StaticPages() {
  const [pages, setPages] = useState<StaticPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", content: "" });
  const [saving, setSaving] = useState(false);
  const [activeSlug, setActiveSlug] = useState<string>("terms");

  const load = () => {
    setLoading(true);
    fetch(`${BASE}/api/admin/static-pages`, { headers: authHeaders() })
      .then(r => r.json())
      .then(d => setPages(d.pages || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const currentPage = pages.find(p => p.slug === activeSlug);

  const openEdit = () => {
    if (!currentPage) return;
    setEditingSlug(currentPage.slug);
    setForm({ title: currentPage.title, content: currentPage.content });
  };

  const save = async () => {
    if (!editingSlug || !form.title.trim() || !form.content.trim()) return;
    setSaving(true);
    try {
      await fetch(`${BASE}/api/admin/static-pages/${editingSlug}`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify(form),
      });
      setEditingSlug(null);
      load();
    } catch { } finally { setSaving(false); }
  };

  const formatDate = (s: string) => {
    try { return new Date(s).toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" }); }
    catch { return s; }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">الصفحات الثابتة</h1>
          <p className="text-slate-400 text-sm mt-1">تعديل محتوى الشروط والأحكام وسياسة الخصوصية وصفحة من نحن</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          {Object.entries(SLUG_LABELS).map(([slug, label]) => (
            <button
              key={slug}
              onClick={() => { setActiveSlug(slug); setEditingSlug(null); }}
              className={`px-5 py-2 rounded-xl font-bold text-sm transition-all ${activeSlug === slug
                ? "bg-violet-600 text-white"
                : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-violet-400" /></div>
        ) : !currentPage ? (
          <div className="text-center py-16 text-slate-500">الصفحة غير موجودة</div>
        ) : editingSlug === activeSlug ? (
          <div className="bg-slate-800/80 border border-white/10 rounded-2xl p-5 space-y-4">
            <h2 className="text-white font-bold">تعديل: {SLUG_LABELS[activeSlug]}</h2>
            <div className="space-y-3">
              <div>
                <label className="text-slate-400 text-xs font-bold mb-1 block">العنوان</label>
                <input
                  value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full bg-slate-900/70 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs font-bold mb-1 block">المحتوى</label>
                <textarea
                  value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                  rows={16}
                  className="w-full bg-slate-900/70 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500 resize-none font-mono"
                  dir="rtl"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={save} disabled={saving} className="flex items-center gap-2 px-5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                حفظ
              </button>
              <button onClick={() => setEditingSlug(null)} className="px-5 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl font-bold text-sm transition-colors">
                إلغاء
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-slate-800/50 border border-white/8 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-white font-bold text-lg">{currentPage.title}</h2>
                <p className="text-slate-500 text-xs mt-0.5">آخر تحديث: {formatDate(currentPage.updatedAt)}</p>
              </div>
              <button
                onClick={openEdit}
                className="flex items-center gap-2 px-4 py-2 bg-white/8 hover:bg-white/15 text-white rounded-xl font-bold text-sm transition-colors border border-white/10"
              >
                <Pencil className="w-4 h-4" /> تعديل
              </button>
            </div>
            <div className="border-t border-white/8 pt-4">
              <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap text-right">{currentPage.content}</p>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
