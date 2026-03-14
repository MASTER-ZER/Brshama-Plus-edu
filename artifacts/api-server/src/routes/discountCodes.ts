import { Router } from "express";
import { db } from "@workspace/db";
import { discountCodesTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/authenticate.js";
import { adminOnly } from "../middlewares/adminOnly.js";

const router = Router();

// ── Admin: list all codes ──────────────────────────────────────────────────────
router.get("/", authenticate, adminOnly, async (_req, res) => {
  const codes = await db.select().from(discountCodesTable).orderBy(discountCodesTable.createdAt);
  return res.json(codes.map(c => ({
    id: c.id, code: c.code, name: c.name,
    discountPercent: parseFloat(c.discountPercent),
    maxUses: c.maxUses, usedCount: c.usedCount,
    expiresAt: c.expiresAt, isActive: c.isActive, createdAt: c.createdAt,
  })));
});

// ── Admin: create code ─────────────────────────────────────────────────────────
router.post("/", authenticate, adminOnly, async (req, res) => {
  const { code, name, discountPercent, maxUses, expiresAt, isActive } = req.body;
  if (!code || !name || discountPercent === undefined)
    return res.status(400).json({ error: "Bad Request", message: "code, name, discountPercent required" });

  const [existing] = await db.select().from(discountCodesTable).where(eq(discountCodesTable.code, code.toUpperCase().trim()));
  if (existing) return res.status(409).json({ error: "Conflict", message: "كود موجود بالفعل" });

  const [created] = await db.insert(discountCodesTable).values({
    code: code.toUpperCase().trim(),
    name,
    discountPercent: String(discountPercent),
    maxUses: maxUses ? parseInt(maxUses) : null,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    isActive: isActive !== false,
  }).returning();

  return res.status(201).json(created);
});

// ── Admin: update code ─────────────────────────────────────────────────────────
router.put("/:id", authenticate, adminOnly, async (req, res) => {
  const id = parseInt(req.params.id);
  const { name, discountPercent, maxUses, expiresAt, isActive } = req.body;

  const [updated] = await db.update(discountCodesTable)
    .set({
      ...(name !== undefined && { name }),
      ...(discountPercent !== undefined && { discountPercent: String(discountPercent) }),
      ...(maxUses !== undefined && { maxUses: maxUses === null ? null : parseInt(maxUses) }),
      ...(expiresAt !== undefined && { expiresAt: expiresAt ? new Date(expiresAt) : null }),
      ...(isActive !== undefined && { isActive }),
    })
    .where(eq(discountCodesTable.id, id))
    .returning();

  if (!updated) return res.status(404).json({ error: "Not Found" });
  return res.json(updated);
});

// ── Admin: delete code ─────────────────────────────────────────────────────────
router.delete("/:id", authenticate, adminOnly, async (req, res) => {
  await db.delete(discountCodesTable).where(eq(discountCodesTable.id, parseInt(req.params.id)));
  return res.json({ success: true });
});

// ── Student: validate & apply a code ──────────────────────────────────────────
router.post("/apply", authenticate, async (req: AuthRequest, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: "Bad Request", message: "code required" });

  const [dc] = await db.select().from(discountCodesTable).where(eq(discountCodesTable.code, code.toUpperCase().trim()));
  if (!dc) return res.status(404).json({ error: "Not Found", message: "كود غير صحيح" });
  if (!dc.isActive) return res.status(400).json({ error: "Invalid", message: "الكود غير مفعّل" });
  if (dc.maxUses !== null && dc.usedCount >= dc.maxUses)
    return res.status(400).json({ error: "Exhausted", message: "انتهت استخدامات الكود" });
  if (dc.expiresAt && new Date() > dc.expiresAt)
    return res.status(400).json({ error: "Expired", message: "انتهت صلاحية الكود" });

  return res.json({
    id: dc.id,
    code: dc.code,
    name: dc.name,
    discountPercent: parseFloat(dc.discountPercent),
  });
});

export default router;
