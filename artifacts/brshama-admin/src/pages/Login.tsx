import { useState } from "react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("يرجى إدخال البريد الإلكتروني وكلمة المرور");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const apiBase = window.location.origin;
      const res = await fetch(`${apiBase}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      let data: any = {};
      try { data = await res.json(); } catch { /* ignore */ }

      if (!res.ok) {
        setError(data.error || data.message || `خطأ ${res.status}: بيانات غير صحيحة`);
        return;
      }

      if (!data.token) {
        setError("لم يتم استلام رمز التحقق من الخادم");
        return;
      }

      if (data.user?.role !== "admin") {
        setError("هذا الحساب ليس له صلاحيات الإدمن");
        return;
      }

      localStorage.setItem("admin_token", data.token);
      localStorage.setItem("admin_user", JSON.stringify(data.user));

      const base = import.meta.env.BASE_URL || "/admin/";
      window.location.href = base;
    } catch (err: any) {
      setError("فشل الاتصال بالخادم — تحقق من الإنترنت وحاول مرة أخرى");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #0a0a1a 0%, #0d0d2b 50%, #0a0a1a 100%)",
        fontFamily: "'Cairo', 'Segoe UI', sans-serif",
        padding: "16px",
      }}
    >
      <div style={{ width: "100%", maxWidth: "420px" }}>

        {/* Logo + Title */}
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="برشامة بلس"
            style={{ width: "88px", height: "88px", objectFit: "contain", margin: "0 auto 16px", display: "block", borderRadius: "20px", boxShadow: "0 0 40px rgba(0,184,255,0.3)" }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
          <h1 style={{ fontSize: "28px", fontWeight: 900, color: "#fff", margin: "0 0 6px" }}>برشامة بلس</h1>
          <p style={{ fontSize: "13px", color: "#8892a4", margin: 0 }}>لوحة التحكم الإدارية</p>
        </div>

        {/* Card */}
        <div style={{
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: "24px",
          padding: "36px 32px",
          backdropFilter: "blur(20px)",
          boxShadow: "0 24px 64px rgba(0,0,0,0.5)",
        }}>
          <h2 style={{ fontSize: "18px", fontWeight: 800, color: "#fff", margin: "0 0 24px" }}>تسجيل الدخول</h2>

          {/* Error Message */}
          {error && (
            <div style={{
              background: "rgba(239,68,68,0.12)",
              border: "1px solid rgba(239,68,68,0.3)",
              borderRadius: "12px",
              padding: "12px 16px",
              marginBottom: "20px",
              color: "#f87171",
              fontSize: "13px",
              lineHeight: 1.6,
              display: "flex",
              alignItems: "flex-start",
              gap: "8px",
            }}>
              <span style={{ flexShrink: 0, marginTop: "1px" }}>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>

            {/* Email */}
            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#8892a4", marginBottom: "8px" }}>
                البريد الإلكتروني
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="example@email.com"
                dir="ltr"
                style={{
                  width: "100%",
                  background: "rgba(0,0,0,0.4)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: "12px",
                  padding: "13px 16px",
                  color: "#fff",
                  fontSize: "14px",
                  outline: "none",
                  boxSizing: "border-box",
                  transition: "border-color 0.2s",
                }}
                onFocus={e => e.target.style.borderColor = "rgba(0,184,255,0.5)"}
                onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.12)"}
              />
            </div>

            {/* Password */}
            <div style={{ marginBottom: "24px" }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#8892a4", marginBottom: "8px" }}>
                كلمة المرور
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPass ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{
                    width: "100%",
                    background: "rgba(0,0,0,0.4)",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                    padding: "13px 16px",
                    paddingLeft: "48px",
                    color: "#fff",
                    fontSize: "14px",
                    outline: "none",
                    boxSizing: "border-box",
                    transition: "border-color 0.2s",
                  }}
                  onFocus={e => e.target.style.borderColor = "rgba(0,184,255,0.5)"}
                  onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.12)"}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{
                    position: "absolute",
                    left: "14px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#8892a4",
                    fontSize: "16px",
                    padding: "4px",
                    lineHeight: 1,
                  }}
                >
                  {showPass ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                background: loading ? "rgba(0,184,255,0.4)" : "linear-gradient(135deg, #00b8ff, #0066ff)",
                border: "none",
                borderRadius: "14px",
                padding: "15px",
                color: "#fff",
                fontSize: "15px",
                fontWeight: 800,
                cursor: loading ? "not-allowed" : "pointer",
                fontFamily: "inherit",
                boxShadow: loading ? "none" : "0 8px 24px rgba(0,184,255,0.3)",
                transition: "all 0.2s",
                letterSpacing: "0.5px",
              }}
            >
              {loading ? "⏳ جاري الدخول..." : "دخول →"}
            </button>
          </form>
        </div>

        <p style={{ textAlign: "center", color: "#4a5568", fontSize: "11px", marginTop: "20px" }}>
          للمدراء فقط • برشامة بلس © 2025
        </p>
      </div>
    </div>
  );
}
