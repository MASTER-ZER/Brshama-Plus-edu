import express, { type Express } from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import router from "./routes/index.js";

function getAppDir(): string {
  if (process.env.NODE_ENV === "production") {
    return path.dirname(process.argv[1]);
  }
  try {
    return path.dirname(fileURLToPath(import.meta.url));
  } catch {
    return process.cwd();
  }
}

const app: Express = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

app.use("/api/uploads", express.static("/tmp/uploads"));
app.use("/uploads", express.static("/tmp/uploads"));
app.use("/api", router);

if (process.env.NODE_ENV === "production") {
  const appDir = getAppDir();
  const adminPublic = path.join(appDir, "public/admin");
  const studentPublic = path.join(appDir, "public/student");

  app.use("/admin", express.static(adminPublic));
  app.use("/admin", (_req, res) => {
    res.sendFile(path.join(adminPublic, "index.html"));
  });

  app.use("/", express.static(studentPublic));
  app.use("/", (_req, res) => {
    res.sendFile(path.join(studentPublic, "index.html"));
  });
}

export default app;
