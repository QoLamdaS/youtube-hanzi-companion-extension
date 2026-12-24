# Implementation decisions

| Topic | Decision and reason |
| --- | --- |
| Pronunciation (FR-010/011) | `pinyin-pro` 3.29.5 (MIT): runs in the browser with no network, resolves readings from phrase context, returns one reading per character. |
| Segmentation | pinyin-pro's dictionary matching resolves readings; `Intl.Segmenter` only groups characters for line wrapping. |
| Traditional text | OpenCC (`opencc-js` 1.4.2) converts a same-length copy for lookup only, because pinyin-pro alone misread 銀行 as *yín xíng*. |
| Script detection | OpenCC character tables plus a list of shared characters (后, 里, 台…). |
| Zhuyin (FR-012) | Own converter from the resolved Pinyin syllable. Neutral tone is a leading ˙; first tone is unmarked. |
| Tone sandhi | Disabled, including 一 and 不, so all tones shown are dictionary tones. |
| Rendering (FR-014) | Own overlay inside the player. Native captions are made transparent (not removed) for Chinese text, and left visible for other languages. |
| Transcript (FR-006) | Only the panel the viewer opened. YouTube's caption download endpoint was rejected: it often returns nothing without YouTube-issued tokens, and working around that is out of scope. |
| Build | esbuild in place of Vite: content scripts need one classic-script bundle, and this is a few lines. |
| Module layout | Script detection lives in `language-detector.js`; segmentation and Pinyin in `pronunciation-engine.js`. |
| Permissions | `storage` only, plus the YouTube content script. No service worker. |
| Translation | Removed in 0.10.0. A content script, popup or Settings load deletes its stored settings. |
| Linting | ESLint recommended rules (added in 0.10.0). |

## Added beyond the specified settings
- `useTranscript`: separate control for the transcript fallback.

## Dependency check (December 2026)
Runtime: pinyin-pro (MIT, released October 2026); opencc-js (MIT AND Apache-2.0, released August 2026). pinyin-pro's dictionary ships inside its MIT package; its original data sources were not independently audited. The content script bundle is about 650 KB. Development only: esbuild, ESLint, Vitest, jsdom (MIT), Playwright (Apache-2.0).
