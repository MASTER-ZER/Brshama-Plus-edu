import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { useAdminAuth } from "@/hooks/use-admin-auth";
import { MessageSquare, Loader2, CheckCircle2, Clock, XCircle, ChevronDown, ChevronUp } from "lucide-react";

type Suggestion = {
  id: number;
  type: string;
  subject: string;
  body: string;
  status: string;
  adminReply: string | null;
  createdAt: string;
  userId: number | null;
  userName: string | null;
  userEmail: string | null;
};

const TYPE_MAP: Record<string, { label: string; emoji: string; color: string }> = {
  suggestion: { label: "اقتراح",  emoji: "💡", color: "text-blue-400 bg-blue-400/10" },
  complaint:  { label: "شكوى",   emoji: "😤", color: "text-red-400 bg-red-400/10" },
  question:   { label: "استفسار", emoji: "❓", color: "text-yellow-400 bg-yellow-400/10" },
};

const STATUS_MAP: Record<string, { label: string; icon: any; color: string }> = {
  open:     { label: "مفتوح",   icon: Clock,        color: "text-yellow-400" },
  replied:  { label: "تم الرد",  icon: CheckCircle2, color: "text-green-400" },
  closed:   { label: "مغلق",    icon: XCircle,      color: "text-white/30" },
};

export default function Suggestions() {
  const { token } = useAdminAuth();
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const [saving, setSaving] = useState(false);

  function apiFetch(path: string, opts?: RequestInit) {
    return fetch(`/api/admin${path}`, {
      ...opts,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(opts?.headers ?? {}) },
    });
  }

  async function load() {
    setLoading(true);
    try {
      const res = await apiFetch("/suggestions");
      const data = await res.json();
      setSuggestions(data.suggestions || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleReply(id: number, status: string) {
    setSaving(true);
    try {
      await apiFetch(`/suggestions/${id}`, {
        method: "PUT",
        body: JSON.stringify({ status, adminReply: replyText || null }),
      });
      setSuggestions(prev => prev.map(s => s.id === id ? { ...s, status, adminReply: replyText || null } : s));
      setExpanded(null);
      setReplyText("");
    } finally {
      setSaving(false);
    }
  }

  const filtered = filter === "all" ? suggestions : suggestions.filter(s => s.status === filter || s.type === filter);

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-purple-500" />
            الاقتراحات والشكاوى
          </h1>
          <span className="text-sm text-gray-400">{suggestions.length} رسالة</span>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          {[
            { v: "all",        l: "الكل" },
            { v: "open",       l: "مفتوح" },
            { v: "replied",    l: "تم الرد" },
            { v: "suggestion", l: "اقتراحات" },
            { v: "complaint",  l: "شكاوى" },
            { v: "question",   l: "استفسارات" },
          ].map(f => (
            <button
              key={f.v}
              onClick={() => setFilter(f.v)}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                filter === f.v ? "bg-purple-600 text-white" : "bg-white/5 text-gray-400 hover:bg-white/10"
              }`}
            >
              {f.l}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-20"><Loader2 className="w-8 h-8 animate-spin mx-auto text-purple-500" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-gray-500">لا توجد رسائل</div>
        ) : (
          <div className="space-y-3">
            {filtered.map(s => {
              const typeInfo = TYPE_MAP[s.type] ?? TYPE_MAP.suggestion;
              const statusInfo = STATUS_MAP[s.status] ?? STATUS_MAP.open;
              const StatusIcon = statusInfo.icon;
              const isExpanded = expanded === s.id;

              return (
                <div key={s.id} className="bg-white/5 rounded-2xl border border-white/10 overflow-hidden">
                  <button
                    className="w-full text-right p-4 flex items-center gap-3"
                    onClick={() => { setExpanded(isExpanded ? null : s.id); setReplyText(s.adminReply || ""); }}
                  >
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${typeInfo.color}`}>
                      {typeInfo.emoji} {typeInfo.label}
                    </span>
                    <div className="flex-1 text-right">
                      <p className="font-bold text-white">{s.subject}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {s.userName || "مجهول"} · {new Date(s.createdAt).toLocaleDateString("ar-EG")}
                      </p>
                    </div>
                    <div className={`flex items-center gap-1 text-xs font-bold ${statusInfo.color}`}>
                      <StatusIcon className="w-3.5 h-3.5" />
                      {statusInfo.label}
                    </div>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 space-y-3 border-t border-white/5 pt-3">
                      <p className="text-white/80 text-sm leading-relaxed">{s.body}</p>
                      {s.userEmail && <p className="text-xs text-gray-500">البريد: {s.userEmail}</p>}

                      <div className="space-y-2">
                        <label className="text-xs text-gray-400 font-bold">رد الإدارة (اختياري)</label>
                        <textarea
                          value={replyText}
                          onChange={e => setReplyText(e.target.value)}
                          rows={3}
                          placeholder="اكتب رداً..."
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-white/30 focus:outline-none focus:border-purple-500/50 resize-none"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleReply(s.id, "replied")}
                            disabled={saving}
                            className="flex-1 bg-green-600/20 hover:bg-green-600/30 text-green-400 border border-green-500/30 py-2 rounded-xl text-sm font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
                          >
                            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                            حفظ الرد
                          </button>
                          <button
                            onClick={() => handleReply(s.id, "closed")}
                            disabled={saving}
                            className="px-4 bg-white/5 hover:bg-white/10 text-gray-400 border border-white/10 py-2 rounded-xl text-sm font-bold transition-colors disabled:opacity-50"
                          >
                            إغلاق
                          </button>
                        </div>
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
