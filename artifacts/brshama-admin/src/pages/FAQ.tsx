import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { Plus, Pencil, Trash2, ChevronDown, ChevronUp, Loader2, Check, X } from "lucide-react";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "");
const authHeaders = () => {
  const t = localStorage.getItem("admin_token");
  return t ? { Authorization: `Bearer ${t}`, "Content-Type": "application/json" } : { "Content-Type": "application/json" };
};

type FaqItem = { id: number; question: string; answer: string; order: number; isActive: boolean };

export default function FAQ() {
  const [items, setItems] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | "new" | null>(null);
  const [form, setForm] = useState({ question: "", answer: "", order: 0 });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const load = () => {
    setLoading(true);
    fetch(`${BASE}/api/admin/faq`, { headers: authHeaders() })
      .then(r => r.json())
      .then(d => setItems(d.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openEdit = (item?: FaqItem) => {
    if (item) {
      setEditingId(item.id);
      setForm({ question: item.question, answer: item.answer, order: item.order });
    } else {
      setEditingId("new");
      setForm({ question: "", answer: "", order: items.length });
    }
  };

  const save = async () => {
    if (!form.question.trim() || !form.answer.trim()) return;
    setSaving(true);
    try {
      if (editingId === "new") {
        await fetch(`${BASE}/api/admin/faq`, { method: "POST", headers: authHeaders(), body: JSON.stringify(form) });
      } else {
        await fetch(`${BASE}/api/admin/faq/${editingId}`, { method: "PUT", headers: authHeaders(), body: JSON.stringify(form) });
      }
      setEditingId(null);
      load();
    } catch { } finally { setSaving(false); }
  };

  const toggleActive = async (item: FaqItem) => {
    await fetch(`${BASE}/api/admin/faq/${item.id}`, { method: "PUT", headers: authHeaders(), body: JSON.stringify({ isActive: !item.isActive }) });
    load();
  };

  const del = async (id: number) => {
    if (!confirm("حذف هذا السؤال؟")) return;
    setDeletingId(id);
    await fetch(`${BASE}/api/admin/faq/${id}`, { method: "DELETE", headers: authHeaders() });
    setDeletingId(null);
    load();
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">الأسئلة الشائعة</h1>
            <p className="text-slate-400 text-sm mt-1">إدارة الأسئلة الشائعة التي تظهر للطلاب</p>
          </div>
          <button onClick={() => openEdit()} className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-bold text-sm transition-colors">
            <Plus className="w-4 h-4" /> إضافة سؤال
          </button>
        </div>

        {/* New / Edit Form */}
        {editingId !== null && (
          <div className="bg-slate-800/80 border border-white/10 rounded-2xl p-5 space-y-4">
            <h2 className="text-white font-bold">{editingId === "new" ? "إضافة سؤال جديد" : "تعديل السؤال"}</h2>
            <div className="space-y-3">
              <div>
                <label className="text-slate-400 text-xs font-bold mb-1 block">السؤال</label>
                <input
                  value={form.question} onChange={e => setForm(f => ({ ...f, question: e.target.value }))}
                  className="w-full bg-slate-900/70 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500"
                  placeholder="اكتب السؤال..."
                  dir="rtl"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs font-bold mb-1 block">الإجابة</label>
                <textarea
                  value={form.answer} onChange={e => setForm(f => ({ ...f, answer: e.target.value }))}
                  rows={4}
                  className="w-full bg-slate-900/70 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500 resize-none"
                  placeholder="اكتب الإجابة..."
                  dir="rtl"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-slate-400 text-xs font-bold">الترتيب</label>
                <input
                  type="number" value={form.order} onChange={e => setForm(f => ({ ...f, order: parseInt(e.target.value) || 0 }))}
                  className="w-20 bg-slate-900/70 border border-white/10 rounded-xl px-3 py-1.5 text-white text-sm focus:outline-none focus:border-violet-500"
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
        ) : items.length === 0 ? (
          <div className="text-center py-16 text-slate-500">لا توجد أسئلة بعد</div>
        ) : (
          <div className="space-y-3">
            {items.map(item => (
              <div key={item.id} className="bg-slate-800/50 border border-white/8 rounded-2xl overflow-hidden">
                <div
                  className="flex items-center gap-3 px-5 py-4 cursor-pointer hover:bg-white/3 transition-colors"
                  onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                >
                  <span className="text-slate-500 text-xs font-bold w-6 text-center">{item.order}</span>
                  <p className="flex-1 text-white font-bold text-sm text-right">{item.question}</p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={e => { e.stopPropagation(); toggleActive(item); }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${item.isActive ? "bg-green-500/20 text-green-400 border border-green-500/30" : "bg-red-500/10 text-red-400 border border-red-500/20"}`}
                    >
                      {item.isActive ? "نشط" : "مخفي"}
                    </button>
                    <button onClick={e => { e.stopPropagation(); openEdit(item); }} className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={e => { e.stopPropagation(); del(item.id); }} disabled={deletingId === item.id} className="p-1.5 hover:bg-red-500/20 rounded-lg text-slate-400 hover:text-red-400 transition-colors">
                      {deletingId === item.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                    </button>
                    {expandedId === item.id ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
                  </div>
                </div>
                {expandedId === item.id && (
                  <div className="px-14 pb-4">
                    <p className="text-slate-300 text-sm leading-relaxed text-right whitespace-pre-wrap">{item.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
