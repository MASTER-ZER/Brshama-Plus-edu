import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { cn } from "@/lib/utils";
import {
  Plus, Trash2, Check, X, Edit2, Zap, Trophy, ChevronDown,
  ChevronLeft, Play, Pause, Users, Clock, Loader2, BarChart2,
  Medal, Eye, RefreshCw, AlertCircle, FileJson
} from "lucide-react";

function apiHeaders() {
  const t = localStorage.getItem("admin_token");
  return { "Content-Type": "application/json", ...(t ? { Authorization: `Bearer ${t}` } : {}) };
}
async function apiFetch(path: string, opts: RequestInit = {}) {
  const t = localStorage.getItem("admin_token");
  const headers: Record<string, string> = {
    ...(opts.body && !(opts.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
    ...(t ? { Authorization: `Bearer ${t}` } : {}),
  };
  const res = await fetch(`/api${path}`, { ...opts, headers: { ...headers, ...(opts.headers as any || {}) } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

type Competition = {
  id: number; title: string; description?: string;
  timeLimitMinutes: number; isActive: boolean; prize?: string; createdAt: string;
};
type CQuestion = {
  id?: number; text: string; options: string[]; correctIndex: number;
  hint?: string; difficulty: "easy" | "medium" | "hard"; orderIndex?: number;
};
type LeaderEntry = {
  rank: number; fullName: string; email: string; score: string;
  correctAnswers: number; totalQuestions: number; timeTakenSeconds: number;
  profilePhoto?: string; grade?: string; governorate?: string; submittedAt: string;
};

// ─── Question Editor ───────────────────────────────────────────────────────────
function QuestionEditor({ q, idx, onChange, onDelete }: {
  q: CQuestion; idx: number;
  onChange: (q: CQuestion) => void;
  onDelete: () => void;
}) {
  return (
    <div className="bg-black/40 border border-white/10 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black text-white/60 bg-white/5 px-2 py-1 rounded-full">س {idx + 1}</span>
        <div className="flex items-center gap-2">
          <select
            value={q.difficulty}
            onChange={e => onChange({ ...q, difficulty: e.target.value as any })}
            className="bg-black/40 border border-white/10 rounded-lg px-2 py-1 text-xs text-white focus:outline-none"
          >
            <option value="easy">سهل</option>
            <option value="medium">متوسط</option>
            <option value="hard">صعب</option>
          </select>
          <button onClick={onDelete} className="text-red-400/60 hover:text-red-400 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
        </div>
      </div>

      <textarea
        value={q.text}
        onChange={e => onChange({ ...q, text: e.target.value })}
        placeholder="نص السؤال..."
        rows={2}
        className="w-full bg-black/30 border border-white/10 rounded-xl p-2.5 text-white text-sm focus:outline-none focus:border-primary/50 resize-none"
      />

      <div className="grid grid-cols-2 gap-2">
        {q.options.map((opt, oi) => (
          <div key={oi} className="flex items-center gap-2">
            <button
              onClick={() => onChange({ ...q, correctIndex: oi })}
              className={cn("w-5 h-5 rounded-full border-2 shrink-0 transition-all", q.correctIndex === oi ? "border-green-400 bg-green-400" : "border-white/20 hover:border-green-400/50")}
            />
            <input
              value={opt}
              onChange={e => { const opts = [...q.options]; opts[oi] = e.target.value; onChange({ ...q, options: opts }); }}
              placeholder={`خيار ${oi + 1}`}
              className="flex-1 bg-black/30 border border-white/10 rounded-lg p-1.5 text-white text-xs focus:outline-none focus:border-primary/40"
            />
          </div>
        ))}
      </div>

      <input
        value={q.hint || ""}
        onChange={e => onChange({ ...q, hint: e.target.value })}
        placeholder="تلميح (اختياري)..."
        className="w-full bg-amber-500/5 border border-amber-500/20 rounded-lg p-1.5 text-amber-200/80 text-xs focus:outline-none focus:border-amber-400/40 placeholder:text-amber-500/30"
      />
    </div>
  );
}

// ─── Leaderboard Modal ─────────────────────────────────────────────────────────
function LeaderboardModal({ competitionId, title, onClose }: { competitionId: number; title: string; onClose: () => void }) {
  const [data, setData] = useState<LeaderEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch(`/admin/competitions/${competitionId}/leaderboard`)
      .then(setData).finally(() => setLoading(false));
  }, [competitionId]);

  const medals = ["🥇", "🥈", "🥉"];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-2xl bg-[#111120] border border-white/10 rounded-3xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <div>
            <h2 className="text-lg font-black text-white flex items-center gap-2"><Trophy className="w-5 h-5 text-amber-400" /> ليدربورد</h2>
            <p className="text-xs text-white/40 mt-0.5">{title}</p>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white p-2"><X className="w-5 h-5" /></button>
        </div>
        <div className="overflow-y-auto flex-1 p-4">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : data.length === 0 ? (
            <div className="text-center py-12 text-white/40">لا يوجد مشاركين بعد</div>
          ) : (
            <div className="space-y-2">
              {data.map((entry, i) => (
                <div key={i} className={cn(
                  "flex items-center gap-4 p-3 rounded-2xl border transition-all",
                  i === 0 ? "bg-amber-500/10 border-amber-500/30" :
                    i === 1 ? "bg-slate-400/10 border-slate-400/20" :
                      i === 2 ? "bg-orange-600/10 border-orange-500/20" :
                        "bg-white/3 border-white/5"
                )}>
                  <div className="text-2xl w-8 text-center">{medals[i] || `#${i + 1}`}</div>
                  <div className="w-10 h-10 rounded-xl overflow-hidden bg-primary/20 flex items-center justify-center shrink-0">
                    {entry.profilePhoto
                      ? <img src={entry.profilePhoto} alt="" className="w-full h-full object-cover" />
                      : <span className="text-white font-bold text-sm">{entry.fullName?.[0] || "؟"}</span>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-white font-black text-sm truncate">{entry.fullName || "—"}</div>
                    <div className="text-white/40 text-[10px]">{entry.grade} • {entry.governorate}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-green-400 font-black text-sm">{Math.round(parseFloat(entry.score))}%</div>
                    <div className="text-white/40 text-[10px]">{Math.floor(entry.timeTakenSeconds / 60)}:{String(entry.timeTakenSeconds % 60).padStart(2, "0")}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Competition Editor Panel ──────────────────────────────────────────────────
function CompetitionEditor({ comp, onClose, onSaved }: { comp: Competition; onClose: () => void; onSaved: () => void }) {
  const [tab, setTab] = useState<"info" | "questions">("questions");
  const [title, setTitle] = useState(comp.title);
  const [desc, setDesc] = useState(comp.description || "");
  const [timeLimit, setTimeLimit] = useState(comp.timeLimitMinutes);
  const [prize, setPrize] = useState(comp.prize || "");
  const [questions, setQuestions] = useState<CQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [isActive, setIsActive] = useState(comp.isActive);
  const [jsonInput, setJsonInput] = useState("");
  const [parsingError, setParsingError] = useState("");
  const [parsedQuestions, setParsedQuestions] = useState<CQuestion[] | null>(null);
  const [showJsonParser, setShowJsonParser] = useState(false);

  useEffect(() => {
    apiFetch(`/admin/competitions/${comp.id}/full`).then(d => {
      setQuestions(d.questions.map((q: any) => ({ ...q, difficulty: q.difficulty || "medium" })));
      setLoading(false);
    });
  }, [comp.id]);

  const addQuestion = () => setQuestions(q => [...q, {
    text: "", options: ["", "", "", ""], correctIndex: 0, difficulty: "medium", hint: ""
  }]);

  const [repairWarning, setRepairWarning] = useState("");

  const tryRepairJSON = (raw: string): string | null => {
    const trimmed = raw.trim();
    const startIdx = trimmed.indexOf("[");
    if (startIdx === -1) return null;
    const arr = trimmed.slice(startIdx);
    let depth = 0;
    let lastCompleteObjEnd = -1;
    let inString = false;
    let escape = false;
    for (let i = 0; i < arr.length; i++) {
      const ch = arr[i];
      if (escape) { escape = false; continue; }
      if (ch === "\\" && inString) { escape = true; continue; }
      if (ch === '"') { inString = !inString; continue; }
      if (inString) continue;
      if (ch === "{") depth++;
      if (ch === "}") {
        depth--;
        if (depth === 0) lastCompleteObjEnd = i;
      }
    }
    if (lastCompleteObjEnd === -1) return null;
    return arr.slice(0, lastCompleteObjEnd + 1) + "]";
  };

  const parseAIJSON = () => {
    setParsingError("");
    setRepairWarning("");
    setParsedQuestions(null);
    if (!jsonInput.trim()) { setParsingError("الرجاء لصق JSON أولاً"); return; }

    const buildQuestions = (data: any[]): CQuestion[] =>
      data.map((item: any) => {
        if (!item.question || !item.options || !item.answer)
          throw new Error("كل سؤال يجب أن يحتوي على: question, options, answer");
        if (!Array.isArray(item.options) || item.options.length < 2)
          throw new Error("كل سؤال يجب أن يحتوي على خياراتين على الأقل");
        const correctIndex = item.options.indexOf(item.answer);
        if (correctIndex === -1)
          throw new Error(`الإجابة الصحيحة "${item.answer}" غير موجودة في الخيارات`);
        return {
          text: item.question,
          options: item.options,
          correctIndex,
          hint: item.hint || "",
          difficulty: (item.difficulty === "easy" || item.difficulty === "hard") ? item.difficulty : "medium" as const,
        };
      });

    try {
      let data = JSON.parse(jsonInput);
      if (!Array.isArray(data)) data = [data];
      const parsed = buildQuestions(data);
      if (parsed.length === 0) throw new Error("لم يتم العثور على أسئلة");
      setParsedQuestions(parsed);
    } catch (firstErr) {
      const errMsg = (firstErr as Error).message;
      const isUnterminated = errMsg.toLowerCase().includes("unterminated") || errMsg.includes("position");
      if (isUnterminated) {
        const repaired = tryRepairJSON(jsonInput);
        if (repaired) {
          try {
            const data = JSON.parse(repaired);
            const parsed = buildQuestions(Array.isArray(data) ? data : [data]);
            if (parsed.length > 0) {
              setRepairWarning(`تم إصلاح الـ JSON المقطوع تلقائياً — تم استرداد ${parsed.length} سؤال كامل`);
              setParsedQuestions(parsed);
              return;
            }
          } catch { /* fall through */ }
        }
        setParsingError("الـ JSON مقطوع في المنتصف — الرجاء طلب باقي الأسئلة من ChatGPT وإعادة المحاولة");
      } else {
        setParsingError(`خطأ في الصيغة: ${errMsg}`);
      }
    }
  };

  const applyParsedQuestions = () => {
    if (!parsedQuestions) return;
    setQuestions(q => [...q, ...parsedQuestions]);
    setJsonInput("");
    setParsedQuestions(null);
    setShowJsonParser(false);
  };

  const toggleActive = async () => {
    setToggling(true);
    try {
      const updated = await apiFetch(`/admin/competitions/${comp.id}/toggle`, { method: "PATCH" });
      setIsActive(updated.isActive);
      onSaved();
    } catch { alert("حدث خطأ أثناء تغيير حالة المسابقة"); }
    setToggling(false);
  };

  const saveInfo = async () => {
    setSaving(true);
    try {
      await apiFetch(`/admin/competitions/${comp.id}`, {
        method: "PUT", body: JSON.stringify({ title, description: desc, timeLimitMinutes: timeLimit, prize }),
      });
      onSaved();
    } catch { alert("حدث خطأ"); }
    setSaving(false);
  };

  const saveQuestions = async () => {
    setSaving(true);
    try {
      const valid = questions.filter(q => q.text.trim() && q.options.every(o => o.trim()));
      await apiFetch(`/admin/competitions/${comp.id}/questions`, {
        method: "PUT", body: JSON.stringify({ questions: valid }),
      });
      onSaved();
      alert("تم حفظ الأسئلة ✓");
    } catch { alert("حدث خطأ"); }
    setSaving(false);
  };

  return (
    <div className="flex flex-col h-full bg-[#080812]">
      {/* Header */}
      <div className="p-4 border-b border-white/5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-white font-black text-base">{comp.title}</h3>
            <p className="text-white/40 text-xs mt-0.5">{questions.length} سؤال</p>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white p-1"><X className="w-5 h-5" /></button>
        </div>

        {/* Toggle Button */}
        <button
          onClick={toggleActive}
          disabled={toggling}
          className={cn(
            "w-full flex items-center justify-center gap-3 py-3 rounded-2xl font-black text-sm transition-all border-2",
            isActive
              ? "bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20"
              : "bg-green-500/10 border-green-500/30 text-green-400 hover:bg-green-500/20"
          )}
        >
          {toggling ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : isActive ? (
            <Pause className="w-4 h-4" />
          ) : (
            <Play className="w-4 h-4" />
          )}
          {toggling ? "جاري التحديث..." : isActive ? "إيقاف المسابقة (نشطة الآن)" : "تفعيل المسابقة (متوقفة الآن)"}
          <span className={cn(
            "w-2 h-2 rounded-full shrink-0",
            isActive ? "bg-green-400 animate-pulse" : "bg-white/20"
          )} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/5">
        {([["questions", "الأسئلة"], ["info", "البيانات"]] as const).map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("flex-1 py-2.5 text-xs font-black transition-all", tab === k ? "text-primary border-b-2 border-primary" : "text-white/40 hover:text-white")}>
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {tab === "info" ? (
          <>
            <div>
              <label className="text-white/50 text-xs font-bold mb-1 block">عنوان المسابقة</label>
              <input value={title} onChange={e => setTitle(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white text-sm focus:outline-none focus:border-primary/50" />
            </div>
            <div>
              <label className="text-white/50 text-xs font-bold mb-1 block">الوصف</label>
              <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={3} className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white text-sm focus:outline-none focus:border-primary/50 resize-none" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-white/50 text-xs font-bold mb-1 block">المدة (دقيقة)</label>
                <input type="number" value={timeLimit} onChange={e => setTimeLimit(+e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white text-sm focus:outline-none" />
              </div>
              <div>
                <label className="text-white/50 text-xs font-bold mb-1 block">الجائزة</label>
                <input value={prize} onChange={e => setPrize(e.target.value)} placeholder="مثلاً: كوبون خصم 50%" className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white text-sm focus:outline-none" />
              </div>
            </div>
            <button onClick={saveInfo} disabled={saving} className="w-full bg-primary text-white py-2.5 rounded-xl font-black text-sm flex items-center justify-center gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} حفظ البيانات
            </button>
          </>
        ) : loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-7 h-7 animate-spin text-primary" /></div>
        ) : (
          <>
            {/* ── JSON AI Parser ── */}
            <div className="border-2 border-purple-500/30 rounded-2xl bg-purple-500/5 overflow-hidden">
              <button
                onClick={() => { setShowJsonParser(s => !s); setParsingError(""); setParsedQuestions(null); }}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-purple-500/10 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-purple-400" />
                  <span className="text-white font-bold text-sm">محرك الأسئلة الذكي (AI JSON)</span>
                </div>
                <span className="text-purple-400 text-xs font-bold">{showJsonParser ? "▲ إخفاء" : "▼ فتح"}</span>
              </button>

              {showJsonParser && (
                <div className="px-4 pb-4 space-y-3 border-t border-purple-500/20 pt-4">
                  <p className="text-slate-400 text-xs">
                    الصق JSON من ChatGPT أو Gemini بالصيغة:{" "}
                    <code className="text-purple-300 bg-black/40 px-1.5 py-0.5 rounded text-[11px]">
                      {"[{question, options[], answer, hint?, difficulty?}]"}
                    </code>
                  </p>

                  <textarea
                    value={jsonInput}
                    onChange={e => setJsonInput(e.target.value)}
                    placeholder={`[{"question": "ما عاصمة مصر؟", "options": ["القاهرة", "الجيزة", "الإسكندرية"], "answer": "القاهرة", "hint": "عاصمة الحضارة", "difficulty": "easy"}]`}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-purple-400/50 text-xs font-mono resize-none h-28"
                    dir="ltr"
                  />

                  {parsingError && (
                    <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-red-400 text-xs flex items-start gap-2">
                      <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      {parsingError}
                    </div>
                  )}

                  {repairWarning && (
                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 text-amber-300 text-xs flex items-start gap-2">
                      <Zap className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-400" />
                      ⚡ {repairWarning}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      onClick={parseAIJSON}
                      className="flex-1 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 font-bold py-2 rounded-xl transition-all flex items-center justify-center gap-2 text-sm"
                    >
                      <Zap className="w-3.5 h-3.5" /> تحليل JSON
                    </button>
                    {parsedQuestions && (
                      <button
                        onClick={applyParsedQuestions}
                        className="flex-1 bg-green-600/20 hover:bg-green-600/30 text-green-300 font-bold py-2 rounded-xl transition-all flex items-center justify-center gap-2 text-sm"
                      >
                        <Check className="w-3.5 h-3.5" /> إضافة {parsedQuestions.length} سؤال
                      </button>
                    )}
                  </div>

                  {parsedQuestions && (
                    <div className="p-3 bg-black/40 border border-green-500/20 rounded-xl max-h-60 overflow-y-auto">
                      <p className="text-green-400 text-xs font-bold mb-2">✓ معاينة — {parsedQuestions.length} سؤال جاهز:</p>
                      <div className="space-y-2">
                        {parsedQuestions.map((q, i) => (
                          <div key={i} className="bg-black/60 rounded-lg p-2.5 border border-green-500/10">
                            <p className="text-white text-xs font-bold mb-1.5">{i + 1}. {q.text}</p>
                            <div className="grid grid-cols-2 gap-1">
                              {q.options.map((opt, oi) => (
                                <div
                                  key={oi}
                                  className={cn(
                                    "text-[10px] px-2 py-1 rounded",
                                    oi === q.correctIndex
                                      ? "bg-green-500/20 text-green-300 border border-green-500/30"
                                      : "bg-white/5 text-slate-400"
                                  )}
                                >
                                  {oi === q.correctIndex ? "✓ " : ""}{opt}
                                </div>
                              ))}
                            </div>
                            {q.hint && <p className="text-amber-400/60 text-[10px] mt-1.5">💡 {q.hint}</p>}
                            <span className={cn(
                              "inline-block mt-1 text-[9px] px-1.5 py-0.5 rounded font-bold",
                              q.difficulty === "easy" ? "bg-green-500/20 text-green-400" :
                              q.difficulty === "hard" ? "bg-red-500/20 text-red-400" :
                              "bg-yellow-500/20 text-yellow-400"
                            )}>
                              {q.difficulty === "easy" ? "سهل" : q.difficulty === "hard" ? "صعب" : "متوسط"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ── Questions List ── */}
            {questions.map((q, i) => (
              <QuestionEditor
                key={i} q={q} idx={i}
                onChange={nq => setQuestions(prev => prev.map((x, xi) => xi === i ? nq : x))}
                onDelete={() => setQuestions(prev => prev.filter((_, xi) => xi !== i))}
              />
            ))}
            <button onClick={addQuestion} className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-white/10 rounded-2xl text-white/40 hover:text-white hover:border-primary/30 transition-all text-sm font-bold">
              <Plus className="w-4 h-4" /> إضافة سؤال يدوياً
            </button>
          </>
        )}
      </div>

      {tab === "questions" && !loading && (
        <div className="p-4 border-t border-white/5">
          <button onClick={saveQuestions} disabled={saving} className="w-full bg-green-600 hover:bg-green-500 text-white py-2.5 rounded-xl font-black text-sm flex items-center justify-center gap-2 transition-colors">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} حفظ الأسئلة ({questions.length})
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Main Competitions Page ────────────────────────────────────────────────────
export default function Competitions() {
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [selectedComp, setSelectedComp] = useState<Competition | null>(null);
  const [leaderComp, setLeaderComp] = useState<Competition | null>(null);
  const [toggling, setToggling] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    try { setCompetitions(await apiFetch("/admin/competitions")); } catch { /* noop */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!newTitle.trim()) return;
    try {
      const comp = await apiFetch("/admin/competitions", { method: "POST", body: JSON.stringify({ title: newTitle }) });
      setCompetitions(prev => [comp, ...prev]);
      setNewTitle("");
      setCreating(false);
      setSelectedComp(comp);
    } catch { alert("حدث خطأ"); }
  };

  const toggle = async (comp: Competition) => {
    setToggling(comp.id);
    try {
      const updated = await apiFetch(`/admin/competitions/${comp.id}/toggle`, { method: "PATCH" });
      setCompetitions(prev => prev.map(c => c.id === comp.id ? updated : c));
    } catch { alert("حدث خطأ"); }
    setToggling(null);
  };

  const deleteComp = async (id: number) => {
    if (!confirm("حذف هذه المسابقة وكل بياناتها؟")) return;
    try {
      await apiFetch(`/admin/competitions/${id}`, { method: "DELETE" });
      setCompetitions(prev => prev.filter(c => c.id !== id));
      if (selectedComp?.id === id) setSelectedComp(null);
    } catch { alert("حدث خطأ"); }
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Trophy className="w-8 h-8 text-amber-400" /> المسابقات
          </h1>
          <p className="text-slate-400 text-sm mt-1">إنشاء وإدارة المسابقات المستقلة عن المحتوى الدراسي</p>
        </div>
        <button onClick={load} className="text-slate-400 hover:text-white p-2 transition-colors"><RefreshCw className="w-5 h-5" /></button>
      </div>

      <div className="flex gap-0 border border-white/5 rounded-2xl overflow-hidden" style={{ height: "calc(100vh - 200px)" }}>

        {/* ── Left: List ── */}
        <div className={`${selectedComp ? "w-80 shrink-0" : "flex-1"} bg-[#0d0d14] border-l border-white/5 flex flex-col`}>
          <div className="p-3 border-b border-white/5 bg-black/30">
            {creating ? (
              <div className="flex gap-2">
                <input
                  value={newTitle} onChange={e => setNewTitle(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && create()}
                  placeholder="اسم المسابقة..."
                  autoFocus
                  className="flex-1 bg-black/40 border border-primary/30 rounded-xl p-2 text-white text-xs focus:outline-none"
                />
                <button onClick={create} className="bg-primary text-white px-3 py-1.5 rounded-xl text-xs font-bold"><Check className="w-3.5 h-3.5" /></button>
                <button onClick={() => setCreating(false)} className="text-slate-500 px-2"><X className="w-3.5 h-3.5" /></button>
              </div>
            ) : (
              <button onClick={() => setCreating(true)} className="w-full flex items-center justify-center gap-2 py-2 text-primary/70 hover:text-primary text-xs font-bold hover:bg-primary/5 rounded-xl transition-colors">
                <Plus className="w-4 h-4" /> مسابقة جديدة
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : competitions.length === 0 ? (
              <div className="p-8 text-center text-white/30">
                <Trophy className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p className="text-sm">لا توجد مسابقات بعد</p>
              </div>
            ) : (
              competitions.map(comp => (
                <div
                  key={comp.id}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2.5 border-b border-white/3 group cursor-pointer transition-colors",
                    selectedComp?.id === comp.id ? "bg-primary/10 border-r-2 border-primary" : "hover:bg-white/[0.03]"
                  )}
                  onClick={() => setSelectedComp(comp)}
                >
                  <div className={cn("w-2 h-2 rounded-full shrink-0", comp.isActive ? "bg-green-400 animate-pulse" : "bg-white/20")} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-slate-200 truncate">{comp.title}</div>
                    <div className="text-[10px] text-white/30">{comp.isActive ? "🟢 نشطة" : "⚫ مغلقة"} • {comp.timeLimitMinutes} د</div>
                  </div>
                  <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5">
                    <button
                      onClick={e => { e.stopPropagation(); setLeaderComp(comp); }}
                      title="الليدربورد"
                      className="text-amber-400/60 hover:text-amber-400 p-1"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); toggle(comp); }}
                      disabled={toggling === comp.id}
                      title={comp.isActive ? "إيقاف المسابقة" : "تفعيل المسابقة"}
                      className={comp.isActive ? "text-orange-400/60 hover:text-orange-400 p-1" : "text-green-400/60 hover:text-green-400 p-1"}
                    >
                      {toggling === comp.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : comp.isActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); deleteComp(comp.id); }}
                      className="text-red-500/50 hover:text-red-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ── Right: Editor ── */}
        {selectedComp ? (
          <div className="flex-1 overflow-hidden">
            <CompetitionEditor
              key={selectedComp.id}
              comp={selectedComp}
              onClose={() => setSelectedComp(null)}
              onSaved={() => load()}
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-[#080810] text-slate-600">
            <Trophy className="w-16 h-16 mb-4 opacity-20" />
            <p className="font-bold text-lg opacity-40">اختر مسابقة لتعديلها</p>
            <p className="text-sm opacity-20 mt-1">أو أنشئ مسابقة جديدة</p>
          </div>
        )}
      </div>

      {leaderComp && (
        <LeaderboardModal
          competitionId={leaderComp.id}
          title={leaderComp.title}
          onClose={() => setLeaderComp(null)}
        />
      )}
    </AdminLayout>
  );
}
