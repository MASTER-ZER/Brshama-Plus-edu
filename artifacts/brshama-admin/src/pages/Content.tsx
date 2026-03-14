import { useState, useRef, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import {
  ChevronDown, ChevronLeft, Plus, BookOpen, Layers, FileText,
  Video, Image as ImageIcon, ClipboardList, Trash2, Save,
  GraduationCap, FolderOpen, Folder, Edit2, Check, X,
  Upload, Clock, CheckSquare, Loader2, Play,
  AlertCircle, GripVertical, Package, DollarSign,
  Eye, EyeOff, ChevronRight
} from "lucide-react";

const GRADES = [
  { id: "grade4_primary", name: "الصف الرابع الابتدائي" },
  { id: "grade5_primary", name: "الصف الخامس الابتدائي" },
  { id: "grade6_primary", name: "الصف السادس الابتدائي" },
  { id: "grade1_middle", name: "الصف الأول الإعدادي" },
  { id: "grade2_middle", name: "الصف الثاني الإعدادي" },
  { id: "grade3_middle", name: "الصف الثالث الإعدادي" },
  { id: "grade1_high", name: "الصف الأول الثانوي" },
  { id: "grade2_high", name: "الصف الثاني الثانوي" },
  { id: "grade3_high", name: "الصف الثالث الثانوي" },
];

type SlideItem = { id?: number; url: string; type: string; orderIndex: number };
type Question = { id?: number; text: string; options: string[]; correctIndex: number };
type LessonDetail = {
  id: number; title: string; description?: string;
  videos: VideoEntry[];
  slides: SlideItem[];
  quiz?: { id?: number; title: string; timeLimitMinutes: number; questions: Question[] } | null;
};
type LessonBrief = { id: number; title: string; hasQuiz: boolean; hasVideos?: boolean };
type TreeNode = {
  id: number; name: string; orderIndex: number;
  unitType: string; semester?: number;
  price: number; isVisible: boolean;
  children: TreeNode[];
  lessons: LessonBrief[];
};
type Course = { id: number; name: string; grade: string; price: number };
type VideoEntry = { id?: number; title: string; url: string; orderIndex: number };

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


// ─── Lesson Editor ──────────────────────────────────────────────────────────────

// ─── AI Quiz Parser ────────────────────────────────────────────────────────────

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

function AiImportTab({ lessonId, onImported }: { lessonId: number; onImported: (questions: AiQuestion[]) => void }) {
  const [raw, setRaw] = useState("");
  const [preview, setPreview] = useState<AiQuestion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editIdx, setEditIdx] = useState<number | null>(null);

  const handleParse = () => {
    setError(null);
    try {
      const questions = parseAiJson(raw);
      if (questions.length === 0) throw new Error("لم يتم العثور على أسئلة");
      setPreview(questions);
    } catch (e: any) {
      setError(e.message || "تنسيق JSON غير صحيح");
    }
  };

  const removeQ = (idx: number) => setPreview(prev => prev?.filter((_, i) => i !== idx) || null);
  const updateQ = (idx: number, field: keyof AiQuestion, value: unknown) =>
    setPreview(prev => prev ? prev.map((q, i) => i === idx ? { ...q, [field]: value } : q) : null);
  const updateOption = (qi: number, oi: number, val: string) =>
    setPreview(prev => prev ? prev.map((q, i) => i === qi ? { ...q, options: q.options.map((o, j) => j === oi ? val : o) } : q) : null);

  const EXAMPLE = `[
  {"question": "ما هو أكبر كوكب في المجموعة الشمسية؟", "options": ["الأرض", "المشتري", "زحل", "نبتون"], "answer": "المشتري"},
  {"question": "كم عدد أضلاع المثلث؟", "options": ["2", "3", "4", "5"], "answer": "3"}
]`;

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="bg-gradient-to-br from-purple-500/10 to-blue-500/10 border border-purple-500/20 rounded-2xl p-5">
        <h3 className="text-purple-300 font-bold flex items-center gap-2 mb-2">
          <span className="text-lg">🤖</span> الرفع الجماعي بالذكاء الاصطناعي
        </h3>
        <p className="text-slate-400 text-sm leading-relaxed">
          أنشئ الأسئلة باستخدام Gemini أو ChatGPT ثم الصق الـ JSON هنا. النظام يحولها تلقائياً لأسئلة MCQ مع إمكانية المراجعة والتعديل قبل الحفظ.
        </p>
      </div>

      {!preview ? (
        <>
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-slate-400 text-sm font-bold">الصق نص JSON من ChatGPT/Gemini</label>
              <button onClick={() => setRaw(EXAMPLE)} className="text-xs text-primary hover:text-primary/80 transition-colors">
                ← استخدم مثال تجريبي
              </button>
            </div>
            <textarea
              value={raw}
              onChange={e => setRaw(e.target.value)}
              rows={12}
              placeholder={EXAMPLE}
              dir="ltr"
              className="w-full bg-black/50 border border-white/10 rounded-xl p-4 text-green-300 font-mono text-xs focus:outline-none focus:border-primary/50 resize-y"
            />
          </div>

          <div className="bg-black/40 border border-white/5 rounded-xl p-4 text-xs text-slate-500 font-mono" dir="ltr">
            {`[{"question": "...نص السؤال", "options": ["أ", "ب", "ج", "د"], "answer": "الإجابة الصحيحة"}, ...]`}
          </div>

          {error && (
            <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/20 rounded-xl p-4">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <p className="text-red-400 text-sm font-bold">{error}</p>
            </div>
          )}

          <button onClick={handleParse} disabled={!raw.trim()}
            className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white px-6 py-3 rounded-xl font-bold transition-all">
            <span className="text-lg">🧠</span> تحليل وعرض المعاينة
          </button>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h4 className="text-white font-bold flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-green-400" />
              {preview.length} أسئلة جاهزة للحفظ
            </h4>
            <button onClick={() => { setPreview(null); setError(null); }} className="text-slate-400 hover:text-white text-sm transition-colors">
              ← رجوع للتعديل
            </button>
          </div>

          <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
            {preview.map((q, qi) => (
              <div key={qi} className="bg-black/40 border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-all group">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <span className="text-primary font-bold text-sm bg-primary/15 px-3 py-1 rounded-full">سؤال {qi + 1}</span>
                  <button onClick={() => removeQ(qi)} className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 p-1 transition-all"><Trash2 className="w-4 h-4" /></button>
                </div>

                {editIdx === qi ? (
                  <div className="space-y-3">
                    <textarea value={q.text} onChange={e => updateQ(qi, "text", e.target.value)}
                      className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-white text-sm focus:outline-none resize-none h-20" />
                    {q.options.map((opt, oi) => (
                      <div key={oi} className="flex items-center gap-2">
                        <button onClick={() => updateQ(qi, "correctIndex", oi)}
                          className={`w-6 h-6 rounded-full border-2 shrink-0 flex items-center justify-center transition-all ${q.correctIndex === oi ? "border-green-400 bg-green-400/20" : "border-white/20"}`}>
                          {q.correctIndex === oi && <Check className="w-3 h-3 text-green-400" />}
                        </button>
                        <input value={opt} onChange={e => updateOption(qi, oi, e.target.value)}
                          className="flex-1 bg-black/40 border border-white/10 rounded-lg p-2 text-white text-sm focus:outline-none" />
                      </div>
                    ))}
                    <button onClick={() => setEditIdx(null)} className="text-xs text-primary hover:text-primary/80">✓ حفظ التعديلات</button>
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
                    <button onClick={() => setEditIdx(qi)} className="mt-2 text-xs text-slate-500 hover:text-white transition-colors flex items-center gap-1">
                      <Edit2 className="w-3 h-3" /> تعديل
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            onClick={() => onImported(preview)}
            className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white font-bold py-4 rounded-xl transition-all text-lg"
          >
            <Save className="w-5 h-5" /> حفظ {preview.length} أسئلة في الامتحان
          </button>
        </>
      )}
    </div>
  );
}

// ─── Lesson Editor ────────────────────────────────────────────────────────────────

function LessonEditor({ lessonId, onSaved }: { lessonId: number; onSaved: () => void }) {
  const [tab, setTab] = useState<"video" | "materials" | "exam" | "ai-import">("video");
  const [detail, setDetail] = useState<LessonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [slides, setSlides] = useState<SlideItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [quiz, setQuiz] = useState<{ title: string; timeLimitMinutes: number; questions: Question[] }>({ title: "", timeLimitMinutes: 30, questions: [] });
  const [title, setTitle] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragOver = useRef<number | null>(null);

  // ─── Multiple videos state ──────────────────────────────────────────────────
  const [videos, setVideos] = useState<VideoEntry[]>([]);
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [newVideoTitle, setNewVideoTitle] = useState("");
  const [videoAdding, setVideoAdding] = useState(false);
  const [editingVideoId, setEditingVideoId] = useState<number | null>(null);

  useEffect(() => {
    apiFetch(`/admin/lessons/${lessonId}/full`).then(d => {
      setDetail(d);
      setTitle(d.title);
      setVideos(d.videos || []);
      setSlides(d.slides || []);
      if (d.quiz) setQuiz({ title: d.quiz.title, timeLimitMinutes: d.quiz.timeLimitMinutes, questions: d.quiz.questions || [] });
      setLoading(false);
    });
  }, [lessonId]);

  const addVideo = async () => {
    if (!newVideoUrl.trim()) return;
    setVideoAdding(true);
    try {
      const v = await apiFetch(`/admin/lessons/${lessonId}/videos`, {
        method: "POST",
        body: JSON.stringify({ title: newVideoTitle.trim(), url: newVideoUrl.trim() }),
      });
      setVideos(prev => [...prev, v]);
      setNewVideoUrl("");
      setNewVideoTitle("");
    } catch { alert("حدث خطأ في إضافة الرابط"); }
    setVideoAdding(false);
  };

  const deleteVideo = async (videoId: number) => {
    await apiFetch(`/admin/lesson-videos/${videoId}`, { method: "DELETE" });
    setVideos(prev => prev.filter(v => v.id !== videoId));
  };

  const updateVideoField = async (videoId: number, field: "title" | "url", value: string) => {
    setVideos(prev => prev.map(v => v.id === videoId ? { ...v, [field]: value } : v));
  };

  const saveVideoEdit = async (videoId: number) => {
    const v = videos.find(v => v.id === videoId);
    if (!v) return;
    await apiFetch(`/admin/lesson-videos/${videoId}`, {
      method: "PUT",
      body: JSON.stringify({ title: v.title, url: v.url }),
    });
    setEditingVideoId(null);
  };

  const handleSlideUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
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

  const removeSlide = (idx: number) => setSlides(prev => prev.filter((_, i) => i !== idx).map((s, i) => ({ ...s, orderIndex: i })));
  const addQuestion = () => setQuiz(q => ({ ...q, questions: [...q.questions, { text: "", options: ["", "", "", ""], correctIndex: 0 }] }));
  const removeQuestion = (i: number) => setQuiz(q => ({ ...q, questions: q.questions.filter((_, idx) => idx !== i) }));
  const updateQuestion = (i: number, field: keyof Question, value: unknown) =>
    setQuiz(q => ({ ...q, questions: q.questions.map((qu, idx) => idx === i ? { ...qu, [field]: value } : qu) }));
  const updateOption = (qi: number, oi: number, value: string) =>
    setQuiz(q => ({ ...q, questions: q.questions.map((qu, idx) => idx === qi ? { ...qu, options: qu.options.map((o, oidx) => oidx === oi ? value : o) } : qu) }));

  const saveAll = async () => {
    setSaving(true);
    try {
      await apiFetch(`/admin/lessons/${lessonId}`, {
        method: "PUT",
        body: JSON.stringify({ title, slides: slides.map((s, i) => ({ url: s.url, type: s.type || "image", orderIndex: i })) }),
      });
      if (quiz.questions.length > 0) {
        await apiFetch(`/admin/lessons/${lessonId}/quiz`, {
          method: "POST",
          body: JSON.stringify({ title: quiz.title || title, timeLimitMinutes: quiz.timeLimitMinutes, questions: quiz.questions.filter(q => q.text) }),
        });
      }
      onSaved();
    } finally { setSaving(false); }
  };

  if (loading) return (
    <div className="flex-1 flex items-center justify-center bg-black/30">
      <Loader2 className="w-8 h-8 text-primary animate-spin" />
    </div>
  );

  return (
    <div className="flex-1 flex flex-col bg-[#0a0a12] border-r border-white/5 overflow-hidden">
      <div className="p-4 border-b border-white/5 flex items-center justify-between gap-3 bg-black/30">
        <input value={title} onChange={e => setTitle(e.target.value)}
          className="flex-1 bg-transparent text-white font-bold text-lg border-b border-white/10 focus:border-primary outline-none pb-1" placeholder="عنوان الدرس" />
        <button onClick={saveAll} disabled={saving} className="bg-primary hover:bg-primary/90 disabled:opacity-60 text-white px-5 py-2 rounded-xl font-bold text-sm flex items-center gap-2 shrink-0">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} حفظ الكل
        </button>
      </div>

      <div className="flex border-b border-white/5 bg-black/20 overflow-x-auto">
        {[
          { id: "video", label: "الفيديو", icon: Video },
          { id: "materials", label: "الملحقات", icon: ImageIcon },
          { id: "exam", label: "الامتحان", icon: ClipboardList },
          { id: "ai-import", label: "رفع AI", icon: Layers },
        ].map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id as typeof tab)}
            className={`flex items-center gap-2 px-5 py-3.5 text-sm font-bold transition-all border-b-2 shrink-0 ${
              tab === id
                ? id === "ai-import"
                  ? "border-purple-400 text-purple-400 bg-purple-500/10"
                  : "border-primary text-primary bg-primary/10"
                : "border-transparent text-slate-400 hover:text-white"
            }`}>
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {tab === "video" && (
          <div className="space-y-6 max-w-2xl">
            <div>
              <h3 className="text-white font-bold mb-1">روابط يوتيوب</h3>
              <p className="text-slate-500 text-xs mb-4">يمكنك إضافة عدد غير محدود من الفيديوهات لكل درس</p>
              {/* Add new video */}
              <div className="glass rounded-2xl p-4 space-y-3 mb-4">
                <input type="text" placeholder="عنوان الفيديو (اختياري)" value={newVideoTitle} onChange={e => setNewVideoTitle(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/50 text-sm" />
                <div className="flex gap-2">
                  <input type="url" placeholder="https://www.youtube.com/watch?v=..." value={newVideoUrl} onChange={e => setNewVideoUrl(e.target.value)}
                    className="flex-1 bg-black/40 border border-white/10 rounded-xl p-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/50 text-sm" dir="ltr" />
                  <button onClick={addVideo} disabled={videoAdding || !newVideoUrl.trim()}
                    className="bg-primary/20 text-primary hover:bg-primary hover:text-white disabled:opacity-40 px-4 rounded-xl transition-all flex items-center gap-2 text-sm font-bold whitespace-nowrap">
                    {videoAdding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} إضافة
                  </button>
                </div>
              </div>
              {/* Videos list */}
              {videos.length === 0 ? (
                <div className="text-center py-10 text-slate-600">
                  <Play className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">لا توجد فيديوهات بعد</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {videos.map((v, idx) => {
                    const ytId = v.url?.match(/(?:v=|\/)([0-9A-Za-z_-]{11})/)?.[1];
                    const isEditing = editingVideoId === v.id;
                    return (
                      <div key={v.id ?? idx} className="glass rounded-2xl p-4 flex gap-3 items-start border border-white/5">
                        {ytId && (
                          <div className="relative w-24 h-16 rounded-xl overflow-hidden bg-black flex-shrink-0">
                            <img src={`https://img.youtube.com/vi/${ytId}/mqdefault.jpg`} alt="" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-8 h-8 rounded-full bg-red-600/90 flex items-center justify-center">
                                <Play className="w-3 h-3 text-white fill-white ml-[1px]" />
                              </div>
                            </div>
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          {isEditing ? (
                            <div className="space-y-2">
                              <input value={v.title} onChange={e => v.id && updateVideoField(v.id, "title", e.target.value)}
                                placeholder="العنوان (اختياري)"
                                className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-sm focus:outline-none focus:border-primary/50" />
                              <input value={v.url} onChange={e => v.id && updateVideoField(v.id, "url", e.target.value)}
                                className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-sm focus:outline-none focus:border-primary/50" dir="ltr" />
                              <div className="flex gap-2">
                                <button onClick={() => v.id && saveVideoEdit(v.id)} className="text-xs bg-primary/20 text-primary hover:bg-primary hover:text-white px-3 py-1 rounded-lg transition-all">حفظ</button>
                                <button onClick={() => setEditingVideoId(null)} className="text-xs text-slate-500 hover:text-white px-3 py-1 rounded-lg">إلغاء</button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <p className="text-white text-sm font-bold truncate">{v.title || `فيديو ${idx + 1}`}</p>
                              <p className="text-slate-500 text-xs truncate mt-0.5 dir-ltr" dir="ltr">{v.url}</p>
                            </>
                          )}
                        </div>
                        {!isEditing && (
                          <div className="flex gap-1">
                            <button onClick={() => setEditingVideoId(v.id ?? null)} className="p-2 rounded-lg text-slate-400 hover:text-primary hover:bg-primary/10 transition-all">
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => v.id && deleteVideo(v.id)} className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-400/10 transition-all">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "materials" && (
          <div className="space-y-6">
            <div onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); handleSlideUpload(e.dataTransfer.files); }}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-white/10 hover:border-primary/50 rounded-2xl p-10 text-center cursor-pointer transition-colors group">
              <Upload className="w-10 h-10 text-slate-500 group-hover:text-primary mx-auto mb-3 transition-colors" />
              <p className="text-slate-400 font-bold mb-1">اسحب الصور هنا أو اضغط للاختيار</p>
              <p className="text-slate-600 text-sm">PNG, JPG — حتى 20 ميجا للصورة</p>
              <input ref={fileInputRef} type="file" multiple accept="image/*" className="hidden" onChange={e => handleSlideUpload(e.target.files)} />
            </div>
            {uploading && <div className="flex items-center gap-3 text-primary text-sm bg-primary/10 rounded-xl p-4"><Loader2 className="w-5 h-5 animate-spin" /> جاري رفع الصور...</div>}
            {slides.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-white font-bold">{slides.length} صورة / سلايد</h3>
                  <span className="text-slate-500 text-xs">اسحب لإعادة الترتيب</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {slides.map((s, i) => (
                    <div key={i} draggable onDragStart={() => { dragOver.current = i; }}
                      onDragOver={e => e.preventDefault()}
                      onDrop={() => {
                        if (dragOver.current === null || dragOver.current === i) return;
                        const newSlides = [...slides]; const [moved] = newSlides.splice(dragOver.current, 1);
                        newSlides.splice(i, 0, moved); setSlides(newSlides.map((sl, idx) => ({ ...sl, orderIndex: idx }))); dragOver.current = null;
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
                <p className="text-amber-400 font-bold text-sm">الحماية بالعلامة المائية (Watermark)</p>
                <p className="text-amber-400/70 text-xs mt-1">جميع الصور تظهر عليها بيانات الطالب بشكل شفاف لمنع التسريب.</p>
              </div>
            </div>
          </div>
        )}

        {tab === "exam" && (
          <div className="space-y-6 max-w-3xl">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-slate-400 text-sm font-bold mb-2 block">عنوان الامتحان</label>
                <input value={quiz.title} onChange={e => setQuiz(q => ({ ...q, title: e.target.value }))}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/50 text-sm" placeholder="اسم الاختبار..." />
              </div>
              <div>
                <label className="text-slate-400 text-sm font-bold mb-2 flex items-center gap-2 block"><Clock className="w-4 h-4" /> الوقت (بالدقائق)</label>
                <input type="number" value={quiz.timeLimitMinutes} onChange={e => setQuiz(q => ({ ...q, timeLimitMinutes: +e.target.value }))}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-primary/50 text-sm" min={1} />
              </div>
            </div>
            <div className="space-y-4">
              {quiz.questions.map((q, qi) => (
                <div key={qi} className="bg-black/40 border border-white/5 rounded-2xl p-5">
                  <div className="flex items-start justify-between mb-4">
                    <span className="text-primary font-bold text-sm bg-primary/15 px-3 py-1 rounded-full">سؤال {qi + 1}</span>
                    <button onClick={() => removeQuestion(qi)} className="text-red-400 hover:text-red-300 p-1"><Trash2 className="w-4 h-4" /></button>
                  </div>
                  <textarea value={q.text} onChange={e => updateQuestion(qi, "text", e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/50 text-sm mb-4 resize-none h-20" placeholder="نص السؤال..." />
                  <div className="space-y-2">
                    {q.options.map((opt, oi) => (
                      <div key={oi} className="flex items-center gap-3">
                        <button onClick={() => updateQuestion(qi, "correctIndex", oi)}
                          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${q.correctIndex === oi ? "border-green-400 bg-green-400/20" : "border-white/20 hover:border-white/50"}`}>
                          {q.correctIndex === oi && <Check className="w-3 h-3 text-green-400" />}
                        </button>
                        <input value={opt} onChange={e => updateOption(qi, oi, e.target.value)}
                          className="flex-1 bg-black/30 border border-white/5 rounded-lg p-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/30 text-sm" placeholder={`الخيار ${oi + 1}`} />
                      </div>
                    ))}
                  </div>
                  <p className="text-slate-500 text-xs mt-3 flex items-center gap-1"><CheckSquare className="w-3 h-3" /> اضغط على الدائرة لتحديد الإجابة الصحيحة</p>
                </div>
              ))}
            </div>
            <button onClick={addQuestion} className="w-full border-2 border-dashed border-white/10 hover:border-primary/50 text-slate-400 hover:text-primary py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all">
              <Plus className="w-5 h-5" /> إضافة سؤال جديد
            </button>
          </div>
        )}

        {tab === "ai-import" && (
          <AiImportTab
            lessonId={lessonId}
            onImported={(newQuestions) => {
              setQuiz(q => ({
                ...q,
                questions: [
                  ...q.questions,
                  ...newQuestions.map((nq, i) => ({
                    text: nq.text,
                    options: nq.options,
                    correctIndex: nq.correctIndex,
                    id: undefined,
                    orderIndex: q.questions.length + i,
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

// ─── Tree Node Component (recursive) ────────────────────────────────────────────

function TreeNodeRow({
  node, courseId, depth = 0, selectedLesson, onSelectLesson, onRefresh,
}: {
  node: TreeNode; courseId: number; depth?: number;
  selectedLesson: number | null;
  onSelectLesson: (id: number) => void;
  onRefresh: () => void;
}) {
  const [expanded, setExpanded] = useState(depth < 2);
  const [addingChild, setAddingChild] = useState<"semester" | "month" | "folder" | "lesson" | null>(null);
  const [childName, setChildName] = useState("");
  const [childPrice, setChildPrice] = useState("0");
  const [editingName, setEditingName] = useState(false);
  const [nameVal, setNameVal] = useState(node.name);
  const [editingPrice, setEditingPrice] = useState(false);
  const [priceVal, setPriceVal] = useState(String(node.price));

  const indent = depth * 12;

  const typeIcon = () => {
    if (node.unitType === "month") return <Package className="w-3.5 h-3.5 text-accent shrink-0" />;
    return <Folder className="w-3.5 h-3.5 text-yellow-400/70 shrink-0" />;
  };

  const canAddMonth = false; // أقسام تُضاف من مستوى المادة مباشرةً
  const canAddFolder = node.unitType === "month" || node.unitType === "folder";
  const canAddLesson = node.unitType === "month" || node.unitType === "folder";

  const createChild = async () => {
    if (!childName.trim()) return;
    try {
      if (addingChild === "lesson") {
        await apiFetch(`/admin/units/${node.id}/lessons`, {
          method: "POST",
          body: JSON.stringify({ title: childName, orderIndex: node.lessons.length }),
        });
      } else {
        await apiFetch("/admin/units", {
          method: "POST",
          body: JSON.stringify({
            courseId,
            parentId: node.id,
            unitType: addingChild,
            name: childName,
            orderIndex: node.children.length,
            price: addingChild === "month" ? parseFloat(childPrice) : 0,
          }),
        });
      }
      setAddingChild(null);
      setChildName("");
      setChildPrice("0");
      onRefresh();
      setExpanded(true);
    } catch { alert("حدث خطأ"); }
  };

  const deleteNode = async () => {
    if (!confirm(`حذف "${node.name}" وكل محتواه؟`)) return;
    await apiFetch(`/admin/units/${node.id}`, { method: "DELETE" });
    onRefresh();
  };

  const saveNameEdit = async () => {
    await apiFetch(`/admin/units/${node.id}/meta`, { method: "PUT", body: JSON.stringify({ name: nameVal }) });
    setEditingName(false);
    onRefresh();
  };

  const savePriceEdit = async () => {
    await apiFetch(`/admin/units/${node.id}/meta`, { method: "PUT", body: JSON.stringify({ price: parseFloat(priceVal) }) });
    setEditingPrice(false);
    onRefresh();
  };

  const toggleVisibility = async () => {
    await apiFetch(`/admin/units/${node.id}/meta`, { method: "PUT", body: JSON.stringify({ isVisible: !node.isVisible }) });
    onRefresh();
  };

  return (
    <div>
      {/* Node Row */}
      <div
        className="flex items-center gap-1 group hover:bg-white/[0.03] transition-colors"
        style={{ paddingRight: `${indent + 4}px` }}
      >
        <button onClick={() => setExpanded(e => !e)} className="p-1 text-slate-500 hover:text-white shrink-0">
          {(node.children.length > 0 || node.lessons.length > 0)
            ? expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />
            : <span className="w-3 h-3 inline-block" />
          }
        </button>

        {typeIcon()}

        <div className="flex-1 flex items-center gap-1.5 min-w-0 py-2">
          {editingName ? (
            <div className="flex-1 flex gap-1">
              <input value={nameVal} onChange={e => setNameVal(e.target.value)}
                className="flex-1 bg-black/40 border border-white/10 rounded-md p-1 text-white text-xs focus:outline-none"
                onKeyDown={e => e.key === "Enter" && saveNameEdit()} autoFocus />
              <button onClick={saveNameEdit} className="text-green-400 p-0.5"><Check className="w-3 h-3" /></button>
              <button onClick={() => setEditingName(false)} className="text-slate-500 p-0.5"><X className="w-3 h-3" /></button>
            </div>
          ) : (
            <span className={`text-xs font-bold truncate flex-1 ${node.isVisible ? "text-slate-300" : "text-slate-600 line-through"}`}>{node.name}</span>
          )}

          {/* Month price badge */}
          {node.unitType === "month" && !editingName && (
            editingPrice ? (
              <div className="flex gap-1">
                <input type="number" value={priceVal} onChange={e => setPriceVal(e.target.value)}
                  className="w-20 bg-black/40 border border-white/10 rounded-md p-1 text-accent text-xs focus:outline-none"
                  onKeyDown={e => e.key === "Enter" && savePriceEdit()} autoFocus />
                <button onClick={savePriceEdit} className="text-green-400 p-0.5"><Check className="w-3 h-3" /></button>
                <button onClick={() => setEditingPrice(false)} className="text-slate-500 p-0.5"><X className="w-3 h-3" /></button>
              </div>
            ) : (
              <button onClick={() => setEditingPrice(true)}
                className="flex items-center gap-0.5 text-accent text-[10px] font-bold bg-accent/10 px-2 py-0.5 rounded-full border border-accent/20 hover:bg-accent/20 transition-colors">
                <DollarSign className="w-2.5 h-2.5" />
                {node.price} ج
              </button>
            )
          )}
        </div>

        {/* Actions (visible on hover) */}
        <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 shrink-0">
          {node.unitType === "month" && (
            <button onClick={toggleVisibility} className={`p-1 ${node.isVisible ? "text-slate-500 hover:text-white" : "text-accent"}`} title="إخفاء/إظهار">
              {node.isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            </button>
          )}
          <button onClick={() => setEditingName(true)} className="text-slate-500 hover:text-white p-1"><Edit2 className="w-3 h-3" /></button>
          {canAddMonth && <button onClick={() => { setAddingChild("month"); setExpanded(true); }} className="text-amber-400/60 hover:text-amber-400 p-1" title="إضافة قسم"><Plus className="w-3 h-3" /></button>}
          {canAddFolder && <button onClick={() => { setAddingChild("folder"); setExpanded(true); }} className="text-yellow-400/60 hover:text-yellow-400 p-1" title="إضافة وحدة"><Folder className="w-3 h-3" /></button>}
          {canAddLesson && <button onClick={() => { setAddingChild("lesson"); setExpanded(true); }} className="text-primary/60 hover:text-primary p-1" title="إضافة درس"><FileText className="w-3 h-3" /></button>}
          <button onClick={deleteNode} className="text-red-500/40 hover:text-red-500 p-1"><Trash2 className="w-3 h-3" /></button>
        </div>
      </div>

      {/* Add child form */}
      {addingChild && (
        <div className="mx-2 my-1 flex flex-col gap-1.5" style={{ marginRight: `${indent + 20}px` }}>
          <div className="text-[10px] text-slate-500 font-bold px-1">
            {addingChild === "month" ? "قسم جديد" : addingChild === "folder" ? "وحدة جديدة" : "درس جديد"}
          </div>
          <input value={childName} onChange={e => setChildName(e.target.value)} placeholder="الاسم"
            className="bg-black/40 border border-white/10 rounded-lg p-1.5 text-white text-xs focus:outline-none focus:border-primary/50"
            onKeyDown={e => e.key === "Enter" && createChild()} autoFocus />
          {addingChild === "month" && (
            <input type="number" value={childPrice} onChange={e => setChildPrice(e.target.value)}
              placeholder="السعر (جنيه)" min={0}
              className="bg-black/40 border border-white/10 rounded-lg p-1.5 text-accent text-xs focus:outline-none focus:border-accent/50" />
          )}
          <div className="flex gap-1">
            <button onClick={createChild} className="flex-1 bg-primary text-white py-1 rounded-lg text-xs font-bold">إضافة</button>
            <button onClick={() => { setAddingChild(null); setChildName(""); }} className="flex-1 bg-white/5 text-slate-400 py-1 rounded-lg text-xs">إلغاء</button>
          </div>
        </div>
      )}

      {/* Children */}
      {expanded && (
        <div>
          {node.children.map(child => (
            <TreeNodeRow key={child.id} node={child} courseId={courseId} depth={depth + 1}
              selectedLesson={selectedLesson} onSelectLesson={onSelectLesson} onRefresh={onRefresh} />
          ))}
          {node.lessons.map(lesson => (
            <div
              key={lesson.id}
              className={`flex items-center gap-1 group cursor-pointer transition-colors ${selectedLesson === lesson.id ? "bg-primary/15 border-r-2 border-primary" : "hover:bg-white/[0.03]"}`}
              style={{ paddingRight: `${indent + 28}px` }}
              onClick={() => onSelectLesson(lesson.id)}
            >
              <div className="flex-1 flex items-center gap-2 py-2">
                <FileText className={`w-3.5 h-3.5 shrink-0 ${selectedLesson === lesson.id ? "text-primary" : "text-slate-600"}`} />
                <div className="flex-1 min-w-0">
                  <span className={`text-xs truncate block ${selectedLesson === lesson.id ? "text-white font-bold" : "text-slate-400"}`}>{lesson.title}</span>
                  <div className="flex gap-1 mt-0.5">
                    {lesson.videoUrl && <span className="text-[9px] text-blue-400 bg-blue-400/10 px-1 rounded">فيديو</span>}
                    {lesson.hasQuiz && <span className="text-[9px] text-amber-400 bg-amber-400/10 px-1 rounded">امتحان</span>}
                  </div>
                </div>
              </div>
              <button onClick={async e => {
                e.stopPropagation();
                if (!confirm("حذف هذا الدرس؟")) return;
                await apiFetch(`/admin/lessons/${lesson.id}`, { method: "DELETE" });
                onRefresh();
              }} className="opacity-0 group-hover:opacity-100 text-red-500/40 hover:text-red-500 p-1 shrink-0 ml-1">
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Content Page ──────────────────────────────────────────────────────────

export default function Content() {
  const [expandedGrades, setExpandedGrades] = useState<Set<string>>(new Set());
  const [courses, setCourses] = useState<Record<string, Course[]>>({});
  const [loadingGrade, setLoadingGrade] = useState<string | null>(null);

  const [expandedCourse, setExpandedCourse] = useState<number | null>(null);
  const [courseTree, setCourseTree] = useState<Record<number, TreeNode[]>>({});
  const [loadingCourse, setLoadingCourse] = useState<number | null>(null);

  const [selectedLesson, setSelectedLesson] = useState<number | null>(null);

  // Course creation state
  const [addingCourse, setAddingCourse] = useState<string | null>(null);
  const [newCourse, setNewCourse] = useState({ name: "", price: "0", description: "" });

  // Direct month (قسم) creation under course
  const [addingDirectMonth, setAddingDirectMonth] = useState<number | null>(null);
  const [directMonthName, setDirectMonthName] = useState("");
  const [directMonthPrice, setDirectMonthPrice] = useState("0");

  const toggleGrade = async (gradeId: string) => {
    const next = new Set(expandedGrades);
    if (next.has(gradeId)) { next.delete(gradeId); setExpandedGrades(next); return; }
    next.add(gradeId);
    setExpandedGrades(next);
    if (!courses[gradeId]) {
      setLoadingGrade(gradeId);
      try {
        const data = await apiFetch(`/admin/courses?grade=${gradeId}`);
        setCourses(prev => ({ ...prev, [gradeId]: data }));
      } catch { }
      setLoadingGrade(null);
    }
  };

  const toggleCourse = async (courseId: number) => {
    if (expandedCourse === courseId) { setExpandedCourse(null); setSelectedLesson(null); return; }
    setExpandedCourse(courseId);
    setSelectedLesson(null);
    await loadCourseTree(courseId);
  };

  const loadCourseTree = async (courseId: number) => {
    setLoadingCourse(courseId);
    try {
      const data = await apiFetch(`/admin/courses/${courseId}/full`);
      // Flatten semester nodes — show their children (أقسام) directly
      const rawTree: TreeNode[] = data.tree || [];
      const flatTree = rawTree.flatMap(n => n.unitType === "semester" ? n.children : [n]);
      setCourseTree(prev => ({ ...prev, [courseId]: flatTree }));
    } catch { }
    setLoadingCourse(null);
  };

  const refreshCourse = async (courseId?: number) => {
    const id = courseId ?? expandedCourse;
    if (id) await loadCourseTree(id);
  };

  const refreshGrade = async (gradeId: string) => {
    setLoadingGrade(gradeId);
    try {
      const data = await apiFetch(`/admin/courses?grade=${gradeId}`);
      setCourses(prev => ({ ...prev, [gradeId]: data }));
    } catch { }
    setLoadingGrade(null);
  };

  const createCourse = async (gradeId: string) => {
    if (!newCourse.name) return;
    try {
      await apiFetch("/admin/courses", { method: "POST", body: JSON.stringify({ ...newCourse, price: +newCourse.price, grade: gradeId }) });
      setAddingCourse(null);
      setNewCourse({ name: "", price: "0", description: "" });
      await refreshGrade(gradeId);
    } catch { alert("حدث خطأ"); }
  };

  const deleteCourse = async (courseId: number, gradeId: string) => {
    if (!confirm("حذف هذه المادة وكل محتواها؟")) return;
    await apiFetch(`/admin/courses/${courseId}`, { method: "DELETE" });
    setCourses(prev => ({ ...prev, [gradeId]: (prev[gradeId] || []).filter(c => c.id !== courseId) }));
    if (expandedCourse === courseId) setExpandedCourse(null);
  };

  const createDirectMonth = async (courseId: number) => {
    if (!directMonthName.trim()) return;
    await apiFetch("/admin/units", {
      method: "POST",
      body: JSON.stringify({ courseId, parentId: null, unitType: "month", name: directMonthName.trim(), price: parseFloat(directMonthPrice) || 0, orderIndex: 0 }),
    });
    setAddingDirectMonth(null);
    setDirectMonthName("");
    setDirectMonthPrice("0");
    await refreshCourse(courseId);
  };

  return (
    <AdminLayout>
      <h1 className="text-3xl font-bold text-white mb-6">إدارة المحتوى</h1>

      <div className="flex gap-0 border border-white/5 rounded-2xl overflow-hidden" style={{ height: "calc(100vh - 180px)" }}>

        {/* ── Tree Panel ── */}
        <div className={`${selectedLesson ? "w-80 shrink-0" : "flex-1"} bg-[#0d0d14] border-l border-white/5 overflow-y-auto`}>
          <div className="p-3 border-b border-white/5 bg-black/30">
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">هيكل المحتوى</p>
          </div>

          {GRADES.map(grade => {
            const isOpen = expandedGrades.has(grade.id);
            const gradeCourses = courses[grade.id] || [];

            return (
              <div key={grade.id}>
                {/* Grade Row */}
                <button onClick={() => toggleGrade(grade.id)}
                  className="w-full flex items-center gap-2 px-4 py-3 hover:bg-white/5 transition-colors text-right group">
                  <GraduationCap className="w-4 h-4 text-primary shrink-0" />
                  <span className="flex-1 text-sm font-bold text-slate-200 truncate">{grade.name}</span>
                  {loadingGrade === grade.id ? <Loader2 className="w-4 h-4 text-slate-500 animate-spin" />
                    : isOpen ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronLeft className="w-4 h-4 text-slate-500" />}
                </button>

                {isOpen && (
                  <div className="border-r-2 border-primary/20 mr-4">
                    {/* Add Course Form */}
                    {addingCourse === grade.id ? (
                      <div className="mx-3 my-2 bg-black/50 border border-white/10 rounded-xl p-3 space-y-2">
                        <input value={newCourse.name} onChange={e => setNewCourse(c => ({ ...c, name: e.target.value }))} placeholder="اسم المادة *" className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-primary/50" />
                        <input type="number" value={newCourse.price} onChange={e => setNewCourse(c => ({ ...c, price: e.target.value }))} placeholder="السعر الكلي" className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-primary/50" />
                        <input value={newCourse.description} onChange={e => setNewCourse(c => ({ ...c, description: e.target.value }))} placeholder="وصف قصير" className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-primary/50" />
                        <div className="flex gap-2">
                          <button onClick={() => createCourse(grade.id)} className="flex-1 bg-primary text-white py-1.5 rounded-lg text-xs font-bold">حفظ</button>
                          <button onClick={() => setAddingCourse(null)} className="flex-1 bg-white/5 text-slate-400 py-1.5 rounded-lg text-xs">إلغاء</button>
                        </div>
                      </div>
                    ) : (
                      <button onClick={() => setAddingCourse(grade.id)} className="w-full flex items-center gap-2 px-5 py-2 text-xs text-primary/70 hover:text-primary hover:bg-primary/5 transition-colors">
                        <Plus className="w-3.5 h-3.5" /> إضافة مادة
                      </button>
                    )}

                    {gradeCourses.map(course => {
                      const isCourseOpen = expandedCourse === course.id;
                      const tree = courseTree[course.id] || [];

                      return (
                        <div key={course.id}>
                          {/* Course Row */}
                          <div className="flex items-center gap-1 pr-2 group hover:bg-white/[0.03] transition-colors">
                            <button onClick={() => toggleCourse(course.id)} className="flex-1 flex items-center gap-2 px-3 py-2.5 text-right">
                              {isCourseOpen ? <FolderOpen className="w-4 h-4 text-amber-400 shrink-0" /> : <Folder className="w-4 h-4 text-amber-400/60 shrink-0" />}
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-bold text-slate-300 truncate">{course.name}</div>
                              </div>
                              {loadingCourse === course.id ? <Loader2 className="w-3.5 h-3.5 text-slate-500 animate-spin" />
                                : isCourseOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-500" /> : <ChevronLeft className="w-3.5 h-3.5 text-slate-500" />}
                            </button>
                            <button onClick={() => deleteCourse(course.id, grade.id)} className="opacity-0 group-hover:opacity-100 text-red-500/50 hover:text-red-500 p-1 transition-all">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {isCourseOpen && (
                            <div className="border-r-2 border-amber-400/20 mr-6">
                              {/* Add قسم directly under course */}
                              {addingDirectMonth === course.id ? (
                                <div className="mx-2 my-1.5 bg-black/50 border border-accent/20 rounded-xl p-3 space-y-2">
                                  <p className="text-accent text-xs font-bold">إضافة قسم جديد</p>
                                  <input value={directMonthName} onChange={e => setDirectMonthName(e.target.value)}
                                    placeholder="اسم القسم *" autoFocus
                                    onKeyDown={e => e.key === "Enter" && createDirectMonth(course.id)}
                                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-accent/50" />
                                  <input type="number" value={directMonthPrice} onChange={e => setDirectMonthPrice(e.target.value)}
                                    placeholder="السعر (0 = مجاني)"
                                    className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-accent/50" />
                                  <div className="flex gap-2">
                                    <button onClick={() => createDirectMonth(course.id)} className="flex-1 bg-accent text-black font-bold py-1.5 rounded-lg text-xs">إضافة</button>
                                    <button onClick={() => { setAddingDirectMonth(null); setDirectMonthName(""); setDirectMonthPrice("0"); }} className="flex-1 bg-white/5 text-slate-400 py-1.5 rounded-lg text-xs">إلغاء</button>
                                  </div>
                                </div>
                              ) : (
                                <button onClick={() => { setAddingDirectMonth(course.id); setDirectMonthName(""); }}
                                  className="w-full flex items-center gap-2 px-4 py-1.5 text-xs text-accent/60 hover:text-accent hover:bg-accent/5 transition-colors">
                                  <Plus className="w-3 h-3" /> إضافة قسم
                                </button>
                              )}

                              {/* Tree nodes */}
                              {tree.map(node => (
                                <TreeNodeRow
                                  key={node.id}
                                  node={node}
                                  courseId={course.id}
                                  depth={0}
                                  selectedLesson={selectedLesson}
                                  onSelectLesson={id => setSelectedLesson(id)}
                                  onRefresh={() => refreshCourse(course.id)}
                                />
                              ))}

                              {loadingCourse === course.id && (
                                <div className="flex items-center justify-center py-4">
                                  <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ── Lesson Editor Panel ── */}
        {selectedLesson ? (
          <LessonEditor key={selectedLesson} lessonId={selectedLesson} onSaved={() => refreshCourse()} />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-[#080810] text-slate-600">
            <BookOpen className="w-16 h-16 mb-4 opacity-20" />
            <p className="font-bold text-lg opacity-40">اختر درساً من الشجرة لتعديله</p>
            <p className="text-sm opacity-30 mt-1">الصف ← المادة ← القسم ← الوحدة ← الدرس</p>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
