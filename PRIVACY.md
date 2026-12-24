# Privacy

- Pinyin, Zhuyin, tone colors and language detection run entirely inside your browser.
- No analytics, advertising, accounts or developer-run server.
- Settings (including an optional API key, stored unencrypted) live in `chrome.storage.local` on this computer.
- Subtitle text and transcripts are never written to storage. Up to 200 translations are cached in memory and vanish when the tab or background worker closes.

## Translation (off by default)

Subtitle text leaves your computer only when you have saved a server address, ticked the consent box for that exact address, allowed Chrome access to it, and turned translation on. Each subtitle that is not Chinese is then sent to that server, with your API key if you gave one. **Test connection** sends only the word “hello”. The server operator's privacy policy governs what happens next; this project cannot promise it is private.

## Permissions

| Permission | Why |
| --- | --- |
| `storage` | Save your settings |
| Content script on `www.youtube.com` | Read subtitles on screen and draw the overlay |
| Optional host access | Asked only for the one translation server you save |
