# Privacy

- Everything runs inside your browser. The extension makes no network requests of its own.
- No analytics, advertising, accounts or developer-run server.
- Only your display settings are stored, in `chrome.storage.local`. Subtitle text and transcripts are never stored.
- Version 0.9.0 could store a translation server address and API key. Later versions delete them the next time a YouTube tab, the popup or Settings loads. If you allowed access to a server, check the extension's site access in `chrome://extensions/`.

## Permissions

| Permission | Why |
| --- | --- |
| `storage` | Save your settings |
| Content script on `www.youtube.com` | Read subtitles on screen and draw the overlay |
