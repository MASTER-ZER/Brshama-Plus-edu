import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword, verifyPassword, generateToken } from "../lib/auth.js";
import { authenticate, AuthRequest } from "../middlewares/authenticate.js";

const router = Router();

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
  return res.status(201).json({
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
    token,
  });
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
  return res.json({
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
    token,
  });
});

router.post("/logout", (_req, res) => {
  return res.json({ success: true, message: "Logged out" });
});

router.get("/me", authenticate, async (req: AuthRequest, res) => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id));
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  return res.json({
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
  });
});

export default router;
