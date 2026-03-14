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

  const handleGoogleLogin = () => {
    window.location.href = "/api/auth/google";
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
            ذاكر بذكاء مع <br />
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
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-primary/40 rounded-full blur-[50px]" />
            <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-accent/30 rounded-full blur-[50px]" />

            <div className="relative z-10">
              {/* Google Login Button — Primary */}
              <button
                onClick={handleGoogleLogin}
                className="w-full flex items-center justify-center gap-3 bg-white text-gray-800 font-bold py-4 px-6 rounded-2xl hover:bg-gray-100 transition-all shadow-lg mb-6 border border-white/20"
              >
                <svg width="22" height="22" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                تسجيل الدخول بـ Google
              </button>

              <div className="relative flex items-center my-5">
                <div className="flex-1 h-px bg-white/10" />
                <span className="px-4 text-white/40 text-sm">أو</span>
                <div className="flex-1 h-px bg-white/10" />
              </div>

              {/* Email/Password tabs */}
              <div className="flex bg-black/20 rounded-xl p-1 mb-6">
                <button
                  onClick={() => setIsLogin(true)}
                  className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all ${isLogin ? 'bg-white/10 text-white shadow-md' : 'text-white/50 hover:text-white'}`}
                >
                  تسجيل الدخول
                </button>
                <button
                  onClick={() => setIsLogin(false)}
                  className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all ${!isLogin ? 'bg-white/10 text-white shadow-md' : 'text-white/50 hover:text-white'}`}
                >
                  حساب جديد
                </button>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
                  className="btn-accent w-full text-lg flex justify-center items-center gap-2 py-3"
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
