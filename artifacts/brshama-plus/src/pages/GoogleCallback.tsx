import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Loader2, AlertCircle } from "lucide-react";

export default function GoogleCallback() {
  const [, setLocation] = useLocation();
  const { setToken } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const errParam = params.get("error");

    if (errParam) {
      setError("تم رفض طلب تسجيل الدخول بـ Google");
      return;
    }

    if (!code) {
      setError("لم يتم العثور على رمز التفعيل");
      return;
    }

    fetch("/api/auth/google/exchange", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    })
      .then(r => r.json())
      .then((data: { token?: string; user?: { onboardingCompleted?: boolean }; error?: string }) => {
        if (data.error || !data.token) {
          setError(data.error || "فشل تسجيل الدخول");
          return;
        }
        setToken(data.token);
        setLocation(data.user?.onboardingCompleted ? "/home" : "/onboarding");
      })
      .catch(() => setError("حدث خطأ في الاتصال بالسيرفر"));
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#080810]">
        <div className="glass-panel rounded-3xl p-10 text-center max-w-sm mx-4">
          <AlertCircle className="w-14 h-14 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">خطأ في تسجيل الدخول</h2>
          <p className="text-slate-400 mb-6">{error}</p>
          <button
            onClick={() => setLocation("/")}
            className="btn-primary px-8 py-3"
          >
            العودة لتسجيل الدخول
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#080810]">
      <div className="text-center">
        <Loader2 className="w-14 h-14 text-primary animate-spin mx-auto mb-4" />
        <p className="text-white font-bold text-xl">جاري تسجيل الدخول بـ Google...</p>
        <p className="text-slate-400 mt-2">لحظة من فضلك</p>
      </div>
    </div>
  );
}
