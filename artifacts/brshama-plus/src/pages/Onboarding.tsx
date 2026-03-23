import { useState } from "react";
import { useLocation } from "wouter";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { useCompleteOnboarding } from "@workspace/api-client-react";
import { useAuthHeaders } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

/* ── Data ───────────────────────────────────────────────── */
const BASE_GRADES = [
  { value: "الصف الرابع الابتدائي",  tracks: [] },
  { value: "الصف الخامس الابتدائي", tracks: [] },
  { value: "الصف السادس الابتدائي", tracks: [] },
  { value: "الأول الإعدادي",        tracks: [] },
  { value: "الثاني الإعدادي",       tracks: [] },
  { value: "الثالث الإعدادي",       tracks: [] },
  { value: "الأول الثانوي",         tracks: [] },
  { value: "الثاني الثانوي",        tracks: ["علمي", "أدبي"] },
  { value: "الثالث الثانوي",        tracks: ["علمي رياضة", "علمي علوم", "أدبي"] },
  { value: "كلية / خريج",            tracks: [] },
];

const GOVERNORATES = [
  "القاهرة","الجيزة","الإسكندرية","الدقهلية","البحيرة","الفيوم","الغربية",
  "الإسماعيلية","المنوفية","المنيا","القليوبية","الوادي الجديد","السويس",
  "أسوان","أسيوط","بني سويف","بورسعيد","دمياط","الشرقية","جنوب سيناء",
  "كفر الشيخ","مطروح","الأقصر","قنا","شمال سيناء","سوهاج","البحر الأحمر",
];

const MONTHS = [
  "يناير","فبراير","مارس","أبريل","مايو","يونيو",
  "يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر",
];

const currentYear = new Date().getFullYear();
const YEARS  = Array.from({ length: 25 }, (_, i) => currentYear - 8 - i);
const DAYS   = Array.from({ length: 31 }, (_, i) => i + 1);

/* ── Schema ─────────────────────────────────────────────── */
const EDUCATION_TYPES = ["عام", "أزهر", "خاص", "منازل", "خدمات"];

const schema = z.object({
  fullName:      z.string().min(8, "يرجى كتابة الاسم الرباعي كاملاً"),
  birthDate:     z.string().min(1, "يرجى اختيار تاريخ الميلاد"),
  gender:        z.enum(["male", "female"], { message: "يرجى اختيار النوع" }),
  governorate:   z.string().min(1, "يرجى اختيار المحافظة"),
  phone:         z.string().min(11, "رقم الهاتف 11 رقم").max(11, "رقم الهاتف 11 رقم"),
  grade:         z.string().min(1, "يرجى اختيار الصف"),
  educationType: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

/* ── Styled Select ──────────────────────────────────────── */
function StyledSelect({ value, onChange, children, placeholder }: {
  value: string; onChange: (v: string) => void;
  children: React.ReactNode; placeholder?: string;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full appearance-none rounded-2xl px-4 py-3.5 text-sm font-bold focus:outline-none transition-all duration-200"
        style={{
          background: "rgba(255,255,255,0.06)",
          border: value ? "1.5px solid rgba(139,92,246,0.5)" : "1.5px solid rgba(255,255,255,0.1)",
          color: value ? "#fff" : "rgba(255,255,255,0.35)",
          boxShadow: value ? "0 0 12px rgba(139,92,246,0.15)" : "none",
        }}
      >
        {placeholder && <option value="" className="bg-[#0a0d1f] text-white/40">{placeholder}</option>}
        {children}
      </select>
      <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-white/30">
        <svg width="12" height="8" viewBox="0 0 12 8" fill="none">
          <path d="M1 1l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}

/* ── Text/Tel Input ─────────────────────────────────────── */
function StyledInput({ value, onChange, placeholder, type = "text", dir }: {
  value: string; onChange: (v: string) => void;
  placeholder?: string; type?: string; dir?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      dir={dir}
      className="w-full rounded-2xl px-4 py-3.5 text-sm font-bold focus:outline-none transition-all duration-200 placeholder-white/30"
      style={{
        background: "rgba(255,255,255,0.06)",
        border: value ? "1.5px solid rgba(139,92,246,0.5)" : "1.5px solid rgba(255,255,255,0.1)",
        color: "#fff",
        boxShadow: value ? "0 0 12px rgba(139,92,246,0.15)" : "none",
      }}
    />
  );
}

/* ── Field Wrapper ──────────────────────────────────────── */
function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-white/55 text-xs font-black tracking-wider uppercase">{label}</label>
      {children}
      {error && (
        <p className="text-red-400 text-xs font-bold flex items-center gap-1">
          <span>⚠</span> {error}
        </p>
      )}
    </div>
  );
}

/* ── Step indicator ─────────────────────────────────────── */
function StepDots({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex items-center gap-2 justify-center mb-6">
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          className="transition-all duration-400"
          style={{
            width: i === step ? 28 : 8,
            height: 8,
            borderRadius: 4,
            background: i === step
              ? "linear-gradient(90deg,#7c3aed,#ec4899)"
              : i < step ? "rgba(139,92,246,0.5)" : "rgba(255,255,255,0.12)",
          }}
        />
      ))}
    </div>
  );
}

/* ── Main Onboarding ────────────────────────────────────── */
export default function Onboarding() {
  const [, setLocation] = useLocation();
  const headers = useAuthHeaders();
  const completeMutation = useCompleteOnboarding({ ...headers });
  const [step, setStep] = useState(0);

  const [selectedBaseGrade, setSelectedBaseGrade] = useState("");
  const [selectedTrack, setSelectedTrack]         = useState("");
  const [gradeError, setGradeError]               = useState("");
  const [agreedToTerms, setAgreedToTerms]         = useState(false);
  const [termsError, setTermsError]               = useState(false);

  /* Birth date parts */
  const [birthDay,   setBirthDay]   = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthYear,  setBirthYear]  = useState("");

  const { register, handleSubmit, control, setValue, watch, trigger, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {},
    mode: "onTouched",
  });

  const watchedFullName    = watch("fullName");
  const watchedPhone       = watch("phone");
  const watchedGender      = watch("gender");
  const watchedGovernorate = watch("governorate");

  /* Keep birthDate field in sync */
  const updateBirthDate = (day: string, month: string, year: string) => {
    if (day && month && year) {
      const mm = String(MONTHS.indexOf(month) + 1).padStart(2, "0");
      const dd = String(day).padStart(2, "0");
      setValue("birthDate", `${year}-${mm}-${dd}`, { shouldValidate: true });
    } else {
      setValue("birthDate", "");
    }
  };

  const currentBaseGrade = BASE_GRADES.find(g => g.value === selectedBaseGrade);
  const needsTrack = currentBaseGrade && currentBaseGrade.tracks.length > 0;

  const handleBaseGradeChange = (value: string) => {
    setSelectedBaseGrade(value);
    setSelectedTrack("");
    setGradeError("");
    const g = BASE_GRADES.find(g => g.value === value);
    setValue("grade", g?.tracks.length === 0 ? value : "");
  };

  const handleTrackSelect = (track: string) => {
    setSelectedTrack(track);
    setGradeError("");
    setValue("grade", `${selectedBaseGrade} ${track}`);
  };

  const onSubmit = async (data: FormData) => {
    if (!data.grade) { setGradeError("يرجى اختيار الصف والشعبة"); return; }
    if (!agreedToTerms) { setTermsError(true); return; }
    setTermsError(false);
    try {
      const birthYear = data.birthDate ? new Date(data.birthDate).getFullYear() : currentYear;
      const age = currentYear - birthYear;
      await completeMutation.mutateAsync({ data: { ...data, semester: "" as any, age, educationType: data.educationType || "" } });
      setLocation("/home");
    } catch {
      alert("حدث خطأ في تحديث البيانات");
    }
  };

  const goNextStep = async () => {
    const valid = await trigger(["fullName", "phone", "gender", "birthDate", "governorate"]);
    if (valid) setStep(1);
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden font-sans py-8 px-4" dir="rtl">
      {/* Background */}
      <div className="absolute inset-0 bg-[#05071a]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_0%,rgba(124,58,237,0.25)_0%,transparent_65%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_80%,rgba(236,72,153,0.15)_0%,transparent_60%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(59,130,246,0.08)_0%,transparent_70%)]" />

      {/* Grid */}
      <div className="absolute inset-0 opacity-[0.03]"
        style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "50px 50px" }} />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 w-full max-w-lg"
      >
        {/* Card */}
        <div
          className="relative rounded-[32px] overflow-hidden"
          style={{
            background: "rgba(10,13,35,0.85)",
            backdropFilter: "blur(40px)",
            border: "1px solid rgba(255,255,255,0.09)",
            boxShadow: "0 24px 80px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06)",
          }}
        >
          {/* Top glow accent */}
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-purple-500/60 to-transparent" />
          <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-80 h-40 bg-purple-600/10 blur-3xl rounded-full" />

          <div className="relative p-7">
            {/* Header */}
            <div className="text-center mb-6">
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2, type: "spring", bounce: 0.5 }}
                className="text-5xl mb-3"
              >
                {step === 0 ? "👋" : "🎓"}
              </motion.div>
              <h2 className="text-2xl font-black text-white mb-1">
                {step === 0 ? "أهلاً بك!" : "معلوماتك الدراسية"}
              </h2>
              <p className="text-white/40 text-sm">
                {step === 0 ? "نحتاج بعض بيانات مختصرة عنك" : "اختر صفك ومحافظتك"}
              </p>
            </div>

            <StepDots step={step} total={2} />

            <form onSubmit={handleSubmit(onSubmit)}>
              <AnimatePresence mode="wait">
                {step === 0 && (
                  <motion.div
                    key="step0"
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-4"
                  >
                    {/* Full Name */}
                    <Field label="الاسم الرباعي" error={errors.fullName?.message}>
                      <Controller name="fullName" control={control}
                        render={({ field }) => (
                          <StyledInput value={field.value || ""} onChange={field.onChange} placeholder="أحمد محمد محمود علي" />
                        )} />
                    </Field>

                    {/* Phone */}
                    <Field label="رقم الهاتف" error={errors.phone?.message}>
                      <Controller name="phone" control={control}
                        render={({ field }) => (
                          <StyledInput value={field.value || ""} onChange={v => { if (/^\d{0,11}$/.test(v)) field.onChange(v); }}
                            placeholder="010XXXXXXXX" type="tel" dir="ltr" />
                        )} />
                    </Field>

                    {/* Birth Date — 3 inline selects */}
                    <Field label="تاريخ الميلاد" error={errors.birthDate?.message}>
                      <div className="grid grid-cols-3 gap-2">
                        {/* Year */}
                        <StyledSelect value={birthYear} onChange={v => { setBirthYear(v); updateBirthDate(birthDay, birthMonth, v); }} placeholder="السنة">
                          {YEARS.map(y => <option key={y} value={String(y)} className="bg-[#0a0d1f]">{y}</option>)}
                        </StyledSelect>
                        {/* Month */}
                        <StyledSelect value={birthMonth} onChange={v => { setBirthMonth(v); updateBirthDate(birthDay, v, birthYear); }} placeholder="الشهر">
                          {MONTHS.map(m => <option key={m} value={m} className="bg-[#0a0d1f]">{m}</option>)}
                        </StyledSelect>
                        {/* Day */}
                        <StyledSelect value={birthDay} onChange={v => { setBirthDay(v); updateBirthDate(v, birthMonth, birthYear); }} placeholder="اليوم">
                          {DAYS.map(d => <option key={d} value={String(d)} className="bg-[#0a0d1f]">{d}</option>)}
                        </StyledSelect>
                      </div>
                    </Field>

                    {/* Gender */}
                    <Field label="النوع" error={errors.gender?.message}>
                      <Controller name="gender" control={control}
                        render={({ field }) => (
                          <div className="grid grid-cols-2 gap-3">
                            {[
                              { v: "male",   l: "ذكر",  emoji: "👦", grad: "135deg,rgba(59,130,246,0.2),rgba(37,99,235,0.15)", border: "rgba(59,130,246,0.6)", text: "#93c5fd" },
                              { v: "female", l: "أنثى", emoji: "👧", grad: "135deg,rgba(236,72,153,0.2),rgba(219,39,119,0.15)", border: "rgba(236,72,153,0.6)", text: "#f9a8d4" },
                            ].map(({ v, l, emoji, grad, border, text }) => (
                              <button
                                key={v}
                                type="button"
                                onClick={() => field.onChange(v)}
                                className="py-3.5 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all duration-200"
                                style={{
                                  background: field.value === v ? `linear-gradient(${grad})` : "rgba(255,255,255,0.04)",
                                  border: `1.5px solid ${field.value === v ? border : "rgba(255,255,255,0.09)"}`,
                                  color: field.value === v ? text : "rgba(255,255,255,0.4)",
                                  boxShadow: field.value === v ? `0 0 16px ${border}40` : "none",
                                }}
                              >
                                <span className="text-lg">{emoji}</span> {l}
                              </button>
                            ))}
                          </div>
                        )} />
                    </Field>

                    {/* Continue */}
                    <motion.button
                      type="button"
                      onClick={goNextStep}
                      whileTap={{ scale: 0.98 }}
                      className="w-full py-4 rounded-2xl font-black text-white text-base mt-2 flex items-center justify-center gap-2"
                      style={{
                        background: "linear-gradient(135deg,#7c3aed,#ec4899)",
                        boxShadow: "0 0 30px rgba(124,58,237,0.4),0 4px 16px rgba(0,0,0,0.3)",
                      }}
                    >
                      التالي ← 
                    </motion.button>
                  </motion.div>
                )}

                {step === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-4"
                  >
                    {/* Governorate */}
                    <Field label="المحافظة" error={errors.governorate?.message}>
                      <Controller name="governorate" control={control}
                        render={({ field }) => (
                          <StyledSelect value={field.value || ""} onChange={field.onChange} placeholder="اختر المحافظة">
                            {GOVERNORATES.map(g => <option key={g} value={g} className="bg-[#0a0d1f]">{g}</option>)}
                          </StyledSelect>
                        )} />
                    </Field>

                    {/* Grade */}
                    <Field label="الصف الدراسي" error={errors.grade?.message || gradeError}>
                      <StyledSelect value={selectedBaseGrade} onChange={handleBaseGradeChange} placeholder="اختر الصف">
                        {BASE_GRADES.map(g => <option key={g.value} value={g.value} className="bg-[#0a0d1f]">{g.value}</option>)}
                      </StyledSelect>

                      <AnimatePresence>
                        {needsTrack && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-2"
                          >
                            <p className="text-white/40 text-xs mb-2 font-bold">اختر الشعبة</p>
                            <div className="flex flex-wrap gap-2">
                              {currentBaseGrade?.tracks.map(track => (
                                <button
                                  key={track}
                                  type="button"
                                  onClick={() => handleTrackSelect(track)}
                                  className="px-4 py-2.5 rounded-xl font-black text-sm transition-all duration-200"
                                  style={{
                                    background: selectedTrack === track ? "linear-gradient(135deg,rgba(124,58,237,0.3),rgba(236,72,153,0.2))" : "rgba(255,255,255,0.05)",
                                    border: `1.5px solid ${selectedTrack === track ? "rgba(124,58,237,0.7)" : "rgba(255,255,255,0.09)"}`,
                                    color: selectedTrack === track ? "#c4b5fd" : "rgba(255,255,255,0.45)",
                                  }}
                                >
                                  {track}
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </Field>


                    {/* Education Type */}
                    <Field label="نوع التعليم">
                      <Controller name="educationType" control={control}
                        render={({ field }) => (
                          <div className="flex flex-wrap gap-2">
                            {EDUCATION_TYPES.map(t => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => field.onChange(t)}
                                className="px-4 py-2.5 rounded-xl font-black text-sm transition-all duration-200"
                                style={{
                                  background: field.value === t ? "linear-gradient(135deg,rgba(124,58,237,0.3),rgba(236,72,153,0.2))" : "rgba(255,255,255,0.05)",
                                  border: `1.5px solid ${field.value === t ? "rgba(124,58,237,0.7)" : "rgba(255,255,255,0.09)"}`,
                                  color: field.value === t ? "#c4b5fd" : "rgba(255,255,255,0.45)",
                                }}
                              >{t}</button>
                            ))}
                          </div>
                        )} />
                    </Field>

                    {/* Terms checkbox */}
                    <button
                      type="button"
                      onClick={() => { setAgreedToTerms(v => !v); setTermsError(false); }}
                      className="flex items-start gap-3 w-full text-right"
                    >
                      <div className="mt-0.5 w-5 h-5 rounded flex items-center justify-center shrink-0 transition-all"
                        style={{
                          background: agreedToTerms ? "linear-gradient(135deg,#7c3aed,#ec4899)" : "rgba(255,255,255,0.06)",
                          border: `1.5px solid ${agreedToTerms ? "#7c3aed" : termsError ? "#f87171" : "rgba(255,255,255,0.15)"}`,
                        }}>
                        {agreedToTerms && <span className="text-white text-xs font-black">✓</span>}
                      </div>
                      <span className={`text-xs leading-relaxed ${termsError ? "text-red-400" : "text-white/40"}`}>
                        أوافق على <span className="text-purple-400 underline">سياسة الاستخدام</span> و<span className="text-purple-400 underline">سياسة الخصوصية</span> الخاصة بمنصة برشامة
                      </span>
                    </button>
                    {termsError && <p className="text-red-400 text-xs font-bold">⚠ يجب الموافقة على سياسة الاستخدام للمتابعة</p>}

                    {/* Action buttons */}
                    <div className="flex gap-3 mt-2">
                      <button
                        type="button"
                        onClick={() => setStep(0)}
                        className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center font-black text-white/50 hover:text-white transition-all"
                        style={{ background: "rgba(255,255,255,0.06)", border: "1.5px solid rgba(255,255,255,0.08)" }}
                      >
                        ←
                      </button>

                      <motion.button
                        type="submit"
                        disabled={completeMutation.isPending}
                        whileTap={{ scale: 0.98 }}
                        className="flex-1 py-4 rounded-2xl font-black text-white text-base flex items-center justify-center gap-2"
                        style={{
                          background: "linear-gradient(135deg,#7c3aed,#ec4899)",
                          boxShadow: "0 0 30px rgba(124,58,237,0.4),0 4px 16px rgba(0,0,0,0.3)",
                          opacity: completeMutation.isPending ? 0.7 : 1,
                        }}
                      >
                        {completeMutation.isPending ? (
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <>ابدأ المذاكرة الآن 🚀</>
                        )}
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </div>
        </div>

        {/* Bottom text */}
        <p className="text-center text-white/20 text-xs mt-4">
          بالمتابعة، أنت توافق على شروط الاستخدام وسياسة الخصوصية
        </p>
      </motion.div>
    </div>
  );
}
