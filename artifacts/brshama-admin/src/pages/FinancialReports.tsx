import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { useAdminAuth } from "@/hooks/use-admin-auth";
import { BarChart2, Loader2, TrendingUp, CheckCircle, Clock, XCircle } from "lucide-react";

type MonthReport = {
  month: string;
  total: string;
  count: string;
  approved: string;
  pending: string;
  rejected: string;
};

export default function FinancialReports() {
  const { token } = useAdminAuth();
  const [reports, setReports] = useState<MonthReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/financial-reports", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(d => setReports(d.reports || []))
      .finally(() => setLoading(false));
  }, [token]);

  const totalRevenue = reports.reduce((acc, r) => acc + parseFloat(r.total || "0"), 0);
  const totalTxns    = reports.reduce((acc, r) => acc + parseInt(r.count || "0"), 0);

  return (
    <AdminLayout>
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center gap-2">
          <BarChart2 className="w-6 h-6 text-purple-500" />
          <h1 className="text-2xl font-bold">التقارير المالية الشهرية</h1>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <p className="text-gray-400 text-xs font-bold mb-1">إجمالي الإيرادات</p>
            <p className="text-2xl font-black text-white">{totalRevenue.toLocaleString("ar-EG")} ج</p>
            <div className="flex items-center gap-1 mt-1 text-green-400 text-xs">
              <TrendingUp className="w-3.5 h-3.5" /> جميع الأشهر
            </div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <p className="text-gray-400 text-xs font-bold mb-1">إجمالي المعاملات</p>
            <p className="text-2xl font-black text-white">{totalTxns.toLocaleString("ar-EG")}</p>
            <div className="flex items-center gap-1 mt-1 text-blue-400 text-xs">
              <BarChart2 className="w-3.5 h-3.5" /> منذ البداية
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20"><Loader2 className="w-8 h-8 animate-spin mx-auto text-purple-500" /></div>
        ) : reports.length === 0 ? (
          <div className="text-center py-20 text-gray-500">لا توجد بيانات مالية بعد</div>
        ) : (
          <div className="space-y-3">
            {reports.map(r => {
              const total = parseFloat(r.total || "0");
              const approved = parseInt(r.approved || "0");
              const pending  = parseInt(r.pending  || "0");
              const rejected = parseInt(r.rejected || "0");
              const count    = parseInt(r.count    || "0");
              const approvedPct = count > 0 ? Math.round((approved / count) * 100) : 0;

              const [year, month] = r.month.split("-");
              const monthNames = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
              const monthLabel = `${monthNames[parseInt(month) - 1]} ${year}`;

              return (
                <div key={r.month} className="bg-white/5 border border-white/10 rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-black text-white">{monthLabel}</h3>
                    <span className="text-lg font-black text-green-400">{total.toLocaleString("ar-EG")} ج</span>
                  </div>

                  {/* Progress bar */}
                  <div className="h-2 bg-white/10 rounded-full mb-3 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full transition-all"
                      style={{ width: `${approvedPct}%` }}
                    />
                  </div>

                  <div className="flex gap-4 text-xs">
                    <div className="flex items-center gap-1 text-green-400">
                      <CheckCircle className="w-3.5 h-3.5" />
                      {approved} مقبول
                    </div>
                    <div className="flex items-center gap-1 text-yellow-400">
                      <Clock className="w-3.5 h-3.5" />
                      {pending} معلق
                    </div>
                    <div className="flex items-center gap-1 text-red-400">
                      <XCircle className="w-3.5 h-3.5" />
                      {rejected} مرفوض
                    </div>
                    <div className="mr-auto text-gray-500">
                      {count} معاملة
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
