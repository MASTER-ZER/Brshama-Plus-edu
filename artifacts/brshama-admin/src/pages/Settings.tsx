import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { useAdminAuth } from "@/hooks/use-admin-auth";
import { Settings2, Plus, Trash2, MessageCircle, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";

type Recipient = {
  id: number;
  chatId: string;
  label: string;
  createdAt: string;
};

export default function Settings() {
  const { token } = useAdminAuth();

  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [chatId, setChatId] = useState("");
  const [label, setLabel] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState(false);

  const [deletingId, setDeletingId] = useState<number | null>(null);

  function apiFetch(path: string, opts?: RequestInit) {
    return fetch(`/api/admin${path}`, {
      ...opts,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(opts?.headers ?? {}),
      },
    });
  }

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch("/telegram-recipients");
      if (!res.ok) throw new Error("فشل تحميل البيانات");
      setRecipients(await res.json());
    } catch (e: any) {
      setError(e.message || "خطأ في الاتصال");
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
    setAddSuccess(false);
    try {
      const res = await apiFetch("/telegram-recipients", {
        method: "POST",
        body: JSON.stringify({ chatId: chatId.trim(), label: label.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل الإضافة");
      setRecipients(prev => [...prev, data]);
      setChatId("");
      setLabel("");
      setAddSuccess(true);
      setTimeout(() => setAddSuccess(false), 3000);
    } catch (e: any) {
      setAddError(e.message || "فشل الإضافة");
    } finally {
      setAdding(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("هل أنت متأكد من حذف هذا المستلم؟")) return;
    setDeletingId(id);
    try {
      const res = await apiFetch(`/telegram-recipients/${id}`, { method: "DELETE" });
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
          <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Settings2 className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-foreground">الإعدادات</h1>
            <p className="text-sm text-muted-foreground">إدارة إشعارات تيليجرام</p>
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">

          {/* Card Header */}
          <div className="px-6 py-5 border-b border-border bg-[#229ED9]/5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#229ED9]/15 flex items-center justify-center">
                <MessageCircle className="w-5 h-5 text-[#229ED9]" />
              </div>
              <div>
                <h2 className="font-bold text-foreground">Chat IDs تيليجرام</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  كل الإشعارات بتتبعت لكل الـ IDs دي في نفس الوقت — شات شخصي، جروب، أو قناة
                </p>
              </div>
            </div>
          </div>

          {/* Add Form */}
          <form onSubmit={handleAdd} className="px-6 py-5 border-b border-border space-y-4 bg-card">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5">
                  Chat ID <span className="text-red-500">*</span>
                </label>
                <input
                  value={chatId}
                  onChange={e => { setChatId(e.target.value); setAddError(null); }}
                  placeholder="مثال: 123456789 أو -1001234567890"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm font-mono placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition"
                  dir="ltr"
                  disabled={adding}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5">
                  اسم وصفي (اختياري)
                </label>
                <input
                  value={label}
                  onChange={e => setLabel(e.target.value)}
                  placeholder="مثال: جروب المشرفين"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition"
                  disabled={adding}
                />
              </div>
            </div>

            {addError && (
              <div className="flex items-center gap-2 text-red-500 text-sm bg-red-500/10 px-4 py-2.5 rounded-xl border border-red-500/20">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {addError}
              </div>
            )}

            {addSuccess && (
              <div className="flex items-center gap-2 text-green-500 text-sm bg-green-500/10 px-4 py-2.5 rounded-xl border border-green-500/20">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                تمت الإضافة بنجاح ✓
              </div>
            )}

            <button
              type="submit"
              disabled={adding || !chatId.trim()}
              className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-xl font-bold text-sm hover:bg-primary/90 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {adding
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Plus className="w-4 h-4" />
              }
              إضافة مستلم جديد
            </button>
          </form>

          {/* Recipients List */}
          <div>
            {loading ? (
              <div className="flex items-center justify-center gap-3 py-12 text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="text-sm font-medium">جاري التحميل...</span>
              </div>
            ) : error ? (
              <div className="flex flex-col items-center gap-3 py-12 text-red-500">
                <AlertCircle className="w-8 h-8" />
                <span className="text-sm font-medium">{error}</span>
                <button
                  onClick={load}
                  className="text-xs text-primary hover:underline"
                >
                  إعادة المحاولة
                </button>
              </div>
            ) : recipients.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground text-sm">
                لا يوجد مستلمون — أضف واحداً من الفورم فوق
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recipients.map((r, i) => (
                  <div
                    key={r.id}
                    className="flex items-center gap-4 px-6 py-4 hover:bg-accent/30 transition-colors"
                  >
                    {/* Number badge */}
                    <div className="w-7 h-7 rounded-lg bg-[#229ED9]/10 flex items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-[#229ED9]">{i + 1}</span>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      {r.label ? (
                        <>
                          <div className="font-bold text-foreground text-sm truncate">{r.label}</div>
                          <div className="font-mono text-xs text-muted-foreground mt-0.5" dir="ltr">{r.chatId}</div>
                        </>
                      ) : (
                        <div className="font-mono text-sm text-foreground" dir="ltr">{r.chatId}</div>
                      )}
                    </div>

                    {/* Date */}
                    <div className="text-xs text-muted-foreground hidden sm:block shrink-0">
                      {new Date(r.createdAt).toLocaleDateString("ar-EG")}
                    </div>

                    {/* Delete */}
                    <button
                      onClick={() => handleDelete(r.id)}
                      disabled={deletingId === r.id || recipients.length <= 1}
                      title={recipients.length <= 1 ? "لازم يفضل مستلم واحد على الأقل" : "حذف"}
                      className="p-2 rounded-xl text-red-500 hover:bg-red-500/10 transition disabled:opacity-25 disabled:cursor-not-allowed shrink-0"
                    >
                      {deletingId === r.id
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <Trash2 className="w-4 h-4" />
                      }
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer count */}
          {!loading && !error && recipients.length > 0 && (
            <div className="px-6 py-3 border-t border-border bg-muted/30 text-xs text-muted-foreground text-center font-medium">
              {recipients.length} مستلم نشط — الإشعارات بتتبعت للكل في نفس الوقت
            </div>
          )}
        </div>

        {/* Help Box */}
        <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-5 space-y-2 text-sm">
          <div className="font-bold text-foreground mb-3">📌 إزاي تعرف الـ Chat ID؟</div>
          <div className="flex gap-2 text-muted-foreground">
            <span className="text-amber-500 font-bold shrink-0">•</span>
            <span><strong className="text-foreground">شات شخصي:</strong> افتح @userinfobot في تيليجرام وابعت له أي رسالة — هيردك بالـ ID</span>
          </div>
          <div className="flex gap-2 text-muted-foreground">
            <span className="text-amber-500 font-bold shrink-0">•</span>
            <span><strong className="text-foreground">جروب أو سوبرجروب:</strong> أضف @getidsbot للجروب وابعت له /start</span>
          </div>
          <div className="flex gap-2 text-muted-foreground">
            <span className="text-amber-500 font-bold shrink-0">•</span>
            <span><strong className="text-foreground">قناة:</strong> حوّل القناة لـ public مؤقتاً وهتلاقي الـ ID في إعداداتها</span>
          </div>
          <div className="flex gap-2 text-muted-foreground">
            <span className="text-amber-500 font-bold shrink-0">•</span>
            <span>IDs الجروبات والقنوات بتبدأ بـ <span className="font-mono font-bold text-foreground">-</span> (سالب)</span>
          </div>
        </div>

      </div>
    </AdminLayout>
  );
}
