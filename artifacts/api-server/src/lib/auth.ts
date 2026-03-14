import { createHash, randomBytes } from "crypto";

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = createHash("sha256").update(password + salt).digest("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  const inputHash = createHash("sha256").update(password + salt).digest("hex");
  return inputHash === hash;
}

export function generateToken(userId: number, role: string): string {
  const payload = { userId, role, exp: Date.now() + 30 * 24 * 60 * 60 * 1000 };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64");
  const secret = process.env.JWT_SECRET || "brshama-plus-secret-2024";
  const sig = createHash("sha256").update(data + secret).digest("hex");
  return `${data}.${sig}`;
}

export function verifyToken(token: string): { userId: number; role: string } | null {
  try {
    const [data, sig] = token.split(".");
    const secret = process.env.JWT_SECRET || "brshama-plus-secret-2024";
    const expectedSig = createHash("sha256").update(data + secret).digest("hex");
    if (sig !== expectedSig) return null;
    const payload = JSON.parse(Buffer.from(data, "base64").toString());
    if (payload.exp < Date.now()) return null;
    return { userId: payload.userId, role: payload.role };
  } catch {
    return null;
  }
}
