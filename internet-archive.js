const headers = { "User-Agent": "KIRA-MP3/1.0" };

export async function searchInternetArchive(query) {
  const params = new URLSearchParams({
    q: `(${query.replace(/[()+]/g, " ")}) AND mediatype:audio`,
    fl: "identifier,title,creator,collection",
    rows: "12", page: "1", output: "json"
  });
  const response = await fetch(`https://archive.org/advancedsearch.php?${params}`, {
    headers, signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw new Error(`Internet Archive HTTP ${response.status}`);
  const data = await response.json();
  return (data.response?.docs || []).map(item => ({
    id: `ia:${item.identifier}`,
    title: item.title || "Unknown title",
    artist: Array.isArray(item.creator) ? item.creator.join(", ") : (item.creator || "Unknown artist"),
    album: Array.isArray(item.collection) ? item.collection[0] : (item.collection || "Internet Archive"),
    audioQuality: "PUBLIC CATALOG",
    artworkURL: `https://archive.org/services/img/${encodeURIComponent(item.identifier)}`
  }));
}

export async function resolveInternetArchive(identifier) {
  const response = await fetch(`https://archive.org/metadata/${encodeURIComponent(identifier)}`, {
    headers, signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error("Archive metadata unavailable");
  const data = await response.json();
  const files = (data.files || []).filter(f => /\.(mp3|ogg|flac|m4a|wav)$/i.test(f.name || ""));
  const file = files.find(f => /\.mp3$/i.test(f.name)) || files[0];
  if (!file) return null;
  const path = file.name.split("/").map(encodeURIComponent).join("/");
  const ext = file.name.split(".").pop().toLowerCase();
  return {
    url: `https://archive.org/download/${encodeURIComponent(identifier)}/${path}`,
    format: ext, codec: ext === "m4a" ? "aac" : ext,
    container: ext, manifest: "none", encrypted: false
  };
}