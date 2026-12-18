import express from "express";
import { searchInternetArchive, resolveInternetArchive } from "./internet-archive.js";
import { searchJamendo, resolveJamendo } from "./jamendo.js";
import { searchAudius, resolveAudius } from "./audius.js";

const app = express();
const PORT = process.env.PORT || 3000;
const manifest = {
  id: "com.kira.mp3",
  name: "KIRA MP3",
  version: "1.0.1",
  description: "Multi-catalog public and licensed music search",
  resources: ["search", "stream"],
  allowDownloads: 0
};
const providers = [searchInternetArchive, searchJamendo, searchAudius];
const cache = new Map();
const TTL = 300000;

app.get("/", (_req, res) => res.json({ service: "KIRA MP3", manifest: "/manifest.json" }));
app.get("/health", (_req, res) => res.json({ ok: true, service: "KIRA MP3" }));
app.get("/manifest.json", (_req, res) => res.json(manifest));

app.get("/search", async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (q.length < 2) return res.json({ tracks: [] });
  if (q.length > 160) return res.status(400).json({ error: "Query too long" });
  const key = q.toLowerCase();
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return res.json({ tracks: hit.tracks });

  const settled = await Promise.allSettled(providers.map(fn => fn(q)));
  const tracks = settled.flatMap((r, i) => {
    if (r.status === "fulfilled") return r.value;
    console.warn(`Provider ${i} failed:`, r.reason?.message);
    return [];
  });
  const unique = [...new Map(tracks.map(t => [t.id, t])).values()].slice(0, 40);
  cache.set(key, { tracks: unique, expires: Date.now() + TTL });
  res.json({ tracks: unique });
});

app.get("/stream/:id", async (req, res) => {
  const [provider, ...parts] = decodeURIComponent(req.params.id).split(":");
  const id = parts.join(":");
  try {
    let result = null;
    if (provider === "ia") result = await resolveInternetArchive(id);
    if (provider === "jamendo") result = await resolveJamendo(id);
    if (provider === "audius") result = await resolveAudius(id);
    if (!result?.url) return res.status(404).json({ error: "No playable stream available" });
    res.json(result);
  } catch (error) {
    console.error("Stream resolution failed:", error.message);
    res.status(502).json({ error: "Provider could not resolve this track" });
  }
});

app.listen(PORT, () => console.log(`KIRA MP3 listening on ${PORT}`));