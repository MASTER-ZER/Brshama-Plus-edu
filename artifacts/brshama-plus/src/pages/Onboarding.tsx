import { useState } from "react";
import { useLocation } from "wouter";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { User, Phone, GraduationCap, Loader2, Calendar, MapPin } from "lucide-react";
import { useCompleteOnboarding } from "@workspace/api-client-react";
import { useAuthHeaders } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

const BASE_GRADES = [
  { value: "الصف الرابع الابتدائي", tracks: [] },
  { value: "الصف الخامس الابتدائي", tracks: [] },
  { value: "الصف السادس الابتدائي", tracks: [] },
  { value: "الأول الإعدادي", tracks: [] },
  { value: "الثاني الإعدادي", tracks: [] },
  { value: "الثالث الإعدادي", tracks: [] },
  { value: "الأول الثانوي", tracks: [] },
  { value: "الثاني الثانوي", tracks: ["علمي", "أدبي"] },
  { value: "الثالث الثانوي", tracks: ["علمي رياضة", "علمي علوم", "أدبي"] },
];

const EGYPTIAN_GOVERNORATES = [
  "القاهرة", "الجيزة", "الإسكندرية", "الدقهلية", "البحيرة", "الفيوم",
  "الغربية", "الإسماعيلية", "المنوفية", "المنيا", "القليوبية", "الوادي الجديد",
  "السويس", "أسوان", "أسيوط", "بني سويف", "بورسعيد", "دمياط",
  "الشرقية", "جنوب سيناء", "كفر الشيخ", "مطروح", "الأقصر",
  "قنا", "شمال سيناء", "سوهاج", "البحر الأحمر"
];

const schema = z.object({
  fullName: z.string().min(8, "يرجى كتابة الاسم الرباعي"),
  birthDate: z.string().min(1, "يرجى اختيار تاريخ الميلاد"),
  gender: z.enum(["male", "female"], { message: "يرجى اختيار النوع" }),
  governorate: z.string().min(1, "يرجى اختيار المحافظة"),
  phone: z.string().min(11, "رقم الهاتف يجب أن يكون 11 رقم").max(11, "رقم الهاتف يجب أن يكون 11 رقم"),
  grade: z.string().min(1, "يرجى اختيار الصف"),
  semester: z.enum(["first", "second"]),
});

type FormData = z.infer<typeof schema>;

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const headers = useAuthHeaders();
  const completeMutation = useCompleteOnboarding({ ...headers });
  const [selectedBaseGrade, setSelectedBaseGrade] = useState("");
  const [selectedTrack, setSelectedTrack] = useState("");
  const [gradeError, setGradeError] = useState("");

  const { register, handleSubmit, control, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { semester: "first" }
  });

  const currentBaseGrade = BASE_GRADES.find(g => g.value === selectedBaseGrade);
  const needsTrack = currentBaseGrade && currentBaseGrade.tracks.length > 0;

  const handleBaseGradeChange = (value: string) => {
    setSelectedBaseGrade(value);
    setSelectedTrack("");
    setGradeError("");
    const gradeInfo = BASE_GRADES.find(g => g.value === value);
    if (gradeInfo && gradeInfo.tracks.length === 0) {
      setValue("grade", value);
    } else {
      setValue("grade", "");
    }
  };

  const handleTrackSelect = (track: string) => {
    setSelectedTrack(track);
    setGradeError("");
    setValue("grade", `${selectedBaseGrade} ${track}`);
  };

  const onSubmit = async (data: FormData) => {
    if (!data.grade) {
      setGradeError("يرجى اختيار الصف والشعبة");
      return;
    }
    try {
      await completeMutation.mutateAsync({ data });
      setLocation("/home");
    } catch {
      alert("حدث خطأ في تحديث البيانات");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden font-sans py-12">
      <div
        className="absolute inset-0 z-[-2] bg-cover bg-center"
        style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/hero-bg.png)` }}
      />
      <div className="absolute inset-0 z-[-1] bg-black/50 backdrop-blur-md" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-2xl px-4"
      >
        <div className="glass-panel rounded-3xl p-8 lg:p-12 relative overflow-hidden">
          <div className="text-center mb-10">
            <div className="text-5xl mb-4">✨</div>
            <h2 className="text-3xl font-bold text-white mb-3">خطوة أخيرة لتجهيز حسابك</h2>
            <p className="text-white/60">نحتاج لبعض المعلومات لتقديم أفضل تجربة مخصصة لك</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              {/* Full Name - full width */}
              <div className="md:col-span-2">
                <label className="block text-white/80 text-sm font-bold mb-2">الاسم الرباعي</label>
                <div className="relative">
                  <User className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5" />
                  <input
                    type="text"
                    className="glass-input pr-12"
                    placeholder="أحمد محمد محمود علي"
                    {...register("fullName")}
                  />
                </div>
                {errors.fullName && <p className="text-red-400 text-sm mt-1">{errors.fullName.message}</p>}
              </div>

              {/* Birth Date */}
              <div>
                <label className="block text-white/80 text-sm font-bold mb-2">تاريخ الميلاد</label>
                <div className="relative">
                  <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5 pointer-events-none z-10" />
                  <input
                    type="date"
                    className="glass-input pr-12"
                    max={new Date().toISOString().split("T")[0]}
                    min="1990-01-01"
                    {...register("birthDate")}
                    style={{ colorScheme: "dark" }}
                  />
                </div>
                {errors.birthDate && <p className="text-red-400 text-sm mt-1">{errors.birthDate.message}</p>}
              </div>

              {/* Phone */}
              <div>
                <label className="block text-white/80 text-sm font-bold mb-2">رقم الهاتف الشخصي</label>
                <div className="relative">
                  <Phone className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5" />
                  <input
                    type="tel"
                    className="glass-input pr-12"
                    placeholder="010XXXXXXXX"
                    maxLength={11}
                    {...register("phone")}
                    dir="ltr"
                  />
                </div>
                {errors.phone && <p className="text-red-400 text-sm mt-1">{errors.phone.message}</p>}
              </div>

              {/* Gender */}
              <div>
                <label className="block text-white/80 text-sm font-bold mb-2">النوع</label>
                <Controller
                  name="gender"
                  control={control}
                  render={({ field }) => (
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => field.onChange("male")}
                        className={cn(
                          "flex-1 py-3 rounded-xl border-2 font-bold transition-all flex items-center justify-center gap-2",
                          field.value === "male"
                            ? "bg-blue-500/20 border-blue-400 text-blue-300"
                            : "border-white/10 text-white/50 hover:border-white/30 hover:text-white/80"
                        )}
                      >
                        <span className="text-xl">👦</span> ذكر
                      </button>
                      <button
                        type="button"
                        onClick={() => field.onChange("female")}
                        className={cn(
                          "flex-1 py-3 rounded-xl border-2 font-bold transition-all flex items-center justify-center gap-2",
                          field.value === "female"
                            ? "bg-pink-500/20 border-pink-400 text-pink-300"
                            : "border-white/10 text-white/50 hover:border-white/30 hover:text-white/80"
                        )}
                      >
                        <span className="text-xl">👧</span> أنثى
                      </button>
                    </div>
                  )}
                />
                {errors.gender && <p className="text-red-400 text-sm mt-1">{errors.gender.message}</p>}
              </div>

              {/* Governorate */}
              <div>
                <label className="block text-white/80 text-sm font-bold mb-2">المحافظة</label>
                <div className="relative">
                  <MapPin className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5 z-10 pointer-events-none" />
                  <select className="glass-input pr-12 appearance-none" {...register("governorate")}>
                    <option value="" className="text-black bg-gray-900">اختر المحافظة</option>
                    {EGYPTIAN_GOVERNORATES.map(g => (
                      <option key={g} value={g} className="text-white bg-gray-900">{g}</option>
                    ))}
                  </select>
                </div>
                {errors.governorate && <p className="text-red-400 text-sm mt-1">{errors.governorate.message}</p>}
              </div>

              {/* Grade */}
              <div className="md:col-span-2">
                <label className="block text-white/80 text-sm font-bold mb-2">الصف الدراسي</label>
                <div className="relative mb-3">
                  <GraduationCap className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5 z-10 pointer-events-none" />
                  <select
                    className="glass-input pr-12 appearance-none"
                    value={selectedBaseGrade}
                    onChange={e => handleBaseGradeChange(e.target.value)}
                  >
                    <option value="" className="text-black bg-gray-900">اختر الصف</option>
                    {BASE_GRADES.map(g => (
                      <option key={g.value} value={g.value} className="text-white bg-gray-900">{g.value}</option>
                    ))}
                  </select>
                </div>
                {needsTrack && (
                  <div className="mt-2">
                    <p className="text-white/60 text-xs mb-2">اختر الشعبة:</p>
                    <div className="flex flex-wrap gap-2">
                      {currentBaseGrade?.tracks.map(track => (
                        <button
                          key={track}
                          type="button"
                          onClick={() => handleTrackSelect(track)}
                          className={cn(
                            "px-4 py-2 rounded-xl border-2 font-bold text-sm transition-all",
                            selectedTrack === track
                              ? "bg-primary/30 border-primary text-white"
                              : "border-white/10 text-white/60 hover:border-white/30 hover:text-white"
                          )}
                        >
                          {track}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {(errors.grade || gradeError) && (
                  <p className="text-red-400 text-sm mt-1">{errors.grade?.message || gradeError}</p>
                )}
              </div>

              {/* Semester */}
              <div className="md:col-span-2">
                <label className="block text-white/80 text-sm font-bold mb-2">الفصل الدراسي</label>
                <div className="flex gap-4 bg-black/20 p-1.5 rounded-xl border border-white/5">
                  <label className="flex-1 cursor-pointer">
                    <input type="radio" value="first" className="peer sr-only" {...register("semester")} />
                    <div className="text-center py-3 rounded-lg text-white/60 peer-checked:bg-white/10 peer-checked:text-white peer-checked:font-bold transition-all">
                      التيرم الأول
                    </div>
                  </label>
                  <label className="flex-1 cursor-pointer">
                    <input type="radio" value="second" className="peer sr-only" {...register("semester")} />
                    <div className="text-center py-3 rounded-lg text-white/60 peer-checked:bg-white/10 peer-checked:text-white peer-checked:font-bold transition-all">
                      التيرم الثاني
                    </div>
                  </label>
                </div>
              </div>

            </div>

            <button
              type="submit"
              disabled={completeMutation.isPending}
              className="btn-primary w-full text-lg mt-6 flex justify-center items-center gap-2 py-4"
            >
              {completeMutation.isPending && <Loader2 className="w-5 h-5 animate-spin" />}
              ابدأ المذاكرة الآن 🚀
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
