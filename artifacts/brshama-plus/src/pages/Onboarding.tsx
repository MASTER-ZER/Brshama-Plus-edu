import { useState } from "react";
import { useLocation } from "wouter";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { User, Phone, GraduationCap, Loader2, MapPin } from "lucide-react";
import { useCompleteOnboarding } from "@workspace/api-client-react";
import { useAuthHeaders } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

// ─── Grade branching config ───────────────────────────────────────────────────

const BASE_GRADES = [
  "الصف الرابع الابتدائي", "الصف الخامس الابتدائي", "الصف السادس الابتدائي",
  "الصف الأول الإعدادي", "الصف الثاني الإعدادي", "الصف الثالث الإعدادي",
  "الصف الأول الثانوي", "الصف الثاني الثانوي", "الصف الثالث الثانوي",
];

const TRACKS: Record<string, string[]> = {
  "الصف الثاني الثانوي": ["علمي", "أدبي"],
  "الصف الثالث الثانوي": ["علمي رياضة", "علمي علوم", "أدبي"],
};

const GOVERNORATES = [
  "القاهرة", "الجيزة", "الإسكندرية", "الدقهلية", "البحيرة", "الفيوم",
  "الغربية", "الإسماعيلية", "المنوفية", "المنيا", "القليوبية", "الوادي الجديد",
  "السويس", "أسوان", "أسيوط", "بني سويف", "بورسعيد", "دمياط",
  "الشرقية", "جنوب سيناء", "كفر الشيخ", "مطروح", "الأقصر",
  "قنا", "شمال سيناء", "سوهاج", "البحر الأحمر",
];

const schema = z.object({
  fullName: z.string().min(8, "يرجى كتابة الاسم الرباعي كاملاً"),
  phone: z.string().min(11).max(11, "رقم الهاتف يجب أن يكون 11 رقم"),
  gender: z.enum(["male", "female"], { message: "يرجى اختيار النوع" }),
  governorate: z.string().min(1, "يرجى اختيار المحافظة"),
  grade: z.string().min(1, "يرجى اختيار الصف الدراسي"),
  track: z.string().optional(),
  semester: z.enum(["first", "second"]),
});

type FormData = z.infer<typeof schema>;

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const headers = useAuthHeaders();
  const completeMutation = useCompleteOnboarding({ ...headers });
  const [selectedGrade, setSelectedGrade] = useState("");

  const { register, handleSubmit, control, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { semester: "first" },
  });

  const watchedGrade = watch("grade");
  const tracks = TRACKS[watchedGrade] || [];
  const needsTrack = tracks.length > 0;

  const onSubmit = async (data: FormData) => {
    try {
      // Combine grade + track into the grade field
      const fullGrade = needsTrack && data.track
        ? `${data.grade} - ${data.track}`
        : data.grade;

      await completeMutation.mutateAsync({
        data: {
          fullName: data.fullName,
          phone: data.phone,
          gender: data.gender,
          governorate: data.governorate,
          grade: fullGrade,
          semester: data.semester,
          birthDate: "", // kept for backward compat
        }
      });
      setLocation("/home");
    } catch {
      alert("حدث خطأ في حفظ البيانات، يرجى المحاولة مرة أخرى");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden font-sans py-12">
      <div
        className="absolute inset-0 z-[-2] bg-cover bg-center"
        style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/hero-bg.png)` }}
      />
      <div className="absolute inset-0 z-[-1] bg-black/60 backdrop-blur-md" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-2xl px-4"
      >
        <div className="glass-panel rounded-3xl p-8 lg:p-12 relative overflow-hidden">
          {/* Background glows */}
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/20 rounded-full blur-[80px] pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-accent/15 rounded-full blur-[80px] pointer-events-none" />

          <div className="relative z-10">
            <div className="text-center mb-10">
              <div className="text-5xl mb-4">✨</div>
              <h2 className="text-3xl font-bold text-white mb-2">أكمل بيانات حسابك</h2>
              <p className="text-white/60">نحتاج لبعض المعلومات لتقديم أفضل تجربة مخصصة لك</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

              {/* Full Name */}
              <div>
                <label className="block text-white/80 text-sm font-bold mb-2">الاسم الرباعي</label>
                <div className="relative">
                  <User className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 w-5 h-5" />
                  <input
                    type="text"
                    className="glass-input pr-12"
                    placeholder="أحمد محمد محمود علي"
                    {...register("fullName")}
                  />
                </div>
                {errors.fullName && <p className="text-red-400 text-xs mt-1.5">{errors.fullName.message}</p>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Phone */}
                <div>
                  <label className="block text-white/80 text-sm font-bold mb-2">رقم الهاتف</label>
                  <div className="relative">
                    <Phone className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 w-5 h-5" />
                    <input
                      type="tel"
                      className="glass-input pr-12"
                      placeholder="010XXXXXXXX"
                      maxLength={11}
                      dir="ltr"
                      {...register("phone")}
                    />
                  </div>
                  {errors.phone && <p className="text-red-400 text-xs mt-1.5">{errors.phone.message}</p>}
                </div>

                {/* Governorate */}
                <div>
                  <label className="block text-white/80 text-sm font-bold mb-2">المحافظة</label>
                  <div className="relative">
                    <MapPin className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 w-5 h-5 z-10 pointer-events-none" />
                    <select className="glass-input pr-12 appearance-none" {...register("governorate")}>
                      <option value="" className="bg-gray-900">اختر المحافظة</option>
                      {GOVERNORATES.map(g => (
                        <option key={g} value={g} className="bg-gray-900">{g}</option>
                      ))}
                    </select>
                  </div>
                  {errors.governorate && <p className="text-red-400 text-xs mt-1.5">{errors.governorate.message}</p>}
                </div>
              </div>

              {/* Gender */}
              <div>
                <label className="block text-white/80 text-sm font-bold mb-2">النوع</label>
                <Controller
                  name="gender"
                  control={control}
                  render={({ field }) => (
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { value: "male", emoji: "👦", label: "ذكر", activeClass: "bg-blue-500/20 border-blue-400 text-blue-300" },
                        { value: "female", emoji: "👧", label: "أنثى", activeClass: "bg-pink-500/20 border-pink-400 text-pink-300" },
                      ].map(({ value, emoji, label, activeClass }) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => field.onChange(value)}
                          className={cn(
                            "py-4 rounded-xl border-2 font-bold transition-all flex items-center justify-center gap-2 text-lg",
                            field.value === value ? activeClass : "border-white/10 text-white/50 hover:border-white/30"
                          )}
                        >
                          <span>{emoji}</span> {label}
                        </button>
                      ))}
                    </div>
                  )}
                />
                {errors.gender && <p className="text-red-400 text-xs mt-1.5">{errors.gender.message}</p>}
              </div>

              {/* Grade */}
              <div>
                <label className="block text-white/80 text-sm font-bold mb-2">
                  <GraduationCap className="inline w-4 h-4 ml-1 text-primary" />
                  الصف الدراسي
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {BASE_GRADES.map(g => {
                    const isSelected = watchedGrade === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => { setValue("grade", g); setValue("track", undefined); }}
                        className={cn(
                          "py-2.5 px-3 rounded-xl border text-xs font-bold transition-all leading-tight",
                          isSelected ? "bg-primary/30 border-primary text-white shadow-[0_0_15px_rgba(14,165,233,0.3)]"
                            : "border-white/10 text-white/50 hover:border-white/30 hover:text-white/80"
                        )}
                      >
                        {g.replace("الصف ", "")}
                      </button>
                    );
                  })}
                </div>
                {errors.grade && <p className="text-red-400 text-xs mt-1.5">{errors.grade.message}</p>}
              </div>

              {/* Track (conditional — 2nd and 3rd year secondary) */}
              <AnimatePresence>
                {needsTrack && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <label className="block text-white/80 text-sm font-bold mb-2">الشعبة</label>
                    <Controller
                      name="track"
                      control={control}
                      render={({ field }) => (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {tracks.map(track => (
                            <button
                              key={track}
                              type="button"
                              onClick={() => field.onChange(track)}
                              className={cn(
                                "py-3 px-4 rounded-xl border-2 font-bold transition-all",
                                field.value === track
                                  ? "bg-accent/20 border-accent text-accent"
                                  : "border-white/10 text-white/50 hover:border-accent/40 hover:text-white/80"
                              )}
                            >
                              {track}
                            </button>
                          ))}
                        </div>
                      )}
                    />
                    {errors.track && <p className="text-red-400 text-xs mt-1.5">يرجى اختيار الشعبة</p>}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Semester */}
              <div>
                <label className="block text-white/80 text-sm font-bold mb-2">الفصل الدراسي الحالي</label>
                <div className="flex gap-3 bg-black/20 p-1.5 rounded-xl border border-white/5">
                  {[
                    { value: "first", label: "الترم الأول" },
                    { value: "second", label: "الترم الثاني" },
                  ].map(({ value, label }) => (
                    <label key={value} className="flex-1 cursor-pointer">
                      <input type="radio" value={value} className="peer sr-only" {...register("semester")} />
                      <div className="text-center py-3 rounded-lg text-white/60 peer-checked:bg-primary/30 peer-checked:text-white peer-checked:font-bold transition-all border border-transparent peer-checked:border-primary/40">
                        {label}
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={completeMutation.isPending}
                className="btn-primary w-full text-lg mt-4 flex justify-center items-center gap-2 py-4"
              >
                {completeMutation.isPending && <Loader2 className="w-5 h-5 animate-spin" />}
                ابدأ المذاكرة الآن 🚀
              </button>
            </form>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
