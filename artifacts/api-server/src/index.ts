import app from "./app";
import { tgSetWebhook } from "./lib/telegram.js";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);

  // Auto-register Telegram webhook
  // Uses WEBHOOK_BASE_URL env var → REPLIT_DOMAINS → production fallback
  const replitDomain = process.env["REPLIT_DOMAINS"]?.split(",")[0]?.trim();
  const baseUrl = process.env["WEBHOOK_BASE_URL"]
    || (replitDomain ? `https://${replitDomain}` : "https://brshama-plus.replit.app");
  const webhookUrl = `${baseUrl}/api/telegram/webhook`;
  tgSetWebhook(webhookUrl).catch(e => console.error("[TG] setWebhook startup error:", e));
});
