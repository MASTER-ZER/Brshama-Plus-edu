import { AdminLayout } from "@/components/AdminLayout";
import { useAdminHeaders } from "@/hooks/use-admin-auth";
import { useGetAdminStats } from "@workspace/api-client-react";
import { formatEGP } from "@/lib/utils";
import { DollarSign, Users, AlertCircle, TrendingUp, BookOpen, Clock } from "lucide-react";

function StatCard({
  title, value, sub, icon, highlight = false, color = "primary",
}: {
  title: string; value: string; sub?: string; icon: React.ReactNode; highlight?: boolean; color?: string;
}) {
  const colors: Record<string, string> = {
    primary: "border-primary/30 bg-primary/10 text-primary",
    amber: "border-amber-500/30 bg-amber-500/10 text-amber-400",
    green: "border-green-500/30 bg-green-500/10 text-green-400",
    purple: "border-purple-500/30 bg-purple-500/10 text-purple-400",
    blue: "border-blue-500/30 bg-blue-500/10 text-blue-400",
    slate: "border-slate-500/30 bg-slate-500/10 text-slate-400",
  };
  return (
    <div className={`bg-black/40 border rounded-2xl p-6 ${highlight ? "border-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.08)]" : "border-white/5"}`}>
      <div className="flex items-center gap-4 mb-5">
        <div className={`p-3 rounded-xl border ${colors[color] ?? colors.primary}`}>{icon}</div>
        <span className="text-slate-400 font-medium text-sm">{title}</span>
      </div>
      <div className={`text-3xl font-extrabold ${highlight ? "text-amber-400" : "text-white"}`}>{value}</div>
      {sub && <div className="text-xs text-slate-500 mt-1">{sub}</div>}
    </div>
  );
}

export default function Dashboard() {
  const headers = useAdminHeaders();
  const { data: stats, isLoading } = useGetAdminStats({ ...headers });

  return (
    <AdminLayout>
      <h1 className="text-3xl font-bold text-white mb-2">نظرة عامة</h1>
      <p className="text-slate-500 text-sm mb-8">مرحباً بك في لوحة تحكم برشامة بلس</p>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="bg-white/5 rounded-2xl p-6 h-36 animate-pulse" />
          ))}
        </div>
      ) : !stats ? (
        <div className="text-slate-400">لا توجد بيانات</div>
      ) : (
        <>
          <h2 className="text-lg font-bold text-slate-400 mb-4 uppercase tracking-widest text-xs">الإيرادات</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
            <StatCard title="إيرادات اليوم" value={formatEGP(stats.revenueToday)} icon={<DollarSign className="w-5 h-5" />} color="green" />
            <StatCard title="إيرادات الأسبوع" value={formatEGP(stats.revenueWeek)} icon={<TrendingUp className="w-5 h-5" />} color="primary" />
            <StatCard title="إيرادات الشهر" value={formatEGP(stats.revenueMonth)} icon={<DollarSign className="w-5 h-5" />} color="purple" />
            <StatCard title="طلبات دفع معلقة" value={stats.pendingPayments.toString()} icon={<AlertCircle className="w-5 h-5" />} highlight color="amber" />
          </div>

          <h2 className="text-lg font-bold text-slate-400 mb-4 uppercase tracking-widest text-xs">الطلاب</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <StatCard title="إجمالي المسجلين" value={stats.totalUsers.toString()} icon={<Users className="w-5 h-5" />} color="blue" />
            <StatCard title="مشتركون نشطون" value={stats.activeSubscribers.toString()} icon={<BookOpen className="w-5 h-5" />} color="green" />
            <StatCard title="بدون اشتراك" value={stats.inactiveUsers.toString()} icon={<Clock className="w-5 h-5" />} color="slate" />
          </div>
        </>
      )}
    </AdminLayout>
  );
}
