# Test report: 0.10.0, 24 December 2026

## Results
- `npm run lint` (ESLint 10.16.0, recommended rules): no problems.
- `npm test`: 79 of 79 passed (Vitest; DOM tests in jsdom).
- `npm run test:browser`: 14 of 14 passed in Chromium 159.0.8154.58 (ungoogled-chromium build, headless, Linux), with no page errors.

The browser run used a **stand-in page served at youtube.com**. No real YouTube video was available.

## Manual checks still required (real Chromium, real YouTube)
| # | Case (requirements 12.3) | Stand-in result | Real YouTube |
| --- | --- | --- | --- |
| 1 | Chinese captions | pass | to do |
| 2 | Traditional captions | pass | to do |
| 3 | English captions left untouched | pass | to do |
| 4 | Captions change between Chinese and another language | unit test | to do |
| 5 | No captions | pass | to do |
| 6 | Transcript available | pass | to do |
| 7 | Transcript unavailable | unit test | to do |
| 8 | Switch videos without reload | pass | to do |
| 9 | Toggle Pinyin/Zhuyin during playback | toggles pass, no playback | to do |
| 10 | Master switch off | pass | to do |
| 11 | Restart and persistence | pass | to do |
| 12 | Long, multi-line captions | pass | to do |

Also check: full screen, theater mode, dragged captions, auto-generated captions, ads and Shorts.
