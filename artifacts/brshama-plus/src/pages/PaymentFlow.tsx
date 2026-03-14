import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { Upload, Copy, CheckCircle, Loader2 } from "lucide-react";
import { useGetPaymentMethods, useCreatePaymentRequest, useConfirmPayment } from "@workspace/api-client-react";
import { useAuthHeaders } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";

export default function PaymentFlow() {
  const [, params] = useRoute("/payment/:courseId");
  const courseId = parseInt(params?.courseId || "0");
  const [, setLocation] = useLocation();
  const headers = useAuthHeaders();

  const [step, setStep] = useState(1);
  const [selectedMethodId, setSelectedMethodId] = useState<number | null>(null);
  const [paymentRequestId, setPaymentRequestId] = useState<number | null>(null);
  const [senderPhone, setSenderPhone] = useState("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  const { data: methods } = useGetPaymentMethods({ ...headers });
  const requestMutation = useCreatePaymentRequest({ ...headers });
  const confirmMutation = useConfirmPayment({ ...headers });

  const activeMethods = methods?.filter(m => m.isActive) || [];

  const handleCopy = (number: string) => {
    navigator.clipboard.writeText(number);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleStep1Submit = async () => {
    if (!selectedMethodId) return;
    try {
      const res = await requestMutation.mutateAsync({ data: { courseId, paymentMethodId: selectedMethodId } });
      setPaymentRequestId(res.id);
      setStep(2);
    } catch {
      alert("حدث خطأ، حاول مرة أخرى");
    }
  };

  const handleStep2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentRequestId || !senderPhone || !screenshot) return;
    
    try {
      await confirmMutation.mutateAsync({
        data: { paymentRequestId, senderPhone, screenshot }
      });
      setStep(3);
    } catch {
      alert("فشل في رفع الصورة، تأكد من حجمها وحاول مجدداً");
    }
  };

  return (
    <StudentLayout>
      <div className="max-w-2xl mx-auto mt-10">
        <div className="glass-panel p-8 rounded-3xl">
          
          {step === 1 && (
            <div className="space-y-8 animate-in fade-in zoom-in duration-500">
              <div className="text-center">
                <h2 className="text-2xl font-bold text-white mb-2">اختر طريقة الدفع</h2>
                <p className="text-white/60">قم بالتحويل لأحد الأرقام التالية ثم اضغط متابعة</p>
              </div>

              <div className="grid gap-4">
                {activeMethods.map(method => (
                  <div 
                    key={method.id}
                    onClick={() => setSelectedMethodId(method.id)}
                    className={`p-5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col sm:flex-row items-center justify-between gap-4 ${
                      selectedMethodId === method.id 
                        ? 'bg-primary/20 border-primary text-white shadow-[0_0_15px_rgba(124,58,237,0.3)]' 
                        : 'bg-white/5 border-white/10 text-white/80 hover:bg-white/10'
                    }`}
                  >
                    <div>
                      <h3 className="font-bold text-lg">{method.name}</h3>
                      <div className="text-2xl font-mono tracking-wider mt-1">{method.number}</div>
                    </div>
                    
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleCopy(method.number); }}
                      className="bg-black/30 hover:bg-black/50 px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold transition-colors"
                    >
                      {isCopied ? <CheckCircle className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                      {isCopied ? "تم النسخ" : "نسخ الرقم"}
                    </button>
                  </div>
                ))}
              </div>

              <button 
                onClick={handleStep1Submit}
                disabled={!selectedMethodId || requestMutation.isPending}
                className="btn-primary w-full text-lg flex justify-center items-center gap-2"
              >
                {requestMutation.isPending && <Loader2 className="w-5 h-5 animate-spin" />}
                لقد قمت بالتحويل، المتابعة
              </button>
            </div>
          )}

          {step === 2 && (
            <form onSubmit={handleStep2Submit} className="space-y-6 animate-in slide-in-from-right duration-500">
              <div className="text-center">
                <h2 className="text-2xl font-bold text-white mb-2">تأكيد الدفع</h2>
                <p className="text-white/60">ارفع صورة من رسالة التحويل لنتمكن من تفعيل حسابك</p>
              </div>

              <div>
                <label className="block text-white/80 text-sm font-bold mb-2">رقم الموبايل المحول منه</label>
                <input 
                  type="text" 
                  required
                  value={senderPhone}
                  onChange={e => setSenderPhone(e.target.value)}
                  className="glass-input text-center text-xl tracking-widest" 
                  placeholder="010XXXXXXXX" 
                />
              </div>

              <div>
                <label className="block text-white/80 text-sm font-bold mb-2">سكرين شوت التحويل</label>
                <label className="border-2 border-dashed border-white/20 rounded-2xl p-10 flex flex-col items-center justify-center gap-4 cursor-pointer hover:bg-white/5 transition-colors bg-black/20">
                  <Upload className="w-10 h-10 text-white/50" />
                  <div className="text-center">
                    <span className="text-white font-bold block">{screenshot ? screenshot.name : "اضغط لرفع الصورة"}</span>
                    <span className="text-white/40 text-sm mt-1 block">JPG, PNG</span>
                  </div>
                  <input 
                    type="file" 
                    accept="image/*" 
                    required
                    className="hidden" 
                    onChange={e => setScreenshot(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              <button 
                type="submit" 
                disabled={confirmMutation.isPending || !screenshot}
                className="btn-accent w-full text-lg flex justify-center items-center gap-2"
              >
                {confirmMutation.isPending && <Loader2 className="w-5 h-5 animate-spin" />}
                إرسال للتأكيد
              </button>
            </form>
          )}

          {step === 3 && (
            <div className="text-center py-10 animate-in zoom-in duration-500">
              <div className="w-24 h-24 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-12 h-12 text-green-400" />
              </div>
              <h2 className="text-3xl font-bold text-white mb-4">تم إرسال طلبك بنجاح! 🎉</h2>
              <p className="text-white/70 text-lg mb-8 max-w-md mx-auto">
                جاري مراجعة الدفع من قبل الإدارة. سيتم تفعيل المادة تلقائياً في حسابك خلال 24 ساعة.
              </p>
              <button onClick={() => setLocation("/home")} className="btn-primary">
                العودة للصفحة الرئيسية
              </button>
            </div>
          )}

        </div>
      </div>
    </StudentLayout>
  );
}
