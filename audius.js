const API = "https://api.audius.co/v1";
const APP_NAME = process.env.AUDIUS_APP_NAME || "KIRA_MP3";

async function apiFetch(path) {
  const key = process.env.AUDIUS_API_KEY;
  const url = new URL(`${API}${path}`);
  url.searchParams.set("app_name", APP_NAME);
  if (key) url.searchParams.set("api_key", key);
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`Audius HTTP ${response.status}`);
  const json = await response.json();
  return json.data;
}

export async function searchAudius(query) {
  const data = await apiFetch(`/tracks/search?query=${encodeURIComponent(query)}&limit=12`);
  return (data || []).map(track => ({
    id: `audius:${track.id}`,
    title: track.title || "Unknown title",
    artist: track.user?.name || "Unknown artist",
    album: track.genre || "Audius",
    duration: Number(track.duration) || undefined,
    artworkURL: track.artwork?.['480x480'] || track.artwork?.['150x150'] || undefined,
    audioQuality: "HIGH"
  }));
}

export async function resolveAudius(id) {
  // Audius exposes an audio endpoint for tracks that permit public streaming.
  const url = `${API}/tracks/${encodeURIComponent(id)}/stream?app_name=${encodeURIComponent(APP_NAME)}${process.env.AUDIUS_API_KEY ? `&api_key=${encodeURIComponent(process.env.AUDIUS_API_KEY)}` : ""}`;
  return { url, format: "mp3", codec: "mp3", container: "mp3", manifest: "none", encrypted: false };
}