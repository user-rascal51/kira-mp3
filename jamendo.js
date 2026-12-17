const API = "https://api.jamendo.com/v3.0";

export async function searchJamendo(query) {
  const clientId = process.env.JAMENDO_CLIENT_ID;
  if (!clientId) return [];
  const params = new URLSearchParams({
    client_id: clientId, format: "json", limit: "12",
    namesearch: query, include: "musicinfo", audioformat: "mp32"
  });
  const response = await fetch(`${API}/tracks/?${params}`, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`Jamendo HTTP ${response.status}`);
  const data = await response.json();
  return (data.results || []).map(track => ({
    id: `jamendo:${track.id}`,
    title: track.name || "Unknown title",
    artist: track.artist_name || "Unknown artist",
    album: track.album_name || "Jamendo",
    duration: Number(track.duration) || undefined,
    artworkURL: track.album_image || track.image || undefined,
    audioQuality: "HIGH"
  }));
}

export async function resolveJamendo(id) {
  const clientId = process.env.JAMENDO_CLIENT_ID;
  if (!clientId) return null;
  const params = new URLSearchParams({ client_id: clientId, format: "json", id, audioformat: "mp32" });
  const response = await fetch(`${API}/tracks/?${params}`, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`Jamendo HTTP ${response.status}`);
  const data = await response.json();
  const track = data.results?.[0];
  if (!track?.audio) return null;
  return { url: track.audio, format: "mp3", codec: "mp3", container: "mp3", manifest: "none", encrypted: false };
}