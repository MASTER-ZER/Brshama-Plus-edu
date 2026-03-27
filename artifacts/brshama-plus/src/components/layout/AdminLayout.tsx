import { ReactNode, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { LayoutDashboard, Users, CreditCard, BookOpen, LogOut, ShieldAlert } from "lucide-react";
import { useAuth, useAuthHeaders } from "@/hooks/use-auth";
import { useGetCurrentUser } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { path: "/admin", icon: LayoutDashboard, label: "لوحة التحكم" },
  { path: "/admin/payments", icon: CreditCard, label: "طلبات الدفع" },
  { path: "/admin/users", icon: Users, label: "الطلاب" },
  { path: "/admin/content", icon: BookOpen, label: "إدارة المحتوى" },
  { path: "/admin/payment-methods", icon: ShieldAlert, label: "طرق الدفع" },
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const { token, logout, setUser } = useAuth();
  const headers = useAuthHeaders();

  const { data: user, isLoading, isError } = useGetCurrentUser({
    query: { enabled: !!token, retry: false, queryKey: ["adminCurrentUser"] },
    ...headers
  });

  useEffect(() => {
    if (isError || (!token && !isLoading)) logout();
    if (user) {
      setUser(user);
      if (user.role !== "admin") setLocation("/home");
    }
  }, [user, isError, token, isLoading, setLocation, logout, setUser]);

  if (isLoading) return <div className="min-h-screen flex items-center justify-center text-white">جاري التحميل...</div>;
  if (!user || user.role !== "admin") return null;

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-slate-200 flex font-sans" dir="rtl">
      {/* Sidebar */}
      <aside className="w-64 bg-black/50 border-l border-white/5 flex flex-col">
        <div className="p-6 flex items-center gap-3 border-b border-white/5">
          <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Logo" className="w-8 h-8" />
          <h1 className="text-xl font-bold text-white tracking-tight">إدارة برشامة بلس</h1>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = location === item.path || (item.path !== '/admin' && location.startsWith(item.path));
            return (
              <Link 
                key={item.path} 
                href={item.path}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
                  isActive 
                    ? "bg-primary text-white shadow-lg shadow-primary/20" 
                    : "hover:bg-white/5 text-slate-400 hover:text-white"
                )}
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        
        <div className="p-4 border-t border-white/5">
          <button onClick={logout} className="flex items-center gap-3 w-full px-4 py-3 text-red-400 hover:bg-red-400/10 rounded-xl transition-colors">
            <LogOut className="w-5 h-5" />
            <span className="font-medium">تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8">
        {children}
      </main>
    </div>
  );
}
