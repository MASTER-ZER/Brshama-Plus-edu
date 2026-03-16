import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { useAdminHeaders } from "@/hooks/use-admin-auth";
import { Eye, EyeOff, Trash2, Flame, MessageSquare, Image } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function timeStr(d: string) {
  try { return new Date(d).toLocaleString("ar-EG"); } catch { return d; }
}

/* ─── Posts Moderation ─────────────────────────────────────────────── */
function PostsPanel({ headers }: { headers: any }) {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${BASE}/api/social/admin/feed`, { headers })
      .then(r => r.json())
      .then(d => { setPosts(d.posts || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  async function hide(id: number) {
    await fetch(`${BASE}/api/social/admin/posts/${id}/hide`, { method: "PATCH", headers });
    setPosts(prev => prev.map(p => p.id === id ? { ...p, isHidden: true } : p));
  }

  async function unhide(id: number) {
    await fetch(`${BASE}/api/social/admin/posts/${id}/unhide`, { method: "PATCH", headers });
    setPosts(prev => prev.map(p => p.id === id ? { ...p, isHidden: false } : p));
  }

  async function remove(id: number) {
    if (!confirm("هل تريد حذف هذا المنشور نهائياً؟")) return;
    await fetch(`${BASE}/api/social/admin/posts/${id}`, { method: "DELETE", headers });
    setPosts(prev => prev.filter(p => p.id !== id));
  }

  if (loading) return <div className="text-slate-400 text-sm py-8 text-center">جاري التحميل...</div>;
  if (posts.length === 0) return <div className="text-slate-500 text-sm py-12 text-center">لا توجد منشورات بعد</div>;

  return (
    <div className="space-y-3">
      {posts.map(post => (
        <div
          key={post.id}
          className={`rounded-2xl p-4 border transition-all ${post.isHidden ? "opacity-50 border-red-500/20 bg-red-500/5" : "border-white/5 bg-white/[0.02]"}`}
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full overflow-hidden border border-white/10 flex-shrink-0">
              {post.authorPhoto
                ? <img src={post.authorPhoto} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full bg-white/10 flex items-center justify-center text-white font-bold text-sm">{post.authorName?.[0] || "؟"}</div>}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-white font-bold text-sm">{post.authorName || "طالب"}</span>
                {post.isHidden && <span className="text-red-400 text-xs bg-red-500/10 px-2 py-0.5 rounded-full">مخفي</span>}
                <span className="text-slate-600 text-xs mr-auto">{timeStr(post.createdAt)}</span>
              </div>
              <p className="text-slate-300 text-sm leading-relaxed" dir="rtl">{post.content}</p>
              {post.imageUrl && (
                <div className="mt-2 rounded-xl overflow-hidden max-w-xs">
                  <img src={post.imageUrl} alt="" className="w-full object-cover max-h-48" />
                </div>
              )}
            </div>

            <div className="flex gap-2 flex-shrink-0">
              {post.isHidden ? (
                <button onClick={() => unhide(post.id)}
                  className="p-2 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 hover:bg-green-500/20 transition-colors"
                  title="إظهار">
                  <Eye className="w-4 h-4" />
                </button>
              ) : (
                <button onClick={() => hide(post.id)}
                  className="p-2 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 hover:bg-yellow-500/20 transition-colors"
                  title="إخفاء">
                  <EyeOff className="w-4 h-4" />
                </button>
              )}
              <button onClick={() => remove(post.id)}
                className="p-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors"
                title="حذف">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── Snaps Moderation ─────────────────────────────────────────────── */
function SnapsPanel({ headers }: { headers: any }) {
  const [snaps, setSnaps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${BASE}/api/social/admin/snaps`, { headers })
      .then(r => r.json())
      .then(d => { setSnaps(d.snaps || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-slate-400 text-sm py-8 text-center">جاري التحميل...</div>;
  if (snaps.length === 0) return <div className="text-slate-500 text-sm py-12 text-center">لا توجد لقطات بعد</div>;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
      {snaps.map(snap => (
        <div key={snap.id} className="rounded-2xl overflow-hidden border border-white/5 bg-white/[0.02] group">
          <div className="relative aspect-square">
            <img src={snap.imageUrl} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
            <div className="absolute bottom-2 left-2 right-2">
              <div className="flex items-center gap-1">
                <Flame className="w-3 h-3 text-orange-400" />
                <span className="text-white text-xs font-bold">{snap.streakDay}</span>
                {!snap.isPublic && <span className="text-yellow-400 text-[10px] mr-auto">خاص</span>}
              </div>
            </div>
          </div>
          <div className="p-2">
            <p className="text-white/80 text-xs font-bold truncate">{snap.authorName || "طالب"}</p>
            <p className="text-slate-600 text-[10px]">{snap.snapDate}</p>
            {snap.caption && <p className="text-slate-400 text-xs mt-1 truncate" dir="rtl">{snap.caption}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── Main Page ─────────────────────────────────────────────────────── */
export default function SocialModeration() {
  const headers = useAdminHeaders();
  const [tab, setTab] = useState<"posts" | "snaps">("posts");

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">إدارة المحتوى الاجتماعي</h1>
        <p className="text-slate-500 text-sm">مراقبة وإدارة منشورات الطلاب ولقطاتهم اليومية</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setTab("posts")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all ${tab === "posts" ? "bg-primary/15 border border-primary/30 text-primary" : "text-slate-400 hover:text-white border border-transparent"}`}
        >
          <MessageSquare className="w-4 h-4" />
          المنشورات
        </button>
        <button
          onClick={() => setTab("snaps")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all ${tab === "snaps" ? "bg-orange-500/15 border border-orange-500/30 text-orange-400" : "text-slate-400 hover:text-white border border-transparent"}`}
        >
          <Flame className="w-4 h-4" />
          اللقطات اليومية
        </button>
      </div>

      {tab === "posts" && <PostsPanel headers={headers} />}
      {tab === "snaps" && <SnapsPanel headers={headers} />}
    </AdminLayout>
  );
}
