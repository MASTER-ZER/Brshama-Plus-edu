import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "../lib/auth.js";

const router = Router();

const SETUP_KEY = "brshama2025setup";

router.get("/setup", async (req, res) => {
  const { key } = req.query;

  if (key !== SETUP_KEY) {
    return res.status(403).send(`
      <html dir="rtl" style="font-family:Arial;background:#0a0a1a;color:#fff;padding:40px;text-align:center">
        <h2 style="color:#ef4444">❌ مفتاح غير صحيح</h2>
        <p>أضف <code>?key=brshama2025setup</code> في الرابط</p>
      </html>
    `);
  }

  try {
    const newPassword = "Admin@2025!";
    const hash = hashPassword(newPassword);

    const admins = [
      { email: "admin@brshama.com", fullName: "Admin" },
      { email: "unixonda@gmail.com", fullName: "Unixonda" },
      { email: "mohamedhany0114640@gmail.com", fullName: "Mohamed Hany" },
    ];

    const results: string[] = [];

    for (const admin of admins) {
      const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, admin.email));

      if (existing) {
        await db.update(usersTable)
          .set({ passwordHash: hash })
          .where(eq(usersTable.email, admin.email));
        results.push(`✅ تم تحديث باسورد: ${admin.email}`);
      } else {
        await db.insert(usersTable).values({
          email: admin.email,
          fullName: admin.fullName,
          role: "admin",
          passwordHash: hash,
          onboardingCompleted: true,
          isBanned: false,
        });
        results.push(`🆕 تم إنشاء حساب: ${admin.email}`);
      }
    }

    return res.send(`
      <html dir="rtl" style="font-family:'Cairo',Arial;background:#0a0a1a;color:#fff;padding:40px;text-align:center">
        <h1 style="color:#22c55e">✅ تم بنجاح!</h1>
        <div style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:24px;max-width:500px;margin:0 auto">
          <p style="color:#94a3b8;margin-bottom:16px">تم تحديث كلمات المرور في قاعدة البيانات:</p>
          ${results.map(r => `<p style="color:#86efac;margin:8px 0">${r}</p>`).join("")}
          <hr style="border-color:rgba(255,255,255,0.1);margin:20px 0"/>
          <p style="color:#fbbf24;font-weight:bold;font-size:18px">كلمة المرور الجديدة لكل الحسابات:</p>
          <p style="background:#1e3a5f;padding:12px 24px;border-radius:10px;font-size:22px;font-weight:900;letter-spacing:2px;color:#60a5fa;margin:12px 0">${newPassword}</p>
          <p style="color:#94a3b8;font-size:13px;margin-top:16px">اذهب الآن إلى صفحة الدخول واستخدم هذه البيانات</p>
        </div>
      </html>
    `);
  } catch (err: any) {
    return res.status(500).send(`
      <html dir="rtl" style="font-family:Arial;background:#0a0a1a;color:#fff;padding:40px;text-align:center">
        <h2 style="color:#ef4444">❌ حدث خطأ</h2>
        <pre style="color:#f87171;background:#1a0a0a;padding:16px;border-radius:8px;text-align:left">${err.message}</pre>
      </html>
    `);
  }
});

export default router;
