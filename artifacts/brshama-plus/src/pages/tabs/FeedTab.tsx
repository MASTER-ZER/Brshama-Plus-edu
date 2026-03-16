import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, MessageCircle, Send, Plus, X, Image as ImageIcon, Flame, MoreVertical, Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { formatDistanceToNow } from "date-fns";
import { ar } from "date-fns/locale";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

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

function timeAgo(dateStr: string) {
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true, locale: ar });
  } catch {
    return "";
  }
}

/* ─── Create Post Modal ─────────────────────────────────────────────────── */
function CreatePostModal({ onClose, onCreated }: { onClose: () => void; onCreated: (p: any) => void }) {
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (!content.trim()) return;
    setSubmitting(true);
    const res = await authFetch(`${BASE}/api/social/posts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
    const data = await res.json();
    if (data.post) { onCreated(data.post); onClose(); }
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
          boxShadow: "0 -20px 60px rgba(59,11,245,0.2)",
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-black text-lg">إيه الجديد؟</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
            <X className="w-4 h-4 text-white/70" />
          </button>
        </div>
        <textarea
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="شارك أفكارك مع زملائك..."
          rows={4}
          className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm placeholder-white/30 resize-none focus:outline-none focus:border-blue-500/50 font-medium leading-relaxed"
          dir="rtl"
          autoFocus
        />
        <div className="flex items-center justify-between mt-4">
          <p className="text-white/30 text-xs">{content.length}/500</p>
          <button
            onClick={submit}
            disabled={!content.trim() || submitting || content.length > 500}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-sm text-white disabled:opacity-40"
            style={{ background: "linear-gradient(135deg, #3b0ff5, #00b4f5)", boxShadow: "0 4px 16px rgba(59,11,245,0.4)" }}
          >
            <Send className="w-4 h-4" />
            {submitting ? "جاري النشر..." : "نشر"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ─── Comments Sheet ────────────────────────────────────────────────────── */
function CommentsSheet({ postId, onClose }: { postId: number; onClose: () => void }) {
  const { user } = useAuth();
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    authFetch(`${BASE}/api/social/posts/${postId}/comments`)
      .then(r => r.json())
      .then(d => setComments(d.comments || []));
  }, [postId]);

  async function sendComment() {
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
    }
    setSending(false);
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
        className="w-full max-w-md rounded-t-[32px] overflow-hidden flex flex-col"
        style={{
          maxHeight: "75vh",
          background: "linear-gradient(180deg, rgba(12,15,40,0.98) 0%, rgba(4,7,26,0.98) 100%)",
          border: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 -20px 60px rgba(0,0,0,0.5)",
        }}
      >
        <div className="p-4 border-b border-white/5 flex items-center justify-between shrink-0">
          <h3 className="text-white font-black">التعليقات ({comments.length})</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
            <X className="w-4 h-4 text-white/70" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {comments.length === 0 && (
            <div className="text-center py-8">
              <MessageCircle className="w-10 h-10 text-white/10 mx-auto mb-2" />
              <p className="text-white/30 text-sm">لا يوجد تعليقات بعد</p>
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
                <div className="rounded-2xl rounded-tr-sm px-3 py-2" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <p className="text-white/80 text-xs font-bold mb-1">{c.authorName || "طالب"}</p>
                  <p className="text-white text-sm leading-relaxed" dir="rtl">{c.content}</p>
                </div>
                <p className="text-white/25 text-xs mt-1 mr-2">{timeAgo(c.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-white/5 flex gap-2 items-center shrink-0">
          <input
            value={newComment}
            onChange={e => setNewComment(e.target.value)}
            onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendComment()}
            placeholder="اكتب تعليق..."
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm placeholder-white/30 focus:outline-none focus:border-blue-500/40"
            dir="rtl"
          />
          <button
            onClick={sendComment}
            disabled={!newComment.trim() || sending}
            className="w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-40"
            style={{ background: "linear-gradient(135deg, #3b0ff5, #00b4f5)" }}
          >
            <Send className="w-4 h-4 text-white" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ─── Post Card ─────────────────────────────────────────────────────────── */
function PostCard({ post, onDelete }: { post: any; onDelete: (id: number) => void }) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(post.liked);
  const [likesCount, setLikesCount] = useState(post.likesCount);
  const [showComments, setShowComments] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  async function toggleLike() {
    const newLiked = !liked;
    setLiked(newLiked);
    setLikesCount((prev: number) => prev + (newLiked ? 1 : -1));
    await authFetch(`${BASE}/api/social/posts/${post.id}/like`, { method: "POST" });
  }

  async function deletePost() {
    await authFetch(`${BASE}/api/social/posts/${post.id}`, { method: "DELETE" });
    onDelete(post.id);
  }

  const isOwner = user?.id === post.authorId;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl overflow-hidden"
        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        {/* Author row */}
        <div className="flex items-center gap-3 p-4 pb-3">
          <div className="w-10 h-10 rounded-full overflow-hidden border border-white/10 flex-shrink-0">
            {post.authorPhoto
              ? <img src={post.authorPhoto} alt="" className="w-full h-full object-cover" />
              : <div className="w-full h-full bg-white/10 flex items-center justify-center text-white font-black">{post.authorName?.[0] || "؟"}</div>}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-black text-sm">{post.authorName || "طالب"}</p>
            <p className="text-white/35 text-xs">{post.authorGrade || ""} · {timeAgo(post.createdAt)}</p>
          </div>
          {isOwner && (
            <div className="relative">
              <button onClick={() => setShowMenu(m => !m)} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors">
                <MoreVertical className="w-4 h-4 text-white/50" />
              </button>
              {showMenu && (
                <div className="absolute left-0 top-10 z-10 rounded-2xl overflow-hidden" style={{ background: "rgba(12,15,40,0.95)", border: "1px solid rgba(255,255,255,0.1)", minWidth: 140 }}>
                  <button onClick={() => { deletePost(); setShowMenu(false); }} className="flex items-center gap-2 w-full px-4 py-3 text-red-400 hover:bg-red-500/10 text-sm font-bold">
                    <Trash2 className="w-4 h-4" />
                    حذف المنشور
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="px-4 pb-3">
          <p className="text-white/90 text-sm leading-relaxed" dir="rtl">{post.content}</p>
        </div>

        {/* Image */}
        {post.imageUrl && (
          <div className="mx-4 mb-3 rounded-2xl overflow-hidden">
            <img src={post.imageUrl} alt="" className="w-full object-cover max-h-64" />
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-4 px-4 py-3 border-t border-white/5">
          <button
            onClick={toggleLike}
            className="flex items-center gap-1.5 transition-all active:scale-90"
          >
            <motion.div animate={liked ? { scale: [1, 1.4, 1] } : {}} transition={{ duration: 0.3 }}>
              <Heart
                className="w-5 h-5"
                style={{
                  fill: liked ? "#f43f5e" : "none",
                  color: liked ? "#f43f5e" : "rgba(255,255,255,0.35)",
                  filter: liked ? "drop-shadow(0 0 6px rgba(244,63,94,0.6))" : "none",
                }}
              />
            </motion.div>
            <span className="text-xs font-bold" style={{ color: liked ? "#f43f5e" : "rgba(255,255,255,0.35)" }}>
              {likesCount}
            </span>
          </button>

          <button
            onClick={() => setShowComments(true)}
            className="flex items-center gap-1.5"
          >
            <MessageCircle className="w-5 h-5 text-white/35" />
            <span className="text-white/35 text-xs font-bold">{post.commentsCount}</span>
          </button>
        </div>
      </motion.div>

      <AnimatePresence>
        {showComments && <CommentsSheet postId={post.id} onClose={() => setShowComments(false)} />}
      </AnimatePresence>
    </>
  );
}

/* ─── Main Feed Tab ─────────────────────────────────────────────────────── */
export function FeedTab() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [snaps, setSnaps] = useState<any[]>([]);

  const BASE_URL = import.meta.env.BASE_URL.replace(/\/$/, "");

  useEffect(() => {
    authFetch(`${BASE_URL}/api/social/feed?page=1`)
      .then(r => r.json())
      .then(d => {
        setPosts(d.posts || []);
        setHasMore(d.hasMore);
        setLoading(false);
      })
      .catch(() => setLoading(false));

    authFetch(`${BASE_URL}/api/social/snaps`)
      .then(r => r.json())
      .then(d => setSnaps(d.snaps || []));
  }, []);

  function onCreated(post: any) {
    const enriched = { ...post, authorName: user?.fullName, authorPhoto: (user as any)?.profilePhoto, authorId: user?.id, likesCount: 0, commentsCount: 0, liked: false };
    setPosts(prev => [enriched, ...prev]);
  }

  return (
    <div className="space-y-4 pb-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-white">الساحة</h2>
          <p className="text-white/35 text-xs mt-0.5">شارك لحظاتك مع زملائك</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl font-black text-sm text-white"
          style={{ background: "linear-gradient(135deg, #3b0ff5, #00b4f5)", boxShadow: "0 4px 16px rgba(59,11,245,0.4)" }}
        >
          <Plus className="w-4 h-4" />
          منشور
        </button>
      </div>

      {/* Snaps Row */}
      {snaps.length > 0 && (
        <div>
          <p className="text-white/50 text-xs font-bold mb-2 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            لحظات اليوم
          </p>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
            {snaps.slice(0, 12).map(snap => (
              <div key={snap.id} className="flex-shrink-0 flex flex-col items-center gap-1.5">
                <div className="w-16 h-16 rounded-2xl overflow-hidden relative"
                  style={{ border: "2px solid rgba(255,107,0,0.5)", boxShadow: "0 0 12px rgba(255,107,0,0.3)" }}>
                  <img src={snap.imageUrl} alt="" className="w-full h-full object-cover" />
                  <div className="absolute -bottom-1 -right-1 text-xs bg-orange-500 text-white rounded-full w-5 h-5 flex items-center justify-center font-black text-[9px]">
                    {snap.streakDay}
                  </div>
                </div>
                <p className="text-white/50 text-[10px] font-bold truncate w-16 text-center">{snap.authorName?.split(" ")[0] || "طالب"}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Post quick entry */}
      <button
        onClick={() => setShowCreate(true)}
        className="w-full rounded-2xl p-3.5 flex items-center gap-3 text-right"
        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}
      >
        <div className="w-9 h-9 rounded-full overflow-hidden border border-white/10 flex-shrink-0">
          {(user as any)?.profilePhoto
            ? <img src={(user as any).profilePhoto} alt="" className="w-full h-full object-cover" />
            : <div className="w-full h-full bg-white/10 flex items-center justify-center text-white font-black text-sm">{user?.fullName?.[0] || "؟"}</div>}
        </div>
        <span className="text-white/30 text-sm">إيه الجديد؟ شارك أفكارك...</span>
      </button>

      {/* Posts */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="rounded-3xl p-4 animate-pulse" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-white/10" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 bg-white/10 rounded-full w-1/3" />
                  <div className="h-2 bg-white/5 rounded-full w-1/4" />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="h-3 bg-white/10 rounded-full" />
                <div className="h-3 bg-white/5 rounded-full w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-4">🏟️</div>
          <p className="text-white/30 font-bold text-lg">الساحة فاضية دلوقتي</p>
          <p className="text-white/20 text-sm mt-1">كن أول من ينشر!</p>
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

      <AnimatePresence>
        {showCreate && <CreatePostModal onClose={() => setShowCreate(false)} onCreated={onCreated} />}
      </AnimatePresence>
    </div>
  );
}
