import { AdminLayout } from "@/components/layout/AdminLayout";
import { useGetAdminStats } from "@workspace/api-client-react";
import { useAuthHeaders } from "@/hooks/use-auth";
import { DollarSign, Users, AlertCircle, TrendingUp } from "lucide-react";
import { formatEGP } from "@/lib/utils";

export default function AdminDashboard() {
  const headers = useAuthHeaders();
  const { data: stats, isLoading } = useGetAdminStats({ ...headers });

  if (isLoading) return <AdminLayout><div className="text-slate-400">جاري التحميل...</div></AdminLayout>;
  if (!stats) return <AdminLayout><div>No data</div></AdminLayout>;

  return (
    <AdminLayout>
      <h1 className="text-3xl font-bold text-white mb-8">نظرة عامة</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <StatCard title="إيرادات اليوم" value={formatEGP(stats.revenueToday)} icon={<DollarSign className="w-6 h-6 text-green-400" />} />
        <StatCard title="إيرادات الأسبوع" value={formatEGP(stats.revenueWeek)} icon={<TrendingUp className="w-6 h-6 text-emerald-400" />} />
        <StatCard title="إيرادات الشهر" value={formatEGP(stats.revenueMonth)} icon={<DollarSign className="w-6 h-6 text-teal-400" />} />
        <StatCard title="طلبات معلقة" value={stats.pendingPayments.toString()} icon={<AlertCircle className="w-6 h-6 text-amber-400" />} highlight />
      </div>

      <h2 className="text-xl font-bold text-white mb-6">إحصائيات الطلاب</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="إجمالي الطلاب" value={stats.totalUsers.toString()} icon={<Users className="w-6 h-6 text-blue-400" />} />
        <StatCard title="طلاب باشتراك نشط" value={stats.activeSubscribers.toString()} icon={<Users className="w-6 h-6 text-primary" />} />
        <StatCard title="طلاب غير مشتركين" value={stats.inactiveUsers.toString()} icon={<Users className="w-6 h-6 text-slate-500" />} />
      </div>
    </AdminLayout>
  );
}

function StatCard({ title, value, icon, highlight = false }: { title: string, value: string, icon: React.ReactNode, highlight?: boolean }) {
  return (
    <div className={`bg-black/40 border p-6 rounded-2xl ${highlight ? 'border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.1)]' : 'border-white/5'}`}>
      <div className="flex items-center gap-4 mb-4">
        <div className={`p-3 rounded-xl ${highlight ? 'bg-amber-500/20' : 'bg-white/5'}`}>
          {icon}
        </div>
        <span className="text-slate-400 font-medium">{title}</span>
      </div>
      <div className={`text-3xl font-extrabold ${highlight ? 'text-amber-400' : 'text-white'}`}>
        {value}
      </div>
    </div>
  );
}
