import { ReactNode, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { BookOpen, LogOut, User, Sun, Moon, Star } from "lucide-react";
import { useAuth, useAuthHeaders } from "@/hooks/use-auth";
import { useGetCurrentUser } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";

export function StudentLayout({ children, hideNav = false }: { children: ReactNode, hideNav?: boolean }) {
  const [, setLocation] = useLocation();
  const { token, logout, setUser } = useAuth();
  const headers = useAuthHeaders();

  const { data: user, isLoading, isError } = useGetCurrentUser({
    query: {
      enabled: !!token,
      retry: false,
    },
    ...headers
  });

  useEffect(() => {
    if (isError || (!token && !isLoading)) {
      logout();
    }
    if (user) {
      setUser(user);
      if (!user.onboardingCompleted && window.location.pathname !== "/onboarding") {
        setLocation("/onboarding");
      }
    }
  }, [user, isError, token, isLoading, setLocation, logout, setUser]);

  const { theme, setTheme } = useTheme();

  if (isLoading && token) {
    return <div className="min-h-screen flex items-center justify-center text-white">جاري التحميل...</div>;
  }

  const profilePhoto = (user as any)?.profilePhoto;

  return (
    <div className="min-h-screen relative flex flex-col font-sans dark:bg-[#0a0f1e] bg-slate-50 transition-colors" dir="rtl">
      {/* Dynamic Background Image */}
      <div
        className="fixed inset-0 z-[-1] bg-cover bg-center opacity-20 mix-blend-screen pointer-events-none"
        style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/hero-bg.png)` }}
      />

      {!hideNav && (
        <header className="sticky top-0 z-40 glass-panel border-b-0 border-white/10 rounded-b-3xl px-6 py-4 mx-4 mt-2 mb-6 flex items-center justify-between">
          <Link href="/home" className="flex items-center gap-3 group">
            <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Logo" className="w-10 h-10 group-hover:scale-110 transition-transform" />
            <h1 className="text-xl font-bold bg-gradient-to-l from-white to-white/70 bg-clip-text text-transparent hidden sm:block">
              برشامة بلس
            </h1>
          </Link>

          <nav className="flex items-center gap-4">
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="p-2 rounded-full text-white/60 hover:text-accent hover:bg-white/10 transition-colors"
              title="تبديل الوضع"
            >
              {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <div className="w-px h-8 bg-white/10" />
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-end hidden sm:flex">
                <span className="text-sm font-bold text-white">{user?.fullName || "طالب"}</span>
                <span className="text-xs text-white/50">{user?.grade || ""}</span>
              </div>
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt="صورة الملف الشخصي"
                  className="w-10 h-10 rounded-full object-cover border-2 border-primary/50"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-primary/20 border border-primary/50 flex items-center justify-center text-primary">
                  <User className="w-5 h-5" />
                </div>
              )}
              <button onClick={logout} className="p-2 text-white/50 hover:text-destructive transition-colors rounded-full hover:bg-white/5">
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </nav>
        </header>
      )}

      <main className={cn("flex-1", !hideNav && "container mx-auto px-4 pb-12")}>
        {children}
      </main>
    </div>
  );
}
