import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { Upload, Copy, CheckCircle, Loader2, Tag, X, Percent, Sparkles } from "lucide-react";
import { useGetPaymentMethods, useCreatePaymentRequest, useConfirmPayment } from "@workspace/api-client-react";
import { useAuthHeaders } from "@/hooks/use-auth";
import { StudentLayout } from "@/components/layout/StudentLayout";
import { motion, AnimatePresence } from "framer-motion";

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

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountPercent: number } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Payment info
  const [finalAmount, setFinalAmount] = useState<number | null>(null);
  const [originalAmount, setOriginalAmount] = useState<number | null>(null);
  const [freeEnrollment, setFreeEnrollment] = useState(false);

  const { data: methods } = useGetPaymentMethods({ ...headers });
  const requestMutation = useCreatePaymentRequest({ ...headers });
  const confirmMutation = useConfirmPayment({ ...headers });

  const activeMethods = methods?.filter(m => m.isActive) || [];

  const handleCopy = (number: string) => {
    navigator.clipboard.writeText(number);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const validateCoupon = async () => {
    if (!couponInput.trim()) return;
    setCouponLoading(true);
    setCouponError(null);
    try {
      const token = (headers as any).Authorization?.replace("Bearer ", "") || localStorage.getItem("auth_token");
      const res = await fetch("/api/payments/validate-coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ code: couponInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) { setCouponError(data.error || "كود غير صحيح"); return; }
      setAppliedCoupon(data);
      setCouponInput("");
    } catch {
      setCouponError("حدث خطأ، حاول مرة أخرى");
    } finally {
      setCouponLoading(false);
    }
  };

  const isCoupon100 = appliedCoupon?.discountPercent === 100;

  const handleStep1Submit = async () => {
    if (!selectedMethodId && !isCoupon100) return;
    try {
      const res = await requestMutation.mutateAsync({
        data: {
          courseId,
          paymentMethodId: isCoupon100 ? (activeMethods[0]?.id ?? 0) : selectedMethodId,
          couponCode: appliedCoupon?.code
        } as any
      });
      if ((res as any).freeEnrollment) {
        setFreeEnrollment(true);
        setStep(3);
        return;
      }
      setPaymentRequestId(res.id);
      setFinalAmount((res as any).amount ?? null);
      setOriginalAmount((res as any).originalAmount ?? null);
      setStep(2);
    } catch {
      alert("حدث خطأ، حاول مرة أخرى");
    }
  };

  const handleStep2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentRequestId || !senderPhone || !screenshot) return;
    try {
      await confirmMutation.mutateAsync({ data: { paymentRequestId, senderPhone, screenshot } });
      setStep(3);
    } catch {
      alert("فشل في رفع الصورة، تأكد من حجمها وحاول مجدداً");
    }
  };

  const discountAmount = originalAmount && appliedCoupon
    ? originalAmount * (appliedCoupon.discountPercent / 100)
    : 0;

  return (
    <StudentLayout>
      <div className="max-w-2xl mx-auto mt-6 px-2">
        {/* Steps indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {[1, 2, 3].map(s => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-black transition-all ${
                step >= s ? "bg-primary text-white shadow-lg shadow-primary/40" : "bg-white/10 text-white/40"
              }`}>
                {step > s ? <CheckCircle className="w-4 h-4" /> : s}
              </div>
              {s < 3 && <div className={`w-16 h-0.5 rounded-full transition-all ${step > s ? "bg-primary" : "bg-white/10"}`} />}
            </div>
          ))}
        </div>

        <div className="glass-panel p-6 md:p-8 rounded-3xl">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                className="space-y-6"
              >
                <div className="text-center">
                  <h2 className="text-2xl font-black text-white mb-1">اختر طريقة الدفع</h2>
                  <p className="text-white/50 text-sm">قم بالتحويل لأحد الأرقام التالية ثم اضغط متابعة</p>
                </div>

                {/* Coupon Section */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-white/70 text-sm font-bold">
                    <Tag className="w-4 h-4 text-amber-400" />
                    كود الخصم
                  </div>
                  {appliedCoupon ? (
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="flex items-center justify-between bg-green-500/10 border border-green-500/30 rounded-xl p-3"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
                          <Percent className="w-4 h-4 text-green-400" />
                        </div>
                        <div>
                          <div className="text-green-400 font-black text-sm font-mono">{appliedCoupon.code}</div>
                          <div className="text-green-300/70 text-xs">خصم {appliedCoupon.discountPercent}% ✓</div>
                        </div>
                      </div>
                      <button
                        onClick={() => setAppliedCoupon(null)}
                        className="text-white/30 hover:text-red-400 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </motion.div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        value={couponInput}
                        onChange={e => { setCouponInput(e.target.value.toUpperCase()); setCouponError(null); }}
                        onKeyDown={e => e.key === "Enter" && validateCoupon()}
                        placeholder="أدخل كود الخصم"
                        className="flex-1 bg-black/30 border border-white/10 rounded-xl px-3 py-2 text-white text-sm font-mono focus:outline-none focus:border-primary/50 transition-colors placeholder:text-white/30"
                      />
                      <button
                        onClick={validateCoupon}
                        disabled={!couponInput || couponLoading}
                        className="bg-amber-500/20 text-amber-400 border border-amber-400/30 hover:bg-amber-500/30 px-4 py-2 rounded-xl text-sm font-bold transition-colors disabled:opacity-40 flex items-center gap-1.5"
                      >
                        {couponLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        تطبيق
                      </button>
                    </div>
                  )}
                  {couponError && (
                    <p className="text-red-400 text-xs flex items-center gap-1">
                      <X className="w-3 h-3" /> {couponError}
                    </p>
                  )}
                </div>

                {/* Payment Methods — hidden when 100% coupon */}
                {!isCoupon100 && (
                  <div className="grid gap-3">
                    {activeMethods.map(method => (
                      <motion.div
                        key={method.id}
                        onClick={() => setSelectedMethodId(method.id)}
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.99 }}
                        className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between gap-4 ${
                          selectedMethodId === method.id
                            ? "bg-primary/20 border-primary text-white shadow-lg shadow-primary/20"
                            : "bg-white/5 border-white/10 text-white/80 hover:bg-white/8 hover:border-white/20"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg font-black ${
                            selectedMethodId === method.id ? "bg-primary/30" : "bg-white/10"
                          }`}>
                            💳
                          </div>
                          <div>
                            <h3 className="font-black text-sm">{method.name}</h3>
                            <div className="text-base font-mono tracking-wider mt-0.5 text-white/70">{method.number}</div>
                          </div>
                        </div>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleCopy(method.number); }}
                          className="bg-black/30 hover:bg-black/50 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-bold transition-colors shrink-0"
                        >
                          {isCopied ? <CheckCircle className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                          {isCopied ? "تم النسخ" : "نسخ"}
                        </button>
                      </motion.div>
                    ))}
                  </div>
                )}

                {isCoupon100 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-5 rounded-2xl bg-green-500/10 border border-green-500/30 text-center"
                  >
                    <div className="text-3xl mb-2">🎉</div>
                    <p className="text-green-400 font-black text-lg">الكورس مجاني 100%</p>
                    <p className="text-white/50 text-sm mt-1">اضغط زر التسجيل المجاني أدناه</p>
                  </motion.div>
                )}

                <button
                  onClick={handleStep1Submit}
                  disabled={(!selectedMethodId && !isCoupon100) || requestMutation.isPending}
                  className="btn-primary w-full text-base flex justify-center items-center gap-2"
                >
                  {requestMutation.isPending && <Loader2 className="w-5 h-5 animate-spin" />}
                  {isCoupon100 ? "تسجيل مجاني ✓" : "لقد قمت بالتحويل، المتابعة"}
                </button>
              </motion.div>
            )}

            {step === 2 && (
              <motion.form
                key="step2"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                onSubmit={handleStep2Submit}
                className="space-y-5"
              >
                <div className="text-center">
                  <h2 className="text-2xl font-black text-white mb-1">تأكيد الدفع</h2>
                  <p className="text-white/50 text-sm">ارفع صورة من رسالة التحويل لنتمكن من تفعيل حسابك</p>
                </div>

                {/* Amount Summary */}
                {finalAmount !== null && (
                  <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4">
                    <div className="text-center">
                      {originalAmount && appliedCoupon && (
                        <div className="flex items-center justify-center gap-2 mb-1">
                          <span className="text-white/40 line-through text-sm">{originalAmount} جنيه</span>
                          <span className="text-green-400 text-xs font-bold bg-green-400/10 px-2 py-0.5 rounded-full">
                            -{appliedCoupon.discountPercent}%
                          </span>
                        </div>
                      )}
                      <div className="text-3xl font-black text-white">
                        {Math.ceil(finalAmount)} <span className="text-lg text-white/50">جنيه</span>
                      </div>
                      {appliedCoupon && (
                        <div className="text-green-400 text-sm mt-1">وفّرت {Math.floor(discountAmount)} جنيه</div>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-white/70 text-sm font-bold mb-2">رقم الموبايل المحول منه</label>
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
                  <label className="block text-white/70 text-sm font-bold mb-2">سكرين شوت التحويل</label>
                  <label className="border-2 border-dashed border-white/20 hover:border-primary/40 rounded-2xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer hover:bg-white/5 transition-all bg-black/20">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${screenshot ? "bg-primary/20" : "bg-white/5"}`}>
                      {screenshot ? <CheckCircle className="w-7 h-7 text-primary" /> : <Upload className="w-7 h-7 text-white/40" />}
                    </div>
                    <div className="text-center">
                      <span className="text-white font-bold block text-sm">{screenshot ? screenshot.name : "اضغط لرفع الصورة"}</span>
                      <span className="text-white/30 text-xs mt-1 block">JPG, PNG</span>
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
                  className="btn-accent w-full text-base flex justify-center items-center gap-2"
                >
                  {confirmMutation.isPending && <Loader2 className="w-5 h-5 animate-spin" />}
                  إرسال للتأكيد
                </button>
              </motion.form>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-10"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", bounce: 0.5, delay: 0.1 }}
                  className="w-24 h-24 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6"
                >
                  <CheckCircle className="w-12 h-12 text-green-400" />
                </motion.div>
                <h2 className="text-3xl font-black text-white mb-3">
                  {freeEnrollment ? "تم التسجيل مجاناً! 🎉" : "تم إرسال طلبك! 🎉"}
                </h2>
                <p className="text-white/60 text-base mb-6 max-w-sm mx-auto leading-relaxed">
                  {freeEnrollment
                    ? "تم تسجيلك في المادة بنجاح بفضل كود الخصم 100%. يمكنك البدء الآن!"
                    : "جاري مراجعة الدفع من قبل الإدارة. سيتم تفعيل المادة تلقائياً خلال 24 ساعة."}
                </p>
                <div className="flex flex-col gap-3 items-center">
                  {!freeEnrollment && (
                    <button onClick={() => setLocation("/my-orders")} className="btn-primary w-full max-w-xs">
                      تتبع حالة طلبي
                    </button>
                  )}
                  <button onClick={() => setLocation("/home")} className={freeEnrollment ? "btn-primary w-full max-w-xs" : "text-white/40 hover:text-white/70 text-sm transition-colors"}>
                    العودة للصفحة الرئيسية
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </StudentLayout>
  );
}
