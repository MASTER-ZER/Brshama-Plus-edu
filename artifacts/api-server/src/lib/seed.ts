import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "./auth.js";

export async function seedAdmin() {
  try {
    const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "mohamedhany0114640@gmail.com";
    const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Aa159357@#";

    const [existing] = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, ADMIN_EMAIL));

    if (!existing) {
      await db.insert(usersTable).values({
        email: ADMIN_EMAIL,
        passwordHash: hashPassword(ADMIN_PASSWORD),
        role: "admin",
        isBanned: false,
        onboardingCompleted: true,
        fullName: "مدير المنصة",
        phone: "01000000000",
      });
      console.log(`✅ Admin user created: ${ADMIN_EMAIL}`);
    } else {
      console.log(`ℹ️  Admin user already exists: ${ADMIN_EMAIL}`);
    }
  } catch (err) {
    console.error("⚠️  Failed to seed admin user:", err);
  }
}
