import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { AdminLayout } from "@/components/AdminLayout";
import {
  ChevronDown, ChevronLeft, Plus, BookOpen, Layers, FileText,
  Video, Image as ImageIcon, ClipboardList, Trash2, Save,
  GraduationCap, FolderOpen, Folder, Edit2, Check, X,
  Upload, RefreshCw, Clock, CheckSquare, Loader2, Play,
  AlertCircle, GripVertical, Zap, Lock, LockOpen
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

type SlideItem = { id?: number; url: string; type: string; orderIndex: number; _local?: boolean };
type Question = {
  id?: number;
  text: string;
  options: string[];
  correctIndex: number;
  hint?: string;
  correctExplanation?: string;
  incorrectExplanation?: string;
  difficulty?: "easy" | "medium" | "hard";
  hasImage?: boolean;
  imageUrl?: string | null;
  imageDescription?: string | null;
  optionsType?: "text" | "image";
};
type QuizItem = { id?: number; title: string; timeLimitMinutes: number; questions: Question[] };
type LessonDetail = {
  id: number; title: string; description?: string;
  videoUrl?: string; videoThumbnail?: string; videoTitle?: string;
  slides: SlideItem[];
  quizzes?: QuizItem[];
  quiz?: QuizItem | null;
};
type LessonBrief = { id: number; title: string; hasQuiz: boolean; videoUrl?: string };
type Unit = { id: number; name: string; orderIndex: number; lessons: LessonBrief[] };
type Course = { id: number; name: string; grade: string; price: number; thumbnailUrl?: string; isLocked: boolean };

function apiHeaders() {
  const t = localStorage.getItem("admin_token");
  return { "Content-Type": "application/json", ...(t ? { Authorization: `Bearer ${t}` } : {}) };
}

async function apiFetch(path: string, opts: RequestInit = {}) {
  const t = localStorage.getItem("admin_token");
  const headers: Record<string, string> = { ...(opts.body && !(opts.body instanceof FormData) ? { "Content-Type": "application/json" } : {}), ...(t ? { Authorization: `Bearer ${t}` } : {}) };
  const res = await fetch(`/api${path}`, { ...opts, headers: { ...headers, ...(opts.headers as Record<string, string> || {}) } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// YouTube thumbnail auto-fetch
async function fetchYTInfo(url: string) {
  const match = url.match(/(?:v=|\/)([0-9A-Za-z_-]{11})/);
  if (!match) return null;
  const id = match[1];
  return { thumbnail: `https://img.youtube.com/vi/${id}/hqdefault.jpg`, title: "", id };
}

// ─── Lesson Editor ─────────────────────────────────────────────────────────

const EMPTY_QUIZ_FORM: QuizItem = { title: "", timeLimitMinutes: 30, questions: [] };

function LessonEditor({ lessonId, onSaved }: { lessonId: number; onSaved: () => void }) {
  const [tab, setTab] = useState<"video" | "materials" | "exam">("video");
  const [detail, setDetail] = useState<LessonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [ytUrls, setYtUrls] = useState<string[]>([""]);
  const [slides, setSlides] = useState<SlideItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState("");
  // Multiple quizzes
  const [savedQuizzes, setSavedQuizzes] = useState<QuizItem[]>([]);
  const [editingQuizIdx, setEditingQuizIdx] = useState<number | null>(null); // null=list, -1=new, 0+=editing
  const [quizForm, setQuizForm] = useState<QuizItem>(EMPTY_QUIZ_FORM);
  const [savingQuiz, setSavingQuiz] = useState(false);
  // AI JSON parser
  const [jsonInput, setJsonInput] = useState("");
  const [parsingError, setParsingError] = useState("");
  const [parsedQuestions, setParsedQuestions] = useState<Question[] | null>(null);
  const [repairWarning, setRepairWarning] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragOver = useRef<number | null>(null);
  const [uploadingImageIdx, setUploadingImageIdx] = useState<number | null>(null);

  const uploadQuestionImage = async (qi: number, file: File) => {
    setUploadingImageIdx(qi);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const token = localStorage.getItem("admin_token");
      const res = await fetch(`/api/admin/quiz-images/upload`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      const data = await res.json();
      if (data.url) {
        updateQuestion(qi, "imageUrl", data.url);
        updateQuestion(qi, "hasImage", true);
      }
    } catch (e) {
      console.error("Image upload error", e);
    } finally {
      setUploadingImageIdx(null);
    }
  };

  const reloadLesson = async () => {
    const d = await apiFetch(`/admin/lessons/${lessonId}/full`);
    setDetail(d);
    setTitle(d.title);
    const urls: string[] = d.videoUrls && d.videoUrls.length > 0 ? d.videoUrls : (d.videoUrl ? [d.videoUrl] : [""]);
    setYtUrls(urls.length > 0 ? urls : [""]);
    setSlides(d.slides || []);
    setSavedQuizzes(d.quizzes || (d.quiz ? [d.quiz] : []));
    return d;
  };

  useEffect(() => {
    setLoading(true);
    reloadLesson().finally(() => setLoading(false));
  }, [lessonId]);

  const addYtUrl = () => setYtUrls(u => [...u, ""]);
  const removeYtUrl = (i: number) => setYtUrls(u => u.filter((_, idx) => idx !== i).concat(u.length === 1 ? [""] : []));
  const updateYtUrl = (i: number, val: string) => setYtUrls(u => u.map((v, idx) => idx === i ? val : v));
  const getYtId = (url: string) => url.match(/(?:v=|\/)([0-9A-Za-z_-]{11})/)?.[1] || null;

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
      } catch { /* skip failed */ }
    }
    setUploading(false);
  };

  const removeSlide = (idx: number) => setSlides(prev => prev.filter((_, i) => i !== idx).map((s, i) => ({ ...s, orderIndex: i })));

  const addQuestion = () => setQuizForm(q => ({ ...q, questions: [...q.questions, { text: "", options: ["", "", "", ""], correctIndex: 0, difficulty: "medium" as const, hint: "", correctExplanation: "", incorrectExplanation: "", hasImage: false, imageUrl: null, imageDescription: null, optionsType: "text" as const }] }));
  const removeQuestion = (i: number) => setQuizForm(q => ({ ...q, questions: q.questions.filter((_, idx) => idx !== i) }));
  const updateQuestion = (i: number, field: keyof Question, value: unknown) =>
    setQuizForm(q => ({ ...q, questions: q.questions.map((qu, idx) => idx === i ? { ...qu, [field]: value } : qu) }));
  const updateOption = (qi: number, oi: number, value: string) =>
    setQuizForm(q => ({ ...q, questions: q.questions.map((qu, idx) => idx === qi ? { ...qu, options: qu.options.map((o, oidx) => oidx === oi ? value : o) } : qu) }));

  const saveQuiz = async () => {
    const validQuestions = quizForm.questions.filter(q => q.text.trim());
    if (!quizForm.title.trim()) return alert("اكتب عنوان الامتحان");
    if (validQuestions.length === 0) return alert("أضف سؤالاً واحداً على الأقل");
    setSavingQuiz(true);
    try {
      if (quizForm.id) {
        await apiFetch(`/admin/quizzes/${quizForm.id}`, {
          method: "PUT",
          body: JSON.stringify({ title: quizForm.title, timeLimitMinutes: quizForm.timeLimitMinutes, questions: validQuestions }),
        });
      } else {
        await apiFetch(`/admin/lessons/${lessonId}/quiz`, {
          method: "POST",
          body: JSON.stringify({ title: quizForm.title, timeLimitMinutes: quizForm.timeLimitMinutes, questions: validQuestions }),
        });
      }
      await reloadLesson();
      setEditingQuizIdx(null);
      setQuizForm(EMPTY_QUIZ_FORM);
      setJsonInput("");
      setParsedQuestions(null);
    } catch { alert("حدث خطأ أثناء الحفظ"); }
    setSavingQuiz(false);
  };

  const deleteQuiz = async (quizId: number) => {
    if (!confirm("حذف هذا الامتحان وكل أسئلته؟")) return;
    await apiFetch(`/admin/quizzes/${quizId}`, { method: "DELETE" });
    setSavedQuizzes(prev => prev.filter(q => q.id !== quizId));
    if (editingQuizIdx !== null) setEditingQuizIdx(null);
  };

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
    if (!jsonInput.trim()) {
      setParsingError("الرجاء لصق JSON أولاً");
      return;
    }

    const buildQuestions = (data: any[]): Question[] =>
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
          correctExplanation: item.correct_explanation || item.correctExplanation || "",
          incorrectExplanation: item.incorrect_explanation || item.incorrectExplanation || "",
          difficulty: (item.difficulty === "easy" || item.difficulty === "hard") ? item.difficulty : "medium",
          hasImage: Boolean(item.has_image || item.hasImage || false),
          imageUrl: item.image_url || item.imageUrl || null,
          imageDescription: item.image_description || item.imageDescription || null,
          optionsType: (item.options_type === "image" || item.optionsType === "image") ? "image" : "text",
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
    setQuizForm(q => ({ ...q, questions: [...q.questions, ...parsedQuestions] }));
    setJsonInput("");
    setParsedQuestions(null);
  };

  const saveAll = async () => {
    setSaving(true);
    const validUrls = ytUrls.filter(u => u.trim());
    try {
      await apiFetch(`/admin/lessons/${lessonId}`, {
        method: "PUT",
        body: JSON.stringify({
          title,
          videoUrls: validUrls,
          videoUrl: validUrls[0] || null,
          videoThumbnail: detail?.videoThumbnail || null,
          videoTitle: detail?.videoTitle || null,
          slides: slides.map((s, i) => ({ url: s.url, type: s.type || "image", orderIndex: i })),
        }),
      });
      onSaved();
    } finally {
      setSaving(false);
    }
  };


  if (loading) return (
    <div className="flex-1 flex items-center justify-center bg-black/30">
      <Loader2 className="w-8 h-8 text-primary animate-spin" />
    </div>
  );

  return (
    <div className="flex-1 flex flex-col bg-[#0a0a12] border-r border-white/5 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/5 flex items-center justify-between gap-3 bg-black/30">
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          className="flex-1 bg-transparent text-white font-bold text-lg border-b border-white/10 focus:border-primary outline-none pb-1"
          placeholder="عنوان الدرس"
        />
        <button
          onClick={saveAll}
          disabled={saving}
          className="bg-primary hover:bg-primary/90 disabled:opacity-60 text-white px-5 py-2 rounded-xl font-bold text-sm flex items-center gap-2 shrink-0"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          حفظ الكل
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/5 bg-black/20">
        {[
          { id: "video", label: "الفيديو", icon: Video },
          { id: "materials", label: "الملحقات", icon: ImageIcon },
          { id: "exam", label: "الامتحان", icon: ClipboardList },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id as typeof tab)}
            className={`flex items-center gap-2 px-6 py-3.5 text-sm font-bold transition-all border-b-2 ${tab === id ? "border-primary text-primary bg-primary/10" : "border-transparent text-slate-400 hover:text-white"}`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-6">

        {/* VIDEO TAB */}
        {tab === "video" && (
          <div className="space-y-4 max-w-3xl">
            <div className="flex items-center justify-between mb-1">
              <label className="text-slate-400 text-sm font-bold flex items-center gap-2">
                <Video className="w-4 h-4 text-red-400" />
                روابط يوتيوب ({ytUrls.filter(u => u.trim()).length} رابط)
              </label>
              <button
                onClick={addYtUrl}
                className="flex items-center gap-1.5 bg-primary/15 hover:bg-primary/25 text-primary text-xs font-bold px-3 py-1.5 rounded-lg transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> إضافة رابط آخر
              </button>
            </div>

            <div className="space-y-3">
              {ytUrls.map((url, i) => {
                const ytId = getYtId(url);
                return (
                  <div key={i} className="bg-black/30 border border-white/5 rounded-2xl p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-xs font-black text-slate-500 bg-black/40 w-6 h-6 rounded-full flex items-center justify-center shrink-0">{i + 1}</span>
                      <input
                        type="url"
                        placeholder="https://www.youtube.com/watch?v=..."
                        value={url}
                        onChange={e => updateYtUrl(i, e.target.value)}
                        className="flex-1 bg-black/40 border border-white/10 rounded-xl p-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-red-500/50 text-sm"
                        dir="ltr"
                      />
                      {ytUrls.length > 1 && (
                        <button
                          onClick={() => removeYtUrl(i)}
                          className="text-red-500/50 hover:text-red-500 p-2 rounded-lg hover:bg-red-500/10 transition-all shrink-0"
                          title="حذف هذا الرابط"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {ytId ? (
                      <div className="relative rounded-xl overflow-hidden bg-black shadow-xl border border-white/5" style={{ aspectRatio: "16/9" }}>
                        <img
                          src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                          alt="thumbnail"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                          <div className="w-12 h-12 rounded-full bg-red-600/90 flex items-center justify-center shadow-xl">
                            <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                          </div>
                        </div>
                        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 p-3">
                          <span className="text-white text-xs font-mono bg-black/60 px-2 py-0.5 rounded">{ytId}</span>
                        </div>
                      </div>
                    ) : url.trim() ? (
                      <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-red-400 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        الرابط غير صالح — تأكد من رابط يوتيوب الصحيح
                      </div>
                    ) : (
                      <div className="bg-white/[0.02] rounded-xl p-4 text-center text-slate-600 text-xs border border-white/5">
                        الصق رابط يوتيوب لمعاينة الفيديو
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              onClick={addYtUrl}
              className="w-full border-2 border-dashed border-white/10 hover:border-red-500/40 text-slate-500 hover:text-red-400 py-3 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 transition-all"
            >
              <Plus className="w-4 h-4" /> إضافة رابط فيديو آخر
            </button>

            <div>
              <label className="text-slate-400 text-sm font-bold mb-2 block">وصف / عنوان الدرس (اختياري)</label>
              <input
                value={detail?.videoTitle || ""}
                onChange={e => setDetail(d => d ? { ...d, videoTitle: e.target.value } : d)}
                className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/50 text-sm"
                placeholder="عنوان إضافي للفيديو..."
              />
            </div>
          </div>
        )}

        {/* MATERIALS TAB */}
        {tab === "materials" && (
          <div className="space-y-6">
            {/* Drop zone */}
            <div
              onDragOver={e => { e.preventDefault(); }}
              onDrop={e => { e.preventDefault(); handleSlideUpload(e.dataTransfer.files); }}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-white/10 hover:border-primary/50 rounded-2xl p-10 text-center cursor-pointer transition-colors group"
            >
              <Upload className="w-10 h-10 text-slate-500 group-hover:text-primary mx-auto mb-3 transition-colors" />
              <p className="text-slate-400 font-bold mb-1">اسحب الصور هنا أو اضغط للاختيار</p>
              <p className="text-slate-600 text-sm">PNG, JPG, JPEG — حتى 20 ميجا للصورة</p>
              <input ref={fileInputRef} type="file" multiple accept="image/*" className="hidden" onChange={e => handleSlideUpload(e.target.files)} />
            </div>

            {uploading && (
              <div className="flex items-center gap-3 text-primary text-sm bg-primary/10 rounded-xl p-4">
                <Loader2 className="w-5 h-5 animate-spin" />
                جاري رفع الصور...
              </div>
            )}

            {/* Slides grid */}
            {slides.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-white font-bold">{slides.length} سلايد / صورة</h3>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500 text-xs">اسحب لإعادة الترتيب</span>
                    <button
                      onClick={() => { if (confirm("مسح كل السلايدز؟")) setSlides([]); }}
                      className="text-red-400 hover:text-red-300 text-xs border border-red-500/20 hover:border-red-500/40 px-2 py-1 rounded-lg transition-all"
                    >
                      مسح الكل
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {slides.map((s, i) => {
                    const isPdf = s.type === "pdf" || s.url?.startsWith("data:application/pdf");
                    return (
                      <div
                        key={i}
                        draggable
                        onDragStart={() => { dragOver.current = i; }}
                        onDragOver={e => { e.preventDefault(); }}
                        onDrop={() => {
                          if (dragOver.current === null || dragOver.current === i) return;
                          const newSlides = [...slides];
                          const [moved] = newSlides.splice(dragOver.current, 1);
                          newSlides.splice(i, 0, moved);
                          setSlides(newSlides.map((sl, idx) => ({ ...sl, orderIndex: idx })));
                          dragOver.current = null;
                        }}
                        className="relative aspect-square bg-black/40 rounded-xl overflow-hidden border border-white/10 hover:border-red-500/40 cursor-grab active:cursor-grabbing transition-all"
                      >
                        {isPdf ? (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-red-500/10">
                            <span className="text-3xl mb-1">📄</span>
                            <span className="text-red-400 text-xs font-bold">PDF</span>
                          </div>
                        ) : (
                          <img src={s.url} alt={`slide ${i + 1}`} className="w-full h-full object-cover" />
                        )}
                        {/* Always-visible delete button */}
                        <button
                          onClick={e => { e.stopPropagation(); removeSlide(i); }}
                          className="absolute top-1 left-1 bg-red-500 text-white p-1 rounded-lg shadow-lg hover:bg-red-600 transition-all z-10"
                          title="حذف السلايد"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        {/* Slide number */}
                        <div className="absolute bottom-1 right-1 bg-black/70 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                          {i + 1}
                        </div>
                        <div className="absolute top-1 right-1 text-white/40">
                          <GripVertical className="w-4 h-4" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-amber-400 font-bold text-sm">الحماية بالعلامة المائية (Watermark)</p>
                <p className="text-amber-400/70 text-xs mt-1">جميع الصور تظهر عليها بيانات الطالب (الاسم + رقم الموبايل) بشكل شفاف متحرك تلقائياً لمنع التسريب.</p>
              </div>
            </div>
          </div>
        )}

        {/* EXAM TAB */}
        {tab === "exam" && (
          <div className="space-y-4 max-w-3xl">

            {/* ── Quiz List View ── */}
            {editingQuizIdx === null && (
              <>
                {savedQuizzes.length > 0 ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-white font-bold text-lg flex items-center gap-2">
                        <ClipboardList className="w-5 h-5 text-primary" />
                        الامتحانات ({savedQuizzes.length})
                      </h3>
                    </div>
                    {savedQuizzes.map((q, i) => (
                      <div key={q.id || i} className="bg-black/40 border border-white/10 rounded-2xl p-4 hover:border-white/20 transition-all">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs font-bold bg-primary/15 text-primary px-2 py-0.5 rounded-full">#{i + 1}</span>
                              <p className="text-white font-bold">{q.title || `امتحان ${i + 1}`}</p>
                            </div>
                            <p className="text-slate-400 text-sm flex items-center gap-3">
                              <span className="flex items-center gap-1"><ClipboardList className="w-3.5 h-3.5" /> {q.questions.length} سؤال</span>
                              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {q.timeLimitMinutes} دقيقة</span>
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => { setQuizForm({ ...q }); setEditingQuizIdx(i); setJsonInput(""); setParsedQuestions(null); setParsingError(""); setRepairWarning(""); }}
                              className="bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all"
                            >
                              <Edit2 className="w-3.5 h-3.5" /> تعديل
                            </button>
                            {q.id && (
                              <button
                                onClick={() => deleteQuiz(q.id!)}
                                className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> حذف
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10 border-2 border-dashed border-white/10 rounded-2xl">
                    <div className="text-5xl mb-3">📝</div>
                    <p className="text-slate-400 font-bold">لا يوجد امتحانات بعد</p>
                    <p className="text-slate-600 text-sm mt-1">اضغط زر الإضافة لإنشاء أول امتحان</p>
                  </div>
                )}

                <button
                  onClick={() => { setQuizForm(EMPTY_QUIZ_FORM); setEditingQuizIdx(-1); setJsonInput(""); setParsedQuestions(null); setParsingError(""); setRepairWarning(""); }}
                  className="w-full border-2 border-dashed border-primary/30 hover:border-primary/60 bg-primary/5 hover:bg-primary/10 text-primary py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all"
                >
                  <Plus className="w-5 h-5" /> إضافة امتحان جديد
                </button>
              </>
            )}

            {/* ── Quiz Form (Add / Edit) ── */}
            {editingQuizIdx !== null && (
              <div className="space-y-6">
                {/* Form header */}
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <h3 className="text-white font-bold text-lg flex items-center gap-2">
                    {editingQuizIdx === -1 ? <><Plus className="w-5 h-5 text-primary" /> امتحان جديد</> : <><Edit2 className="w-5 h-5 text-amber-400" /> تعديل الامتحان</>}
                  </h3>
                  <button onClick={() => { setEditingQuizIdx(null); setQuizForm(EMPTY_QUIZ_FORM); }} className="text-slate-400 hover:text-white flex items-center gap-1 text-sm">
                    <X className="w-4 h-4" /> إلغاء
                  </button>
                </div>

                {/* Title & Time */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-slate-400 text-sm font-bold mb-2 block">عنوان الامتحان *</label>
                    <input
                      value={quizForm.title}
                      onChange={e => setQuizForm(q => ({ ...q, title: e.target.value }))}
                      className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/50 text-sm"
                      placeholder="مثال: امتحان الفصل الأول..."
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 text-sm font-bold mb-2 block flex items-center gap-2">
                      <Clock className="w-4 h-4" /> الوقت (بالدقائق)
                    </label>
                    <input
                      type="number"
                      value={quizForm.timeLimitMinutes}
                      onChange={e => setQuizForm(q => ({ ...q, timeLimitMinutes: +e.target.value }))}
                      className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-primary/50 text-sm"
                      min={1}
                    />
                  </div>
                </div>

                {/* AI JSON Parser */}
                <div className="border-2 border-purple-500/30 rounded-2xl p-5 bg-purple-500/5">
                  <div className="flex items-center gap-2 mb-3">
                    <Zap className="w-4 h-4 text-purple-400" />
                    <h4 className="text-white font-bold text-sm">محرك AI — لصق JSON من ChatGPT</h4>
                  </div>
                  <p className="text-slate-500 text-xs mb-3">
                    <code className="text-purple-300 bg-black/40 px-1.5 py-0.5 rounded">[{"{"}"question","options[]","answer","hint?","correct_explanation?","difficulty?"{"}"}]</code>
                  </p>
                  <textarea
                    value={jsonInput}
                    onChange={e => setJsonInput(e.target.value)}
                    placeholder={`[{"question": "ما عاصمة مصر؟", "options": ["القاهرة", "الجيزة", "الإسكندرية"], "answer": "القاهرة"}]`}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-purple-400/50 text-sm font-mono resize-none h-20 mb-3"
                    dir="ltr"
                  />
                  {parsingError && <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-2.5 text-red-400 text-xs mb-3 flex items-start gap-2"><AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />{parsingError}</div>}
                  {repairWarning && <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-2.5 text-amber-300 text-xs mb-3">⚡ {repairWarning}</div>}
                  <div className="flex gap-3">
                    <button onClick={parseAIJSON} className="flex-1 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 font-bold py-2 rounded-xl text-sm flex items-center justify-center gap-1.5 transition-all">
                      <Zap className="w-3.5 h-3.5" /> تحليل
                    </button>
                    {parsedQuestions && (
                      <button onClick={applyParsedQuestions} className="flex-1 bg-green-600/20 hover:bg-green-600/30 text-green-300 font-bold py-2 rounded-xl text-sm flex items-center justify-center gap-1.5 transition-all">
                        <Check className="w-3.5 h-3.5" /> إضافة {parsedQuestions.length} سؤال
                      </button>
                    )}
                  </div>
                  {parsedQuestions && (
                    <div className="mt-3 p-3 bg-black/40 border border-green-500/20 rounded-xl max-h-48 overflow-y-auto">
                      {parsedQuestions.map((q, i) => (
                        <div key={i} className="mb-2 pb-2 border-b border-white/5 last:border-0">
                          <div className="flex items-start gap-2 mb-1">
                            <p className="text-white text-xs font-bold flex-1">{i + 1}. {q.text}</p>
                            {q.hasImage && <span className="shrink-0 text-[9px] bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded font-bold">📷 صورة</span>}
                          </div>
                          {q.options.map((opt, oi) => (
                            <span key={oi} className={cn("inline-block text-[10px] px-1.5 py-0.5 rounded mr-1 mt-1", q.correctIndex === oi ? "bg-green-500/20 text-green-300" : "text-slate-500")}>
                              {String.fromCharCode(0x0627 + oi)}) {opt}
                            </span>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Questions counter */}
                {quizForm.questions.length > 0 && (
                  <div className="flex items-center justify-between">
                    <h4 className="text-white font-bold flex items-center gap-2">
                      <ClipboardList className="w-4 h-4 text-primary" />
                      الأسئلة ({quizForm.questions.length})
                    </h4>
                  </div>
                )}

                {/* Questions list */}
                <div className="space-y-4">
                  {quizForm.questions.map((q, qi) => (
                    <div key={qi} className="bg-black/40 border border-white/5 rounded-2xl p-5">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <span className="text-primary font-bold text-sm bg-primary/15 px-3 py-1 rounded-full">سؤال {qi + 1}</span>
                          <select
                            value={q.difficulty || "medium"}
                            onChange={e => updateQuestion(qi, "difficulty", e.target.value)}
                            className="bg-black/40 border border-white/10 rounded-lg px-2 py-1 text-xs text-white focus:outline-none"
                          >
                            <option value="easy">سهل 🟢</option>
                            <option value="medium">متوسط 🟡</option>
                            <option value="hard">صعب 🔴</option>
                          </select>
                        </div>
                        <button onClick={() => removeQuestion(qi)} className="text-red-400 hover:text-red-300 p-1">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <textarea
                        value={q.text}
                        onChange={e => updateQuestion(qi, "text", e.target.value)}
                        className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/50 text-sm mb-4 resize-none h-20"
                        placeholder="نص السؤال..."
                      />
                      <div className="space-y-2 mb-4">
                        {q.options.map((opt, oi) => (
                          <div key={oi} className="flex items-center gap-3">
                            <button
                              onClick={() => updateQuestion(qi, "correctIndex", oi)}
                              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${q.correctIndex === oi ? "border-green-400 bg-green-400/20" : "border-white/20 hover:border-white/50"}`}
                            >
                              {q.correctIndex === oi && <Check className="w-3 h-3 text-green-400" />}
                            </button>
                            <input
                              value={opt}
                              onChange={e => updateOption(qi, oi, e.target.value)}
                              className="flex-1 bg-black/30 border border-white/5 rounded-lg p-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-primary/30 text-sm"
                              placeholder={`الخيار ${oi + 1}`}
                            />
                          </div>
                        ))}
                      </div>
                      <p className="text-slate-500 text-xs mb-3 flex items-center gap-1"><CheckSquare className="w-3 h-3" /> اضغط على الدائرة لتحديد الإجابة الصحيحة</p>
                      <div className="space-y-2 border-t border-white/5 pt-3">
                        <input value={q.hint || ""} onChange={e => updateQuestion(qi, "hint", e.target.value)} className="w-full bg-amber-500/5 border border-amber-500/20 rounded-lg p-2.5 text-amber-300 placeholder:text-amber-500/40 focus:outline-none text-xs" placeholder="💡 التلميح (hint) — اختياري" />
                        <input value={q.correctExplanation || ""} onChange={e => updateQuestion(qi, "correctExplanation", e.target.value)} className="w-full bg-green-500/5 border border-green-500/20 rounded-lg p-2.5 text-green-300 placeholder:text-green-500/40 focus:outline-none text-xs" placeholder="✅ شرح الإجابة الصحيحة — اختياري" />
                        <input value={q.incorrectExplanation || ""} onChange={e => updateQuestion(qi, "incorrectExplanation", e.target.value)} className="w-full bg-red-500/5 border border-red-500/20 rounded-lg p-2.5 text-red-300 placeholder:text-red-500/40 focus:outline-none text-xs" placeholder="❌ شرح الإجابة الخاطئة — اختياري" />
                      </div>
                      {/* Image section */}
                      <div className="mt-3 border-t border-white/5 pt-3 space-y-2">
                        <div className="flex items-center gap-2">
                          <label className="flex-1 flex items-center justify-center gap-2 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 rounded-xl p-2.5 text-blue-300 text-xs font-bold cursor-pointer transition-all">
                            {uploadingImageIdx === qi ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5" />}
                            {q.imageUrl ? "تغيير الصورة" : "رفع صورة للسؤال"}
                            <input type="file" accept="image/*" className="hidden" disabled={uploadingImageIdx !== null} onChange={e => { const f = e.target.files?.[0]; if (f) uploadQuestionImage(qi, f); e.target.value = ""; }} />
                          </label>
                          {q.imageUrl && (
                            <button onClick={() => { updateQuestion(qi, "imageUrl", null); updateQuestion(qi, "hasImage", false); }} className="p-2.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 rounded-xl text-red-400 transition-all">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        {q.imageUrl && (
                          <div className="relative rounded-xl overflow-hidden border border-blue-500/20">
                            <img src={q.imageUrl} alt="question" className="w-full max-h-40 object-contain bg-black/40" />
                          </div>
                        )}
                        {q.hasImage && (
                          <input value={q.imageDescription || ""} onChange={e => updateQuestion(qi, "imageDescription", e.target.value)} className="w-full bg-blue-500/5 border border-blue-500/20 rounded-lg p-2.5 text-blue-200 placeholder:text-blue-400/40 focus:outline-none text-xs" placeholder="📝 وصف الصورة للطلاب (اختياري)" />
                        )}
                        <div className="flex items-center gap-3">
                          <span className="text-slate-500 text-xs">نوع الخيارات:</span>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input type="radio" name={`opttype-${qi}`} checked={q.optionsType !== "image"} onChange={() => updateQuestion(qi, "optionsType", "text")} className="accent-primary" />
                            <span className="text-xs text-slate-400">نص</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input type="radio" name={`opttype-${qi}`} checked={q.optionsType === "image"} onChange={() => updateQuestion(qi, "optionsType", "image")} className="accent-primary" />
                            <span className="text-xs text-slate-400">صور</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <button onClick={addQuestion} className="w-full border-2 border-dashed border-white/10 hover:border-primary/50 text-slate-400 hover:text-primary py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all">
                  <Plus className="w-5 h-5" /> إضافة سؤال جديد
                </button>

                {/* Save Quiz Button */}
                <button
                  onClick={saveQuiz}
                  disabled={savingQuiz}
                  className="w-full bg-gradient-to-l from-primary to-blue-600 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg hover:opacity-90 transition-all disabled:opacity-50"
                >
                  {savingQuiz ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                  {savingQuiz ? "جاري الحفظ..." : editingQuizIdx === -1 ? "إنشاء الامتحان" : "حفظ التعديلات"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Content Page ──────────────────────────────────────────────────────

export default function Content() {
  const [expandedGrades, setExpandedGrades] = useState<Set<string>>(new Set());
  const [courses, setCourses] = useState<Record<string, Course[]>>({});
  const [loadingGrade, setLoadingGrade] = useState<string | null>(null);

  const [expandedCourse, setExpandedCourse] = useState<number | null>(null);
  const [courseTree, setCourseTree] = useState<Record<number, { units: Unit[] }>>({});
  const [loadingCourse, setLoadingCourse] = useState<number | null>(null);

  const [selectedLesson, setSelectedLesson] = useState<number | null>(null);
  const [editingUnitId, setEditingUnitId] = useState<number | null>(null);
  const [editingUnitName, setEditingUnitName] = useState("");

  // Create state
  const [addingCourse, setAddingCourse] = useState<string | null>(null);
  const [newCourse, setNewCourse] = useState({ name: "", price: "0", description: "", thumbnailUrl: "" });
  const [togglingLock, setTogglingLock] = useState<number | null>(null);
  const [addingUnit, setAddingUnit] = useState<number | null>(null);
  const [newUnitName, setNewUnitName] = useState("");
  const [addingLesson, setAddingLesson] = useState<number | null>(null);
  const [newLessonTitle, setNewLessonTitle] = useState("");
  // Edit course state
  const [editingCourse, setEditingCourse] = useState<{ id: number; name: string; price: string; description: string; gradeId: string; thumbnailUrl: string } | null>(null);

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
      } catch { /* noop */ }
      setLoadingGrade(null);
    }
  };

  const toggleCourse = async (courseId: number) => {
    if (expandedCourse === courseId) { setExpandedCourse(null); setSelectedLesson(null); return; }
    setExpandedCourse(courseId);
    setSelectedLesson(null);
    if (!courseTree[courseId]) {
      setLoadingCourse(courseId);
      try {
        const data = await apiFetch(`/admin/courses/${courseId}/full`);
        setCourseTree(prev => ({ ...prev, [courseId]: { units: data.units } }));
      } catch { /* noop */ }
      setLoadingCourse(null);
    }
  };

  const refreshCourse = async (courseId: number) => {
    setLoadingCourse(courseId);
    try {
      const data = await apiFetch(`/admin/courses/${courseId}/full`);
      setCourseTree(prev => ({ ...prev, [courseId]: { units: data.units } }));
    } catch { /* noop */ }
    setLoadingCourse(null);
  };

  const refreshGrade = async (gradeId: string) => {
    setLoadingGrade(gradeId);
    try {
      const data = await apiFetch(`/admin/courses?grade=${gradeId}`);
      setCourses(prev => ({ ...prev, [gradeId]: data }));
    } catch { /* noop */ }
    setLoadingGrade(null);
  };

  const createCourse = async (gradeId: string) => {
    if (!newCourse.name) return;
    try {
      await apiFetch("/admin/courses", {
        method: "POST",
        body: JSON.stringify({ ...newCourse, price: +newCourse.price, grade: gradeId }),
      });
      setAddingCourse(null);
      setNewCourse({ name: "", price: "0", description: "", thumbnailUrl: "" });
      await refreshGrade(gradeId);
    } catch { alert("حدث خطأ"); }
  };

  const toggleCourseLock = async (courseId: number, gradeId: string) => {
    setTogglingLock(courseId);
    try {
      const data = await apiFetch(`/admin/courses/${courseId}/toggle-lock`, { method: "PATCH" });
      setCourses(prev => ({
        ...prev,
        [gradeId]: (prev[gradeId] || []).map(c => c.id === courseId ? { ...c, isLocked: data.isLocked } : c),
      }));
    } catch { alert("حدث خطأ"); }
    setTogglingLock(null);
  };

  const deleteCourse = async (courseId: number, gradeId: string) => {
    if (!confirm("هل تريد حذف هذه المادة وكل محتواها؟")) return;
    await apiFetch(`/admin/courses/${courseId}`, { method: "DELETE" });
    setCourses(prev => ({ ...prev, [gradeId]: (prev[gradeId] || []).filter(c => c.id !== courseId) }));
    if (expandedCourse === courseId) setExpandedCourse(null);
  };

  const saveCourse = async () => {
    if (!editingCourse) return;
    try {
      await apiFetch(`/admin/courses/${editingCourse.id}`, {
        method: "PUT",
        body: JSON.stringify({ name: editingCourse.name, price: +editingCourse.price, description: editingCourse.description, grade: editingCourse.gradeId, thumbnailUrl: editingCourse.thumbnailUrl }),
      });
      setCourses(prev => ({
        ...prev,
        [editingCourse.gradeId]: (prev[editingCourse.gradeId] || []).map(c =>
          c.id === editingCourse.id ? { ...c, name: editingCourse.name, price: +editingCourse.price } : c
        ),
      }));
      setEditingCourse(null);
    } catch { alert("حدث خطأ"); }
  };

  const createUnit = async (courseId: number) => {
    if (!newUnitName) return;
    const tree = courseTree[courseId];
    await apiFetch(`/admin/courses/${courseId}/units`, {
      method: "POST",
      body: JSON.stringify({ name: newUnitName, orderIndex: (tree?.units?.length || 0) }),
    });
    setAddingUnit(null);
    setNewUnitName("");
    await refreshCourse(courseId);
  };

  const deleteUnit = async (unitId: number, courseId: number) => {
    if (!confirm("حذف الوحدة وكل دروسها؟")) return;
    await apiFetch(`/admin/units/${unitId}`, { method: "DELETE" });
    await refreshCourse(courseId);
  };

  const createLesson = async (unitId: number, courseId: number) => {
    if (!newLessonTitle) return;
    const unit = courseTree[courseId]?.units.find(u => u.id === unitId);
    await apiFetch(`/admin/units/${unitId}/lessons`, {
      method: "POST",
      body: JSON.stringify({ title: newLessonTitle, orderIndex: (unit?.lessons?.length || 0) }),
    });
    setAddingLesson(null);
    setNewLessonTitle("");
    await refreshCourse(courseId);
  };

  const deleteLesson = async (lessonId: number, courseId: number) => {
    if (!confirm("حذف هذا الدرس؟")) return;
    await apiFetch(`/admin/lessons/${lessonId}`, { method: "DELETE" });
    if (selectedLesson === lessonId) setSelectedLesson(null);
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
                <button
                  onClick={() => toggleGrade(grade.id)}
                  className="w-full flex items-center gap-2 px-4 py-3 hover:bg-white/5 transition-colors text-right group"
                >
                  <GraduationCap className="w-4 h-4 text-primary shrink-0" />
                  <span className="flex-1 text-sm font-bold text-slate-200 truncate">{grade.name}</span>
                  {loadingGrade === grade.id
                    ? <Loader2 className="w-4 h-4 text-slate-500 animate-spin" />
                    : isOpen
                      ? <ChevronDown className="w-4 h-4 text-slate-500" />
                      : <ChevronLeft className="w-4 h-4 text-slate-500" />}
                </button>

                {isOpen && (
                  <div className="border-r-2 border-primary/20 mr-4">
                    {/* Add Course */}
                    {addingCourse === grade.id ? (
                      <div className="mx-3 my-2 bg-black/50 border border-white/10 rounded-xl p-3 space-y-2">
                        <input value={newCourse.name} onChange={e => setNewCourse(c => ({ ...c, name: e.target.value }))} placeholder="اسم المادة" className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-primary/50" />
                        <input type="number" value={newCourse.price} onChange={e => setNewCourse(c => ({ ...c, price: e.target.value }))} placeholder="السعر" className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-primary/50" />
                        <input value={newCourse.description} onChange={e => setNewCourse(c => ({ ...c, description: e.target.value }))} placeholder="وصف المادة (اختياري)" className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-primary/50" />
                        <input value={newCourse.thumbnailUrl} onChange={e => setNewCourse(c => ({ ...c, thumbnailUrl: e.target.value }))} placeholder="رابط صورة الغلاف (اختياري) — مثال: https://..." className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-primary/50" />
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

                    {loadingGrade === grade.id && <div className="px-5 py-2"><Loader2 className="w-4 h-4 animate-spin text-slate-500" /></div>}

                    {gradeCourses.map(course => {
                      const isCourseOpen = expandedCourse === course.id;
                      const tree = courseTree[course.id];

                      return (
                        <div key={course.id}>
                          {/* Course Row */}
                          {editingCourse?.id === course.id ? (
                            <div className="mx-2 my-1.5 bg-black/50 border border-amber-400/20 rounded-xl p-3 space-y-2">
                              <input
                                value={editingCourse.name}
                                onChange={e => setEditingCourse(c => c ? { ...c, name: e.target.value } : c)}
                                placeholder="اسم المادة"
                                className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-amber-400/50"
                              />
                              <div className="flex gap-2">
                                <input
                                  type="number"
                                  value={editingCourse.price}
                                  onChange={e => setEditingCourse(c => c ? { ...c, price: e.target.value } : c)}
                                  placeholder="السعر"
                                  className="flex-1 bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-amber-400/50"
                                />
                                <button onClick={saveCourse} className="bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1">
                                  <Check className="w-3 h-3" /> حفظ
                                </button>
                                <button onClick={() => setEditingCourse(null)} className="text-slate-500 px-2"><X className="w-3 h-3" /></button>
                              </div>
                              <input
                                value={editingCourse.description}
                                onChange={e => setEditingCourse(c => c ? { ...c, description: e.target.value } : c)}
                                placeholder="الوصف (اختياري)"
                                className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-amber-400/50"
                              />
                              <input
                                value={editingCourse.thumbnailUrl}
                                onChange={e => setEditingCourse(c => c ? { ...c, thumbnailUrl: e.target.value } : c)}
                                placeholder="رابط صورة الغلاف (اختياري) — مثال: https://..."
                                className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-amber-400/50"
                              />
                            </div>
                          ) : (
                            <div className={`flex items-center gap-1 pr-2 group hover:bg-white/[0.03] ${course.isLocked ? "opacity-70" : ""}`}>
                              <button onClick={() => toggleCourse(course.id)} className="flex-1 flex items-center gap-2 px-3 py-2.5 text-right">
                                {course.isLocked
                                  ? <Lock className="w-4 h-4 text-red-400/80 shrink-0" />
                                  : isCourseOpen
                                    ? <FolderOpen className="w-4 h-4 text-amber-400 shrink-0" />
                                    : <Folder className="w-4 h-4 text-amber-400/60 shrink-0" />
                                }
                                <span className="flex-1 text-sm font-bold text-slate-300 truncate">{course.name}</span>
                                {loadingCourse === course.id ? <Loader2 className="w-3.5 h-3.5 text-slate-500 animate-spin" /> : isCourseOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-500" /> : <ChevronLeft className="w-3.5 h-3.5 text-slate-500" />}
                              </button>
                              <div className="flex items-center gap-0.5 pr-1">
                                <button
                                  onClick={e => { e.stopPropagation(); setEditingCourse({ id: course.id, name: course.name, price: String(course.price), description: "", gradeId: grade.id, thumbnailUrl: course.thumbnailUrl || "" }); }}
                                  title="تعديل المادة"
                                  className="text-slate-600 hover:text-white p-1 transition-all opacity-0 group-hover:opacity-100"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={e => { e.stopPropagation(); toggleCourseLock(course.id, grade.id); }}
                                  disabled={togglingLock === course.id}
                                  title={course.isLocked ? "إظهار للطلاب" : "إخفاء عن الطلاب"}
                                  className={`p-1 transition-all rounded ${course.isLocked ? "text-red-400 hover:bg-red-400/10" : "text-slate-500 hover:text-slate-300 hover:bg-white/5"}`}
                                >
                                  {togglingLock === course.id
                                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    : course.isLocked
                                      ? <Lock className="w-3.5 h-3.5" />
                                      : <LockOpen className="w-3.5 h-3.5" />
                                  }
                                </button>
                                <button onClick={() => deleteCourse(course.id, grade.id)} title="حذف المادة" className="text-slate-600 hover:text-red-500 p-1 transition-all opacity-0 group-hover:opacity-100">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          )}

                          {isCourseOpen && tree && (
                            <div className="border-r-2 border-amber-400/20 mr-6">
                              {/* Add Unit */}
                              {addingUnit === course.id ? (
                                <div className="mx-2 my-1.5 flex gap-1">
                                  <input value={newUnitName} onChange={e => setNewUnitName(e.target.value)} placeholder="اسم الوحدة" className="flex-1 bg-black/40 border border-white/10 rounded-lg p-1.5 text-white text-xs focus:outline-none focus:border-primary/50" onKeyDown={e => e.key === "Enter" && createUnit(course.id)} />
                                  <button onClick={() => createUnit(course.id)} className="bg-primary text-white px-2 py-1 rounded-lg text-xs"><Check className="w-3 h-3" /></button>
                                  <button onClick={() => setAddingUnit(null)} className="text-slate-500 px-1"><X className="w-3 h-3" /></button>
                                </div>
                              ) : (
                                <button onClick={() => { setAddingUnit(course.id); setNewUnitName(""); }} className="w-full flex items-center gap-2 px-4 py-1.5 text-xs text-amber-400/60 hover:text-amber-400 hover:bg-amber-400/5 transition-colors">
                                  <Plus className="w-3 h-3" /> إضافة وحدة
                                </button>
                              )}

                              {tree.units.map(unit => (
                                <div key={unit.id}>
                                  {/* Unit Row */}
                                  <div className="flex items-center gap-1 pr-1 group hover:bg-white/[0.02]">
                                    <div className="flex-1 flex items-center gap-2 px-3 py-2">
                                      <Layers className="w-3.5 h-3.5 text-purple-400/70 shrink-0" />
                                      {editingUnitId === unit.id ? (
                                        <div className="flex-1 flex gap-1">
                                          <input value={editingUnitName} onChange={e => setEditingUnitName(e.target.value)} className="flex-1 bg-black/40 border border-white/10 rounded-md p-1 text-white text-xs focus:outline-none" />
                                          <button onClick={async () => {
                                            await apiFetch(`/admin/units/${unit.id}`, { method: "PUT", body: JSON.stringify({ name: editingUnitName }) }).catch(() => { });
                                            setEditingUnitId(null);
                                            await refreshCourse(course.id);
                                          }} className="text-green-400"><Check className="w-3 h-3" /></button>
                                          <button onClick={() => setEditingUnitId(null)} className="text-slate-500"><X className="w-3 h-3" /></button>
                                        </div>
                                      ) : (
                                        <span className="flex-1 text-xs font-bold text-slate-400 truncate">{unit.name}</span>
                                      )}
                                    </div>
                                    {editingUnitId !== unit.id && (
                                      <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5">
                                        <button onClick={() => { setEditingUnitId(unit.id); setEditingUnitName(unit.name); }} className="text-slate-500 hover:text-white p-1"><Edit2 className="w-3 h-3" /></button>
                                        <button onClick={() => deleteUnit(unit.id, course.id)} className="text-red-500/50 hover:text-red-500 p-1"><Trash2 className="w-3 h-3" /></button>
                                      </div>
                                    )}
                                  </div>

                                  {/* Lessons */}
                                  <div className="border-r-2 border-purple-400/15 mr-5">
                                    {addingLesson === unit.id ? (
                                      <div className="mx-2 my-1 flex gap-1">
                                        <input value={newLessonTitle} onChange={e => setNewLessonTitle(e.target.value)} placeholder="عنوان الدرس" className="flex-1 bg-black/40 border border-white/10 rounded-lg p-1.5 text-white text-xs focus:outline-none focus:border-primary/50" onKeyDown={e => e.key === "Enter" && createLesson(unit.id, course.id)} />
                                        <button onClick={() => createLesson(unit.id, course.id)} className="bg-primary text-white px-2 py-1 rounded-lg text-xs"><Check className="w-3 h-3" /></button>
                                        <button onClick={() => setAddingLesson(null)} className="text-slate-500 px-1"><X className="w-3 h-3" /></button>
                                      </div>
                                    ) : (
                                      <button onClick={() => { setAddingLesson(unit.id); setNewLessonTitle(""); }} className="w-full flex items-center gap-2 px-4 py-1 text-xs text-purple-400/50 hover:text-purple-400 hover:bg-purple-400/5 transition-colors">
                                        <Plus className="w-3 h-3" /> إضافة درس
                                      </button>
                                    )}

                                    {unit.lessons.map(lesson => (
                                      <div
                                        key={lesson.id}
                                        className={`flex items-center gap-1 pr-1 group cursor-pointer transition-colors ${selectedLesson === lesson.id ? "bg-primary/15 border-r-2 border-primary" : "hover:bg-white/[0.03]"}`}
                                        onClick={() => setSelectedLesson(lesson.id)}
                                      >
                                        <div className="flex-1 flex items-center gap-2 px-3 py-2">
                                          <FileText className={`w-3.5 h-3.5 shrink-0 ${selectedLesson === lesson.id ? "text-primary" : "text-slate-500"}`} />
                                          <div className="flex-1 min-w-0">
                                            <span className={`text-xs truncate block ${selectedLesson === lesson.id ? "text-white font-bold" : "text-slate-400"}`}>{lesson.title}</span>
                                            <div className="flex gap-1 mt-0.5">
                                              {lesson.videoUrl && <span className="text-[9px] text-blue-400 bg-blue-400/10 px-1 rounded">فيديو</span>}
                                              {lesson.hasQuiz && <span className="text-[9px] text-amber-400 bg-amber-400/10 px-1 rounded">امتحان</span>}
                                            </div>
                                          </div>
                                        </div>
                                        <button onClick={e => { e.stopPropagation(); deleteLesson(lesson.id, course.id); }} className="opacity-0 group-hover:opacity-100 text-red-500/50 hover:text-red-500 p-1">
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))}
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
          <LessonEditor
            key={selectedLesson}
            lessonId={selectedLesson}
            onSaved={() => {
              if (expandedCourse) refreshCourse(expandedCourse);
            }}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-[#080810] text-slate-600">
            <BookOpen className="w-16 h-16 mb-4 opacity-20" />
            <p className="font-bold text-lg opacity-40">اختر درساً من الشجرة لتعديله</p>
            <p className="text-sm opacity-30 mt-1">افتح الصف ← المادة ← الوحدة ← الدرس</p>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
