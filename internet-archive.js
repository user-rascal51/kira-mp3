const UA = { "User-Agent": "KIRA-MP3/1.0 (BitChord addon)" };

export async function searchInternetArchive(query) {
  const params = new URLSearchParams({
    q: `(${query.replace(/[()+]/g, " ")}) AND mediatype:audio`,
    fl: "identifier,title,creator,collection",
    rows: "12",
    page: "1",
    output: "json"
  });
  const response = await fetch(`https://archive.org/advancedsearch.php?${params}`, { headers: UA, signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`Internet Archive HTTP ${response.status}`);
  const data = await response.json();
  return (data.response?.docs || []).map(item => ({
    id: `ia:${item.identifier}`,
    title: item.title || "Unknown title",
    artist: Array.isArray(item.creator) ? item.creator.join(", ") : (item.creator || "Unknown artist"),
    album: Array.isArray(item.collection) ? item.collection[0] : (item.collection || "Internet Archive"),
    format: "",
    audioQuality: "PUBLIC CATALOG",
    artworkURL: `https://archive.org/services/img/${encodeURIComponent(item.identifier)}`
  }));
}

export async function resolveInternetArchive(identifier) {
  const response = await fetch(`https://archive.org/metadata/${encodeURIComponent(identifier)}`, { headers: UA, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Archive metadata unavailable");
  const data = await response.json();
  const files = (data.files || []).filter(file => {
    const name = String(file.name || "").toLowerCase();
    return /\.(mp3|ogg|flac|m4a|wav)$/.test(name) && !file.name?.startsWith("__");
  });
  const file = files.find(f => /\.mp3$/i.test(f.name)) || files.find(f => /\.(ogg|m4a|flac|wav)$/i.test(f.name));
  if (!file) return null;
  const url = `https://archive.org/download/${encodeURIComponent(identifier)}/${file.name.split("/").map(encodeURIComponent).join("/")}`;
  const ext = file.name.split(".").pop().toLowerCase();
  const codec = ext === "mp3" ? "mp3" : ext === "m4a" ? "aac" : ext;
  return { url, format: ext, codec, container: ext, manifest: "none", encrypted: false, bitrate: file.bitrate ? Number(file.bitrate) : undefined };
}