import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Mail, Lock, Loader2 } from "lucide-react";
import { useLoginUser, useRegisterUser } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";

const schema = z.object({
  email: z.string().email("البريد الإلكتروني غير صحيح"),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل"),
});

type FormData = z.infer<typeof schema>;

export default function Landing() {
  const [, setLocation] = useLocation();
  const { setToken } = useAuth();
  const [isLogin, setIsLogin] = useState(true);

  const loginMutation = useLoginUser();
  const registerMutation = useRegisterUser();

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      if (isLogin) {
        const res = await loginMutation.mutateAsync({ data });
        setToken(res.token);
        setLocation(res.user.onboardingCompleted ? "/home" : "/onboarding");
      } else {
        const res = await registerMutation.mutateAsync({ data });
        setToken(res.token);
        setLocation("/onboarding");
      }
    } catch (err: any) {
      alert(err.message || "حدث خطأ، يرجى المحاولة مرة أخرى");
    }
  };

  const isPending = loginMutation.isPending || registerMutation.isPending;

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden font-sans">
      <div 
        className="absolute inset-0 z-[-2] bg-cover bg-center"
        style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/hero-bg.png)` }}
      />
      <div className="absolute inset-0 z-[-1] bg-black/40 backdrop-blur-sm" />

      <div className="container mx-auto px-4 flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-24 min-h-screen py-12">
        
        {/* Branding Side */}
        <motion.div 
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="flex-1 text-center lg:text-right hidden md:block"
        >
          <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Logo" className="w-32 h-32 lg:w-48 lg:h-48 mb-8 drop-shadow-[0_0_30px_rgba(245,158,11,0.5)] mx-auto lg:mx-0" />
          <h1 className="text-5xl lg:text-7xl font-extrabold text-white mb-6 leading-tight drop-shadow-xl">
            ذاكر بذكاء مع <br/>
            <span className="bg-gradient-to-r from-accent to-yellow-200 bg-clip-text text-transparent">برشامة بلس</span>
          </h1>
          <p className="text-xl text-white/80 max-w-lg mx-auto lg:mx-0 leading-relaxed">
            المنصة التعليمية الأولى لطلاب مصر. تجربة مستخدم سلسة، مواد مشروحة ببساطة، وامتحانات ذكية تقيس مستواك بدقة.
          </p>
        </motion.div>

        {/* Auth Side */}
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="w-full max-w-md"
        >
          <div className="glass-panel rounded-3xl p-8 lg:p-10 relative overflow-hidden">
            {/* Subtle glow inside card */}
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-primary/40 rounded-full blur-[50px]" />
            <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-accent/30 rounded-full blur-[50px]" />

            <div className="relative z-10">
              <div className="flex bg-black/20 rounded-xl p-1 mb-8">
                <button 
                  onClick={() => setIsLogin(true)}
                  className={`flex-1 py-3 text-sm font-bold rounded-lg transition-all ${isLogin ? 'bg-white/10 text-white shadow-md' : 'text-white/50 hover:text-white'}`}
                >
                  تسجيل الدخول
                </button>
                <button 
                  onClick={() => setIsLogin(false)}
                  className={`flex-1 py-3 text-sm font-bold rounded-lg transition-all ${!isLogin ? 'bg-white/10 text-white shadow-md' : 'text-white/50 hover:text-white'}`}
                >
                  حساب جديد
                </button>
              </div>

              <h2 className="text-3xl font-bold text-white mb-8 text-center">
                {isLogin ? "مرحباً بعودتك 👋" : "ابدأ رحلتك معنا 🚀"}
              </h2>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div>
                  <div className="relative">
                    <Mail className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5" />
                    <input 
                      type="email" 
                      placeholder="البريد الإلكتروني" 
                      className="glass-input pr-12"
                      {...register("email")}
                    />
                  </div>
                  {errors.email && <p className="text-red-400 text-sm mt-1">{errors.email.message}</p>}
                </div>

                <div>
                  <div className="relative">
                    <Lock className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5" />
                    <input 
                      type="password" 
                      placeholder="كلمة المرور" 
                      className="glass-input pr-12"
                      {...register("password")}
                    />
                  </div>
                  {errors.password && <p className="text-red-400 text-sm mt-1">{errors.password.message}</p>}
                </div>

                <button 
                  type="submit" 
                  disabled={isPending}
                  className="btn-accent w-full text-lg mt-4 flex justify-center items-center gap-2"
                >
                  {isPending && <Loader2 className="w-5 h-5 animate-spin" />}
                  {isLogin ? "دخول" : "إنشاء حساب"}
                </button>
              </form>
            </div>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
