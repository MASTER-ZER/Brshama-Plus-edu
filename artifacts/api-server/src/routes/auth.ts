import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq, or } from "drizzle-orm";
import { generateToken, verifyPassword } from "../lib/auth.js";
import { authenticate, authenticateAllowBanned, AuthRequest } from "../middlewares/authenticate.js";
import { OAuth2Client } from "google-auth-library";

const GOOGLE_CLIENT_ID = "88790689864-vh31oqjca7r6c13lt14ctp5oav2225gn.apps.googleusercontent.com";
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

const router = Router();

// Email + password login (admin only)
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "البريد الإلكتروني وكلمة المرور مطلوبان" });
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase().trim()));

  if (!user || !user.passwordHash) {
    return res.status(401).json({ error: "بيانات غير صحيحة" });
  }

  if (!verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: "بيانات غير صحيحة" });
  }

  if (user.isBanned) {
    return res.status(403).json({ error: "تم حظر هذا الحساب" });
  }

  const token = generateToken(user.id, user.role);
  return res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      onboardingCompleted: user.onboardingCompleted,
      isBanned: user.isBanned,
    },
  });
});

router.post("/google", async (req, res) => {
  const { credential } = req.body;
  if (!credential) {
    return res.status(400).json({ error: "Bad Request", message: "Google credential required" });
  }

  let payload: any;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch (e) {
    return res.status(401).json({ error: "Unauthorized", message: "Invalid Google credential" });
  }

  if (!payload?.email) {
    return res.status(400).json({ error: "Bad Request", message: "Could not get email from Google" });
  }

  const { sub: googleId, email, name, picture } = payload;

  let [user] = await db.select().from(usersTable).where(
    or(eq(usersTable.googleId, googleId), eq(usersTable.email, email.toLowerCase()))
  );

  const isNewUser = !user;

  if (!user) {
    const [created] = await db.insert(usersTable).values({
      email: email.toLowerCase(),
      googleId,
      fullName: name || null,
      profilePhoto: picture || null,
      role: "student",
      isBanned: false,
      onboardingCompleted: false,
    }).returning();
    user = created;
  } else if (!user.googleId) {
    const [updated] = await db.update(usersTable)
      .set({ googleId, profilePhoto: user.profilePhoto || picture || null })
      .where(eq(usersTable.id, user.id))
      .returning();
    user = updated;
  }

  if (user.isBanned) {
    return res.status(403).json({ error: "Forbidden", message: "Your account has been banned" });
  }

  const token = generateToken(user.id, user.role);
  return res.json({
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
      profilePhoto: user.profilePhoto,
    },
    token,
  });
});

async function findOrCreateGoogleUser(googleId: string, email: string, name: string | null, picture: string | null) {
  let [user] = await db.select().from(usersTable).where(
    or(eq(usersTable.googleId, googleId), eq(usersTable.email, email.toLowerCase()))
  );

  const isNewUser = !user;

  if (!user) {
    const [created] = await db.insert(usersTable).values({
      email: email.toLowerCase(),
      googleId,
      fullName: name || null,
      profilePhoto: picture || null,
      role: "student",
      isBanned: false,
      onboardingCompleted: false,
    }).returning();
    user = created;
  } else if (!user.googleId) {
    const [updated] = await db.update(usersTable)
      .set({ googleId, profilePhoto: user.profilePhoto || picture || null })
      .where(eq(usersTable.id, user.id))
      .returning();
    user = updated;
  }

  return { user, isNewUser };
}

function buildUserResponse(user: any) {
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
    profilePhoto: user.profilePhoto,
  };
}

router.post("/google-token", async (req, res) => {
  const { accessToken, userInfo } = req.body;
  if (!accessToken || !userInfo?.sub || !userInfo?.email) {
    return res.status(400).json({ error: "Bad Request", message: "Access token and user info required" });
  }

  try {
    const verifyRes = await fetch(`https://www.googleapis.com/oauth2/v3/userinfo`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!verifyRes.ok) {
      return res.status(401).json({ error: "Unauthorized", message: "Invalid Google access token" });
    }
    const verified = await verifyRes.json();
    if (verified.sub !== userInfo.sub) {
      return res.status(401).json({ error: "Unauthorized", message: "Token mismatch" });
    }
  } catch {
    return res.status(401).json({ error: "Unauthorized", message: "Could not verify Google token" });
  }

  const { sub: googleId, email, name, picture } = userInfo;
  const { user, isNewUser } = await findOrCreateGoogleUser(googleId, email, name || null, picture || null);

  if (user.isBanned) {
    return res.status(403).json({ error: "Forbidden", message: "Your account has been banned" });
  }

  const token = generateToken(user.id, user.role);
  return res.json({ isNewUser, user: buildUserResponse(user), token });
});

router.post("/logout", (_req, res) => {
  return res.json({ success: true, message: "Logged out" });
});

router.get("/me", authenticateAllowBanned, async (req: AuthRequest, res) => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id));
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  return res.json({
    id: user.id,
    email: user.email,
    role: user.role,
    onboardingCompleted: user.onboardingCompleted,
    isBanned: user.isBanned,
    banReason: (user as any).banReason ?? null,
    fullName: user.fullName,
    grade: user.grade,
    semester: user.semester,
    phone: user.phone,
    birthDate: user.birthDate,
    gender: user.gender,
    governorate: user.governorate,
    profilePhoto: user.profilePhoto,
  });
});

export default router;
