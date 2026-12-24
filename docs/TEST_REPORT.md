# Test report: 0.9.0, 23 December 2026

## Results
- `npm test`: 92 of 92 passed (Vitest; DOM tests in jsdom).
- `npm run test:browser`: 15 of 15 passed in Chromium 159.0.8154.58 (ungoogled-chromium build, headless, Linux), with no page errors. Caption-to-overlay time was 36 ms median, 37 ms maximum, including the 30 ms debounce, on the stand-in page.

The browser run used a **stand-in page served at youtube.com** and a **mock translation server**. For the translation checks, a test copy of the manifest pre-granted localhost access, so Chrome's permission prompt was not exercised. No real YouTube video or LibreTranslate server was available.

## Manual checks still required (real Chromium, real YouTube)
| # | Case (spec 12.3) | Stand-in result | Real YouTube |
| --- | --- | --- | --- |
| 1 | Chinese captions | pass | to do |
| 2 | Traditional captions | pass | to do |
| 3 | English, translation off | pass | to do |
| 4 | English, real translation server and permission prompt | mock only | to do |
| 5 | No captions | pass | to do |
| 6 | Transcript available | pass | to do |
| 7 | Transcript unavailable | unit test | to do |
| 8 | Switch videos without reload | pass | to do |
| 9 | Toggle Pinyin/Zhuyin during playback | toggles pass, no playback | to do |
| 10 | Master switch off | pass | to do |
| 11 | Restart and persistence | pass | to do |
| 12 | Long, multi-line captions | pass | to do |

Also check: full screen, theater mode, dragged captions, auto-generated captions, ads and Shorts.
