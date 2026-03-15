import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { useAdminAuth } from "@/hooks/use-admin-auth";
import { Settings2, Plus, Trash2, MessageCircle, Loader2, AlertCircle } from "lucide-react";

type Recipient = {
  id: number;
  chatId: string;
  label: string;
  createdAt: string;
};

const API = import.meta.env.BASE_URL.replace(/\/$/, "").replace("/admin", "") + "/api/admin";

export default function Settings() {
  const { token } = useAdminAuth();
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [chatId, setChatId] = useState("");
  const [label, setLabel] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<number | null>(null);

  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API}/telegram-recipients`, { headers });
      if (!res.ok) throw new Error(await res.text());
      setRecipients(await res.json());
    } catch (e: any) {
      setError(e.message || "فشل تحميل البيانات");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!chatId.trim()) return;
    setAdding(true);
    setAddError(null);
    try {
      const res = await fetch(`${API}/telegram-recipients`, {
        method: "POST",
        headers,
        body: JSON.stringify({ chatId: chatId.trim(), label: label.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل الإضافة");
      setRecipients(prev => [...prev, data]);
      setChatId("");
      setLabel("");
    } catch (e: any) {
      setAddError(e.message || "فشل الإضافة");
    } finally {
      setAdding(false);
    }
  }

  async function handleDelete(id: number) {
    setDeletingId(id);
    try {
      const res = await fetch(`${API}/telegram-recipients/${id}`, { method: "DELETE", headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل الحذف");
      setRecipients(prev => prev.filter(r => r.id !== id));
    } catch (e: any) {
      alert(e.message || "فشل الحذف");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <AdminLayout>
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Settings2 className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-foreground">الإعدادات</h1>
            <p className="text-sm text-muted-foreground">إدارة مستلمي إشعارات التيليجرام</p>
          </div>
        </div>

        {/* Telegram Recipients Card */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-border flex items-center gap-3">
            <MessageCircle className="w-5 h-5 text-[#229ED9]" />
            <div>
              <h2 className="font-bold text-foreground text-base">مستلمو إشعارات تيليجرام</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                أضف أي عدد من الـ Chat IDs — سواء شات شخصي أو جروب أو قناة
              </p>
            </div>
          </div>

          {/* Add Form */}
          <form onSubmit={handleAdd} className="p-5 border-b border-border space-y-3">
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="block text-xs font-bold text-muted-foreground mb-1">Chat ID *</label>
                <input
                  value={chatId}
                  onChange={e => setChatId(e.target.value)}
                  placeholder="مثال: 123456789 أو -1001234567890"
                  className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  dir="ltr"
                  disabled={adding}
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-bold text-muted-foreground mb-1">اسم / وصف (اختياري)</label>
                <input
                  value={label}
                  onChange={e => setLabel(e.target.value)}
                  placeholder="مثال: جروب المشرفين"
                  className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  disabled={adding}
                />
              </div>
            </div>

            {addError && (
              <div className="flex items-center gap-2 text-red-500 text-sm bg-red-500/10 px-3 py-2 rounded-xl">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {addError}
              </div>
            )}

            <button
              type="submit"
              disabled={adding || !chatId.trim()}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl font-bold text-sm hover:bg-primary/90 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              إضافة مستلم
            </button>
          </form>

          {/* Recipients List */}
          <div className="divide-y divide-border">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="text-sm">جاري التحميل...</span>
              </div>
            ) : error ? (
              <div className="flex items-center justify-center gap-2 py-10 text-red-500 text-sm">
                <AlertCircle className="w-4 h-4" />
                {error}
              </div>
            ) : recipients.length === 0 ? (
              <div className="py-10 text-center text-muted-foreground text-sm">
                لا يوجد مستلمون — أضف واحداً من فوق
              </div>
            ) : (
              recipients.map(r => (
                <div key={r.id} className="flex items-center gap-4 px-5 py-4">
                  {/* Telegram icon */}
                  <div className="w-9 h-9 rounded-xl bg-[#229ED9]/10 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-4 h-4 text-[#229ED9]" />
                  </div>

                  <div className="flex-1 min-w-0">
                    {r.label && (
                      <div className="font-bold text-foreground text-sm truncate">{r.label}</div>
                    )}
                    <div className="font-mono text-sm text-muted-foreground" dir="ltr">{r.chatId}</div>
                  </div>

                  <div className="text-xs text-muted-foreground hidden sm:block shrink-0">
                    {new Date(r.createdAt).toLocaleDateString("ar-EG")}
                  </div>

                  <button
                    onClick={() => handleDelete(r.id)}
                    disabled={deletingId === r.id || recipients.length <= 1}
                    title={recipients.length <= 1 ? "يجب أن يبقى مستلم واحد على الأقل" : "حذف"}
                    className="p-2 rounded-xl text-red-500 hover:bg-red-500/10 transition disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
                  >
                    {deletingId === r.id
                      ? <Loader2 className="w-4 h-4 animate-spin" />
                      : <Trash2 className="w-4 h-4" />
                    }
                  </button>
                </div>
              ))
            )}
          </div>

          {recipients.length > 0 && (
            <div className="px-5 py-3 bg-muted/40 text-xs text-muted-foreground text-center">
              {recipients.length} مستلم — كل الإشعارات بتتبعت للكل في نفس الوقت
            </div>
          )}
        </div>

        {/* Info Box */}
        <div className="bg-[#229ED9]/5 border border-[#229ED9]/20 rounded-2xl p-5 text-sm text-muted-foreground space-y-2">
          <div className="font-bold text-foreground text-sm mb-2">📌 كيف تعرف الـ Chat ID؟</div>
          <div>• <strong>شات شخصي:</strong> افتح @userinfobot في تيليجرام وابعت له أي رسالة</div>
          <div>• <strong>جروب أو قناة:</strong> أضف @getidsbot للجروب وابعت له /start</div>
          <div>• الـ IDs الخاصة بالجروبات بتبدأ بـ - (سالب)</div>
        </div>
      </div>
    </AdminLayout>
  );
}
