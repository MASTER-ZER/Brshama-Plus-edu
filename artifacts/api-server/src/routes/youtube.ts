import { Router } from "express";

const router = Router();

router.get("/info", async (req, res) => {
  const { url } = req.query as { url?: string };
  if (!url) {
    return res.status(400).json({ error: "Bad Request", message: "URL is required" });
  }

  let videoId = "";
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)([^&\n?#]+)/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      videoId = match[1];
      break;
    }
  }

  if (!videoId) {
    return res.status(400).json({ error: "Bad Request", message: "Invalid YouTube URL" });
  }

  const thumbnail = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;

  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
    const response = await fetch(oembedUrl);
    if (response.ok) {
      const data = await response.json() as { title: string };
      return res.json({ title: data.title, thumbnail, videoId });
    }
  } catch {
  }

  return res.json({ title: `YouTube Video ${videoId}`, thumbnail, videoId });
});

export default router;
