# KIRA MP3

A BitChord-compatible multi-catalog music addon built with Node.js and Express.

## Current providers

- **Internet Archive**: public audio items with downloadable/open audio files.
- **Jamendo**: independent music through the Jamendo API. Requires a Jamendo client ID.
- **Audius**: public tracks through the Audius API. API access may require a key depending on current Audius policy.

MusicBrainz is intentionally not used as a playable source: it is metadata infrastructure, not a general audio-stream catalogue.

## Run locally

Requires Node.js 20+.

```bash
npm install
cp .env.example .env
npm start
```

Open:
- `http://localhost:3000/health`
- `http://localhost:3000/manifest.json`
- `http://localhost:3000/search?q=ambient`

## Deploy on Render

1. Create a GitHub repository and upload these files.
2. In Render, choose **New → Web Service** and connect the repository.
3. Render detects `render.yaml`; use `npm install` and `npm start` if asked.
4. Add `JAMENDO_CLIENT_ID` and `AUDIUS_API_KEY` in Render environment variables when available.
5. Deploy and wait for the service to become Live.
6. Test `https://YOUR-SERVICE.onrender.com/manifest.json`.
7. Add that manifest URL in BitChord → Settings → Sources → Add an addon.

## Important limitations

- A broad public catalogue is not the same as Spotify's licensed catalogue. This addon only returns tracks made available by its upstream providers.
- MusicBrainz provides metadata, not playable audio.
- Search results can exist without a playable stream; provider availability and rights vary by track and territory.
- This starter deliberately sets `allowDownloads: 0`.
- Render's free web services may spin down after inactivity; the first request can be slow.
- Do not add `bitchordAuth: true` until the official BitChord verifier is installed and configured for the deployed hostname. The official guide recommends it; enabling the flag without implementing verification can break requests.
- Provider APIs and terms can change. Check each provider's developer terms before public distribution.
- This is a starter implementation, not a guarantee of Spotify-sized coverage or uninterrupted playback.
