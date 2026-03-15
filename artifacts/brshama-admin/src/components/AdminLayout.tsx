import { useAdminAuth } from "@/hooks/use-admin-auth";
import { useLocation } from "wouter";
import { useEffect } from "react";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  BookOpen,
  Wallet,
  LogOut,
  Menu,
  X,
  Trophy,
  Shield,
} from "lucide-react";
import { useState } from "react";

const NAV = [
  { href: "/", label: "لوحة التحكم", icon: LayoutDashboard },
  { href: "/payments", label: "طلبات الدفع", icon: CreditCard },
  { href: "/users", label: "الطلاب", icon: Users },
  { href: "/content", label: "إدارة المحتوى", icon: BookOpen },
  { href: "/competitions", label: "المسابقات", icon: Trophy },
  { href: "/payment-methods", label: "طرق الدفع", icon: Wallet },
  { href: "/admins", label: "المشرفين", icon: Shield },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { token, user, logout } = useAdminAuth();
  const [location, navigate] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!token) navigate("/login");
  }, [token]);

  if (!token) return null;

  return (
    <div className="min-h-screen flex bg-[#0d0d14]" dir="rtl">
      <aside
        className={`fixed inset-y-0 right-0 z-50 w-64 bg-[#111120] border-l border-white/5 flex flex-col transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-5 border-b border-white/5 flex items-center gap-3">
          <img src="/admin/logo.png" alt="برشامة بلس" className="h-12 w-12 object-contain rounded-xl" />
          <div>
            <div className="text-white font-extrabold text-base leading-tight">برشامة بلس</div>
            <div className="text-xs text-slate-500">لوحة التحكم</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = location === href || (href !== "/" && location.startsWith(href));
            return (
              <button
                key={href}
                onClick={() => { navigate(href); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                  active
                    ? "bg-primary/20 text-primary border border-primary/30"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/5">
          <div className="flex items-center gap-3 px-2 mb-3">
            <div className="w-8 h-8 rounded-full bg-primary/30 flex items-center justify-center text-primary font-bold text-sm">
              {user?.fullName?.[0] ?? "A"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white text-sm font-bold truncate">{user?.fullName ?? "المدير"}</div>
              <div className="text-xs text-slate-500 truncate">{user?.email}</div>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" /> تسجيل الخروج
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex-1 lg:mr-64 min-h-screen flex flex-col">
        <header className="sticky top-0 z-30 bg-[#0d0d14]/80 backdrop-blur border-b border-white/5 px-6 py-4 flex items-center justify-between lg:hidden">
          <span className="text-white font-bold">برشامة بلس</span>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-slate-400 hover:text-white">
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </header>
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
