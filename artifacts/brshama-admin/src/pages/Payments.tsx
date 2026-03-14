import { useState } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { useAdminHeaders } from "@/hooks/use-admin-auth";
import {
  useGetPendingPayments, useApprovePayment, useRejectPayment,
  getGetPendingPaymentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatEGP } from "@/lib/utils";
import { Check, X, Image as ImageIcon, ExternalLink } from "lucide-react";

export default function Payments() {
  const headers = useAdminHeaders();
  const queryClient = useQueryClient();
  const { data: payments, isLoading } = useGetPendingPayments({ ...headers });
  const approveMutation = useApprovePayment({ ...headers });
  const rejectMutation = useRejectPayment({ ...headers });
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  const handleAction = async (id: number, type: "approve" | "reject") => {
    setBusy(id);
    try {
      if (type === "approve") await approveMutation.mutateAsync({ paymentId: id });
      else await rejectMutation.mutateAsync({ paymentId: id });
      queryClient.invalidateQueries({ queryKey: getGetPendingPaymentsQueryKey() });
    } catch { alert("حدث خطأ"); }
    finally { setBusy(null); }
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-white">طلبات الدفع المعلقة</h1>
        {payments?.length ? (
          <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 px-3 py-1.5 rounded-full text-sm font-bold">
            {payments.length} طلب
          </span>
        ) : null}
      </div>

      {isLoading ? (
        <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-20 bg-white/5 rounded-xl animate-pulse" />)}</div>
      ) : payments?.length === 0 ? (
        <div className="bg-black/40 border border-white/5 rounded-2xl p-16 text-center">
          <div className="text-5xl mb-4">✅</div>
          <div className="text-slate-400 font-medium">لا توجد طلبات دفع معلقة حالياً</div>
        </div>
      ) : (
        <div className="bg-black/40 border border-white/5 rounded-2xl overflow-auto">
          <table className="w-full text-right min-w-[700px]">
            <thead className="bg-white/5 text-slate-400 text-xs uppercase tracking-wider">
              <tr>
                <th className="p-4 font-medium">الطالب</th>
                <th className="p-4 font-medium">المادة</th>
                <th className="p-4 font-medium">المبلغ</th>
                <th className="p-4 font-medium">المحفظة / الرقم</th>
                <th className="p-4 font-medium">التاريخ</th>
                <th className="p-4 font-medium">الإثبات</th>
                <th className="p-4 font-medium">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {payments?.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.03] transition-colors">
                  <td className="p-4">
                    <div className="font-bold text-white text-sm">{p.studentName}</div>
                    <div className="text-xs text-slate-500">{p.studentPhone}</div>
                  </td>
                  <td className="p-4 text-slate-300 text-sm">{p.courseName}</td>
                  <td className="p-4 font-bold text-emerald-400">{formatEGP(p.amount)}</td>
                  <td className="p-4">
                    <div className="text-slate-300 text-sm">{p.paymentMethod}</div>
                    <div className="text-xs text-slate-500 font-mono" dir="ltr">{p.senderPhone}</div>
                  </td>
                  <td className="p-4 text-slate-500 text-xs">{new Date(p.createdAt).toLocaleDateString("ar-EG")}</td>
                  <td className="p-4">
                    <button
                      onClick={() => setSelectedImage(p.screenshotUrl)}
                      className="bg-primary/20 text-primary p-2 rounded-lg hover:bg-primary hover:text-white transition-colors"
                      title="عرض الإثبات"
                    >
                      <ImageIcon className="w-5 h-5" />
                    </button>
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleAction(p.id, "approve")}
                        disabled={busy === p.id}
                        className="bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white disabled:opacity-50 p-2 rounded-lg transition-colors"
                        title="قبول"
                      >
                        <Check className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleAction(p.id, "reject")}
                        disabled={busy === p.id}
                        className="bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white disabled:opacity-50 p-2 rounded-lg transition-colors"
                        title="رفض"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4"
          onClick={() => setSelectedImage(null)}
        >
          <div className="relative max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute -top-10 left-0 text-slate-400 hover:text-white flex items-center gap-2 text-sm"
            >
              <X className="w-4 h-4" /> إغلاق
            </button>
            <a href={selectedImage} target="_blank" rel="noopener noreferrer" className="absolute -top-10 right-0 text-slate-400 hover:text-primary flex items-center gap-2 text-sm">
              <ExternalLink className="w-4 h-4" /> فتح في تبويب جديد
            </a>
            <img src={selectedImage} alt="إثبات الدفع" className="w-full rounded-2xl object-contain max-h-[80vh] shadow-2xl" />
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
