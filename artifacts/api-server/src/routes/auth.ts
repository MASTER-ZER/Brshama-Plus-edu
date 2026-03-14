import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq, or } from "drizzle-orm";
import { hashPassword, verifyPassword, generateToken } from "../lib/auth.js";
import { authenticate, AuthRequest } from "../middlewares/authenticate.js";
import multer from "multer";
import path from "path";
import fs from "fs";

const router = Router();

// Avatar upload setup
const avatarDir = "/tmp/uploads/avatars";
if (!fs.existsSync(avatarDir)) fs.mkdirSync(avatarDir, { recursive: true });
const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, avatarDir),
  filename: (_req, file, cb) => cb(null, `avatar_${Date.now()}${path.extname(file.originalname)}`),
});
const avatarUpload = multer({ storage: avatarStorage, limits: { fileSize: 5 * 1024 * 1024 } });

// ─── Google OAuth ──────────────────────────────────────────────────────────────

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;
const GOOGLE_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || "https://brshama-plus-education.replit.app/auth/google/callback";

// Step 1: redirect to Google consent screen
router.get("/google", (_req, res) => {
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: GOOGLE_REDIRECT_URI,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "select_account",
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});

// Step 2: exchange code for JWT (called by frontend callback page)
router.post("/google/exchange", async (req, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: "Missing code" });

  try {
    // Exchange code for tokens
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: GOOGLE_REDIRECT_URI,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json() as { id_token?: string; access_token?: string; error?: string };
    if (tokenData.error) return res.status(400).json({ error: tokenData.error });

    // Get user info
    const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await userInfoRes.json() as { sub: string; email: string; name?: string; picture?: string };

    if (!profile.sub || !profile.email) {
      return res.status(400).json({ error: "Failed to get Google profile" });
    }

    // Find or create user
    let [user] = await db.select().from(usersTable)
      .where(or(eq(usersTable.googleId, profile.sub), eq(usersTable.email, profile.email.toLowerCase())));

    const isNewUser = !user;

    if (!user) {
      [user] = await db.insert(usersTable).values({
        email: profile.email.toLowerCase(),
        passwordHash: "",
        googleId: profile.sub,
        role: "student",
        isBanned: false,
        onboardingCompleted: false,
        fullName: profile.name || null,
      }).returning();
    } else if (!user.googleId) {
      // Link existing account to Google
      [user] = await db.update(usersTable)
        .set({ googleId: profile.sub })
        .where(eq(usersTable.id, user.id))
        .returning();
    }

    if (user.isBanned) {
      return res.status(403).json({ error: "Account is banned" });
    }

    const token = generateToken(user.id, user.role);
    return res.json({
      token,
      isNewUser,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        onboardingCompleted: user.onboardingCompleted,
        isBanned: user.isBanned,
        fullName: user.fullName,
        grade: user.grade,
        semester: user.semester,
        phone: user.phone,
        birthDate: user.birthDate,
        gender: user.gender,
        governorate: user.governorate,
      },
    });
  } catch (err) {
    console.error("Google OAuth error:", err);
    return res.status(500).json({ error: "OAuth exchange failed" });
  }
});

// ─── Email/Password Auth ────────────────────────────────────────────────────────

router.post("/register", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Bad Request", message: "Email and password are required" });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "Bad Request", message: "Password must be at least 6 characters" });
  }

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase()));
  if (existing) {
    return res.status(400).json({ error: "Bad Request", message: "Email already registered" });
  }

  const passwordHash = hashPassword(password);
  const [user] = await db.insert(usersTable).values({
    email: email.toLowerCase(),
    passwordHash,
    role: "student",
    isBanned: false,
    onboardingCompleted: false,
  }).returning();

  const token = generateToken(user.id, user.role);
  return res.status(201).json({ user: formatUser(user), token });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Bad Request", message: "Email and password are required" });
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase()));
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: "Unauthorized", message: "Invalid email or password" });
  }

  if (user.isBanned) {
    return res.status(403).json({ error: "Forbidden", message: "Your account has been banned" });
  }

  const token = generateToken(user.id, user.role);
  return res.json({ user: formatUser(user), token });
});

router.post("/logout", (_req, res) => {
  return res.json({ success: true, message: "Logged out" });
});

router.get("/me", authenticate, async (req: AuthRequest, res) => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id));
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  return res.json(formatUser(user));
});

function formatUser(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    onboardingCompleted: user.onboardingCompleted,
    isBanned: user.isBanned,
    fullName: user.fullName,
    grade: user.grade,
    semester: user.semester,
    phone: user.phone,
    birthDate: user.birthDate,
    gender: user.gender,
    governorate: user.governorate,
    avatarUrl: user.avatarUrl,
  };
}

// ─── Update profile (name, phone, governorate, gender, birthDate — NOT grade/semester) ──
router.put("/profile", authenticate, async (req: AuthRequest, res) => {
  const { fullName, phone, governorate, gender, birthDate } = req.body;
  const updates: Record<string, unknown> = {};
  if (fullName !== undefined) updates.fullName = fullName?.trim() || null;
  if (phone !== undefined) updates.phone = phone?.trim() || null;
  if (governorate !== undefined) updates.governorate = governorate || null;
  if (gender !== undefined) updates.gender = gender || null;
  if (birthDate !== undefined) updates.birthDate = birthDate || null;
  if (Object.keys(updates).length === 0) return res.status(400).json({ error: "لا توجد بيانات للتحديث" });
  const [updated] = await db.update(usersTable).set(updates).where(eq(usersTable.id, req.user!.id)).returning();
  return res.json(formatUser(updated));
});

// ─── Upload / update avatar ──────────────────────────────────────────────────
router.post("/avatar", authenticate, avatarUpload.single("avatar"), async (req: AuthRequest, res) => {
  if (!req.file) return res.status(400).json({ error: "لم يتم رفع الصورة" });
  const avatarUrl = `/uploads/avatars/${req.file.filename}`;
  const [updated] = await db.update(usersTable).set({ avatarUrl }).where(eq(usersTable.id, req.user!.id)).returning();
  return res.json({ avatarUrl: formatUser(updated).avatarUrl });
});

// ─── Remove avatar ───────────────────────────────────────────────────────────
router.delete("/avatar", authenticate, async (req: AuthRequest, res) => {
  await db.update(usersTable).set({ avatarUrl: null }).where(eq(usersTable.id, req.user!.id));
  return res.json({ success: true });
});

export default router;
