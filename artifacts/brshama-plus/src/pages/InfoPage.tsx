import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { ArrowRight, Loader2, HelpCircle, ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const BASE = (import.meta.env.BASE_URL || "").replace(/\/$/, "");

const SLUG_META: Record<string, { title: string; emoji: string }> = {
  terms:   { title: "الشروط والأحكام",    emoji: "📋" },
  privacy: { title: "سياسة الخصوصية",    emoji: "🔒" },
  about:   { title: "من نحن",             emoji: "💡" },
};

function FaqView() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  useEffect(() => {
    fetch(`${BASE}/api/student/faq`)
      .then(r => r.json())
      .then(d => setItems(d.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-violet-400" /></div>;
  if (items.length === 0) return <div className="text-center py-16 text-white/30">لا توجد أسئلة بعد</div>;

  return (
    <div className="space-y-3">
      {items.map(item => (
        <div key={item.id} className="rounded-2xl overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
          <button
            className="w-full flex items-center gap-3 px-5 py-4 text-right"
            onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
          >
            <span className="text-violet-400 font-black text-lg flex-shrink-0">؟</span>
            <p className="flex-1 text-white font-bold text-sm">{item.question}</p>
            {expandedId === item.id ? <ChevronUp className="w-4 h-4 text-white/30 flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-white/30 flex-shrink-0" />}
          </button>
          <AnimatePresence>
            {expandedId === item.id && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="px-5 pb-4 border-t border-white/5 pt-3">
                  <p className="text-white/55 text-sm leading-relaxed whitespace-pre-wrap">{item.answer}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

function StaticPageView({ slug }: { slug: string }) {
  const [page, setPage] = useState<{ title: string; content: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${BASE}/api/student/static-pages/${slug}`)
      .then(r => r.json())
      .then(d => setPage(d.page || null))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-violet-400" /></div>;
  if (!page) return <div className="text-center py-16 text-white/30">الصفحة غير موجودة</div>;

  return (
    <div className="rounded-2xl p-5" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
      <p className="text-white/55 text-sm leading-relaxed whitespace-pre-wrap">{page.content}</p>
    </div>
  );
}

export default function InfoPage() {
  const [, params] = useRoute("/info/:slug");
  const [, navigate] = useLocation();
  const slug = params?.slug || "";
  const isFaq = slug === "faq";
  const meta = isFaq ? { title: "الأسئلة الشائعة", emoji: "❓" } : (SLUG_META[slug] || { title: slug, emoji: "📄" });

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(160deg,#0a0618 0%,#0d0a2e 100%)" }} dir="rtl">
      {/* Header */}
      <div className="sticky top-0 z-10 px-4 pt-safe pb-3 flex items-center gap-3"
        style={{ background: "rgba(10,6,24,0.85)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <button onClick={() => navigate("/home")} className="w-9 h-9 rounded-full bg-white/8 flex items-center justify-center">
          <ArrowRight className="w-4 h-4 text-white/70" />
        </button>
        <div className="flex items-center gap-2">
          <span className="text-xl">{meta.emoji}</span>
          <h1 className="text-white font-black text-lg">{meta.title}</h1>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 py-6 max-w-lg mx-auto space-y-4">
        {isFaq ? <FaqView /> : <StaticPageView slug={slug} />}
      </div>
    </div>
  );
}
