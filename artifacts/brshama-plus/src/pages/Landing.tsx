import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { useGoogleLogin } from "@react-oauth/google";
import { useAuth } from "@/hooks/use-auth";

export default function Landing() {
  const [, setLocation] = useLocation();
  const { setToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loginWithGoogle = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setLoading(true);
      setError(null);
      try {
        const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        });
        const userInfo = await userInfoRes.json();
        const res = await fetch("/api/auth/google-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken: tokenResponse.access_token, userInfo }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.message || "حدث خطأ، يرجى المحاولة مرة أخرى");
          return;
        }
        setToken(data.token);
        setLocation(data.user.onboardingCompleted ? "/home" : "/onboarding");
      } catch {
        setError("حدث خطأ في الاتصال. يرجى المحاولة مرة أخرى.");
      } finally {
        setLoading(false);
      }
    },
    onError: () => {
      setError("فشل تسجيل الدخول بجوجل. يرجى المحاولة مرة أخرى.");
      setLoading(false);
    },
  });

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden font-sans" dir="rtl">
      <div
        className="absolute inset-0 z-[-2] bg-cover bg-center"
        style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/hero-bg.png)` }}
      />
      <div className="absolute inset-0 z-[-1] bg-black/50 backdrop-blur-sm" />

      <div className="container mx-auto px-4 flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-24 min-h-screen py-12">

        {/* Branding Side */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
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
          <div className="glass-panel rounded-3xl p-8 lg:p-12 relative overflow-hidden">
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-primary/40 rounded-full blur-[50px]" />
            <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-accent/30 rounded-full blur-[50px]" />

            <div className="relative z-10 text-center">
              <div className="flex items-center justify-center mb-6 md:hidden">
                <img
                  src={`${import.meta.env.BASE_URL}images/logo.png`}
                  alt="Logo"
                  className="w-16 h-16 drop-shadow-[0_0_20px_rgba(245,158,11,0.5)]"
                />
              </div>
              <h2 className="text-3xl font-extrabold text-white mb-3">أهلاً بك!</h2>
              <p className="text-white/60 mb-10 text-base">
                سجّل دخولك باستخدام حساب جوجل الخاص بك للبدء
              </p>

              {error && (
                <div className="bg-red-500/20 border border-red-500/40 text-red-300 rounded-xl px-4 py-3 mb-6 text-sm">
                  {error}
                </div>
              )}

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => loginWithGoogle()}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-50 text-gray-800 font-bold py-4 px-6 rounded-2xl transition-all duration-200 shadow-lg shadow-black/30 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="w-6 h-6 border-2 border-gray-400 border-t-primary rounded-full animate-spin" />
                ) : (
                  <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                )}
                <span className="text-lg">{loading ? "جارٍ التحقق..." : "تسجيل الدخول بجوجل"}</span>
              </motion.button>

              <p className="text-white/30 text-xs mt-8">
                بتسجيل دخولك، أنت توافق على شروط الاستخدام وسياسة الخصوصية
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
