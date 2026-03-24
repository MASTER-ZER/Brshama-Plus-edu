import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { Pencil, Loader2, Check, Link2, Save } from "lucide-react";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "");
const authHeaders = () => {
  const t = localStorage.getItem("admin_token");
  return t ? { Authorization: `Bearer ${t}`, "Content-Type": "application/json" } : { "Content-Type": "application/json" };
};

type GradeLink = { grade: string; whatsappUrl: string | null; telegramUrl: string | null; updatedAt: string };

const GRADES = [
  "الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي",
  "الصف الأول الإعدادي", "الصف الثاني الإعدادي", "الصف الثالث الإعدادي",
  "الصف الرابع الابتدائي", "الصف الخامس الابتدائي", "الصف السادس الابتدائي",
];

export default function GradeLinks() {
  const [links, setLinks] = useState<GradeLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingGrade, setEditingGrade] = useState<string | null>(null);
  const [form, setForm] = useState({ whatsappUrl: "", telegramUrl: "" });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = () => {
    setLoading(true);
    fetch(`${BASE}/api/admin/grade-links`, { headers: authHeaders() })
      .then(r => r.json())
      .then(d => setLinks(d.links || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const getLink = (grade: string) => links.find(l => l.grade === grade);

  const openEdit = (grade: string) => {
    const link = getLink(grade);
    setEditingGrade(grade);
    setForm({ whatsappUrl: link?.whatsappUrl || "", telegramUrl: link?.telegramUrl || "" });
    setSaved(false);
  };

  const save = async () => {
    if (!editingGrade) return;
    setSaving(true);
    try {
      await fetch(`${BASE}/api/admin/grade-links/${encodeURIComponent(editingGrade)}`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({ whatsappUrl: form.whatsappUrl || null, telegramUrl: form.telegramUrl || null }),
      });
      setSaved(true);
      load();
    } catch { } finally { setSaving(false); }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">روابط المجموعات</h1>
          <p className="text-slate-400 text-sm mt-1">روابط واتساب وتيليجرام لكل صف دراسي — تظهر في تطبيق الطالب حسب صفه</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-violet-400" /></div>
        ) : (
          <div className="space-y-3">
            {GRADES.map(grade => {
              const link = getLink(grade);
              const isEditing = editingGrade === grade;
              return (
                <div key={grade} className="bg-slate-800/50 border border-white/8 rounded-2xl overflow-hidden">
                  <div className="flex items-center gap-3 px-5 py-4">
                    <div className="flex-1">
                      <p className="text-white font-bold text-sm">{grade}</p>
                      <div className="flex gap-3 mt-1">
                        {link?.whatsappUrl ? (
                          <a href={link.whatsappUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-green-400 text-xs hover:underline">
                            💬 واتساب
                          </a>
                        ) : <span className="text-slate-600 text-xs">لا يوجد واتساب</span>}
                        {link?.telegramUrl ? (
                          <a href={link.telegramUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-blue-400 text-xs hover:underline">
                            ✈️ تيليجرام
                          </a>
                        ) : <span className="text-slate-600 text-xs">لا يوجد تيليجرام</span>}
                      </div>
                    </div>
                    <button onClick={() => isEditing ? setEditingGrade(null) : openEdit(grade)}
                      className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors">
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>

                  {isEditing && (
                    <div className="border-t border-white/8 px-5 pb-4 pt-3 space-y-3">
                      <div>
                        <label className="text-slate-400 text-xs font-bold mb-1 block">رابط واتساب</label>
                        <input
                          value={form.whatsappUrl}
                          onChange={e => { setForm(f => ({ ...f, whatsappUrl: e.target.value })); setSaved(false); }}
                          className="w-full bg-slate-900/70 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-green-500"
                          placeholder="https://chat.whatsapp.com/..."
                          dir="ltr"
                        />
                      </div>
                      <div>
                        <label className="text-slate-400 text-xs font-bold mb-1 block">رابط تيليجرام</label>
                        <input
                          value={form.telegramUrl}
                          onChange={e => { setForm(f => ({ ...f, telegramUrl: e.target.value })); setSaved(false); }}
                          className="w-full bg-slate-900/70 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
                          placeholder="https://t.me/..."
                          dir="ltr"
                        />
                      </div>
                      <div className="flex gap-3">
                        <button onClick={save} disabled={saving}
                          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition-colors ${saved ? "bg-green-600/20 text-green-400 border border-green-500/30" : "bg-violet-600 hover:bg-violet-700 text-white"} disabled:opacity-50`}>
                          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                          {saved ? "تم الحفظ" : "حفظ"}
                        </button>
                        <button onClick={() => setEditingGrade(null)} className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl font-bold text-sm">
                          إغلاق
                        </button>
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
