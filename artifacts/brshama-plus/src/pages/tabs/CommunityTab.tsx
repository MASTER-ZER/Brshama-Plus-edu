import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, Plus, X, Check, ChevronRight, BarChart3 } from "lucide-react";
import { useAuthHeaders, useAuth } from "@/hooks/use-auth";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/* ─── Create Poll Modal ─────────────────────────────────────────────────── */
function CreatePollModal({ onClose, onCreated }: { onClose: () => void; onCreated: (p: any) => void }) {
  const headers = useAuthHeaders();
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const validOptions = options.filter(o => o.trim());
    if (!question.trim() || validOptions.length < 2) return;
    setSubmitting(true);
    const res = await fetch(`${BASE}/api/social/polls`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ question, options: validOptions }),
    });
    const data = await res.json();
    if (data.poll) { onCreated(data.poll); onClose(); }
    setSubmitting(false);
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className="w-full max-w-md rounded-t-[32px] p-5"
        style={{
          background: "linear-gradient(180deg, rgba(12,15,40,0.98) 0%, rgba(4,7,26,0.98) 100%)",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-black text-lg">استطلاع جديد</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
            <X className="w-4 h-4 text-white/70" />
          </button>
        </div>

        <input
          value={question}
          onChange={e => setQuestion(e.target.value)}
          placeholder="اكتب سؤالك هنا..."
          className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm placeholder-white/30 focus:outline-none focus:border-blue-500/40 mb-4"
          dir="rtl"
        />

        <p className="text-white/40 text-xs font-bold mb-2">خيارات الإجابة</p>
        <div className="space-y-2 mb-4">
          {options.map((opt, i) => (
            <div key={i} className="flex gap-2 items-center">
              <input
                value={opt}
                onChange={e => {
                  const next = [...options];
                  next[i] = e.target.value;
                  setOptions(next);
                }}
                placeholder={`خيار ${i + 1}`}
                className="flex-1 bg-white/5 border border-white/10 rounded-xl p-3 text-white text-sm placeholder-white/25 focus:outline-none focus:border-blue-500/40"
                dir="rtl"
              />
              {options.length > 2 && (
                <button onClick={() => setOptions(options.filter((_, j) => j !== i))}
                  className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center text-red-400">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        {options.length < 6 && (
          <button onClick={() => setOptions([...options, ""])}
            className="flex items-center gap-2 text-blue-400 text-sm font-bold mb-4">
            <Plus className="w-4 h-4" /> إضافة خيار
          </button>
        )}

        <button
          onClick={submit}
          disabled={!question.trim() || options.filter(o => o.trim()).length < 2 || submitting}
          className="w-full py-3 rounded-2xl font-black text-white disabled:opacity-40"
          style={{ background: "linear-gradient(135deg, #00b4f5, #3b0ff5)", boxShadow: "0 4px 16px rgba(0,180,245,0.3)" }}
        >
          {submitting ? "جاري النشر..." : "نشر الاستطلاع"}
        </button>
      </motion.div>
    </motion.div>
  );
}

/* ─── Poll Card ─────────────────────────────────────────────────────────── */
function PollCard({ poll, onVoted }: { poll: any; onVoted: (pollId: number, idx: number) => void }) {
  const headers = useAuthHeaders();
  const [voting, setVoting] = useState(false);
  const hasVoted = poll.myVote !== null;

  async function vote(idx: number) {
    if (voting) return;
    setVoting(true);
    await fetch(`${BASE}/api/social/polls/${poll.id}/vote`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ optionIndex: idx }),
    });
    onVoted(poll.id, idx);
    setVoting(false);
  }

  const maxVotes = Math.max(...(poll.voteCounts || [1]));

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl overflow-hidden"
      style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
    >
      {/* Header */}
      <div className="flex items-center gap-3 p-4 pb-3">
        <div className="w-9 h-9 rounded-full overflow-hidden border border-white/10 flex-shrink-0">
          {poll.authorPhoto
            ? <img src={poll.authorPhoto} alt="" className="w-full h-full object-cover" />
            : <div className="w-full h-full bg-white/10 flex items-center justify-center text-white font-black text-xs">{poll.authorName?.[0] || "؟"}</div>}
        </div>
        <div>
          <p className="text-white font-bold text-sm">{poll.authorName || "طالب"}</p>
          <div className="flex items-center gap-1 text-white/35 text-xs">
            <BarChart3 className="w-3 h-3" />
            {poll.totalVotes} صوت
          </div>
        </div>
      </div>

      {/* Question */}
      <div className="px-4 pb-3">
        <p className="text-white font-black text-sm leading-relaxed" dir="rtl">🗳 {poll.question}</p>
      </div>

      {/* Options */}
      <div className="px-4 pb-4 space-y-2">
        {(poll.options as string[]).map((opt: string, i: number) => {
          const votes = poll.voteCounts[i] || 0;
          const pct = poll.totalVotes > 0 ? Math.round((votes / poll.totalVotes) * 100) : 0;
          const isMyVote = poll.myVote === i;
          const isWinner = hasVoted && votes === maxVotes && votes > 0;

          return (
            <button
              key={i}
              onClick={() => vote(i)}
              disabled={hasVoted || voting}
              className="w-full relative rounded-2xl overflow-hidden text-right"
              style={{
                background: hasVoted
                  ? (isMyVote ? "rgba(59,11,245,0.15)" : "rgba(255,255,255,0.03)")
                  : "rgba(255,255,255,0.04)",
                border: `1px solid ${isMyVote ? "rgba(59,11,245,0.4)" : "rgba(255,255,255,0.07)"}`,
                transition: "all 0.2s",
              }}
            >
              {/* Progress bar fill */}
              {hasVoted && (
                <div
                  className="absolute inset-0 origin-right"
                  style={{
                    background: isMyVote
                      ? "linear-gradient(90deg, rgba(59,11,245,0.12), rgba(0,180,245,0.08))"
                      : "rgba(255,255,255,0.02)",
                    width: `${pct}%`,
                    right: 0,
                    left: "auto",
                    transition: "width 0.5s ease",
                  }}
                />
              )}
              <div className="relative flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2">
                  {isMyVote && <Check className="w-4 h-4 text-blue-400" />}
                  {isWinner && !isMyVote && <span className="text-xs">🏆</span>}
                </div>
                <div className="flex items-center gap-3">
                  {hasVoted && <span className="text-white/40 text-xs font-bold">{pct}%</span>}
                  <span className="text-white text-sm font-bold" dir="rtl">{opt}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}

/* ─── Main Community Tab ────────────────────────────────────────────────── */
export function CommunityTab() {
  const headers = useAuthHeaders();
  const [polls, setPolls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    fetch(`${BASE}/api/social/polls`, { headers })
      .then(r => r.json())
      .then(d => { setPolls(d.polls || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  function onVoted(pollId: number, idx: number) {
    setPolls(prev => prev.map(p => {
      if (p.id !== pollId) return p;
      const newCounts = [...p.voteCounts];
      if (p.myVote !== null) newCounts[p.myVote] = Math.max(0, newCounts[p.myVote] - 1);
      newCounts[idx] = (newCounts[idx] || 0) + 1;
      const totalVotes = newCounts.reduce((a: number, b: number) => a + b, 0);
      return { ...p, myVote: idx, voteCounts: newCounts, totalVotes };
    }));
  }

  return (
    <div className="space-y-4 pb-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-white">المجتمع</h2>
          <p className="text-white/35 text-xs mt-0.5">استطلاعات ونقاشات الطلاب</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl font-black text-sm text-white"
          style={{ background: "linear-gradient(135deg, #00b4f5, #3b0ff5)", boxShadow: "0 4px 16px rgba(0,180,245,0.3)" }}
        >
          <Plus className="w-4 h-4" />
          استطلاع
        </button>
      </div>

      {/* Info Banner */}
      <div className="rounded-2xl p-3 flex items-center gap-3"
        style={{ background: "rgba(0,180,245,0.06)", border: "1px solid rgba(0,180,245,0.15)" }}>
        <Users className="w-5 h-5 text-cyan-400 shrink-0" />
        <p className="text-white/60 text-xs leading-relaxed">
          شارك في استطلاعات زملائك وافهم رأيهم في المواد الدراسية!
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map(i => (
            <div key={i} className="rounded-3xl p-4 animate-pulse" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-full bg-white/10" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 bg-white/10 rounded-full w-1/3" />
                </div>
              </div>
              <div className="h-4 bg-white/10 rounded-full mb-3" />
              <div className="space-y-2">
                {[1, 2, 3].map(j => <div key={j} className="h-10 bg-white/5 rounded-2xl" />)}
              </div>
            </div>
          ))}
        </div>
      ) : polls.length === 0 ? (
        <div className="text-center py-16">
          <BarChart3 className="w-16 h-16 text-white/10 mx-auto mb-4" />
          <p className="text-white/30 font-bold text-lg">لا توجد استطلاعات بعد</p>
          <p className="text-white/20 text-sm mt-1">كن أول من ينشر استطلاع!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {polls.map(poll => (
            <PollCard key={poll.id} poll={poll} onVoted={onVoted} />
          ))}
        </div>
      )}

      <AnimatePresence>
        {showCreate && (
          <CreatePollModal
            onClose={() => setShowCreate(false)}
            onCreated={poll => setPolls(prev => [{ ...poll, options: JSON.parse(poll.options || "[]"), voteCounts: [], myVote: null, totalVotes: 0, authorName: null }, ...prev])}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
