import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { User, Phone, GraduationCap, Loader2, Calendar } from "lucide-react";
import { useCompleteOnboarding } from "@workspace/api-client-react";
import { useAuthHeaders } from "@/hooks/use-auth";

const EGYPTIAN_GRADES = [
  "الصف الرابع الابتدائي", "الصف الخامس الابتدائي", "الصف السادس الابتدائي",
  "الأول الإعدادي", "الثاني الإعدادي", "الثالث الإعدادي",
  "الأول الثانوي", "الثاني الثانوي", "الثالث الثانوي"
];

const schema = z.object({
  fullName: z.string().min(8, "يرجى كتابة الاسم الرباعي"),
  age: z.coerce.number().min(8, "العمر غير صحيح").max(30, "العمر غير صحيح"),
  grade: z.string().min(1, "يرجى اختيار الصف"),
  semester: z.enum(["first", "second"]),
  phone: z.string().min(11, "رقم الهاتف يجب أن يكون 11 رقم"),
});

type FormData = z.infer<typeof schema>;

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const headers = useAuthHeaders();
  const completeMutation = useCompleteOnboarding({ ...headers });

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { semester: "first" }
  });

  const onSubmit = async (data: FormData) => {
    try {
      await completeMutation.mutateAsync({ data });
      setLocation("/home");
    } catch (err: any) {
      alert("حدث خطأ في تحديث البيانات");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden font-sans py-12">
      <div 
        className="absolute inset-0 z-[-2] bg-cover bg-center"
        style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/hero-bg.png)` }}
      />
      <div className="absolute inset-0 z-[-1] bg-black/40 backdrop-blur-md" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-2xl px-4"
      >
        <div className="glass-panel rounded-3xl p-8 lg:p-12 relative overflow-hidden">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-white mb-3">خطوة أخيرة لتجهيز حسابك ✨</h2>
            <p className="text-white/60">نحتاج لبعض المعلومات البسيطة لتقديم أفضل تجربة مخصصة لك</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div className="md:col-span-2">
                <label className="block text-white/80 text-sm font-bold mb-2">الاسم الرباعي</label>
                <div className="relative">
                  <User className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5" />
                  <input type="text" className="glass-input pr-12" placeholder="أحمد محمد محمود علي" {...register("fullName")} />
                </div>
                {errors.fullName && <p className="text-red-400 text-sm mt-1">{errors.fullName.message}</p>}
              </div>

              <div>
                <label className="block text-white/80 text-sm font-bold mb-2">العمر</label>
                <div className="relative">
                  <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5" />
                  <input type="number" className="glass-input pr-12" placeholder="15" {...register("age")} />
                </div>
                {errors.age && <p className="text-red-400 text-sm mt-1">{errors.age.message}</p>}
              </div>

              <div>
                <label className="block text-white/80 text-sm font-bold mb-2">رقم الهاتف الشخصي</label>
                <div className="relative">
                  <Phone className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5" />
                  <input type="tel" className="glass-input pr-12" placeholder="010XXXXXXXX" {...register("phone")} />
                </div>
                {errors.phone && <p className="text-red-400 text-sm mt-1">{errors.phone.message}</p>}
              </div>

              <div>
                <label className="block text-white/80 text-sm font-bold mb-2">الصف الدراسي</label>
                <div className="relative">
                  <GraduationCap className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5 z-10 pointer-events-none" />
                  <select className="glass-input pr-12 appearance-none" {...register("grade")}>
                    <option value="" className="text-black">اختر الصف</option>
                    {EGYPTIAN_GRADES.map(g => <option key={g} value={g} className="text-black">{g}</option>)}
                  </select>
                </div>
                {errors.grade && <p className="text-red-400 text-sm mt-1">{errors.grade.message}</p>}
              </div>

              <div>
                <label className="block text-white/80 text-sm font-bold mb-2">الفصل الدراسي</label>
                <div className="flex gap-4 bg-black/20 p-1 rounded-xl">
                  <label className="flex-1 cursor-pointer">
                    <input type="radio" value="first" className="peer sr-only" {...register("semester")} />
                    <div className="text-center py-2.5 rounded-lg text-white/70 peer-checked:bg-white/10 peer-checked:text-white peer-checked:font-bold transition-all">
                      التيرم الأول
                    </div>
                  </label>
                  <label className="flex-1 cursor-pointer">
                    <input type="radio" value="second" className="peer sr-only" {...register("semester")} />
                    <div className="text-center py-2.5 rounded-lg text-white/70 peer-checked:bg-white/10 peer-checked:text-white peer-checked:font-bold transition-all">
                      التيرم الثاني
                    </div>
                  </label>
                </div>
              </div>

            </div>

            <button 
              type="submit" 
              disabled={completeMutation.isPending}
              className="btn-primary w-full text-lg mt-8 flex justify-center items-center gap-2"
            >
              {completeMutation.isPending && <Loader2 className="w-5 h-5 animate-spin" />}
              ابدأ المذاكرة الآن
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
