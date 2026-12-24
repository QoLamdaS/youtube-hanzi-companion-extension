# YouTube Hanzi Companion

A free, open-source Chromium extension (Manifest V3) that adds Pinyin, Zhuyin and tone colors to Chinese YouTube subtitles. Other subtitles are left as they are.
![Archived image](<ARCHIVED/{5A24E8CA-10B9-4E27-AA00-B9B86BAF9D33}.png>)
**Status: 0.10.0.** Automated tests and Chromium tests against a stand-in page pass. It has not yet been checked on real YouTube; see [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

## Installation

### Download for Chrome

[**⬇️ Download YouTube Hanzi Companion**](https://github.com/QoLamdaS/youtube-hanzi-companion-extension/releases/latest/download/youtube-hanzi-companion-extension_1.zip)

1. Extract the downloaded ZIP file.
2. Open Chrome and visit `chrome://extensions/`.
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the extracted extension folder containing `manifest.json`.
6. That's it! END.

## Features
- Tone-marked Pinyin (on by default) and Zhuyin (off by default), separately or together
- Five tone colors: 1 red, 2 green, 3 blue, 4 purple, neutral grey; punctuation is not colored
- Simplified and Traditional source text, shown exactly as written
- Reads YouTube's transcript panel when CC is off and you have the panel open
- No accounts, analytics, server or network requests

## Build and test
Needs Node.js 22 or later.

```sh
npm ci
npm test             # unit and integration tests
npm run lint         # ESLint
npm run build        # writes dist/
npm run package      # zips dist/ (needs the zip command)
npm run test:browser # real Chromium against a stand-in YouTube page
```
For the browser test, run `npx playwright install chromium` once, or set `CHROME_PATH` to a Chromium that loads extensions.

## Limitations
- Readings can be wrong for characters with several pronunciations. Observed: 长得很高 gives *cháng dé* instead of *zhǎng de*, and the adverbial 地 in 地地道道地说 gives *dì*.
- Tones are dictionary tones. Tone sandhi (for example third + third) is not applied.
- A kanji-only Japanese line can be read as Mandarin if no kana has appeared yet in that video.
- Transcripts work only while YouTube's panel is open; there is no background download.
- YouTube can change its page at any time. Selectors are in `src/content/caption-observer.js` and `transcript-adapter.js`.
- Shorts are untested.

## License
MIT for this project's code. Bundled libraries and dictionaries keep their own terms: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
