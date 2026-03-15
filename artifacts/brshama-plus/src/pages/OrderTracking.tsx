import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Clock, CheckCircle, XCircle, Search, RefreshCw,
  BookOpen, ChevronRight, AlertCircle, Hourglass, Sparkles
} from "lucide-react";
import { useAuthHeaders, useAuth } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";

type PaymentStatus = "pending" | "awaiting_review" | "approved" | "rejected";

interface OrderRequest {
  id: number;
  status: PaymentStatus;
  amount: string;
  createdAt: string;
  updatedAt: string;
  courseName: string | null;
  courseThumbnail: string | null;
  courseGrade: string | null;
}

const STATUS_CONFIG: Record<PaymentStatus, {
  label: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  border: string;
  glow: string;
  description: string;
}> = {
  pending: {
    label: "قيد المراجعة",
    icon: Clock,
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
    glow: "shadow-amber-500/20",
    description: "تم استلام طلبك وهو في انتظار رفع إثبات الدفع",
  },
  awaiting_review: {
    label: "قيد التحقق",
    icon: Hourglass,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    border: "border-blue-500/30",
    glow: "shadow-blue-500/20",
    description: "الإدارة تراجع إثبات الدفع الخاص بك الآن",
  },
  approved: {
    label: "تم القبول ✓",
    icon: CheckCircle,
    color: "text-green-400",
    bg: "bg-green-500/10",
    border: "border-green-500/30",
    glow: "shadow-green-500/20",
    description: "تهانينا! تم قبول طلبك وتفعيل المادة في حسابك",
  },
  rejected: {
    label: "تم الرفض",
    icon: XCircle,
    color: "text-red-400",
    bg: "bg-red-500/10",
    border: "border-red-500/30",
    glow: "shadow-red-500/20",
    description: "تم رفض الطلب. تواصل مع الإدارة لمعرفة السبب",
  },
};

const STEP_LABELS = [
  { key: "pending", label: "استلام الطلب" },
  { key: "awaiting_review", label: "مراجعة الدفع" },
  { key: "approved", label: "تفعيل المادة" },
];

function getStepIndex(status: PaymentStatus): number {
  if (status === "rejected") return -1;
  if (status === "pending") return 0;
  if (status === "awaiting_review") return 1;
  if (status === "approved") return 2;
  return 0;
}

function StatusStepper({ status }: { status: PaymentStatus }) {
  const stepIndex = getStepIndex(status);
  if (status === "rejected") {
    return (
      <div className="flex items-center justify-center gap-2 text-red-400 text-sm">
        <XCircle className="w-4 h-4" />
        <span>تم رفض هذا الطلب</span>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between w-full">
      {STEP_LABELS.map((step, i) => (
        <div key={step.key} className="flex items-center flex-1">
          <div className="flex flex-col items-center flex-1">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black transition-all duration-500 ${
              i <= stepIndex
                ? "bg-primary text-white shadow-lg shadow-primary/40"
                : "bg-white/10 text-white/30"
            }`}>
              {i < stepIndex ? <CheckCircle className="w-3.5 h-3.5" /> : i + 1}
            </div>
            <span className={`text-xs mt-1.5 font-bold text-center leading-tight transition-colors ${
              i <= stepIndex ? "text-white/80" : "text-white/30"
            }`}>
              {step.label}
            </span>
          </div>
          {i < STEP_LABELS.length - 1 && (
            <div className={`h-0.5 flex-1 rounded-full mx-1 mb-5 transition-all duration-500 ${
              i < stepIndex ? "bg-primary" : "bg-white/10"
            }`} />
          )}
        </div>
      ))}
    </div>
  );
}

function OrderCard({ order }: { order: OrderRequest }) {
  const cfg = STATUS_CONFIG[order.status];
  const Icon = cfg.icon;
  const date = new Date(order.createdAt).toLocaleDateString("ar-EG", {
    year: "numeric", month: "long", day: "numeric",
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-2xl border ${cfg.border} ${cfg.bg} p-5 space-y-4 shadow-lg ${cfg.glow}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${cfg.bg} border ${cfg.border}`}>
            <BookOpen className="w-5 h-5 text-white/60" />
          </div>
          <div>
            <h3 className="font-black text-white text-sm leading-snug">
              {order.courseName || "مادة غير محددة"}
            </h3>
            {order.courseGrade && (
              <span className="text-white/40 text-xs">{order.courseGrade}</span>
            )}
          </div>
        </div>
        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border ${cfg.border} ${cfg.bg}`}>
          <Icon className={`w-3.5 h-3.5 ${cfg.color}`} />
          <span className={`text-xs font-black ${cfg.color}`}>{cfg.label}</span>
        </div>
      </div>

      <div className="space-y-3">
        <StatusStepper status={order.status} />
        <p className={`text-xs text-center ${cfg.color} bg-black/20 rounded-xl px-3 py-2`}>
          {cfg.description}
        </p>
      </div>

      <div className="flex items-center justify-between text-xs text-white/40 border-t border-white/5 pt-3">
        <span>طلب رقم #{order.id}</span>
        <span>{date}</span>
        {order.amount && (
          <span className="font-mono text-white/60">{parseFloat(order.amount).toFixed(0)} جنيه</span>
        )}
      </div>
    </motion.div>
  );
}

export default function OrderTracking() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const headers = useAuthHeaders();
  const [orders, setOrders] = useState<OrderRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = (headers as any).Authorization?.replace("Bearer ", "") || localStorage.getItem("auth_token");
      const res = await fetch("/api/payments/my-requests", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("فشل في تحميل الطلبات");
      const data = await res.json();
      setOrders(data);
    } catch {
      setError("حدث خطأ أثناء تحميل طلباتك. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchOrders();
  }, [user]);

  const activeOrders = orders.filter(o => o.status !== "approved" && o.status !== "rejected");
  const doneOrders = orders.filter(o => o.status === "approved" || o.status === "rejected");

  return (
    <StudentLayout>
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-2xl font-black text-white flex items-center gap-2">
              <Search className="w-6 h-6 text-primary" />
              تتبع طلباتي
            </h1>
            <p className="text-white/40 text-sm mt-1">تابع حالة طلبات الاشتراك الخاصة بك</p>
          </div>
          <button
            onClick={fetchOrders}
            disabled={loading}
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center transition-colors"
          >
            <RefreshCw className={`w-4 h-4 text-white/60 ${loading ? "animate-spin" : ""}`} />
          </button>
        </motion.div>

        {loading && (
          <div className="space-y-4">
            {[1, 2].map(i => (
              <div key={i} className="h-48 rounded-2xl bg-white/5 animate-pulse border border-white/10" />
            ))}
          </div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass-panel rounded-2xl p-6 text-center space-y-3"
          >
            <AlertCircle className="w-10 h-10 text-red-400 mx-auto" />
            <p className="text-white/60 text-sm">{error}</p>
            <button onClick={fetchOrders} className="btn-primary text-sm px-4 py-2">
              إعادة المحاولة
            </button>
          </motion.div>
        )}

        {!loading && !error && orders.length === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-panel rounded-2xl p-10 text-center space-y-4"
          >
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
              <Sparkles className="w-8 h-8 text-primary/60" />
            </div>
            <div>
              <h3 className="text-white font-black text-lg">لا توجد طلبات بعد</h3>
              <p className="text-white/40 text-sm mt-1">لم تقم بطلب الاشتراك في أي مادة حتى الآن</p>
            </div>
            <button onClick={() => setLocation("/home")} className="btn-primary text-sm">
              تصفح المواد
            </button>
          </motion.div>
        )}

        {!loading && !error && orders.length > 0 && (
          <div className="space-y-6">
            {activeOrders.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-white/60 text-xs font-bold uppercase tracking-widest px-1">
                  الطلبات الجارية
                </h2>
                <AnimatePresence>
                  {activeOrders.map(order => (
                    <OrderCard key={order.id} order={order} />
                  ))}
                </AnimatePresence>
              </div>
            )}

            {doneOrders.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-white/60 text-xs font-bold uppercase tracking-widest px-1">
                  الطلبات المكتملة
                </h2>
                <AnimatePresence>
                  {doneOrders.map(order => (
                    <OrderCard key={order.id} order={order} />
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        )}

        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={() => setLocation("/home")}
          className="w-full flex items-center justify-center gap-2 text-white/40 hover:text-white/70 text-sm py-3 transition-colors"
        >
          <ChevronRight className="w-4 h-4 rotate-180" />
          العودة للصفحة الرئيسية
        </motion.button>
      </div>
    </StudentLayout>
  );
}
