const API = "https://api.audius.co/v1";
const APP_NAME = process.env.AUDIUS_APP_NAME || "KIRA_MP3";

async function apiFetch(path) {
  const url = new URL(`${API}${path}`);
  url.searchParams.set("app_name", APP_NAME);
  if (process.env.AUDIUS_API_KEY) url.searchParams.set("api_key", process.env.AUDIUS_API_KEY);
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`Audius HTTP ${response.status}`);
  return (await response.json()).data;
}

export async function searchAudius(query) {
  const data = await apiFetch(`/tracks/search?query=${encodeURIComponent(query)}&limit=12`);
  return (data || []).map(t => ({
    id: `audius:${t.id}`, title: t.title || "Unknown title",
    artist: t.user?.name || "Unknown artist", album: t.genre || "Audius",
    duration: Number(t.duration) || undefined,
    artworkURL: t.artwork?.["480x480"] || t.artwork?.["150x150"] || undefined,
    audioQuality: "HIGH"
  }));
}

export async function resolveAudius(id) {
  const url = new URL(`${API}/tracks/${encodeURIComponent(id)}/stream`);
  url.searchParams.set("app_name", APP_NAME);
  if (process.env.AUDIUS_API_KEY) url.searchParams.set("api_key", process.env.AUDIUS_API_KEY);
  return { url: url.toString(), format: "mp3", codec: "mp3", container: "mp3", manifest: "none", encrypted: false };
}