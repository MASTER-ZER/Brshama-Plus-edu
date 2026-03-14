import { createContext, useContext, useState } from "react";

type AdminUser = { id: number; email: string; role: string; fullName?: string };

type AdminAuthContextType = {
  token: string | null;
  user: AdminUser | null;
  login: (token: string, user: AdminUser) => void;
  logout: () => void;
};

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setTokenState] = useState<string | null>(() => localStorage.getItem("admin_token"));
  const [user, setUser] = useState<AdminUser | null>(() => {
    const s = localStorage.getItem("admin_user");
    return s ? JSON.parse(s) : null;
  });

  const login = (newToken: string, newUser: AdminUser) => {
    localStorage.setItem("admin_token", newToken);
    localStorage.setItem("admin_user", JSON.stringify(newUser));
    setTokenState(newToken);
    setUser(newUser);
  };

  const logout = () => {
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_user");
    setTokenState(null);
    setUser(null);
  };

  return (
    <AdminAuthContext.Provider value={{ token, user, login, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  return ctx;
}

export function useAdminHeaders() {
  const token = localStorage.getItem("admin_token");
  return {
    request: {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    },
  };
}
