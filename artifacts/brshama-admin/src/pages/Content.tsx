import { useState, useRef, useEffect, useCallback } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import {
  Plus, Video, Image as ImageIcon, ClipboardList, Trash2, Save,
  Edit2, Check, X, Upload, RefreshCw, Clock, CheckSquare,
  Loader2, Play, AlertCircle, GripVertical, Layers,
  BookOpen, ChevronRight, DollarSign, Eye, EyeOff, PlayCircle
} from "lucide-react";

// ─── Constants ────────────────────────────────────────────────────────────────

const GRADES = [
  { id: "grade4_primary",  name: "الصف الرابع الابتدائي" },
  { id: "grade5_primary",  name: "الصف الخامس الابتدائي" },
  { id: "grade6_primary",  name: "الصف السادس الابتدائي" },
  { id: "grade1_middle",   name: "الصف الأول الإعدادي" },
  { id: "grade2_middle",   name: "الصف الثاني الإعدادي" },
  { id: "grade3_middle",   name: "الصف الثالث الإعدادي" },
  { id: "grade1_high",     name: "الصف الأول الثانوي" },
  { id: "grade2_high",     name: "الصف الثاني الثانوي" },
  { id: "grade3_high",     name: "الصف الثالث الثانوي" },
];

// ─── Types ─────────────────────────────────────────────────────────────────────

type Course  = { id: number; name: string; grade: string; teacherName?: string; price: number; thumbnailUrl?: string };
type Month   = { id: number; name: string; price: number; isVisible: boolean; orderIndex: number; lessons: LessonBrief[] };
type LessonBrief = { id: number; title: string; hasQuiz: boolean; videoUrl?: string; orderIndex: number };
type SlideItem   = { id?: number; url: string; type: string; orderIndex: number };
type Question    = { id?: number; text: string; options: string[]; correctIndex: number };
type LessonDetail = {
  id: number; title: string;
  videoUrl?: string; videoThumbnail?: string; videoTitle?: string;
  slides: SlideItem[];
  quiz?: { id?: number; title: string; timeLimitMinutes: number; questions: Question[] } | null;
};

// ─── API Helper ───────────────────────────────────────────────────────────────

async function apiFetch(path: string, opts: RequestInit = {}) {
  const t = localStorage.getItem("admin_token");
  const headers: Record<string, string> = {
    ...(opts.body && !(opts.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
    ...(t ? { Authorization: `Bearer ${t}` } : {}),
    ...((opts.headers as Record<string, string>) || {}),
  };
  const res = await fetch(`/api${path}`, { ...opts, headers });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function fetchYTInfo(url: string) {
  const match = url.match(/(?:v=|\/)([0-9A-Za-z_-]{11})/);
  if (!match) return null;
  return { thumbnail: `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg`, id: match[1] };
}

// ─── AI Import Tab ────────────────────────────────────────────────────────────

type AiQuestion = { text: string; options: string[]; correctIndex: number };

function parseAiJson(raw: string): AiQuestion[] {
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error("يجب أن يكون النص مصفوفة JSON");
  return parsed.map((item: { question?: string; text?: string; options: string[]; answer?: string; correctIndex?: number }) => {
    const text = item.question || item.text || "";
    if (!text || !Array.isArray(item.options)) throw new Error("كل سؤال يجب أن يحتوي على question/text وoptions");
    let correctIndex = item.correctIndex ?? 0;
    if (item.answer !== undefined) {
      const idx = item.options.findIndex(o => o.trim() === String(item.answer).trim());
      correctIndex = idx >= 0 ? idx : 0;
    }
    return { text, options: item.options, correctIndex };
  });
}

function AiImportTab({ onImported }: { onImported: (qs: AiQuestion[]) => void }) {
  const [raw, setRaw]         = useState("");
  const [preview, setPreview] = useState<AiQuestion[] | null>(null);
  const [error, setError]     = useState<string | null>(null);
  const [editIdx, setEditIdx] = useState<number | null>(null);

  const EXAMPLE = `[
  {"question": "ما هو أكبر كوكب في المجموعة الشمسية؟", "options": ["الأرض", "المشتري", "زحل", "نبتون"], "answer": "المشتري"},
  {"question": "كم عدد أضلاع المثلث؟", "options": ["2", "3", "4", "5"], "answer": "3"}
]`;

  const handleParse = () => {
    setError(null);
    try {
      const qs = parseAiJson(raw);
      if (!qs.length) throw new Error("لم يتم العثور على أسئلة");
      setPreview(qs);
    } catch (e: any) { setError(e.message || "تنسيق JSON غير صحيح"); }
  };

  const removeQ    = (i: number) => setPreview(p => p?.filter((_, j) => j !== i) || null);
  const updateQ    = (i: number, f: keyof AiQuestion, v: unknown) =>
    setPreview(p => p ? p.map((q, j) => j === i ? { ...q, [f]: v } : q) : null);
  const updateOpt  = (qi: number, oi: number, v: string) =>
    setPreview(p => p ? p.map((q, j) => j === qi ? { ...q, options: q.options.map((o, k) => k === oi ? v : o) } : q) : null);

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="bg-gradient-to-br from-purple-500/10 to-blue-500/10 border border-purple-500/20 rounded-2xl p-5">
        <h3 className="text-purple-300 font-bold flex items-center gap-2 mb-2">
          <span>🤖</span> الرفع الجماعي بالذكاء الاصطناعي
        </h3>
        <p className="text-slate-400 text-sm leading-relaxed">
          أنشئ الأسئلة بـ Gemini أو ChatGPT ثم الصق الـ JSON هنا — النظام يحولها لـ MCQ مع معاينة كاملة قبل الحفظ.
        </p>
      </div>

      {!preview ? (
        <>
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-slate-400 text-sm font-bold">الصق JSON هنا</label>
              <button onClick={() => setRaw(EXAMPLE)} className="text-xs text-primary hover:text-primary/80 transition-colors">← مثال تجريبي</button>
            </div>
            <textarea value={raw} onChange={e => setRaw(e.target.value)} rows={10} dir="ltr"
              placeholder={EXAMPLE}
              className="w-full bg-black/50 border border-white/10 rounded-xl p-4 text-green-300 font-mono text-xs focus:outline-none focus:border-primary/50 resize-y" />
          </div>
          {error && (
            <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/20 rounded-xl p-4">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <p className="text-red-400 text-sm font-bold">{error}</p>
            </div>
          )}
          <button onClick={handleParse} disabled={!raw.trim()}
            className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white px-6 py-3 rounded-xl font-bold transition-all">
            <span>🧠</span> تحليل وعرض المعاينة
          </button>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h4 className="text-white font-bold flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-green-400" /> {preview.length} أسئلة جاهزة
            </h4>
            <button onClick={() => { setPreview(null); setError(null); }} className="text-slate-400 hover:text-white text-sm">← رجوع</button>
          </div>
          <div className="space-y-4 max-h-[45vh] overflow-y-auto pr-1">
            {preview.map((q, qi) => (
              <div key={qi} className="bg-black/40 border border-white/5 rounded-2xl p-5 group">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <span className="text-primary font-bold text-sm bg-primary/15 px-3 py-1 rounded-full">سؤال {qi + 1}</span>
                  <button onClick={() => removeQ(qi)} className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 p-1 transition-all"><Trash2 className="w-4 h-4" /></button>
                </div>
                {editIdx === qi ? (
                  <div className="space-y-3">
                    <textarea value={q.text} onChange={e => updateQ(qi, "text", e.target.value)}
                      className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-white text-sm focus:outline-none resize-none h-16" />
                    {q.options.map((opt, oi) => (
                      <div key={oi} className="flex items-center gap-2">
                        <button onClick={() => updateQ(qi, "correctIndex", oi)}
                          className={`w-6 h-6 rounded-full border-2 shrink-0 flex items-center justify-center transition-all ${q.correctIndex === oi ? "border-green-400 bg-green-400/20" : "border-white/20"}`}>
                          {q.correctIndex === oi && <Check className="w-3 h-3 text-green-400" />}
                        </button>
                        <input value={opt} onChange={e => updateOpt(qi, oi, e.target.value)}
                          className="flex-1 bg-black/40 border border-white/10 rounded-lg p-2 text-white text-sm focus:outline-none" />
                      </div>
                    ))}
                    <button onClick={() => setEditIdx(null)} className="text-xs text-primary">✓ حفظ</button>
                  </div>
                ) : (
                  <div>
                    <p className="text-slate-200 font-medium mb-3 text-sm">{q.text}</p>
                    <div className="space-y-1.5">
                      {q.options.map((opt, oi) => (
                        <div key={oi} className={`flex items-center gap-2.5 p-2 rounded-lg text-sm ${q.correctIndex === oi ? "bg-green-500/10 border border-green-500/20" : "bg-white/[0.02]"}`}>
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${q.correctIndex === oi ? "bg-green-500/30 text-green-400" : "bg-white/5 text-slate-500"}`}>
                            {q.correctIndex === oi ? <Check className="w-3 h-3" /> : <span className="text-xs">{oi + 1}</span>}
                          </div>
                          <span className={q.correctIndex === oi ? "text-green-300 font-bold" : "text-slate-400"}>{opt}</span>
                        </div>
                      ))}
                    </div>
                    <button onClick={() => setEditIdx(qi)} className="mt-2 text-xs text-slate-500 hover:text-white flex items-center gap-1">
                      <Edit2 className="w-3 h-3" /> تعديل
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <button onClick={() => onImported(preview)}
            className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white font-bold py-4 rounded-xl transition-all text-lg">
            <Save className="w-5 h-5" /> حفظ {preview.length} أسئلة في الامتحان
          </button>
        </>
      )}
    </div>
  );
}

// ─── Lesson Editor ────────────────────────────────────────────────────────────

function LessonEditor({ lessonId, onSaved, onClose }: { lessonId: number; onSaved: () => void; onClose: () => void }) {
  const [tab, setTab]       = useState<"video" | "materials" | "exam" | "ai-import">("video");
  const [detail, setDetail] = useState<LessonDetail | null>(null);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [ytUrl, setYtUrl]       = useState("");
  const [ytFetching, setYtFetching] = useState(false);
  const [slides, setSlides]     = useState<SlideItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [quiz, setQuiz]         = useState<{ title: string; timeLimitMinutes: number; questions: Question[] }>({ title: "", timeLimitMinutes: 30, questions: [] });
  const [title, setTitle]       = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragOver     = useRef<number | null>(null);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/admin/lessons/${lessonId}/full`).then(d => {
      setDetail(d);
      setTitle(d.title);
      setYtUrl(d.videoUrl || "");
      setSlides(d.slides || []);
      if (d.quiz) setQuiz({ title: d.quiz.title, timeLimitMinutes: d.quiz.timeLimitMinutes, questions: d.quiz.questions || [] });
      else setQuiz({ title: "", timeLimitMinutes: 30, questions: [] });
      setLoading(false);
    });
  }, [lessonId]);

  const fetchYT = async () => {
    if (!ytUrl) return;
    setYtFetching(true);
    const info = await fetchYTInfo(ytUrl);
    if (info) setDetail(d => d ? { ...d, videoThumbnail: info.thumbnail } : d);
    setYtFetching(false);
  };

  const handleSlideUpload = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setUploading(true);
    for (let i = 0; i < files.length; i++) {
      const fd = new FormData();
      fd.append("file", files[i]);
      try {
        const r = await fetch("/api/admin/slides/upload", {
          method: "POST",
          headers: { Authorization: `Bearer ${localStorage.getItem("admin_token") || ""}` },
          body: fd,
        });
        const { url } = await r.json();
        setSlides(prev => [...prev, { url, type: "image", orderIndex: prev.length }]);
      } catch { }
    }
    setUploading(false);
  };

  const removeSlide    = (i: number) => setSlides(p => p.filter((_, j) => j !== i).map((s, j) => ({ ...s, orderIndex: j })));
  const addQuestion    = () => setQuiz(q => ({ ...q, questions: [...q.questions, { text: "", options: ["", "", "", ""], correctIndex: 0 }] }));
  const removeQuestion = (i: number) => setQuiz(q => ({ ...q, questions: q.questions.filter((_, j) => j !== i) }));
  const updateQuestion = (i: number, f: keyof Question, v: unknown) =>
    setQuiz(q => ({ ...q, questions: q.questions.map((qu, j) => j === i ? { ...qu, [f]: v } : qu) }));
  const updateOption   = (qi: number, oi: number, v: string) =>
    setQuiz(q => ({ ...q, questions: q.questions.map((qu, j) => j === qi ? { ...qu, options: qu.options.map((o, k) => k === oi ? v : o) } : qu) }));

  const saveAll = async () => {
    setSaving(true);
    try {
      await apiFetch(`/admin/lessons/${lessonId}`, {
        method: "PUT",
        body: JSON.stringify({
          title,
          videoUrl: ytUrl || null,
          videoThumbnail: detail?.videoThumbnail || null,
          videoTitle: detail?.videoTitle || null,
          slides: slides.map((s, i) => ({ url: s.url, type: s.type || "image", orderIndex: i })),
        }),
      });
      if (quiz.questions.length > 0) {
        await apiFetch(`/admin/lessons/${lessonId}/quiz`, {
          method: "POST",
          body: JSON.stringify({
            title: quiz.title || title,
            timeLimitMinutes: quiz.timeLimitMinutes,
            questions: quiz.questions.filter(q => q.text),
          }),
        });
      }
      onSaved();
    } finally { setSaving(false); }
  };

  const ytId = ytUrl?.match(/(?:v=|\/)([0-9A-Za-z_-]{11})/)?.[1];

  if (loading) return (
    <div className="flex-1 flex items-center justify-center bg-[#0a0a14]">
      <Loader2 className="w-8 h-8 text-primary animate-spin" />
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-[#0a0a14]">
      {/* Editor header */}
      <div className="flex items-center gap-3 p-4 border-b border-white/5 bg-black/40">
        <button onClick={onClose} className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-all">
          <X className="w-5 h-5" />
        </button>
        <input value={title} onChange={e => setTitle(e.target.value)}
          className="flex-1 bg-transparent text-white font-bold text-base border-b border-white/10 focus:border-primary outline-none pb-1 min-w-0"
          placeholder="عنوان الدرس" />
        <button onClick={saveAll} disabled={saving}
          className="bg-primary hover:bg-primary/90 disabled:opacity-60 text-white px-5 py-2 rounded-xl font-bold text-sm flex items-center gap-2 shrink-0">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} حفظ
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/5 bg-black/20 overflow-x-auto shrink-0">
        {([
          { id: "video",     label: "الفيديو",   icon: Video },
          { id: "materials", label: "الملحقات",  icon: ImageIcon },
          { id: "exam",      label: "الامتحان",  icon: ClipboardList },
          { id: "ai-import", label: "رفع AI",    icon: Layers },
        ] as const).map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-5 py-3.5 text-sm font-bold transition-all border-b-2 shrink-0 ${
              tab === id
                ? id === "ai-import" ? "border-purple-400 text-purple-400 bg-purple-500/10" : "border-primary text-primary bg-primary/10"
                : "border-transparent text-slate-400 hover:text-white"
            }`}>
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto p-5">

        {/* Video tab */}
        {tab === "video" && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <label className="text-slate-400 text-sm font-bold mb-2 block">رابط يوتيوب</label>
              <div className="flex gap-2">
                <input type="url" value={ytUrl} onChange={e => setYtUrl(e.target.value)} dir="ltr"
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="flex-1 bg-black/40 border border-white/10 rounded-xl p-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/50 text-sm" />
                <button onClick={fetchYT} disabled={ytFetching || !ytUrl}
                  className="bg-primary/20 text-primary hover:bg-primary hover:text-white disabled:opacity-40 px-4 rounded-xl transition-all flex items-center gap-2 text-sm font-bold">
                  {ytFetching ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} جلب
                </button>
              </div>
            </div>
            {ytId && (
              <div className="relative rounded-2xl overflow-hidden bg-black aspect-video shadow-2xl border border-white/10">
                <img src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`} alt="thumbnail" className="w-full h-full object-cover" />
                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <div className="w-16 h-16 rounded-full bg-red-600/90 flex items-center justify-center shadow-2xl">
                    <Play className="w-7 h-7 text-white fill-white mr-[-2px]" />
                  </div>
                </div>
              </div>
            )}
            <div>
              <label className="text-slate-400 text-sm font-bold mb-2 block">عنوان الفيديو (اختياري)</label>
              <input value={detail?.videoTitle || ""} onChange={e => setDetail(d => d ? { ...d, videoTitle: e.target.value } : d)}
                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/50 text-sm"
                placeholder="عنوان الفيديو..." />
            </div>
          </div>
        )}

        {/* Materials tab */}
        {tab === "materials" && (
          <div className="space-y-5">
            <div onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); handleSlideUpload(e.dataTransfer.files); }}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-white/10 hover:border-primary/50 rounded-2xl p-10 text-center cursor-pointer transition-colors group">
              <Upload className="w-10 h-10 text-slate-500 group-hover:text-primary mx-auto mb-3 transition-colors" />
              <p className="text-slate-400 font-bold mb-1">اسحب الصور هنا أو اضغط للاختيار</p>
              <p className="text-slate-600 text-sm">PNG, JPG — حتى 20 ميجا للصورة</p>
              <input ref={fileInputRef} type="file" multiple accept="image/*" className="hidden" onChange={e => handleSlideUpload(e.target.files)} />
            </div>
            {uploading && (
              <div className="flex items-center gap-3 text-primary text-sm bg-primary/10 rounded-xl p-4">
                <Loader2 className="w-5 h-5 animate-spin" /> جاري رفع الصور...
              </div>
            )}
            {slides.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-white font-bold">{slides.length} صورة</h3>
                  <span className="text-slate-500 text-xs">اسحب لإعادة الترتيب</span>
                </div>
                <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                  {slides.map((s, i) => (
                    <div key={i} draggable
                      onDragStart={() => { dragOver.current = i; }}
                      onDragOver={e => e.preventDefault()}
                      onDrop={() => {
                        if (dragOver.current === null || dragOver.current === i) return;
                        const arr = [...slides];
                        const [moved] = arr.splice(dragOver.current, 1);
                        arr.splice(i, 0, moved);
                        setSlides(arr.map((sl, idx) => ({ ...sl, orderIndex: idx })));
                        dragOver.current = null;
                      }}
                      className="relative group aspect-square bg-black/40 rounded-xl overflow-hidden border border-white/5 hover:border-white/20 cursor-grab">
                      <img src={s.url} alt={`slide ${i + 1}`} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <span className="text-white text-xs font-bold bg-black/50 px-2 py-1 rounded">{i + 1}</span>
                        <button onClick={() => removeSlide(i)} className="bg-red-500/80 text-white p-1.5 rounded-lg hover:bg-red-500"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-amber-400 font-bold text-sm">حماية بالعلامة المائية</p>
                <p className="text-amber-400/70 text-xs mt-1">جميع الصور تظهر عليها بيانات الطالب لمنع التسريب.</p>
              </div>
            </div>
          </div>
        )}

        {/* Exam tab */}
        {tab === "exam" && (
          <div className="space-y-5 max-w-3xl">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-slate-400 text-sm font-bold mb-2 block">عنوان الامتحان</label>
                <input value={quiz.title} onChange={e => setQuiz(q => ({ ...q, title: e.target.value }))}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/50 text-sm"
                  placeholder="اسم الاختبار..." />
              </div>
              <div>
                <label className="text-slate-400 text-sm font-bold mb-2 flex items-center gap-2 block"><Clock className="w-4 h-4" /> الوقت (دقيقة)</label>
                <input type="number" value={quiz.timeLimitMinutes} onChange={e => setQuiz(q => ({ ...q, timeLimitMinutes: +e.target.value }))}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-primary/50 text-sm" min={1} />
              </div>
            </div>
            <div className="space-y-4">
              {quiz.questions.map((q, qi) => (
                <div key={qi} className="bg-black/40 border border-white/5 rounded-2xl p-5">
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-primary font-bold text-sm bg-primary/15 px-3 py-1 rounded-full">سؤال {qi + 1}</span>
                    <button onClick={() => removeQuestion(qi)} className="text-red-400 hover:text-red-300 p-1"><Trash2 className="w-4 h-4" /></button>
                  </div>
                  <textarea value={q.text} onChange={e => updateQuestion(qi, "text", e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/50 text-sm mb-4 resize-none h-16"
                    placeholder="نص السؤال..." />
                  <div className="space-y-2">
                    {q.options.map((opt, oi) => (
                      <div key={oi} className="flex items-center gap-3">
                        <button onClick={() => updateQuestion(qi, "correctIndex", oi)}
                          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${q.correctIndex === oi ? "border-green-400 bg-green-400/20" : "border-white/20 hover:border-white/50"}`}>
                          {q.correctIndex === oi && <Check className="w-3 h-3 text-green-400" />}
                        </button>
                        <input value={opt} onChange={e => updateOption(qi, oi, e.target.value)}
                          className="flex-1 bg-black/30 border border-white/5 rounded-lg p-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/30 text-sm"
                          placeholder={`الخيار ${oi + 1}`} />
                      </div>
                    ))}
                  </div>
                  <p className="text-slate-500 text-xs mt-3 flex items-center gap-1">
                    <CheckSquare className="w-3 h-3" /> اضغط على الدائرة لتحديد الإجابة الصحيحة
                  </p>
                </div>
              ))}
            </div>
            <button onClick={addQuestion}
              className="w-full border-2 border-dashed border-white/10 hover:border-primary/50 text-slate-400 hover:text-primary py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all">
              <Plus className="w-5 h-5" /> إضافة سؤال
            </button>
          </div>
        )}

        {/* AI Import tab */}
        {tab === "ai-import" && (
          <AiImportTab
            onImported={newQs => {
              setQuiz(q => ({
                ...q,
                questions: [
                  ...q.questions,
                  ...newQs.map((nq, i) => ({
                    text: nq.text, options: nq.options, correctIndex: nq.correctIndex,
                    id: undefined, orderIndex: q.questions.length + i,
                  })),
                ],
              }));
              setTab("exam");
              saveAll();
            }}
          />
        )}
      </div>
    </div>
  );
}

// ─── Month Card ───────────────────────────────────────────────────────────────

function MonthCard({
  month, isSelected, onClick, onDelete, onUpdate,
}: {
  month: Month; isSelected: boolean;
  onClick: () => void;
  onDelete: () => void;
  onUpdate: (name: string, price: number, isVisible: boolean) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName]   = useState(month.name);
  const [price, setPrice] = useState(String(month.price));
  const [visible, setVisible] = useState(month.isVisible);

  const save = async () => {
    await apiFetch(`/admin/units/${month.id}/meta`, {
      method: "PUT",
      body: JSON.stringify({ name, price: parseFloat(price) || 0, isVisible: visible }),
    });
    onUpdate(name, parseFloat(price) || 0, visible);
    setEditing(false);
  };

  return (
    <div
      onClick={() => !editing && onClick()}
      className={`group relative rounded-2xl border transition-all cursor-pointer select-none ${
        isSelected
          ? "bg-primary/15 border-primary/60 shadow-[0_0_20px_rgba(14,165,233,0.2)]"
          : "bg-black/30 border-white/5 hover:bg-white/5 hover:border-white/10"
      }`}
    >
      {editing ? (
        <div className="p-4 space-y-3" onClick={e => e.stopPropagation()}>
          <input value={name} onChange={e => setName(e.target.value)}
            className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary/50" placeholder="اسم الشهر" />
          <div className="flex gap-2 items-center">
            <DollarSign className="w-4 h-4 text-accent shrink-0" />
            <input type="number" value={price} onChange={e => setPrice(e.target.value)}
              className="flex-1 bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary/50" placeholder="السعر" />
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setVisible(v => !v)}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-all ${visible ? "border-green-500/30 bg-green-500/10 text-green-400" : "border-white/10 bg-white/5 text-slate-400"}`}>
              {visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {visible ? "مرئي" : "مخفي"}
            </button>
          </div>
          <div className="flex gap-2">
            <button onClick={save} className="flex-1 bg-primary/20 text-primary hover:bg-primary hover:text-white text-sm py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-1">
              <Check className="w-4 h-4" /> حفظ
            </button>
            <button onClick={() => setEditing(false)} className="px-3 py-2 rounded-lg bg-white/5 text-slate-400 hover:text-white text-sm transition-all">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-white font-bold text-sm leading-tight truncate">{month.name}</p>
              <p className="text-slate-500 text-xs mt-1">{month.lessons.length} درس</p>
            </div>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" onClick={e => e.stopPropagation()}>
              <button onClick={() => setEditing(true)} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-all"><Edit2 className="w-3.5 h-3.5" /></button>
              <button onClick={onDelete} className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          </div>
          <div className="flex items-center justify-between mt-3">
            <span className="text-accent font-black text-sm">{month.price > 0 ? `${month.price} ج` : "مجاني"}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${month.isVisible ? "bg-green-500/15 text-green-400" : "bg-white/5 text-slate-500"}`}>
              {month.isVisible ? "مرئي" : "مخفي"}
            </span>
          </div>
          {isSelected && <div className="mt-2 w-full h-0.5 bg-primary/40 rounded-full" />}
        </div>
      )}
    </div>
  );
}

// ─── Main Content Page ────────────────────────────────────────────────────────

export default function Content() {
  const [courses, setCourses]         = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [months, setMonths]           = useState<Month[]>([]);
  const [selectedMonth, setSelectedMonth]   = useState<Month | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<number | null>(null);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingMonths, setLoadingMonths]   = useState(false);

  // Create course modal state
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [courseForm, setCourseForm] = useState({ name: "", grade: GRADES[0].id, teacherName: "", price: "0" });
  const [savingCourse, setSavingCourse] = useState(false);

  // Create month modal state
  const [showMonthModal, setShowMonthModal] = useState(false);
  const [monthName, setMonthName]   = useState("");
  const [monthPrice, setMonthPrice] = useState("0");
  const [savingMonth, setSavingMonth] = useState(false);

  // Create lesson modal state
  const [showLessonModal, setShowLessonModal]   = useState(false);
  const [lessonTitle, setLessonTitle]           = useState("");
  const [savingLesson, setSavingLesson]         = useState(false);

  // Load courses on mount
  useEffect(() => {
    apiFetch("/admin/courses").then(data => {
      setCourses(data);
      setLoadingCourses(false);
    }).catch(() => setLoadingCourses(false));
  }, []);

  // Load months when course selected
  const loadMonths = useCallback(async (course: Course) => {
    setLoadingMonths(true);
    setSelectedLesson(null);
    setSelectedMonth(null);
    try {
      const full = await apiFetch(`/admin/courses/${course.id}/full`);
      // tree is flat months (no semesters/folders) — filter unitType === "month" or take all top-level nodes
      const monthNodes: Month[] = (full.tree || []).map((node: any) => ({
        id: node.id,
        name: node.name,
        price: node.price,
        isVisible: node.isVisible,
        orderIndex: node.orderIndex,
        lessons: node.lessons || [],
      }));
      setMonths(monthNodes);
    } finally {
      setLoadingMonths(false);
    }
  }, []);

  const handleSelectCourse = (course: Course) => {
    setSelectedCourse(course);
    loadMonths(course);
  };

  // Create course
  const createCourse = async () => {
    if (!courseForm.name.trim()) return;
    setSavingCourse(true);
    try {
      const c = await apiFetch("/admin/courses", {
        method: "POST",
        body: JSON.stringify({ ...courseForm, price: parseFloat(courseForm.price) || 0 }),
      });
      setCourses(prev => [...prev, c]);
      setShowCourseModal(false);
      setCourseForm({ name: "", grade: GRADES[0].id, teacherName: "", price: "0" });
    } finally { setSavingCourse(false); }
  };

  // Delete course
  const deleteCourse = async (id: number) => {
    if (!confirm("حذف الكورس وكل محتوياته؟")) return;
    await apiFetch(`/admin/courses/${id}`, { method: "DELETE" });
    setCourses(p => p.filter(c => c.id !== id));
    if (selectedCourse?.id === id) { setSelectedCourse(null); setMonths([]); }
  };

  // Create month
  const createMonth = async () => {
    if (!monthName.trim() || !selectedCourse) return;
    setSavingMonth(true);
    try {
      const unit = await apiFetch("/admin/units", {
        method: "POST",
        body: JSON.stringify({
          courseId: selectedCourse.id,
          unitType: "month",
          name: monthName,
          price: parseFloat(monthPrice) || 0,
          orderIndex: months.length,
          isVisible: true,
        }),
      });
      const newMonth: Month = {
        id: unit.id, name: unit.name, price: parseFloat(unit.price ?? "0"),
        isVisible: unit.isVisible !== false,
        orderIndex: unit.orderIndex ?? months.length,
        lessons: [],
      };
      setMonths(p => [...p, newMonth]);
      setShowMonthModal(false);
      setMonthName(""); setMonthPrice("0");
    } finally { setSavingMonth(false); }
  };

  // Delete month
  const deleteMonth = async (id: number) => {
    if (!confirm("حذف الشهر وكل دروسه؟")) return;
    await apiFetch(`/admin/units/${id}`, { method: "DELETE" });
    setMonths(p => p.filter(m => m.id !== id));
    if (selectedMonth?.id === id) setSelectedMonth(null);
  };

  // Update month in state
  const updateMonth = (id: number, name: string, price: number, isVisible: boolean) => {
    setMonths(p => p.map(m => m.id === id ? { ...m, name, price, isVisible } : m));
    if (selectedMonth?.id === id) setSelectedMonth(m => m ? { ...m, name, price, isVisible } : m);
  };

  // Create lesson
  const createLesson = async () => {
    if (!lessonTitle.trim() || !selectedMonth) return;
    setSavingLesson(true);
    try {
      const lesson = await apiFetch(`/admin/units/${selectedMonth.id}/lessons`, {
        method: "POST",
        body: JSON.stringify({ title: lessonTitle, orderIndex: selectedMonth.lessons.length }),
      });
      setMonths(p => p.map(m => m.id === selectedMonth.id
        ? { ...m, lessons: [...m.lessons, { id: lesson.id, title: lesson.title, hasQuiz: false, videoUrl: undefined, orderIndex: lesson.orderIndex }] }
        : m));
      setSelectedMonth(m => m ? { ...m, lessons: [...m.lessons, { id: lesson.id, title: lesson.title, hasQuiz: false, videoUrl: undefined, orderIndex: lesson.orderIndex }] } : m);
      setShowLessonModal(false);
      setLessonTitle("");
      setSelectedLesson(lesson.id);
    } finally { setSavingLesson(false); }
  };

  // Delete lesson
  const deleteLesson = async (lessonId: number) => {
    if (!confirm("حذف الدرس؟")) return;
    await apiFetch(`/admin/lessons/${lessonId}`, { method: "DELETE" });
    const update = (m: Month) => ({ ...m, lessons: m.lessons.filter(l => l.id !== lessonId) });
    setMonths(p => p.map(m => selectedMonth?.id === m.id ? update(m) : m));
    setSelectedMonth(m => m ? update(m) : m);
    if (selectedLesson === lessonId) setSelectedLesson(null);
  };

  const currentMonth = selectedMonth ? months.find(m => m.id === selectedMonth.id) || selectedMonth : null;

  return (
    <AdminLayout>
      <div className="h-[calc(100vh-64px)] flex flex-col overflow-hidden">

        {/* ─── Page Header ─────────────────────────────────── */}
        <div className="px-6 py-4 border-b border-white/5 bg-black/30 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-primary" />
            <h1 className="text-white font-bold text-lg">إدارة المحتوى</h1>
            {selectedCourse && (
              <>
                <ChevronRight className="w-4 h-4 text-white/20" />
                <span className="text-primary font-bold">{selectedCourse.name}</span>
              </>
            )}
          </div>
          <button onClick={() => setShowCourseModal(true)}
            className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-xl font-bold text-sm transition-all">
            <Plus className="w-4 h-4" /> كورس جديد
          </button>
        </div>

        {/* ─── Three-column layout ──────────────────────────── */}
        <div className="flex-1 flex overflow-hidden">

          {/* Column 1: Courses */}
          <div className="w-56 shrink-0 border-l border-white/5 bg-[#0a0a14] flex flex-col overflow-hidden">
            <div className="px-3 py-3 border-b border-white/5">
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">الكورسات</p>
            </div>
            <div className="flex-1 overflow-y-auto py-2">
              {loadingCourses ? (
                <div className="flex items-center justify-center py-10"><Loader2 className="w-6 h-6 text-primary animate-spin" /></div>
              ) : courses.length === 0 ? (
                <div className="text-center py-10 px-4">
                  <BookOpen className="w-8 h-8 text-slate-700 mx-auto mb-2" />
                  <p className="text-slate-600 text-xs">لا توجد كورسات</p>
                </div>
              ) : (
                courses.map(course => (
                  <div key={course.id}
                    onClick={() => handleSelectCourse(course)}
                    className={`group mx-2 mb-1 px-3 py-2.5 rounded-xl cursor-pointer flex items-center gap-2 transition-all ${
                      selectedCourse?.id === course.id
                        ? "bg-primary/20 text-primary"
                        : "text-slate-300 hover:bg-white/5 hover:text-white"
                    }`}>
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-sm font-bold truncate flex-1">{course.name}</span>
                    <button onClick={e => { e.stopPropagation(); deleteCourse(course.id); }}
                      className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-red-500/20 hover:text-red-400 transition-all shrink-0">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Column 2: Months */}
          <div className="w-56 shrink-0 border-l border-white/5 bg-[#0b0b16] flex flex-col overflow-hidden">
            <div className="px-3 py-3 border-b border-white/5 flex items-center justify-between">
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">الشهور</p>
              {selectedCourse && (
                <button onClick={() => setShowMonthModal(true)}
                  className="w-6 h-6 rounded-lg bg-primary/20 text-primary hover:bg-primary hover:text-white flex items-center justify-center transition-all">
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {!selectedCourse ? (
                <div className="text-center py-10 px-3">
                  <p className="text-slate-600 text-xs">اختر كورساً أولاً</p>
                </div>
              ) : loadingMonths ? (
                <div className="flex items-center justify-center py-10"><Loader2 className="w-5 h-5 text-primary animate-spin" /></div>
              ) : months.length === 0 ? (
                <div className="text-center py-10 px-3">
                  <p className="text-slate-600 text-xs">لا توجد شهور بعد</p>
                  <button onClick={() => setShowMonthModal(true)} className="mt-2 text-primary text-xs hover:underline">+ أضف شهراً</button>
                </div>
              ) : (
                months.map(month => (
                  <MonthCard
                    key={month.id}
                    month={month}
                    isSelected={selectedMonth?.id === month.id}
                    onClick={() => { setSelectedMonth(month); setSelectedLesson(null); }}
                    onDelete={() => deleteMonth(month.id)}
                    onUpdate={(name, price, isVisible) => updateMonth(month.id, name, price, isVisible)}
                  />
                ))
              )}
            </div>
          </div>

          {/* Column 3: Lessons + Editor */}
          <div className="flex-1 flex overflow-hidden">

            {/* If no lesson selected: lessons list */}
            {!selectedLesson ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Lessons header */}
                <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between shrink-0 bg-[#0c0c18]">
                  <p className="text-slate-400 text-sm font-bold">
                    {currentMonth ? `دروس: ${currentMonth.name}` : "الدروس"}
                  </p>
                  {currentMonth && (
                    <button onClick={() => setShowLessonModal(true)}
                      className="flex items-center gap-1.5 bg-primary/20 text-primary hover:bg-primary hover:text-white px-3 py-1.5 rounded-lg font-bold text-xs transition-all">
                      <Plus className="w-3.5 h-3.5" /> درس جديد
                    </button>
                  )}
                </div>

                {/* Lessons list */}
                <div className="flex-1 overflow-y-auto p-4">
                  {!selectedMonth ? (
                    <div className="flex flex-col items-center justify-center h-full gap-4 text-center">
                      <div className="w-20 h-20 rounded-3xl bg-white/3 border border-white/5 flex items-center justify-center">
                        <BookOpen className="w-9 h-9 text-white/10" />
                      </div>
                      <div>
                        <p className="text-white/30 font-bold text-lg">اختر شهراً لعرض دروسه</p>
                        <p className="text-white/15 text-sm mt-1">أو أضف شهراً جديداً من القائمة</p>
                      </div>
                    </div>
                  ) : currentMonth && currentMonth.lessons.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full gap-4 text-center">
                      <div className="w-20 h-20 rounded-3xl bg-white/3 border border-white/5 flex items-center justify-center">
                        <PlayCircle className="w-9 h-9 text-white/10" />
                      </div>
                      <div>
                        <p className="text-white/30 font-bold text-lg">لا توجد دروس في {currentMonth.name}</p>
                        <button onClick={() => setShowLessonModal(true)} className="mt-3 text-primary hover:text-primary/80 font-bold text-sm flex items-center gap-1 mx-auto">
                          <Plus className="w-4 h-4" /> أضف درساً الآن
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 max-w-2xl">
                      {(currentMonth?.lessons || []).map((lesson, idx) => (
                        <div key={lesson.id}
                          onClick={() => setSelectedLesson(lesson.id)}
                          className="group flex items-center gap-3 p-4 rounded-2xl bg-black/30 border border-white/5 hover:bg-white/5 hover:border-white/10 cursor-pointer transition-all">
                          <div className="w-8 h-8 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
                            {lesson.videoUrl
                              ? <PlayCircle className="w-4 h-4 text-primary" />
                              : <BookOpen className="w-4 h-4 text-slate-500" />
                            }
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-white font-bold text-sm truncate">{lesson.title}</p>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="text-slate-600 text-xs">#{idx + 1}</span>
                              {lesson.hasQuiz && <span className="text-xs bg-accent/15 text-accent px-2 py-0.5 rounded-full">امتحان</span>}
                              {lesson.videoUrl && <span className="text-xs bg-primary/15 text-primary px-2 py-0.5 rounded-full">فيديو</span>}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                            <button onClick={() => setSelectedLesson(lesson.id)}
                              className="p-1.5 rounded-lg hover:bg-primary/20 text-slate-400 hover:text-primary transition-all">
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => deleteLesson(lesson.id)}
                              className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-all">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-white transition-colors" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Lesson editor panel */
              <LessonEditor
                key={selectedLesson}
                lessonId={selectedLesson}
                onSaved={() => {
                  if (selectedCourse) loadMonths(selectedCourse);
                }}
                onClose={() => setSelectedLesson(null)}
              />
            )}
          </div>
        </div>
      </div>

      {/* ─── Create Course Modal ─────────────────────────── */}
      {showCourseModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowCourseModal(false)}>
          <div className="bg-[#12121e] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
            <h2 className="text-white font-bold text-lg mb-5 flex items-center gap-2">
              <Plus className="w-5 h-5 text-primary" /> إضافة كورس جديد
            </h2>
            <div className="space-y-4">
              <div>
                <label className="text-slate-400 text-sm mb-1.5 block">اسم الكورس</label>
                <input value={courseForm.name} onChange={e => setCourseForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-primary/50" placeholder="كيمياء — الصف الثالث" />
              </div>
              <div>
                <label className="text-slate-400 text-sm mb-1.5 block">الصف الدراسي</label>
                <select value={courseForm.grade} onChange={e => setCourseForm(f => ({ ...f, grade: e.target.value }))}
                  className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-primary/50">
                  {GRADES.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 text-sm mb-1.5 block">اسم المدرس</label>
                  <input value={courseForm.teacherName} onChange={e => setCourseForm(f => ({ ...f, teacherName: e.target.value }))}
                    className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-primary/50" placeholder="أ. محمد أحمد" />
                </div>
                <div>
                  <label className="text-slate-400 text-sm mb-1.5 block">السعر (جنيه)</label>
                  <input type="number" value={courseForm.price} onChange={e => setCourseForm(f => ({ ...f, price: e.target.value }))}
                    className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-primary/50" min={0} />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={createCourse} disabled={savingCourse || !courseForm.name.trim()}
                className="flex-1 bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all">
                {savingCourse ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} إضافة
              </button>
              <button onClick={() => setShowCourseModal(false)} className="px-6 py-3 rounded-xl bg-white/5 text-slate-300 hover:text-white font-bold transition-all">إلغاء</button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Create Month Modal ──────────────────────────── */}
      {showMonthModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowMonthModal(false)}>
          <div className="bg-[#12121e] border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
            <h2 className="text-white font-bold text-lg mb-5 flex items-center gap-2">
              <Plus className="w-5 h-5 text-accent" /> إضافة شهر جديد
            </h2>
            <div className="space-y-4">
              <div>
                <label className="text-slate-400 text-sm mb-1.5 block">اسم الشهر</label>
                <input value={monthName} onChange={e => setMonthName(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && createMonth()}
                  autoFocus
                  className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-primary/50"
                  placeholder="مثال: شهر أكتوبر" />
              </div>
              <div>
                <label className="text-slate-400 text-sm mb-1.5 block">السعر (جنيه)</label>
                <input type="number" value={monthPrice} onChange={e => setMonthPrice(e.target.value)}
                  className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-primary/50" min={0} />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={createMonth} disabled={savingMonth || !monthName.trim()}
                className="flex-1 bg-accent hover:bg-accent/90 disabled:opacity-50 text-black font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all">
                {savingMonth ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} إضافة
              </button>
              <button onClick={() => setShowMonthModal(false)} className="px-6 py-3 rounded-xl bg-white/5 text-slate-300 hover:text-white font-bold transition-all">إلغاء</button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Create Lesson Modal ─────────────────────────── */}
      {showLessonModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowLessonModal(false)}>
          <div className="bg-[#12121e] border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
            <h2 className="text-white font-bold text-lg mb-5 flex items-center gap-2">
              <Plus className="w-5 h-5 text-green-400" /> إضافة درس جديد
            </h2>
            <div>
              <label className="text-slate-400 text-sm mb-1.5 block">عنوان الدرس</label>
              <input value={lessonTitle} onChange={e => setLessonTitle(e.target.value)}
                onKeyDown={e => e.key === "Enter" && createLesson()}
                autoFocus
                className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-primary/50"
                placeholder="مثال: الذرة وبنيتها" />
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={createLesson} disabled={savingLesson || !lessonTitle.trim()}
                className="flex-1 bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all">
                {savingLesson ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} إضافة
              </button>
              <button onClick={() => setShowLessonModal(false)} className="px-6 py-3 rounded-xl bg-white/5 text-slate-300 hover:text-white font-bold transition-all">إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
