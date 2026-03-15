import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { motion, useAnimation, useMotionValue, useTransform } from "framer-motion";
import { useGoogleLogin } from "@react-oauth/google";
import { useAuth } from "@/hooks/use-auth";
import { Sparkles, Star, Zap, BookOpen, Trophy, Users, Shield } from "lucide-react";

const PARTICLES = Array.from({ length: 30 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  y: Math.random() * 100,
  size: Math.random() * 3 + 1,
  duration: Math.random() * 10 + 8,
  delay: Math.random() * 5,
}));

// Stats loaded from API
type PlatformStats = { students: number; courses: number; competitions: number };

const FEATURES = [
  { icon: "🎯", title: "تعلّم ذكي", desc: "مناهج مُصمَّمة خصيصاً لطلاب مصر بأسلوب مبسَّط وممتع" },
  { icon: "⚡", title: "كويزات تفاعلية", desc: "اختبر نفسك وتتبّع تقدّمك في الوقت الفعلي" },
  { icon: "🏆", title: "تحديات ومسابقات", desc: "نافس زملاءك وارتقِ في الترتيب العالمي" },
];

function FloatingOrb({ x, y, size, color }: { x: number; y: number; size: number; color: string }) {
  return (
    <motion.div
      className="absolute rounded-full blur-3xl pointer-events-none"
      style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, background: color }}
      animate={{ x: [0, 30, -20, 0], y: [0, -40, 20, 0], scale: [1, 1.2, 0.9, 1] }}
      transition={{ duration: 12 + Math.random() * 8, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

function GlowingParticle({ x, y, size, duration, delay }: typeof PARTICLES[0]) {
  return (
    <motion.div
      className="absolute rounded-full bg-primary/60 pointer-events-none"
      style={{ left: `${x}%`, top: `${y}%`, width: size, height: size }}
      animate={{ opacity: [0, 1, 0], scale: [0, 1.5, 0], y: [0, -60] }}
      transition={{ duration, repeat: Infinity, delay, ease: "easeOut" }}
    />
  );
}

function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const timer = setInterval(() => {
      start += Math.ceil(to / 40);
      if (start >= to) { setCount(to); clearInterval(timer); }
      else setCount(start);
    }, 40);
    return () => clearInterval(timer);
  }, [to]);
  return <>{count}{suffix}</>;
}

export default function Landing() {
  const [, setLocation] = useLocation();
  const { setToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [platformStats, setPlatformStats] = useState<PlatformStats | null>(null);

  useEffect(() => {
    fetch("/api/stats")
      .then(r => r.json())
      .then(setPlatformStats)
      .catch(() => {});
  }, []);
  const cardRef = useRef<HTMLDivElement>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useTransform(mouseY, [-300, 300], [8, -8]);
  const rotateY = useTransform(mouseX, [-300, 300], [-8, 8]);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left - rect.width / 2);
    mouseY.set(e.clientY - rect.top - rect.height / 2);
    setMousePos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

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
        if (!res.ok) { setError(data.message || "حدث خطأ، يرجى المحاولة مرة أخرى"); return; }
        setToken(data.token);
        setLocation(data.user.onboardingCompleted ? "/home" : "/onboarding");
      } catch {
        setError("حدث خطأ في الاتصال. يرجى المحاولة مرة أخرى.");
      } finally {
        setLoading(false);
      }
    },
    onError: () => { setError("فشل تسجيل الدخول بجوجل."); setLoading(false); },
  });

  return (
    <div className="min-h-screen relative overflow-hidden font-sans bg-[#080b14]" dir="rtl">
      {/* Deep space background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,_rgba(124,58,237,0.3)_0%,_transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_100%_100%,_rgba(59,130,246,0.2)_0%,_transparent_60%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_0%_60%,_rgba(245,158,11,0.1)_0%,_transparent_50%)]" />

      {/* Grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "60px 60px" }}
      />

      {/* Floating orbs */}
      <FloatingOrb x={10} y={20} size={400} color="rgba(124,58,237,0.15)" />
      <FloatingOrb x={70} y={60} size={500} color="rgba(59,130,246,0.1)" />
      <FloatingOrb x={50} y={80} size={300} color="rgba(245,158,11,0.08)" />
      <FloatingOrb x={85} y={10} size={250} color="rgba(236,72,153,0.08)" />

      {/* Particles */}
      {PARTICLES.map(p => <GlowingParticle key={p.id} {...p} />)}

      {/* Mouse spotlight */}
      <motion.div
        className="fixed w-[500px] h-[500px] rounded-full pointer-events-none z-0"
        style={{
          background: "radial-gradient(circle, rgba(124,58,237,0.06) 0%, transparent 70%)",
          x: mousePos.x - 250,
          y: mousePos.y - 250,
        }}
        transition={{ type: "spring", damping: 30 }}
      />

      <div className="relative z-10 container mx-auto px-4 min-h-screen flex flex-col">
        {/* Top nav */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex items-center justify-between py-6"
        >
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute inset-0 rounded-2xl bg-primary/40 blur-xl" />
              <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Logo" className="relative w-10 h-10 rounded-2xl" />
            </div>
            <span className="text-white font-black text-lg">برشامة بلس</span>
          </div>
          <div className="hidden md:flex items-center gap-2 bg-white/5 border border-white/10 rounded-2xl px-4 py-2">
            <Shield className="w-4 h-4 text-primary" />
            <span className="text-white/60 text-sm">منصة تعليمية آمنة ومعتمدة</span>
          </div>
        </motion.div>

        {/* Main content */}
        <div className="flex-1 flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-16 py-8">

          {/* Left: Branding + Features */}
          <motion.div
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="flex-1 text-right hidden md:block"
          >
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3, type: "spring" }}
              className="inline-flex items-center gap-2 bg-primary/10 border border-primary/30 text-primary rounded-full px-4 py-2 text-sm font-bold mb-6"
            >
              <Sparkles className="w-4 h-4" />
              المنصة التعليمية رقم #1 في مصر
            </motion.div>

            <h1 className="text-5xl lg:text-6xl xl:text-7xl font-black text-white mb-6 leading-tight">
              ذاكر بذكاء
              <br />
              <span className="relative">
                <span className="bg-gradient-to-l from-primary via-violet-400 to-blue-400 bg-clip-text text-transparent">
                  مع برشامة بلس
                </span>
                <motion.div
                  className="absolute -bottom-2 left-0 right-0 h-1 bg-gradient-to-l from-primary to-blue-400 rounded-full"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.8, duration: 0.6 }}
                />
              </span>
            </h1>

            <p className="text-white/60 text-lg max-w-md leading-relaxed mb-8">
              المنصة التعليمية الأولى لطلاب مصر — مواد مشروحة بأسلوب Gen-Z، اختبارات ذكية، ومسابقات مثيرة
            </p>

            {/* Stats — real numbers from DB */}
            <div className="grid grid-cols-2 gap-3 mb-8 max-w-md">
              {[
                { icon: Users,    label: "طالب مسجّل",   value: platformStats ? platformStats.students.toLocaleString("ar-EG")    : "…" },
                { icon: BookOpen, label: "مادة تعليمية", value: platformStats ? platformStats.courses.toLocaleString("ar-EG")     : "…" },
                { icon: Trophy,   label: "مسابقة",        value: platformStats ? platformStats.competitions.toLocaleString("ar-EG") : "…" },
                { icon: Star,     label: "تقييم المنصة",  value: "4.9" },
              ].map((stat, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 + i * 0.1 }}
                  className="bg-white/5 border border-white/10 rounded-2xl p-3 flex items-center gap-3 hover:bg-white/8 transition-colors"
                >
                  <div className="w-8 h-8 bg-primary/15 rounded-xl flex items-center justify-center shrink-0">
                    <stat.icon className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <div className="text-white font-black text-sm">{stat.value}</div>
                    <div className="text-white/40 text-xs">{stat.label}</div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Features */}
            <div className="space-y-3 max-w-md">
              {FEATURES.map((f, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 + i * 0.12 }}
                  className="flex items-center gap-3 p-3 bg-white/3 hover:bg-white/6 border border-white/8 rounded-2xl transition-all group"
                >
                  <div className="text-2xl group-hover:scale-110 transition-transform">{f.icon}</div>
                  <div>
                    <div className="text-white font-bold text-sm">{f.title}</div>
                    <div className="text-white/40 text-xs">{f.desc}</div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Right: Auth Card */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="w-full max-w-sm"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <motion.div
              ref={cardRef}
              style={{ rotateX, rotateY, transformPerspective: 1000 }}
              className="relative"
            >
              {/* Card glow ring */}
              <div className="absolute -inset-[1px] rounded-[28px] bg-gradient-to-br from-primary/60 via-violet-500/40 to-blue-500/40 opacity-70 blur-sm" />
              <div className="absolute -inset-[3px] rounded-[30px] bg-gradient-to-br from-primary/20 via-violet-500/10 to-blue-500/20 blur-2xl" />

              <div className="relative bg-white/[0.06] backdrop-blur-2xl rounded-[26px] border border-white/10 p-8 overflow-hidden">
                {/* Inner glow spots */}
                <div className="absolute -top-16 -right-16 w-40 h-40 bg-primary/25 rounded-full blur-[40px]" />
                <div className="absolute -bottom-16 -left-16 w-40 h-40 bg-blue-500/15 rounded-full blur-[40px]" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-violet-500/5 rounded-full blur-3xl" />

                <div className="relative z-10">
                  {/* Logo (mobile only) + header */}
                  <div className="text-center mb-8">
                    <div className="md:hidden mb-5">
                      <div className="relative inline-block">
                        <div className="absolute inset-0 rounded-3xl bg-primary/50 blur-2xl scale-150" />
                        <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Logo" className="relative w-20 h-20 rounded-3xl mx-auto" />
                      </div>
                    </div>

                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 }}
                    >
                      <div className="flex items-center justify-center gap-2 mb-3">
                        <Zap className="w-5 h-5 text-amber-400" />
                        <span className="text-amber-400/80 text-xs font-bold tracking-widest uppercase">ابدأ رحلتك الآن</span>
                        <Zap className="w-5 h-5 text-amber-400" />
                      </div>
                      <h2 className="text-3xl font-black text-white mb-2 leading-tight">
                        أهلاً بك! 👋
                      </h2>
                      <p className="text-white/50 text-sm leading-relaxed">
                        سجّل دخولك بحساب جوجل وابدأ رحلتك التعليمية فوراً
                      </p>
                    </motion.div>
                  </div>

                  {/* Error */}
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="bg-red-500/15 border border-red-500/30 text-red-300 rounded-2xl px-4 py-3 mb-5 text-sm text-center"
                    >
                      {error}
                    </motion.div>
                  )}

                  {/* Google Login Button */}
                  <motion.button
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => loginWithGoogle()}
                    disabled={loading}
                    className="w-full relative group overflow-hidden bg-white hover:bg-gray-50 text-gray-800 font-black py-4 px-6 rounded-2xl transition-all duration-200 shadow-xl shadow-black/40 disabled:opacity-60 disabled:cursor-not-allowed mb-4"
                  >
                    {/* Shimmer effect */}
                    <div className="absolute inset-0 bg-gradient-to-l from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />

                    <div className="relative flex items-center justify-center gap-3">
                      {loading ? (
                        <div className="w-6 h-6 border-2 border-gray-300 border-t-primary rounded-full animate-spin" />
                      ) : (
                        <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" xmlns="http://www.w3.org/2000/svg">
                          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                        </svg>
                      )}
                      <span className="text-base">{loading ? "جارٍ التحقق..." : "متابعة بحساب جوجل"}</span>
                    </div>
                  </motion.button>

                  {/* Divider */}
                  <div className="relative flex items-center gap-3 mb-4">
                    <div className="flex-1 h-px bg-white/10" />
                    <span className="text-white/20 text-xs">آمن ومحمي بالكامل</span>
                    <div className="flex-1 h-px bg-white/10" />
                  </div>

                  {/* Trust badges */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { icon: "🔒", label: "بياناتك محمية" },
                      { icon: "⚡", label: "دخول فوري" },
                      { icon: "🆓", label: "مجاني للتجربة" },
                    ].map((b, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.7 + i * 0.1 }}
                        className="flex flex-col items-center gap-1 bg-white/5 rounded-xl p-2 border border-white/5"
                      >
                        <span className="text-lg">{b.icon}</span>
                        <span className="text-white/40 text-[10px] text-center">{b.label}</span>
                      </motion.div>
                    ))}
                  </div>

                  <p className="text-white/20 text-[10px] text-center mt-5">
                    بالمتابعة، أنت توافق على شروط الاستخدام وسياسة الخصوصية
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Floating badges around card */}
            <motion.div
              animate={{ y: [0, -8, 0], rotate: [-2, 2, -2] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-4 -right-6 bg-amber-400/10 border border-amber-400/30 text-amber-400 text-xs font-bold px-3 py-1.5 rounded-full backdrop-blur-sm hidden md:flex items-center gap-1.5"
            >
              <Trophy className="w-3 h-3" /> مسابقات أسبوعية
            </motion.div>
            <motion.div
              animate={{ y: [0, 8, 0], rotate: [2, -2, 2] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
              className="absolute -bottom-4 -left-6 bg-green-400/10 border border-green-400/30 text-green-400 text-xs font-bold px-3 py-1.5 rounded-full backdrop-blur-sm hidden md:flex items-center gap-1.5"
            >
              <Zap className="w-3 h-3" /> تجربة مجانية
            </motion.div>
          </motion.div>
        </div>

        {/* Bottom bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="py-4 text-center"
        >
          <p className="text-white/20 text-xs">
            برشامة بلس © 2025 — جميع الحقوق محفوظة
          </p>
        </motion.div>
      </div>
    </div>
  );
}
