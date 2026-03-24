import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { Plus, Trash2, Loader2, Check, BarChart2, Eye, ToggleLeft, ToggleRight } from "lucide-react";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "");
const authHeaders = () => {
  const t = localStorage.getItem("admin_token");
  return t ? { Authorization: `Bearer ${t}`, "Content-Type": "application/json" } : { "Content-Type": "application/json" };
};

type PollOption = { id: number; text: string; count?: number; orderIndex: number };
type Poll = { id: number; title: string; description: string; isActive: boolean; allowMultiple: boolean; targetGrade: string | null; createdAt: string; responseCount: number; options: PollOption[] };

const GRADES = [
  "الصف الرابع الابتدائي","الصف الخامس الابتدائي","الصف السادس الابتدائي",
  "الصف الأول الإعدادي","الصف الثاني الإعدادي","الصف الثالث الإعدادي",
  "الصف الأول الثانوي","الصف الثاني الثانوي","الصف الثالث الثانوي",
];

export default function Polls() {
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", allowMultiple: false, targetGrade: "", options: ["", ""] });
  const [saving, setSaving] = useState(false);
  const [results, setResults] = useState<Poll | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [toggling, setToggling] = useState<number | null>(null);

  const load = () => {
    setLoading(true);
    fetch(`${BASE}/api/admin/polls`, { headers: authHeaders() })
      .then(r => r.json())
      .then(d => setPolls(d.polls || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const save = async () => {
    if (!form.title.trim() || form.options.filter(o => o.trim()).length < 2) return;
    setSaving(true);
    try {
      await fetch(`${BASE}/api/admin/polls`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          allowMultiple: form.allowMultiple,
          targetGrade: form.targetGrade || null,
          options: form.options.filter(o => o.trim()),
        }),
      });
      setCreating(false);
      setForm({ title: "", description: "", allowMultiple: false, targetGrade: "", options: ["", ""] });
      load();
    } catch { } finally { setSaving(false); }
  };

  const toggleActive = async (poll: Poll) => {
    setToggling(poll.id);
    await fetch(`${BASE}/api/admin/polls/${poll.id}`, {
      method: "PUT", headers: authHeaders(), body: JSON.stringify({ isActive: !poll.isActive }),
    });
    setToggling(null);
    load();
  };

  const del = async (id: number) => {
    if (!confirm("حذف هذا الاستطلاع؟")) return;
    setDeletingId(id);
    await fetch(`${BASE}/api/admin/polls/${id}`, { method: "DELETE", headers: authHeaders() });
    setDeletingId(null);
    if (results?.id === id) setResults(null);
    load();
  };

  const viewResults = async (poll: Poll) => {
    const r = await fetch(`${BASE}/api/admin/polls/${poll.id}/results`, { headers: authHeaders() });
    const d = await r.json();
    setResults({ ...d.poll, options: d.options, responseCount: d.totalVotes });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">استطلاعات الرأي</h1>
            <p className="text-slate-400 text-sm mt-1">إنشاء وإدارة استطلاعات الرأي</p>
          </div>
          <button onClick={() => setCreating(true)} className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-bold text-sm transition-colors">
            <Plus className="w-4 h-4" /> استطلاع جديد
          </button>
        </div>

        {/* Results panel */}
        {results && (
          <div className="bg-slate-800/80 border border-violet-500/30 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-white font-bold">{results.title}</h2>
              <span className="text-slate-400 text-sm">{results.responseCount} مشارك</span>
              <button onClick={() => setResults(null)} className="text-slate-400 hover:text-white text-sm">إغلاق</button>
            </div>
            <div className="space-y-2">
              {results.options.map((opt: PollOption) => {
                const pct = results.responseCount > 0 ? Math.round(((opt.count || 0) / results.responseCount) * 100) : 0;
                return (
                  <div key={opt.id} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-white">{opt.text}</span>
                      <span className="text-slate-400">{opt.count || 0} ({pct}%)</span>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full bg-violet-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Create Form */}
        {creating && (
          <div className="bg-slate-800/80 border border-white/10 rounded-2xl p-5 space-y-4">
            <h2 className="text-white font-bold">استطلاع جديد</h2>
            <div className="space-y-3">
              <div>
                <label className="text-slate-400 text-xs font-bold mb-1 block">عنوان الاستطلاع</label>
                <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full bg-slate-900/70 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500" dir="rtl" />
              </div>
              <div>
                <label className="text-slate-400 text-xs font-bold mb-1 block">وصف (اختياري)</label>
                <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  rows={2} className="w-full bg-slate-900/70 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500 resize-none" dir="rtl" />
              </div>
              <div className="flex gap-4 items-center">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.allowMultiple} onChange={e => setForm(f => ({ ...f, allowMultiple: e.target.checked }))} className="w-4 h-4 rounded" />
                  <span className="text-white text-sm">اختيار متعدد</span>
                </label>
                <select value={form.targetGrade} onChange={e => setForm(f => ({ ...f, targetGrade: e.target.value }))}
                  className="bg-slate-900/70 border border-white/10 rounded-xl px-3 py-1.5 text-white text-sm focus:outline-none focus:border-violet-500">
                  <option value="">جميع الصفوف</option>
                  {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="text-slate-400 text-xs font-bold mb-2 block">الخيارات (2 على الأقل)</label>
                <div className="space-y-2">
                  {form.options.map((opt, i) => (
                    <div key={i} className="flex gap-2">
                      <input value={opt} onChange={e => {
                        const opts = [...form.options]; opts[i] = e.target.value; setForm(f => ({ ...f, options: opts }));
                      }} className="flex-1 bg-slate-900/70 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-violet-500" dir="rtl" placeholder={`خيار ${i + 1}`} />
                      {form.options.length > 2 && (
                        <button onClick={() => setForm(f => ({ ...f, options: f.options.filter((_, j) => j !== i) }))}
                          className="w-8 h-8 flex items-center justify-center text-red-400 hover:text-red-300 rounded-lg hover:bg-red-500/10">×</button>
                      )}
                    </div>
                  ))}
                  <button onClick={() => setForm(f => ({ ...f, options: [...f.options, ""] }))}
                    className="text-violet-400 text-sm font-bold hover:text-violet-300">+ إضافة خيار</button>
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={save} disabled={saving} className="flex items-center gap-2 px-5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-bold text-sm disabled:opacity-50">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} حفظ
              </button>
              <button onClick={() => setCreating(false)} className="px-5 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl font-bold text-sm">إلغاء</button>
            </div>
          </div>
        )}

        {/* List */}
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-violet-400" /></div>
        ) : polls.length === 0 ? (
          <div className="text-center py-16 text-slate-500">لا توجد استطلاعات بعد</div>
        ) : (
          <div className="space-y-3">
            {polls.map(poll => (
              <div key={poll.id} className="bg-slate-800/50 border border-white/8 rounded-2xl p-5">
                <div className="flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-white font-bold">{poll.title}</h3>
                      <span className={`px-2 py-0.5 rounded-lg text-xs font-bold ${poll.isActive ? "bg-green-500/20 text-green-400" : "bg-red-500/10 text-red-400"}`}>
                        {poll.isActive ? "نشط" : "مغلق"}
                      </span>
                      {poll.targetGrade && <span className="px-2 py-0.5 rounded-lg text-xs font-bold bg-blue-500/15 text-blue-400">{poll.targetGrade}</span>}
                    </div>
                    {poll.description && <p className="text-slate-400 text-sm">{poll.description}</p>}
                    <div className="flex items-center gap-3 mt-2 text-slate-500 text-xs">
                      <span>{poll.options?.length || 0} خيارات</span>
                      <span>·</span>
                      <span>{poll.responseCount} مشارك</span>
                      {poll.allowMultiple && <><span>·</span><span>اختيار متعدد</span></>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => viewResults(poll)} className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white" title="النتائج">
                      <BarChart2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => toggleActive(poll)} disabled={toggling === poll.id} className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white">
                      {toggling === poll.id ? <Loader2 className="w-4 h-4 animate-spin" /> : poll.isActive ? <ToggleRight className="w-4 h-4 text-green-400" /> : <ToggleLeft className="w-4 h-4" />}
                    </button>
                    <button onClick={() => del(poll.id)} disabled={deletingId === poll.id} className="p-2 hover:bg-red-500/20 rounded-lg text-slate-400 hover:text-red-400">
                      {deletingId === poll.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
