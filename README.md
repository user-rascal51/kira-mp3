# KIRA MP3

BitChord-oriented multi-catalog music addon.

## Providers
- Internet Archive: public audio items with accessible audio files.
- Jamendo: independent music; requires a Jamendo client ID.
- Audius: public tracks through its API; API access may require a key.

## Deploy on Render
1. Connect this GitHub repository to Render as a Web Service.
2. Build command: `npm install`
3. Start command: `npm start`
4. Add `JAMENDO_CLIENT_ID` and `AUDIUS_API_KEY` as environment variables when available.
5. Test `/health`, `/manifest.json`, then `/search?q=ambient`.

A public catalogue is not equivalent to Spotify's licensed catalogue. Search results may not all have playable streams. Provider terms, territorial availability and rights apply. This starter does not bypass DRM or subscriptions.
