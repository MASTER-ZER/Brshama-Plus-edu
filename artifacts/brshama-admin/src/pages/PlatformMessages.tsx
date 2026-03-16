import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { useAdminAuth } from "@/hooks/use-admin-auth";
import { Bell, Save, Loader2, ToggleLeft, ToggleRight, CheckCircle2 } from "lucide-react";

type AdminMessage = {
  id: number;
  key: string;
  title: string;
  body: string;
  isActive: boolean;
  updatedAt: string;
};

const KEY_LABELS: Record<string, string> = {
  login_why_register: "📝 رسالة تشجيع التسجيل (صفحة الدخول)",
  home_why_subscribe:  "🎓 رسالة تشجيع الاشتراك (الرئيسية)",
  vision:              "🌟 رؤيتنا / رسالة المنصة",
};

export default function PlatformMessages() {
  const { token } = useAdminAuth();
  const [messages, setMessages] = useState<AdminMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, { title: string; body: string; isActive: boolean }>>({});

  function apiFetch(path: string, opts?: RequestInit) {
    return fetch(`/api/admin${path}`, {
      ...opts,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(opts?.headers ?? {}) },
    });
  }

  async function load() {
    setLoading(true);
    try {
      const res = await apiFetch("/messages");
      const data = await res.json();
      const msgs: AdminMessage[] = data.messages || [];
      setMessages(msgs);
      const initEdits: typeof edits = {};
      msgs.forEach(m => { initEdits[m.key] = { title: m.title, body: m.body, isActive: m.isActive }; });
      setEdits(initEdits);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleSave(key: string) {
    setSaving(key);
    try {
      const e = edits[key];
      await apiFetch(`/messages/${key}`, {
        method: "PUT",
        body: JSON.stringify({ title: e.title, body: e.body, isActive: e.isActive }),
      });
      setSaved(key);
      setTimeout(() => setSaved(null), 2500);
    } finally {
      setSaving(null);
    }
  }

  function updateEdit(key: string, field: string, value: any) {
    setEdits(prev => ({ ...prev, [key]: { ...prev[key], [field]: value } }));
  }

  return (
    <AdminLayout>
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center gap-2">
          <Bell className="w-6 h-6 text-purple-500" />
          <h1 className="text-2xl font-bold">رسائل المنصة</h1>
        </div>
        <p className="text-gray-400 text-sm">هذه الرسائل تظهر للطلاب في مواضع مختلفة في التطبيق</p>

        {loading ? (
          <div className="text-center py-20"><Loader2 className="w-8 h-8 animate-spin mx-auto text-purple-500" /></div>
        ) : (
          <div className="space-y-6">
            {messages.map(msg => {
              const e = edits[msg.key] || { title: msg.title, body: msg.body, isActive: msg.isActive };
              const isSavingThis = saving === msg.key;
              const isSavedThis = saved === msg.key;

              return (
                <div key={msg.key} className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-white">
                      {KEY_LABELS[msg.key] || msg.key}
                    </h2>
                    <button
                      onClick={() => updateEdit(msg.key, "isActive", !e.isActive)}
                      className={`flex items-center gap-1.5 text-sm font-bold transition-colors ${e.isActive ? "text-green-400" : "text-gray-500"}`}
                    >
                      {e.isActive
                        ? <ToggleRight className="w-6 h-6" />
                        : <ToggleLeft className="w-6 h-6" />
                      }
                      {e.isActive ? "مفعّل" : "مخفي"}
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="text-xs text-gray-400 font-bold mb-1 block">العنوان</label>
                      <input
                        value={e.title}
                        onChange={ev => updateEdit(msg.key, "title", ev.target.value)}
                        placeholder="العنوان..."
                        className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-purple-500/50"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 font-bold mb-1 block">المحتوى</label>
                      <textarea
                        value={e.body}
                        onChange={ev => updateEdit(msg.key, "body", ev.target.value)}
                        rows={4}
                        placeholder="المحتوى..."
                        className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-purple-500/50 resize-none"
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => handleSave(msg.key)}
                    disabled={isSavingThis}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                      isSavedThis
                        ? "bg-green-600/20 text-green-400 border border-green-500/30"
                        : "bg-purple-600 hover:bg-purple-700 text-white"
                    } disabled:opacity-50`}
                  >
                    {isSavingThis
                      ? <Loader2 className="w-4 h-4 animate-spin" />
                      : isSavedThis
                      ? <CheckCircle2 className="w-4 h-4" />
                      : <Save className="w-4 h-4" />
                    }
                    {isSavedThis ? "تم الحفظ" : "حفظ"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
