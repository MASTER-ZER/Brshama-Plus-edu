import { motion, AnimatePresence } from "framer-motion";
import { Download, X, Zap, Wifi, Bell } from "lucide-react";

interface Props {
  show: boolean;
  onInstall: () => void;
  onDismiss: () => void;
}

const FEATURES = [
  { icon: Zap, text: "تجربة أسرع بدون إعادة تحميل" },
  { icon: Wifi, text: "تصفح المحتوى بدون إنترنت" },
  { icon: Bell, text: "إشعارات لمتابعة دراستك" },
];

export function PWAInstallModal({ show, onInstall, onDismiss }: Props) {
  return (
    <AnimatePresence>
      {show && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onDismiss}
            className="fixed inset-0 z-[9998] bg-black/50"
            style={{ backdropFilter: "blur(8px)" }}
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, y: 80, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 60, scale: 0.95 }}
            transition={{ type: "spring", damping: 24, stiffness: 300 }}
            className="fixed bottom-0 left-0 right-0 z-[9999] mx-auto max-w-md px-4 pb-8"
            dir="rtl"
          >
            <div
              className="relative rounded-[28px] overflow-hidden p-6"
              style={{
                background: "rgba(255,255,255,0.07)",
                backdropFilter: "blur(40px) saturate(200%)",
                WebkitBackdropFilter: "blur(40px) saturate(200%)",
                border: "1px solid rgba(255,255,255,0.18)",
                boxShadow: "0 24px 80px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.12), 0 0 60px rgba(59,11,245,0.25)",
              }}
            >
              {/* Glow orbs */}
              <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full opacity-30 pointer-events-none"
                style={{ background: "radial-gradient(circle, #3b0ff5 0%, transparent 70%)", filter: "blur(30px)" }} />
              <div className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full opacity-20 pointer-events-none"
                style={{ background: "radial-gradient(circle, #00b4f5 0%, transparent 70%)", filter: "blur(30px)" }} />

              {/* Close button */}
              <button
                onClick={onDismiss}
                className="absolute top-4 left-4 w-8 h-8 rounded-full flex items-center justify-center text-white/40 hover:text-white/80 hover:bg-white/10 transition-all"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Logo + title */}
              <div className="flex items-center gap-4 mb-5">
                <motion.div
                  animate={{ boxShadow: ["0 0 20px rgba(59,11,245,0.5)", "0 0 40px rgba(59,11,245,0.8)", "0 0 20px rgba(59,11,245,0.5)"] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="w-16 h-16 rounded-2xl overflow-hidden shrink-0"
                  style={{ border: "1px solid rgba(255,255,255,0.2)" }}
                >
                  <img src="/images/logo.png" alt="Logo" className="w-full h-full object-cover" />
                </motion.div>
                <div>
                  <h2 className="text-xl font-black text-white leading-tight">
                    حمّل التطبيق الآن!
                  </h2>
                  <p className="text-white/50 text-sm mt-0.5">
                    برشامة بلس • مذاكرة أسرع وأسهل
                  </p>
                </div>
              </div>

              {/* Main message */}
              <p className="text-white/70 text-sm leading-relaxed mb-5 bg-white/5 rounded-2xl px-4 py-3 border border-white/10">
                حمّل تطبيق برشامة بلس الآن لمذاكرة أسرع وأسهل!
              </p>

              {/* Features */}
              <div className="space-y-2.5 mb-6">
                {FEATURES.map(({ icon: Icon, text }, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + i * 0.08 }}
                    className="flex items-center gap-3"
                  >
                    <div className="w-8 h-8 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-primary" />
                    </div>
                    <span className="text-white/70 text-sm">{text}</span>
                  </motion.div>
                ))}
              </div>

              {/* Install button */}
              <motion.button
                onClick={onInstall}
                whileTap={{ scale: 0.97 }}
                className="w-full py-3.5 rounded-2xl font-black text-white text-base flex items-center justify-center gap-2.5 relative overflow-hidden"
                style={{
                  background: "linear-gradient(135deg, #3b0ff5 0%, #00b4f5 100%)",
                  boxShadow: "0 8px 32px rgba(59,11,245,0.5), 0 0 0 1px rgba(255,255,255,0.1) inset",
                }}
              >
                <motion.div
                  className="absolute inset-0 bg-white/10"
                  animate={{ x: ["-100%", "200%"] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  style={{ skewX: "-20deg" }}
                />
                <Download className="w-5 h-5" />
                تثبيت التطبيق مجاناً
              </motion.button>

              <button onClick={onDismiss} className="w-full mt-2.5 py-2 text-white/30 hover:text-white/60 text-sm transition-colors">
                لاحقاً
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
