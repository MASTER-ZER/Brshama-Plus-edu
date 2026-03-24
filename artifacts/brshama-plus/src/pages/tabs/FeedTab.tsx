import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart, MessageCircle, Send, Plus, X, Camera, Flame,
  MoreVertical, Trash2, Image as ImageIcon, Loader2,
  Zap, ChevronLeft
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { formatDistanceToNow } from "date-fns";
import { ar } from "date-fns/locale";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/* ── Auth fetch helper ─────────────────────────────────────── */
function authFetch(url: string, options: RequestInit = {}) {
  const token = localStorage.getItem("auth_token");
  return fetch(url, {
    ...options,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers as Record<string, string> || {}),
    },
  });
}

/* ── Upload image to /api/social/upload ────────────────────── */
async function uploadImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("image", file);
  const res = await authFetch(`${BASE}/api/social/upload`, { method: "POST", body: formData });
  const data = await res.json();
  if (!data.url) throw new Error("Upload failed");
  return data.url;
}

function timeAgo(dateStr: string) {
  try { return formatDistanceToNow(new Date(dateStr), { addSuffix: true, locale: ar }); }
  catch { return ""; }
}

/* ═══════════════════════════════════════════════
   IMAGE PICKER — shared component
═══════════════════════════════════════════════ */
function ImagePicker({
  preview, onPick, onClear, label = "أضف صورة"
}: {
  preview: string | null;
  onPick: (file: File) => void;
  onClear: () => void;
  label?: string;
}) {
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef  = useRef<HTMLInputElement>(null);

  return (
    <div>
      {preview ? (
        <div className="relative rounded-2xl overflow-hidden mb-3">
          <img src={preview} alt="" className="w-full max-h-60 object-cover" />
          <button
            type="button"
            onClick={onClear}
            className="absolute top-2 left-2 w-8 h-8 rounded-full bg-black/70 flex items-center justify-center"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>
      ) : (
        <div className="flex gap-2 mb-3">
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm"
            style={{ background: "rgba(139,92,246,0.12)", border: "1px solid rgba(139,92,246,0.25)", color: "#c4b5fd" }}
          >
            <Camera className="w-4 h-4" /> كاميرا
          </button>
          <button
            type="button"
            onClick={() => galleryRef.current?.click()}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm"
            style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.6)" }}
          >
            <ImageIcon className="w-4 h-4" /> {label}
          </button>
        </div>
      )}
      <input ref={cameraRef}  type="file" accept="image/*" capture="environment" className="hidden" onChange={e => e.target.files?.[0] && onPick(e.target.files[0])} />
      <input ref={galleryRef} type="file" accept="image/*"                        className="hidden" onChange={e => e.target.files?.[0] && onPick(e.target.files[0])} />
    </div>
  );
}

/* ═══════════════════════════════════════════════
   CREATE POST MODAL
═══════════════════════════════════════════════ */
function CreatePostModal({ onClose, onCreated }: { onClose: () => void; onCreated: (p: any) => void }) {
  const { user } = useAuth();
  const [content, setContent]   = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview]   = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const pickImage = (file: File) => {
    setImageFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setImageFile(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
  };

  const submit = async () => {
    if (!content.trim() && !imageFile) return;
    setSubmitting(true);
    try {
      let imageUrl: string | null = null;
      if (imageFile) {
        setUploading(true);
        imageUrl = await uploadImage(imageFile);
        setUploading(false);
      }
      const res = await authFetch(`${BASE}/api/social/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim(), imageUrl }),
      });
      const data = await res.json();
      if (data.post) { onCreated(data.post); onClose(); }
    } catch { alert("حدث خطأ، حاول تاني"); }
    finally { setSubmitting(false); }
  };

  const canPost = (content.trim() || imageFile) && !submitting;

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(10px)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className="w-full max-w-md rounded-t-[32px] p-5"
        style={{
          background: "linear-gradient(180deg,rgba(12,15,40,0.99) 0%,rgba(4,7,26,0.99) 100%)",
          border: "1px solid rgba(255,255,255,0.09)",
          boxShadow: "0 -20px 60px rgba(59,11,245,0.25)",
        }}
      >
        <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-4" />

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-full overflow-hidden border border-white/15 shrink-0">
            {(user as any)?.profilePhoto
              ? <img src={(user as any).profilePhoto} alt="" className="w-full h-full object-cover" />
              : <div className="w-full h-full flex items-center justify-center font-black text-white text-sm"
                  style={{ background: "linear-gradient(135deg,#7c3aed,#ec4899)" }}>{user?.fullName?.[0] || "؟"}</div>}
          </div>
          <div className="flex-1">
            <p className="text-white font-black text-sm">{user?.fullName}</p>
            <p className="text-white/35 text-xs">{user?.grade}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
            <X className="w-4 h-4 text-white/60" />
          </button>
        </div>

        {/* Image picker */}
        <ImagePicker preview={preview} onPick={pickImage} onClear={clearImage} label="اختر صورة" />

        {/* Text */}
        <textarea
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="إيه الجديد؟ شارك أفكارك..."
          rows={imageFile ? 2 : 4}
          maxLength={500}
          className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm placeholder-white/25 resize-none focus:outline-none focus:border-blue-500/40 leading-relaxed font-medium"
          dir="rtl"
          autoFocus
        />

        {/* Footer */}
        <div className="flex items-center justify-between mt-3">
          <span className="text-white/25 text-xs">{content.length}/500</span>
          <button
            onClick={submit}
            disabled={!canPost}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-sm text-white disabled:opacity-35 transition-all"
            style={{ background: "linear-gradient(135deg,#3b0ff5,#00b4f5)", boxShadow: canPost ? "0 4px 16px rgba(59,11,245,0.45)" : "none" }}
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {uploading ? "جاري رفع الصورة..." : submitting ? "جاري النشر..." : "نشر"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════
   DAILY SNAP MODAL
═══════════════════════════════════════════════ */
function DailySnapModal({ currentStreak, onClose, onSnapped }: {
  currentStreak: number;
  onClose: () => void;
  onSnapped: (snap: any) => void;
}) {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview]     = useState<string | null>(null);
  const [caption, setCaption]     = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const pickImage = (file: File) => {
    setImageFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = async () => {
    if (!imageFile) return;
    setSubmitting(true);
    try {
      setUploading(true);
      const imageUrl = await uploadImage(imageFile);
      setUploading(false);
      const res = await authFetch(`${BASE}/api/social/snaps`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl, caption: caption.trim(), isPublic: true }),
      });
      const data = await res.json();
      if (data.snap) { onSnapped(data.snap); onClose(); }
      else if (data.error === "Already snapped today") { alert("لقد نشرت سناب اليوم بالفعل ✓"); onClose(); }
      else alert(data.error || "حدث خطأ");
    } catch { alert("حدث خطأ، حاول تاني"); }
    finally { setSubmitting(false); }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.8)", backdropFilter: "blur(14px)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className="w-full max-w-md rounded-t-[32px] p-5"
        style={{
          background: "linear-gradient(180deg,rgba(12,15,40,0.99) 0%,rgba(4,7,26,0.99) 100%)",
          border: "1px solid rgba(255,107,0,0.2)",
          boxShadow: "0 -20px 60px rgba(255,107,0,0.2)",
        }}
      >
        <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-4" />

        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-white font-black text-lg flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-400" /> سناب اليوم
            </h3>
            <p className="text-white/40 text-xs mt-0.5">
              {currentStreak > 0 ? `سلسلتك الحالية: ${currentStreak} يوم 🔥` : "ابدأ سلسلتك اليومية!"}
            </p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
            <X className="w-4 h-4 text-white/60" />
          </button>
        </div>

        {/* Streak info */}
        <div className="rounded-2xl p-3.5 mb-4 flex items-center gap-3"
          style={{ background: "rgba(255,107,0,0.1)", border: "1px solid rgba(255,107,0,0.25)" }}>
          <div className="text-2xl">🔥</div>
          <div>
            <p className="text-orange-300 font-black text-sm">كل يوم تنشر سناب = نقطة ستريك</p>
            <p className="text-white/35 text-xs mt-0.5">اليوم الجديد يبدأ الساعة 12 صباحاً</p>
          </div>
        </div>

        {/* Image picker */}
        <ImagePicker preview={preview} onPick={pickImage} onClear={() => { setImageFile(null); if (preview) URL.revokeObjectURL(preview); setPreview(null); }} label="اختر صورة للسناب" />

        {/* Caption */}
        <input
          value={caption}
          onChange={e => setCaption(e.target.value)}
          placeholder="تعليق اختياري... (مثلاً: ذاكرت الجبر ✓)"
          maxLength={100}
          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/25 focus:outline-none focus:border-orange-500/40 mb-4"
          dir="rtl"
        />

        <button
          onClick={submit}
          disabled={!imageFile || submitting}
          className="w-full py-4 rounded-2xl font-black text-white disabled:opacity-35 flex items-center justify-center gap-2 text-base"
          style={{ background: "linear-gradient(135deg,#ff6b00,#ff0050)", boxShadow: imageFile ? "0 4px 20px rgba(255,107,0,0.45)" : "none" }}
        >
          {uploading ? <><Loader2 className="w-5 h-5 animate-spin" /> جاري رفع الصورة...</>
           : submitting ? <><Loader2 className="w-5 h-5 animate-spin" /> جاري النشر...</>
           : <><Flame className="w-5 h-5" /> نشر سناب اليوم 🔥</>}
        </button>
      </motion.div>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════
   SNAP STORIES ROW — horizontal scroll
═══════════════════════════════════════════════ */
function SnapStoriesRow({ snaps, mySnapped, myStreak, onAddSnap }: {
  snaps: any[];
  mySnapped: boolean;
  myStreak: number;
  onAddSnap: () => void;
}) {
  const { user } = useAuth();
  const [viewingSnap, setViewingSnap] = useState<any | null>(null);

  return (
    <>
      <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-none">
        {/* My snap button */}
        <button onClick={onAddSnap} className="flex-shrink-0 flex flex-col items-center gap-1.5">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center relative overflow-hidden"
            style={{
              border: mySnapped
                ? "2px solid rgba(34,197,94,0.7)"
                : "2.5px dashed rgba(255,107,0,0.7)",
              background: mySnapped ? "rgba(34,197,94,0.1)" : "rgba(255,107,0,0.08)",
              boxShadow: mySnapped ? "0 0 12px rgba(34,197,94,0.25)" : "0 0 16px rgba(255,107,0,0.3)",
            }}
          >
            {mySnapped
              ? <span className="text-2xl">✅</span>
              : <><Camera className="w-5 h-5 text-orange-400" />
                  <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center"
                    style={{ background: "linear-gradient(135deg,#ff6b00,#ff0050)" }}>
                    <Plus className="w-3 h-3 text-white" />
                  </div>
                </>}
          </div>
          <p className="text-[10px] font-black text-center leading-tight"
            style={{ color: mySnapped ? "rgba(34,197,94,0.9)" : "rgba(255,107,0,0.9)" }}>
            {mySnapped ? "✓ نشرت" : "سنابي"}
          </p>
          {myStreak > 0 && (
            <span className="text-[9px] text-orange-400 font-black -mt-1">🔥{myStreak}</span>
          )}
        </button>

        {/* Others' snaps */}
        {snaps.filter(s => s.authorId !== (user as any)?.id).slice(0, 15).map(snap => (
          <button
            key={snap.id}
            onClick={() => setViewingSnap(snap)}
            className="flex-shrink-0 flex flex-col items-center gap-1.5"
          >
            <div className="w-16 h-16 rounded-2xl overflow-hidden relative"
              style={{ border: "2px solid rgba(255,107,0,0.55)", boxShadow: "0 0 10px rgba(255,107,0,0.25)" }}>
              <img src={snap.imageUrl} alt="" className="w-full h-full object-cover" />
              {snap.streakDay >= 3 && (
                <div className="absolute -top-1 -right-1 text-[11px] font-black w-5 h-5 rounded-full flex items-center justify-center"
                  style={{ background: "linear-gradient(135deg,#ff6b00,#ff0050)" }}>
                  🔥
                </div>
              )}
            </div>
            <p className="text-white/45 text-[10px] font-bold truncate w-16 text-center">
              {snap.authorName?.split(" ")[0] || "طالب"}
            </p>
            {snap.streakDay > 1 && (
              <span className="text-[9px] text-orange-400/80 font-black -mt-1">{snap.streakDay} يوم</span>
            )}
          </button>
        ))}
      </div>

      {/* Snap viewer */}
      <AnimatePresence>
        {viewingSnap && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ background: "rgba(0,0,0,0.92)" }}
            onClick={() => setViewingSnap(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="relative max-w-sm w-full mx-4"
              onClick={e => e.stopPropagation()}
            >
              <img src={viewingSnap.imageUrl} alt="" className="w-full rounded-3xl object-contain max-h-[70vh]" />
              <div className="absolute bottom-0 left-0 right-0 p-4 rounded-b-3xl"
                style={{ background: "linear-gradient(transparent,rgba(0,0,0,0.85))" }}>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-7 h-7 rounded-full overflow-hidden border border-white/20">
                    {viewingSnap.authorPhoto
                      ? <img src={viewingSnap.authorPhoto} alt="" className="w-full h-full object-cover" />
                      : <div className="w-full h-full bg-white/20 flex items-center justify-center text-xs font-black text-white">{viewingSnap.authorName?.[0]}</div>}
                  </div>
                  <span className="text-white font-bold text-sm">{viewingSnap.authorName}</span>
                  {viewingSnap.streakDay > 1 && (
                    <span className="text-orange-400 text-xs font-black">🔥 {viewingSnap.streakDay} يوم</span>
                  )}
                </div>
                {viewingSnap.caption && (
                  <p className="text-white/70 text-sm" dir="rtl">{viewingSnap.caption}</p>
                )}
              </div>
              <button
                onClick={() => setViewingSnap(null)}
                className="absolute top-3 left-3 w-9 h-9 rounded-full bg-black/70 flex items-center justify-center"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* ═══════════════════════════════════════════════
   COMMENTS SHEET
═══════════════════════════════════════════════ */
function CommentsSheet({ postId, commentsCount, onClose }: { postId: number; commentsCount: number; onClose: () => void }) {
  const { user } = useAuth();
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [newComment, setNewComment] = useState("");
  const [sending, setSending]   = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    authFetch(`${BASE}/api/social/posts/${postId}/comments`)
      .then(r => r.json())
      .then(d => { setComments(d.comments || []); setLoading(false); });
  }, [postId]);

  const sendComment = async () => {
    if (!newComment.trim()) return;
    setSending(true);
    const res = await authFetch(`${BASE}/api/social/posts/${postId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: newComment }),
    });
    const data = await res.json();
    if (data.comment) {
      const enriched = { ...data.comment, authorName: user?.fullName, authorPhoto: (user as any)?.profilePhoto };
      setComments(prev => [...prev, enriched]);
      setNewComment("");
      setTimeout(() => listRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 100);
    }
    setSending(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className="w-full max-w-md rounded-t-[32px] overflow-hidden flex flex-col"
        style={{
          maxHeight: "80vh",
          background: "linear-gradient(180deg,rgba(12,15,40,0.99) 0%,rgba(4,7,26,0.99) 100%)",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        {/* Header */}
        <div className="p-4 border-b border-white/5 flex items-center justify-between shrink-0">
          <h3 className="text-white font-black">التعليقات ({comments.length})</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
            <X className="w-4 h-4 text-white/70" />
          </button>
        </div>

        {/* List */}
        <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading && (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 text-white/30 animate-spin" />
            </div>
          )}
          {!loading && comments.length === 0 && (
            <div className="text-center py-10">
              <MessageCircle className="w-10 h-10 text-white/10 mx-auto mb-2" />
              <p className="text-white/30 text-sm">كن أول من يعلق!</p>
            </div>
          )}
          {comments.map(c => (
            <div key={c.id} className="flex gap-3">
              <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-white/10">
                {c.authorPhoto
                  ? <img src={c.authorPhoto} alt="" className="w-full h-full object-cover" />
                  : <div className="w-full h-full bg-white/10 flex items-center justify-center text-white text-xs font-black">{c.authorName?.[0] || "؟"}</div>}
              </div>
              <div className="flex-1 min-w-0">
                <div className="rounded-2xl rounded-tr-sm px-3 py-2.5"
                  style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <p className="text-white/70 text-xs font-bold mb-1">{c.authorName || "طالب"}</p>
                  <p className="text-white text-sm leading-relaxed" dir="rtl">{c.content}</p>
                </div>
                <p className="text-white/25 text-[10px] mt-1 mr-1">{timeAgo(c.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Input */}
        <div className="p-4 border-t border-white/5 flex gap-2 items-center shrink-0"
          style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}>
          <div className="w-8 h-8 rounded-full overflow-hidden border border-white/10 shrink-0">
            {(user as any)?.profilePhoto
              ? <img src={(user as any).profilePhoto} alt="" className="w-full h-full object-cover" />
              : <div className="w-full h-full bg-white/15 flex items-center justify-center text-white text-xs font-black">{user?.fullName?.[0] || "؟"}</div>}
          </div>
          <input
            value={newComment}
            onChange={e => setNewComment(e.target.value)}
            onKeyDown={e => e.key === "Enter" && !e.shiftKey && !sending && sendComment()}
            placeholder="اكتب تعليق..."
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm placeholder-white/25 focus:outline-none focus:border-blue-500/40"
            dir="rtl"
          />
          <button
            onClick={sendComment}
            disabled={!newComment.trim() || sending}
            className="w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-40"
            style={{ background: "linear-gradient(135deg,#3b0ff5,#00b4f5)" }}
          >
            {sending ? <Loader2 className="w-4 h-4 text-white animate-spin" /> : <Send className="w-4 h-4 text-white" />}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════
   POST CARD
═══════════════════════════════════════════════ */
function PostCard({ post, onDelete }: { post: any; onDelete: (id: number) => void }) {
  const { user } = useAuth();
  const [liked, setLiked]         = useState(post.liked ?? false);
  const [likesCount, setLikesCount] = useState(post.likesCount ?? 0);
  const [commentsCount, setCommentsCount] = useState(post.commentsCount ?? 0);
  const [showComments, setShowComments] = useState(false);
  const [showMenu, setShowMenu]   = useState(false);
  const [imgExpanded, setImgExpanded] = useState(false);
  const isOwner = (user as any)?.id === post.authorId;

  const toggleLike = async () => {
    const next = !liked;
    setLiked(next);
    setLikesCount((p: number) => p + (next ? 1 : -1));
    await authFetch(`${BASE}/api/social/posts/${post.id}/like`, { method: "POST" });
  };

  const deletePost = async () => {
    if (!confirm("هل أنت متأكد من حذف المنشور؟")) return;
    await authFetch(`${BASE}/api/social/posts/${post.id}`, { method: "DELETE" });
    onDelete(post.id);
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl overflow-hidden"
        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        {/* Author row */}
        <div className="flex items-center gap-3 p-4 pb-3">
          <div className="w-10 h-10 rounded-full overflow-hidden border border-white/10 flex-shrink-0">
            {post.authorPhoto
              ? <img src={post.authorPhoto} alt="" className="w-full h-full object-cover" />
              : <div className="w-full h-full flex items-center justify-center text-white font-black text-sm"
                  style={{ background: "linear-gradient(135deg,#7c3aed,#ec4899)" }}>
                  {post.authorName?.[0] || "؟"}
                </div>}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-black text-sm">{post.authorName || "طالب"}</p>
            <p className="text-white/30 text-[11px]">
              {post.authorGrade && <span>{post.authorGrade} · </span>}
              {timeAgo(post.createdAt)}
            </p>
          </div>
          {isOwner && (
            <div className="relative">
              <button onClick={() => setShowMenu(m => !m)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors">
                <MoreVertical className="w-4 h-4 text-white/40" />
              </button>
              {showMenu && (
                <div className="absolute left-0 top-9 z-10 rounded-2xl overflow-hidden shadow-xl"
                  style={{ background: "rgba(12,15,40,0.97)", border: "1px solid rgba(255,255,255,0.1)", minWidth: 150 }}>
                  <button onClick={() => { deletePost(); setShowMenu(false); }}
                    className="flex items-center gap-2 w-full px-4 py-3 text-red-400 hover:bg-red-500/10 text-sm font-bold">
                    <Trash2 className="w-4 h-4" /> حذف المنشور
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Text */}
        {post.content && (
          <div className="px-4 pb-3">
            <p className="text-white/90 text-sm leading-relaxed" dir="rtl">{post.content}</p>
          </div>
        )}

        {/* Image */}
        {post.imageUrl && (
          <div
            className="mx-3 mb-3 rounded-2xl overflow-hidden cursor-pointer"
            onClick={() => setImgExpanded(true)}
          >
            <img src={post.imageUrl} alt="" className="w-full object-cover max-h-72" />
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-5 px-4 py-3 border-t border-white/5">
          <button onClick={toggleLike} className="flex items-center gap-1.5 transition-all active:scale-90">
            <motion.div animate={liked ? { scale: [1, 1.5, 1] } : {}} transition={{ duration: 0.3 }}>
              <Heart
                className="w-5 h-5"
                style={{
                  fill: liked ? "#f43f5e" : "none",
                  color: liked ? "#f43f5e" : "rgba(255,255,255,0.35)",
                  filter: liked ? "drop-shadow(0 0 5px rgba(244,63,94,0.6))" : "none",
                }}
              />
            </motion.div>
            <span className="text-xs font-bold" style={{ color: liked ? "#f43f5e" : "rgba(255,255,255,0.35)" }}>
              {likesCount}
            </span>
          </button>

          <button
            onClick={() => setShowComments(true)}
            className="flex items-center gap-1.5 transition-all active:scale-90"
          >
            <MessageCircle className="w-5 h-5 text-white/35" />
            <span className="text-white/35 text-xs font-bold">{commentsCount}</span>
          </button>
        </div>
      </motion.div>

      {/* Full screen image */}
      <AnimatePresence>
        {imgExpanded && post.imageUrl && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/92"
            onClick={() => setImgExpanded(false)}
          >
            <img src={post.imageUrl} alt="" className="max-w-full max-h-full object-contain" />
            <button className="absolute top-5 left-5 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center"
              onClick={() => setImgExpanded(false)}>
              <X className="w-5 h-5 text-white" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Comments */}
      <AnimatePresence>
        {showComments && (
          <CommentsSheet
            postId={post.id}
            commentsCount={commentsCount}
            onClose={() => {
              setShowComments(false);
              authFetch(`${BASE}/api/social/posts/${post.id}/comments`)
                .then(r => r.json())
                .then(d => setCommentsCount(d.comments?.length ?? commentsCount));
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}

/* ═══════════════════════════════════════════════
   MAIN FEED TAB
═══════════════════════════════════════════════ */
export function FeedTab() {
  const { user } = useAuth();
  const [posts, setPosts]           = useState<any[]>([]);
  const [loading, setLoading]       = useState(true);
  const [snaps, setSnaps]           = useState<any[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showSnap, setShowSnap]     = useState(false);
  const [mySnapped, setMySnapped]   = useState(false);
  const [myStreak, setMyStreak]     = useState(0);

  useEffect(() => {
    authFetch(`${BASE}/api/social/feed?page=1`)
      .then(r => r.json())
      .then(d => { setPosts(d.posts || []); setLoading(false); })
      .catch(() => setLoading(false));

    authFetch(`${BASE}/api/social/snaps`)
      .then(r => r.json())
      .then(d => setSnaps(d.snaps || []));

    authFetch(`${BASE}/api/social/my-snap-status`)
      .then(r => r.json())
      .then(d => { setMySnapped(d.hasSnappedToday); setMyStreak(d.currentStreak ?? 0); });
  }, []);

  const onPostCreated = (post: any) => {
    const enriched = {
      ...post,
      authorName: user?.fullName,
      authorPhoto: (user as any)?.profilePhoto,
      authorId: (user as any)?.id,
      likesCount: 0,
      commentsCount: 0,
      liked: false,
    };
    setPosts(prev => [enriched, ...prev]);
  };

  const onSnapped = (snap: any) => {
    setMySnapped(true);
    setMyStreak(snap.streakDay);
    setSnaps(prev => [{ ...snap, authorName: user?.fullName, authorPhoto: (user as any)?.profilePhoto, authorId: (user as any)?.id }, ...prev]);
  };

  return (
    <div className="space-y-4 pb-4">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-white">الساحة</h2>
          <p className="text-white/35 text-xs mt-0.5">شارك مع زملائك</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl font-black text-sm text-white"
          style={{ background: "linear-gradient(135deg,#3b0ff5,#00b4f5)", boxShadow: "0 4px 16px rgba(59,11,245,0.4)" }}
        >
          <Plus className="w-4 h-4" /> منشور
        </button>
      </div>

      {/* ── Daily Snap stories row ── */}
      <div className="rounded-3xl p-4"
        style={{ background: "rgba(255,107,0,0.05)", border: "1px solid rgba(255,107,0,0.15)" }}>
        <div className="flex items-center gap-2 mb-3">
          <Flame className="w-4 h-4 text-orange-400" />
          <span className="text-sm font-black text-white">سنابات اليوم</span>
          <span className="text-white/30 text-xs mr-auto">
            {snaps.length} سناب
          </span>
        </div>
        <SnapStoriesRow
          snaps={snaps}
          mySnapped={mySnapped}
          myStreak={myStreak}
          onAddSnap={() => setShowSnap(true)}
        />
      </div>

      {/* ── Streak banner if not snapped ── */}
      {!mySnapped && (
        <motion.button
          onClick={() => setShowSnap(true)}
          whileTap={{ scale: 0.98 }}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="w-full rounded-2xl p-4 flex items-center gap-3 text-right"
          style={{
            background: "linear-gradient(135deg,rgba(255,107,0,0.12),rgba(255,0,80,0.08))",
            border: "1px solid rgba(255,107,0,0.3)",
          }}
        >
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
            style={{ background: "linear-gradient(135deg,#ff6b00,#ff0050)", boxShadow: "0 0 16px rgba(255,107,0,0.45)" }}>
            <Flame className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 text-right">
            <p className="text-white font-black text-sm">📸 سناب اليوم!</p>
            <p className="text-white/45 text-xs mt-0.5">
              {myStreak > 0 ? `سلسلتك ${myStreak} يوم — لا تكسرها!` : "ابدأ سلسلة المذاكرة اليومية"}
            </p>
          </div>
          <div className="text-orange-400 text-sm font-black">+1 🔥</div>
        </motion.button>
      )}

      {/* ── Quick post composer ── */}
      <button
        onClick={() => setShowCreate(true)}
        className="w-full rounded-2xl p-3.5 flex items-center gap-3 text-right"
        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}
      >
        <div className="w-9 h-9 rounded-full overflow-hidden border border-white/10 flex-shrink-0">
          {(user as any)?.profilePhoto
            ? <img src={(user as any).profilePhoto} alt="" className="w-full h-full object-cover" />
            : <div className="w-full h-full flex items-center justify-center text-white font-black text-sm"
                style={{ background: "linear-gradient(135deg,#7c3aed,#ec4899)" }}>{user?.fullName?.[0] || "؟"}</div>}
        </div>
        <span className="text-white/25 text-sm flex-1 text-right">إيه الجديد؟ شارك أفكارك أو صورة...</span>
        <div className="flex items-center gap-1.5">
          <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center">
            <ImageIcon className="w-3.5 h-3.5 text-white/30" />
          </div>
          <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center">
            <Camera className="w-3.5 h-3.5 text-white/30" />
          </div>
        </div>
      </button>

      {/* ── Posts ── */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="rounded-3xl p-4 animate-pulse"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-white/10" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-white/10 rounded-full w-1/3" />
                  <div className="h-2 bg-white/5 rounded-full w-1/5" />
                </div>
              </div>
              <div className="space-y-2 mb-3">
                <div className="h-3 bg-white/10 rounded-full" />
                <div className="h-3 bg-white/5 rounded-full w-3/4" />
              </div>
              <div className="h-36 bg-white/5 rounded-2xl" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">🏟️</div>
          <p className="text-white/30 font-bold text-lg">الساحة فاضية دلوقتي</p>
          <p className="text-white/20 text-sm mt-1">كن أول من ينشر!</p>
          <button onClick={() => setShowCreate(true)} className="mt-4 px-6 py-2.5 rounded-2xl font-black text-sm text-white"
            style={{ background: "linear-gradient(135deg,#3b0ff5,#00b4f5)" }}>
            إنشاء منشور
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map(post => (
            <PostCard
              key={post.id}
              post={post}
              onDelete={id => setPosts(prev => prev.filter(p => p.id !== id))}
            />
          ))}
        </div>
      )}

      {/* ── Polls ── */}
      <PollsSection />

      {/* ── Social Links ── */}
      <SocialLinksSection grade={(window as any).__brshama_grade} />

      {/* ── Footer Links ── */}
      <AppFooter />

      {/* ── Modals ── */}
      <AnimatePresence>
        {showCreate && (
          <CreatePostModal onClose={() => setShowCreate(false)} onCreated={onPostCreated} />
        )}
        {showSnap && (
          <DailySnapModal
            currentStreak={myStreak}
            onClose={() => setShowSnap(false)}
            onSnapped={onSnapped}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── Polls Section ─────────────────────────────────────────── */
type PollOption = { id: number; text: string; count: number };
type Poll = { id: number; title: string; description: string; options: PollOption[]; totalVotes: number; userVotes: number[]; hasVoted: boolean; allowMultiple: boolean };

function PollsSection() {
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState<number | null>(null);
  const [selected, setSelected] = useState<Record<number, number[]>>({});

  useEffect(() => {
    authFetch(`${BASE}/api/student/polls`)
      .then(r => r.json())
      .then(d => setPolls(d.polls || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const vote = async (poll: Poll) => {
    const picks = selected[poll.id] || [];
    if (picks.length === 0) return;
    setVoting(poll.id);
    try {
      await authFetch(`${BASE}/api/student/polls/${poll.id}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionIds: picks }),
      });
      setPolls(prev => prev.map(p => p.id !== poll.id ? p : {
        ...p,
        hasVoted: true,
        userVotes: picks,
        totalVotes: p.totalVotes + 1,
        options: p.options.map(o => picks.includes(o.id) ? { ...o, count: o.count + 1 } : o),
      }));
    } catch { } finally { setVoting(null); }
  };

  const toggle = (pollId: number, optionId: number, allowMultiple: boolean) => {
    setSelected(prev => {
      const cur = prev[pollId] || [];
      if (allowMultiple) {
        return { ...prev, [pollId]: cur.includes(optionId) ? cur.filter(id => id !== optionId) : [...cur, optionId] };
      }
      return { ...prev, [pollId]: cur[0] === optionId ? [] : [optionId] };
    });
  };

  if (loading || polls.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="w-1 h-4 rounded-full bg-violet-400" />
        <p className="text-white/50 text-xs font-black tracking-wider">استطلاعات الرأي</p>
      </div>
      {polls.map(poll => (
        <div key={poll.id} className="rounded-2xl p-4 space-y-3" style={{ background: "rgba(139,92,246,0.06)", border: "1px solid rgba(139,92,246,0.15)" }}>
          <div>
            <p className="text-white font-black text-sm">{poll.title}</p>
            {poll.description && <p className="text-white/40 text-xs mt-0.5">{poll.description}</p>}
          </div>
          <div className="space-y-2">
            {poll.options.map(opt => {
              const pct = poll.totalVotes > 0 ? Math.round((opt.count / poll.totalVotes) * 100) : 0;
              const isSelected = (selected[poll.id] || []).includes(opt.id) || poll.userVotes.includes(opt.id);
              return (
                <button key={opt.id}
                  onClick={() => !poll.hasVoted && toggle(poll.id, opt.id, poll.allowMultiple)}
                  disabled={poll.hasVoted}
                  className="w-full rounded-xl overflow-hidden relative transition-all text-right"
                  style={{
                    background: isSelected ? "rgba(139,92,246,0.18)" : "rgba(255,255,255,0.04)",
                    border: `1px solid ${isSelected ? "rgba(139,92,246,0.4)" : "rgba(255,255,255,0.08)"}`,
                  }}
                >
                  {poll.hasVoted && (
                    <div className="absolute inset-0 right-0 rounded-xl" style={{ width: `${pct}%`, background: "rgba(139,92,246,0.12)", transition: "width 0.5s ease" }} />
                  )}
                  <div className="relative flex items-center gap-2 px-4 py-2.5">
                    <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${isSelected ? "border-violet-400 bg-violet-400" : "border-white/25"}`}>
                      {isSelected && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                    </div>
                    <span className="flex-1 text-white text-sm font-bold">{opt.text}</span>
                    {poll.hasVoted && <span className="text-violet-300 text-xs font-black">{pct}٪</span>}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-white/25 text-xs">{poll.totalVotes} مشارك</span>
            {!poll.hasVoted ? (
              <button onClick={() => vote(poll)} disabled={voting === poll.id || !(selected[poll.id]?.length)}
                className="px-4 py-1.5 rounded-xl text-xs font-black text-white disabled:opacity-40 transition-all"
                style={{ background: "linear-gradient(135deg,#7c3aed,#a855f7)" }}>
                {voting === poll.id ? "جاري..." : "تصويت"}
              </button>
            ) : (
              <span className="text-violet-400 text-xs font-black">✓ صوتت</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── App Footer ────────────────────────────────────────────── */
function AppFooter() {
  const BASE = (import.meta.env.BASE_URL || "").replace(/\/$/, "");
  const links = [
    { label: "الأسئلة الشائعة", slug: "faq" },
    { label: "الشروط والأحكام", slug: "terms" },
    { label: "الخصوصية", slug: "privacy" },
    { label: "من نحن", slug: "about" },
  ];
  return (
    <div className="pb-2 pt-4 border-t border-white/5 mt-2">
      <div className="flex items-center justify-center gap-1 flex-wrap">
        {links.map((l, i) => (
          <span key={l.slug} className="flex items-center gap-1">
            <a
              href={`${BASE}/info/${l.slug}`}
              className="text-white/25 text-[11px] font-bold hover:text-white/60 transition-colors"
            >
              {l.label}
            </a>
            {i < links.length - 1 && <span className="text-white/10 text-[10px]">·</span>}
          </span>
        ))}
      </div>
      <p className="text-center text-white/15 text-[10px] mt-2">© 2025 برشامة بلس · جميع الحقوق محفوظة</p>
    </div>
  );
}

/* ── Social Links Section ──────────────────────────────────── */
const SOCIAL_ICONS: Record<string, { emoji: string; label: string; color: string }> = {
  whatsapp_url:  { emoji: "💬", label: "واتساب",   color: "#25d366" },
  telegram_url:  { emoji: "✈️",  label: "تليجرام",  color: "#229ed9" },
  discord_url:   { emoji: "🎮", label: "ديسكورد",   color: "#5865f2" },
  youtube_url:   { emoji: "▶️",  label: "يوتيوب",   color: "#ff0000" },
  instagram_url: { emoji: "📸", label: "انستجرام",  color: "#e1306c" },
};

function SocialLinksSection({ grade }: { grade?: string }) {
  const [settings, setSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch(`${BASE}/api/student/platform-settings`)
      .then(r => r.json())
      .then(d => { if (d.settings) setSettings(d.settings); })
      .catch(() => {});
  }, []);

  const links = Object.entries(SOCIAL_ICONS)
    .map(([key, info]) => ({ key, ...info, url: settings[key] || "" }))
    .filter(l => l.url);

  if (links.length === 0) return null;

  return (
    <div className="mt-6 mb-4 rounded-3xl p-5" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
      <p className="text-white/40 text-xs font-black mb-4 text-center tracking-widest">تواصل معنا</p>
      <div className="flex justify-center gap-4 flex-wrap">
        {links.map(link => (
          <a
            key={link.key}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-1.5 group"
          >
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl transition-all group-hover:scale-110 active:scale-95"
              style={{ background: `${link.color}18`, border: `1px solid ${link.color}30` }}
            >
              {link.emoji}
            </div>
            <span className="text-white/30 text-[10px] font-bold group-hover:text-white/60 transition-colors">
              {link.label}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
