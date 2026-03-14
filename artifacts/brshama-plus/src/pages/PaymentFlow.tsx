import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { Upload, Copy, CheckCircle, Loader2, Lock, BookOpen, Tag, X } from "lucide-react";
import { useGetPaymentMethods, useCreatePaymentRequest, useConfirmPayment } from "@workspace/api-client-react";
import { useAuthHeaders } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { formatEGP } from "@/lib/utils";

export default function PaymentFlow() {
  // Support both /payment/:courseId and /payment/:courseId/:unitId
  const [, params1] = useRoute("/payment/:courseId/:unitId");
  const [, params2] = useRoute("/payment/:courseId");
  const params = params1 || params2;
  const courseId = parseInt(params?.courseId || "0");
  const unitId = params?.unitId ? parseInt(params.unitId) : undefined;

  const [, setLocation] = useLocation();
  const headers = useAuthHeaders();

  const [step, setStep] = useState(1);
  const [selectedMethodId, setSelectedMethodId] = useState<number | null>(null);
  const [paymentRequestId, setPaymentRequestId] = useState<number | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentLabel, setPaymentLabel] = useState<string>("");
  const [senderPhone, setSenderPhone] = useState("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  // Discount code
  const [discountCode, setDiscountCode] = useState("");
  const [discountData, setDiscountData] = useState<{ code: string; name: string; discountPercent: number } | null>(null);
  const [discountError, setDiscountError] = useState<string | null>(null);
  const [discountLoading, setDiscountLoading] = useState(false);

  const applyDiscount = async () => {
    if (!discountCode.trim()) return;
    setDiscountLoading(true);
    setDiscountError(null);
    try {
      const token = localStorage.getItem("auth_token");
      const res = await fetch("/api/payments/validate-code", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ code: discountCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "كود الخصم غير صحيح أو منتهي");
      setDiscountData(data);
    } catch (e: any) {
      setDiscountError(e?.message || "كود الخصم غير صحيح أو منتهي");
    } finally {
      setDiscountLoading(false);
    }
  };
  const removeDiscount = () => { setDiscountData(null); setDiscountCode(""); setDiscountError(null); };

  const { data: methods } = useGetPaymentMethods({ ...headers });
  const requestMutation = useCreatePaymentRequest({ ...headers });
  const confirmMutation = useConfirmPayment({ ...headers });

  const activeMethods = methods?.filter((m: any) => m.isActive) || [];

  const handleCopy = (number: string) => {
    navigator.clipboard.writeText(number);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleStep1Submit = async () => {
    if (!selectedMethodId) return;
    try {
      const res: any = await requestMutation.mutateAsync({
        data: {
          courseId, unitId, paymentMethodId: selectedMethodId,
          discountCode: discountData?.code,
        }
      });
      setPaymentRequestId(res.id);
      setPaymentAmount(res.amount || 0);
      setPaymentLabel(res.unitName ? `${res.courseName} — ${res.unitName}` : res.courseName || "");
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
      <div className="max-w-2xl mx-auto mt-10 px-4">

        {/* Progress indicator */}
        {step < 3 && (
          <div className="flex items-center justify-center gap-3 mb-8">
            {[1, 2].map(s => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm transition-all ${step >= s ? "bg-primary text-white shadow-[0_0_15px_rgba(14,165,233,0.5)]" : "bg-white/10 text-white/40"}`}>
                  {s}
                </div>
                {s < 2 && <div className={`w-16 h-0.5 ${step > s ? "bg-primary" : "bg-white/10"}`} />}
              </div>
            ))}
          </div>
        )}

        {/* Month label */}
        {unitId && step === 1 && (
          <div className="glass-card rounded-2xl p-4 mb-6 flex items-center gap-3 border border-primary/20">
            <div className="w-10 h-10 rounded-xl bg-primary/20 text-primary flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <p className="text-white/50 text-xs">اشتراك شهري</p>
              <p className="text-white font-bold">
                {unitId ? "جاري تحميل تفاصيل الشهر..." : "الكورس الكامل"}
              </p>
            </div>
          </div>
        )}

        <div className="glass-panel p-8 rounded-3xl">

          {/* STEP 1: Choose payment method */}
          {step === 1 && (
            <div className="space-y-8 animate-in fade-in zoom-in duration-500">
              <div className="text-center">
                <div className="w-14 h-14 bg-primary/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Lock className="w-7 h-7 text-primary" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">اختر طريقة الدفع</h2>
                <p className="text-white/60">قم بالتحويل لأحد الأرقام التالية ثم اضغط متابعة</p>
              </div>

              <div className="grid gap-4">
                {activeMethods.map((method: any) => (
                  <div
                    key={method.id}
                    onClick={() => setSelectedMethodId(method.id)}
                    className={`p-5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col sm:flex-row items-center justify-between gap-4 ${selectedMethodId === method.id
                      ? "bg-primary/20 border-primary text-white shadow-[0_0_15px_rgba(14,165,233,0.25)]"
                      : "bg-white/5 border-white/10 text-white/80 hover:bg-white/10 hover:border-white/20"
                      }`}
                  >
                    <div>
                      <h3 className="font-bold text-lg">{method.name}</h3>
                      <div className="text-2xl font-mono tracking-wider mt-1 text-white/80">{method.number}</div>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleCopy(method.number); }}
                      className="bg-black/30 hover:bg-black/50 px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm font-bold transition-colors shrink-0"
                    >
                      {isCopied ? <CheckCircle className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                      {isCopied ? "تم النسخ" : "نسخ الرقم"}
                    </button>
                  </div>
                ))}
              </div>

              {activeMethods.length === 0 && (
                <div className="text-center text-white/40 py-8">
                  لا توجد طرق دفع متاحة حالياً
                </div>
              )}

              {/* Discount Code */}
              <div className="border-t border-white/5 pt-5">
                <p className="text-white/50 text-sm mb-3 flex items-center gap-2"><Tag className="w-4 h-4" /> لديك كود خصم؟</p>
                {discountData ? (
                  <div className="flex items-center justify-between bg-green-500/10 border border-green-500/25 rounded-2xl px-4 py-3">
                    <div>
                      <p className="text-green-300 font-bold text-sm">{discountData.name}</p>
                      <p className="text-green-400/70 text-xs mt-0.5">خصم {discountData.discountPercent}% على السعر الكلي</p>
                    </div>
                    <button onClick={removeDiscount} className="text-red-400/70 hover:text-red-400 p-1.5 rounded-lg transition-colors">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={discountCode}
                      onChange={e => { setDiscountCode(e.target.value.toUpperCase()); setDiscountError(null); }}
                      onKeyDown={e => e.key === "Enter" && applyDiscount()}
                      placeholder="أدخل كود الخصم"
                      className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 font-mono text-sm uppercase focus:outline-none focus:border-primary/50"
                      dir="ltr"
                    />
                    <button
                      onClick={applyDiscount}
                      disabled={!discountCode.trim() || discountLoading}
                      className="bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white px-4 rounded-xl font-bold text-sm transition-all flex items-center gap-2"
                    >
                      {discountLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "تطبيق"}
                    </button>
                  </div>
                )}
                {discountError && (
                  <p className="text-red-400 text-xs mt-2 flex items-center gap-1.5">
                    <X className="w-3.5 h-3.5" /> {discountError}
                  </p>
                )}
              </div>

              <button
                onClick={handleStep1Submit}
                disabled={!selectedMethodId || requestMutation.isPending}
                className="btn-primary w-full text-lg flex justify-center items-center gap-2 py-4"
              >
                {requestMutation.isPending && <Loader2 className="w-5 h-5 animate-spin" />}
                لقد قمت بالتحويل، المتابعة
              </button>
            </div>
          )}

          {/* STEP 2: Upload screenshot */}
          {step === 2 && (
            <form onSubmit={handleStep2Submit} className="space-y-6 animate-in slide-in-from-right duration-500">
              <div className="text-center">
                <h2 className="text-2xl font-bold text-white mb-2">تأكيد الدفع</h2>
                {paymentLabel && (
                  <p className="text-accent font-bold text-lg mb-1">{paymentLabel}</p>
                )}
                {paymentAmount > 0 && (
                  <p className="text-white/60">المبلغ المطلوب: <span className="text-white font-bold">{formatEGP(paymentAmount)}</span></p>
                )}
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
                  maxLength={11}
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block text-white/80 text-sm font-bold mb-2">سكرين شوت التحويل</label>
                <label className="border-2 border-dashed border-white/20 rounded-2xl p-10 flex flex-col items-center justify-center gap-4 cursor-pointer hover:bg-white/5 transition-colors bg-black/20 hover:border-white/40">
                  <Upload className="w-10 h-10 text-white/50" />
                  <div className="text-center">
                    <span className="text-white font-bold block">{screenshot ? screenshot.name : "اضغط لرفع صورة التحويل"}</span>
                    <span className="text-white/40 text-sm mt-1 block">JPG, PNG — حتى 10 ميجا</span>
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
                className="btn-accent w-full text-lg flex justify-center items-center gap-2 py-4"
              >
                {confirmMutation.isPending && <Loader2 className="w-5 h-5 animate-spin" />}
                إرسال للتأكيد
              </button>
            </form>
          )}

          {/* STEP 3: Success */}
          {step === 3 && (
            <div className="text-center py-10 animate-in zoom-in duration-500">
              <div className="w-24 h-24 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_0_40px_rgba(34,197,94,0.3)]">
                <CheckCircle className="w-12 h-12 text-green-400" />
              </div>
              <h2 className="text-3xl font-bold text-white mb-4">تم إرسال طلبك بنجاح! 🎉</h2>
              <p className="text-white/70 text-lg mb-8 max-w-md mx-auto leading-relaxed">
                جاري مراجعة الدفع من قبل الإدارة. سيتم تفعيل {unitId ? "الشهر" : "المادة"} في حسابك خلال ساعات قليلة.
              </p>
              <button onClick={() => setLocation("/home")} className="btn-primary px-10 py-3.5 text-lg">
                العودة للصفحة الرئيسية
              </button>
            </div>
          )}

        </div>
      </div>
    </StudentLayout>
  );
}
