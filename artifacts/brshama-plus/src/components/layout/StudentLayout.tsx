import { ReactNode, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { BookOpen, LogOut, User, ShoppingBag } from "lucide-react";
import { useAuth, useAuthHeaders } from "@/hooks/use-auth";
import { useGetCurrentUser } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

export function StudentLayout({ children, hideNav = false }: { children: ReactNode, hideNav?: boolean }) {
  const [location, setLocation] = useLocation();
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

  if (isLoading && token) {
    return <div className="min-h-screen flex items-center justify-center text-white">جاري التحميل...</div>;
  }

  return (
    <div className="min-h-screen relative flex flex-col font-sans">
      
      {!hideNav && (
        <header className="sticky top-0 z-40 glass-panel border-b-0 border-white/10 rounded-b-3xl px-6 py-4 mx-4 mt-2 mb-6 flex items-center justify-between">
          <Link href="/home" className="flex items-center gap-3 group">
            <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Logo" className="w-10 h-10 group-hover:scale-110 transition-transform" />
            <h1 className="text-xl font-bold bg-gradient-to-l from-white to-white/70 bg-clip-text text-transparent">
              برشامة بلس
            </h1>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-4">
            {[
              { href: "/home", icon: BookOpen, label: "المواد" },
              { href: "/subscriptions", icon: ShoppingBag, label: "اشتراكاتي" },
            ].map(({ href, icon: Icon, label }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex flex-col items-center gap-1 transition-colors px-2",
                  location === href ? "text-primary" : "text-white/60 hover:text-white"
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs font-medium hidden sm:block">{label}</span>
              </Link>
            ))}
            <div className="w-px h-8 bg-white/10 mx-1" />
            <Link href="/profile" className="flex items-center gap-2 group">
              <div className="flex flex-col items-end hidden sm:flex">
                <span className="text-sm font-bold text-white group-hover:text-primary transition-colors">{user?.fullName?.split(" ")[0] || "طالب"}</span>
                <span className="text-xs text-white/50">{user?.grade?.replace("الصف", "").trim() || ""}</span>
              </div>
              <div className={cn(
                "w-10 h-10 rounded-full border overflow-hidden flex items-center justify-center transition-all",
                location === "/profile" ? "border-primary ring-2 ring-primary/30" : "border-primary/30 group-hover:border-primary"
              )}>
                {user?.avatarUrl ? (
                  <img src={`/api${user.avatarUrl}`} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <div className={cn("w-full h-full flex items-center justify-center", location === "/profile" ? "bg-primary/30 text-primary" : "bg-primary/10 text-primary")}>
                    <User className="w-5 h-5" />
                  </div>
                )}
              </div>
            </Link>
            <button onClick={logout} className="p-2 text-white/40 hover:text-red-400 transition-colors rounded-full hover:bg-white/5">
              <LogOut className="w-4 h-4" />
            </button>
          </nav>
        </header>
      )}

      <main className={cn("flex-1", !hideNav && "container mx-auto px-4 pb-12")}>
        {children}
      </main>
    </div>
  );
}
