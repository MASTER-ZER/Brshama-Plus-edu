import path from "path";
import { fileURLToPath } from "url";
import { build as esbuild } from "esbuild";
import { rm, readFile, cp } from "fs/promises";
import { execSync } from "child_process";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const workspaceRoot = path.resolve(__dirname, "../..");

const allowlist = [
  "@google/generative-ai",
  "axios",
  "connect-pg-simple",
  "cors",
  "date-fns",
  "drizzle-orm",
  "drizzle-zod",
  "express",
  "express-rate-limit",
  "express-session",
  "jsonwebtoken",
  "memorystore",
  "multer",
  "nanoid",
  "nodemailer",
  "openai",
  "passport",
  "passport-local",
  "pg",
  "stripe",
  "uuid",
  "ws",
  "xlsx",
  "zod",
  "zod-validation-error",
];

async function buildAll() {
  const distDir = path.resolve(__dirname, "dist");
  await rm(distDir, { recursive: true, force: true });

  // ── Build Admin Frontend ──────────────────────────────────────────────────
  console.log("building admin frontend...");
  execSync("pnpm --filter @workspace/brshama-admin build", {
    cwd: workspaceRoot,
    stdio: "inherit",
    env: {
      ...process.env,
      BASE_PATH: "/admin/",
      PORT: "9999",
      NODE_ENV: "production",
    },
  });

  // ── Build Student Frontend ────────────────────────────────────────────────
  console.log("building student frontend...");
  execSync("pnpm --filter @workspace/brshama-plus build", {
    cwd: workspaceRoot,
    stdio: "inherit",
    env: {
      ...process.env,
      BASE_PATH: "/",
      PORT: "9999",
      NODE_ENV: "production",
    },
  });

  // ── Build API Server ──────────────────────────────────────────────────────
  console.log("building server...");
  const pkgPath = path.resolve(__dirname, "package.json");
  const pkg = JSON.parse(await readFile(pkgPath, "utf-8"));
  const allDeps = [
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ];
  const externals = allDeps.filter(
    (dep) =>
      !allowlist.includes(dep) &&
      !(pkg.dependencies?.[dep]?.startsWith("workspace:")),
  );

  await esbuild({
    entryPoints: [path.resolve(__dirname, "src/index.ts")],
    platform: "node",
    bundle: true,
    format: "cjs",
    outfile: path.resolve(distDir, "index.cjs"),
    define: {
      "process.env.NODE_ENV": '"production"',
    },
    minify: true,
    external: externals,
    logLevel: "info",
  });

  // ── Copy Frontend Assets to dist ─────────────────────────────────────────
  console.log("copying frontend assets...");

  const adminSrc = path.resolve(workspaceRoot, "artifacts/brshama-admin/dist/public");
  const adminDest = path.resolve(distDir, "public/admin");
  await cp(adminSrc, adminDest, { recursive: true });

  const studentSrc = path.resolve(workspaceRoot, "artifacts/brshama-plus/dist/public");
  const studentDest = path.resolve(distDir, "public/student");
  await cp(studentSrc, studentDest, { recursive: true });

  console.log("build complete ✓");
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
