import express from "express";
import { searchInternetArchive } from "./sources/internet-archive.js";
import { searchJamendo } from "./sources/jamendo.js";
import { searchAudius } from "./sources/audius.js";

const app = express();
const PORT = process.env.PORT || 3000;
const BASE_URL = (process.env.PUBLIC_BASE_URL || "").replace(/\/+$/, "");

const manifest = {
  id: "com.kira.mp3",
  name: "KIRA MP3",
  version: "1.0.0",
  description: "Multi-catalog public and licensed music search",
  resources: ["search", "stream"],
  allowDownloads: 0,
  settings: [
    {
      key: "quality",
      type: "select",
      label: "Audio quality",
      default: "high",
      options: [
        { value: "high", label: "Best available" },
        { value: "low", label: "Lower bandwidth" }
      ]
    }
  ]
};

const providers = [
  { name: "Internet Archive", search: searchInternetArchive },
  { name: "Jamendo", search: searchJamendo },
  { name: "Audius", search: searchAudius }
];

const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

function cacheGet(key) {
  const item = cache.get(key);
  if (!item || item.expires < Date.now()) {
    cache.delete(key);
    return null;
  }
  return item.value;
}
function cacheSet(key, value) {
  cache.set(key, { value, expires: Date.now() + CACHE_TTL });
}

app.get("/", (_req, res) => res.json({ service: "KIRA MP3", manifest: "/manifest.json" }));
app.get("/health", (_req, res) => res.json({ ok: true, service: "KIRA MP3" }));
app.get("/manifest.json", (_req, res) => res.json(manifest));

app.get("/search", async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (q.length < 2) return res.json({ tracks: [] });
  if (q.length > 160) return res.status(400).json({ error: "Query too long" });

  const key = `search:${q.toLowerCase()}`;
  const cached = cacheGet(key);
  if (cached) return res.json({ tracks: cached });

  const results = await Promise.allSettled(
    providers.map(provider => provider.search(q))
  );

  const tracks = results.flatMap((result, index) => {
    if (result.status !== "fulfilled") {
      console.warn(`[${providers[index].name}] search failed:`, result.reason?.message);
      return [];
    }
    return result.value;
  });

  // Keep provider-specific IDs; remove duplicates by provider + source ID.
  const unique = [...new Map(tracks.map(track => [track.id, track])).values()].slice(0, 40);
  cacheSet(key, unique);
  res.json({ tracks: unique });
});

app.get("/stream/:id", async (req, res) => {
  // The stream URL is supplied by the catalogue search result.
  // BitChord-compatible direct stream descriptors are returned by the
  // provider-specific resolver encoded in the track ID.
  const rawId = decodeURIComponent(req.params.id);
  const [provider, ...rest] = rawId.split(":");
  const sourceId = rest.join(":");

  try {
    let stream;
    if (provider === "ia") {
      const { resolveInternetArchive } = await import("./sources/internet-archive.js");
      stream = await resolveInternetArchive(sourceId);
    } else if (provider === "jamendo") {
      const { resolveJamendo } = await import("./sources/jamendo.js");
      stream = await resolveJamendo(sourceId);
    } else if (provider === "audius") {
      const { resolveAudius } = await import("./sources/audius.js");
      stream = await resolveAudius(sourceId);
    }
    if (!stream?.url) return res.status(404).json({ error: "No playable stream available" });
    res.json(stream);
  } catch (error) {
    console.error("Stream resolution failed:", error.message);
    res.status(502).json({ error: "The selected provider could not resolve this track" });
  }
});

app.listen(PORT, () => {
  console.log(`KIRA MP3 listening on port ${PORT}`);
  if (BASE_URL) console.log(`Manifest: ${BASE_URL}/manifest.json`);
});