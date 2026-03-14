import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useGetPendingPayments, useApprovePayment, useRejectPayment } from "@workspace/api-client-react";
import { useAuthHeaders } from "@/hooks/use-auth";
import { formatEGP } from "@/lib/utils";
import { Check, X, Image as ImageIcon } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetPendingPaymentsQueryKey } from "@workspace/api-client-react";

export default function AdminPayments() {
  const headers = useAuthHeaders();
  const queryClient = useQueryClient();
  const { data: payments, isLoading } = useGetPendingPayments({ ...headers });
  
  const approveMutation = useApprovePayment({ ...headers });
  const rejectMutation = useRejectPayment({ ...headers });

  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const handleAction = async (id: number, type: 'approve' | 'reject') => {
    try {
      if (type === 'approve') await approveMutation.mutateAsync({ paymentId: id });
      else await rejectMutation.mutateAsync({ paymentId: id });
      queryClient.invalidateQueries({ queryKey: getGetPendingPaymentsQueryKey() });
    } catch (e) {
      alert("حدث خطأ أثناء التنفيذ");
    }
  };

  return (
    <AdminLayout>
      <h1 className="text-3xl font-bold text-white mb-8">طلبات الدفع المعلقة</h1>
      
      {isLoading ? (
        <div className="text-slate-400">جاري التحميل...</div>
      ) : payments?.length === 0 ? (
        <div className="bg-black/40 border border-white/5 rounded-2xl p-10 text-center text-slate-400">
          لا توجد طلبات دفع معلقة حالياً
        </div>
      ) : (
        <div className="bg-black/40 border border-white/5 rounded-2xl overflow-hidden">
          <table className="w-full text-right">
            <thead className="bg-white/5 text-slate-400 text-sm">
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
              {payments?.map(p => (
                <tr key={p.id} className="hover:bg-white/5 transition-colors">
                  <td className="p-4">
                    <div className="font-bold text-white">{p.studentName}</div>
                    <div className="text-xs text-slate-500">{p.studentPhone}</div>
                  </td>
                  <td className="p-4 text-slate-300">{p.courseName}</td>
                  <td className="p-4 font-bold text-emerald-400">{formatEGP(p.amount)}</td>
                  <td className="p-4">
                    <div className="text-slate-300">{p.paymentMethod}</div>
                    <div className="text-xs text-slate-500">{p.senderPhone}</div>
                  </td>
                  <td className="p-4 text-slate-400 text-sm">{new Date(p.createdAt).toLocaleDateString('ar-EG')}</td>
                  <td className="p-4">
                    <button 
                      onClick={() => setSelectedImage(p.screenshotUrl)}
                      className="bg-primary/20 text-primary p-2 rounded-lg hover:bg-primary hover:text-white transition-colors"
                    >
                      <ImageIcon className="w-5 h-5" />
                    </button>
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2">
                      <button onClick={() => handleAction(p.id, 'approve')} className="bg-green-500/20 text-green-400 p-2 rounded-lg hover:bg-green-500 hover:text-white transition-colors" title="تفعيل">
                        <Check className="w-5 h-5" />
                      </button>
                      <button onClick={() => handleAction(p.id, 'reject')} className="bg-red-500/20 text-red-400 p-2 rounded-lg hover:bg-red-500 hover:text-white transition-colors" title="رفض">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" onClick={() => setSelectedImage(null)}>
          <img src={selectedImage} alt="Screenshot" className="max-w-full max-h-full rounded-lg object-contain" />
        </div>
      )}
    </AdminLayout>
  );
}
