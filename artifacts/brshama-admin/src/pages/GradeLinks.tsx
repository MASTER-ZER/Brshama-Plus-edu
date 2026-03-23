import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { Plus, Pencil, Trash2, Loader2, Check, Link2 } from "lucide-react";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "");
const authHeaders = () => {
  const t = localStorage.getItem("admin_token");
  return t ? { Authorization: `Bearer ${t}`, "Content-Type": "application/json" } : { "Content-Type": "application/json" };
};

type GradeLink = { id: number; grade: string; platform: string; url: string; label?: string; order: number };

const PLATFORM_OPTIONS = [
  { value: "facebook",  label: "فيسبوك",    emoji: "📘" },
  { value: "telegram",  label: "تيليجرام",   emoji: "✈️" },
  { value: "whatsapp",  label: "واتساب",     emoji: "💬" },
  { value: "youtube",   label: "يوتيوب",     emoji: "📺" },
  { value: "instagram", label: "انستجرام",   emoji: "📷" },
  { value: "tiktok",    label: "تيك توك",    emoji: "🎵" },
  { value: "website",   label: "موقع",        emoji: "🌐" },
  { value: "other",     label: "أخرى",        emoji: "🔗" },
];

const GRADES = [
  "الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي",
  "الصف الأول الإعدادي", "الصف الثاني الإعدادي", "الصف الثالث الإعدادي",
];

const BLANK_FORM = { grade: GRADES[0], platform: "facebook", url: "", label: "", order: 0 };

export default function GradeLinks() {
  const [links, setLinks] = useState<GradeLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | "new" | null>(null);
  const [form, setForm] = useState<typeof BLANK_FORM>({ ...BLANK_FORM });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [selectedGrade, setSelectedGrade] = useState(GRADES[0]);

  const load = () => {
    setLoading(true);
    fetch(`${BASE}/api/admin/grade-links`, { headers: authHeaders() })
      .then(r => r.json())
      .then(d => setLinks(d.links || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openEdit = (item?: GradeLink) => {
    if (item) {
      setEditingId(item.id);
      setForm({ grade: item.grade, platform: item.platform, url: item.url, label: item.label || "", order: item.order });
    } else {
      setEditingId("new");
      setForm({ ...BLANK_FORM, grade: selectedGrade, order: links.filter(l => l.grade === selectedGrade).length });
    }
  };

  const save = async () => {
    if (!form.url.trim()) return;
    setSaving(true);
    try {
      if (editingId === "new") {
        await fetch(`${BASE}/api/admin/grade-links`, { method: "POST", headers: authHeaders(), body: JSON.stringify(form) });
      } else {
        await fetch(`${BASE}/api/admin/grade-links/${editingId}`, { method: "PUT", headers: authHeaders(), body: JSON.stringify(form) });
      }
      setEditingId(null);
      load();
    } catch { } finally { setSaving(false); }
  };

  const del = async (id: number) => {
    if (!confirm("حذف هذا الرابط؟")) return;
    setDeletingId(id);
    await fetch(`${BASE}/api/admin/grade-links/${id}`, { method: "DELETE", headers: authHeaders() });
    setDeletingId(null);
    load();
  };

  const gradeLinks = links.filter(l => l.grade === selectedGrade);

  const getPlatform = (p: string) => PLATFORM_OPTIONS.find(o => o.value === p) || { emoji: "🔗", label: p };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">روابط المجموعات</h1>
            <p className="text-slate-400 text-sm mt-1">روابط مجموعات التواصل لكل صف دراسي تظهر في تبويب المجتمع</p>
          </div>
          <button onClick={() => openEdit()} className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-bold text-sm transition-colors">
            <Plus className="w-4 h-4" /> إضافة رابط
          </button>
        </div>

        {/* Grade selector */}
        <div className="flex gap-2 flex-wrap">
          {GRADES.map(g => (
            <button key={g} onClick={() => { setSelectedGrade(g); setEditingId(null); }}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all ${selectedGrade === g ? "bg-violet-600 text-white" : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"}`}>
              {g}
            </button>
          ))}
        </div>

        {/* Edit / New Form */}
        {editingId !== null && (
          <div className="bg-slate-800/80 border border-white/10 rounded-2xl p-5 space-y-4">
            <h2 className="text-white font-bold">{editingId === "new" ? "إضافة رابط" : "تعديل الرابط"}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 text-xs font-bold mb-1 block">الصف الدراسي</label>
                <select value={form.grade} onChange={e => setForm(f => ({ ...f, grade: e.target.value }))}
                  className="w-full bg-slate-900/70 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500">
                  {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="text-slate-400 text-xs font-bold mb-1 block">المنصة</label>
                <select value={form.platform} onChange={e => setForm(f => ({ ...f, platform: e.target.value }))}
                  className="w-full bg-slate-900/70 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500">
                  {PLATFORM_OPTIONS.map(p => <option key={p.value} value={p.value}>{p.emoji} {p.label}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-slate-400 text-xs font-bold mb-1 block">الرابط</label>
                <input value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))}
                  className="w-full bg-slate-900/70 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500"
                  placeholder="https://..."
                  dir="ltr"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs font-bold mb-1 block">التسمية (اختياري)</label>
                <input value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
                  className="w-full bg-slate-900/70 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500"
                  placeholder="مثال: جروب الدعم الثانوي"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs font-bold mb-1 block">الترتيب</label>
                <input type="number" value={form.order} onChange={e => setForm(f => ({ ...f, order: parseInt(e.target.value) || 0 }))}
                  className="w-full bg-slate-900/70 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={save} disabled={saving} className="flex items-center gap-2 px-5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                حفظ
              </button>
              <button onClick={() => setEditingId(null)} className="px-5 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl font-bold text-sm transition-colors">
                إلغاء
              </button>
            </div>
          </div>
        )}

        {/* List */}
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-violet-400" /></div>
        ) : gradeLinks.length === 0 ? (
          <div className="text-center py-16 text-slate-500">
            <Link2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>لا توجد روابط لهذا الصف بعد</p>
          </div>
        ) : (
          <div className="space-y-2">
            {gradeLinks.map(link => {
              const plat = getPlatform(link.platform);
              return (
                <div key={link.id} className="flex items-center gap-4 bg-slate-800/50 border border-white/8 rounded-2xl px-5 py-4">
                  <span className="text-2xl">{plat.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-bold text-sm">{link.label || plat.label}</p>
                    <p className="text-slate-500 text-xs truncate mt-0.5 font-mono" dir="ltr">{link.url}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a href={link.url} target="_blank" rel="noreferrer"
                      className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors">
                      <Link2 className="w-3.5 h-3.5" />
                    </a>
                    <button onClick={() => openEdit(link)} className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => del(link.id)} disabled={deletingId === link.id} className="p-1.5 hover:bg-red-500/20 rounded-lg text-slate-400 hover:text-red-400 transition-colors">
                      {deletingId === link.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
