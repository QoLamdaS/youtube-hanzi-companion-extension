# YouTube Hanzi Companion --- Product Requirements and Implementation Specification

**Document type:** `requirements.md`\
**Project:** YouTube Hanzi Companion\
**Status:** Approved product direction; implementation-ready
requirements\
**Initial release target:** MVP 1.0\
**Primary audience:** Hobbyist
developers, open-source contributors, and AI coding agents

------------------------------------------------------------------------

## 1. Purpose of this document

This file is the authoritative product and engineering requirements
document for **YouTube Hanzi Companion**. An AI coding agent should be
able to use it as the primary implementation brief without asking the
project owner to repeat decisions already made here.

The implementation agent must:

1.  Read this document before changing or creating source files.
2.  Build working software, not pseudocode or placeholder-only modules.
3.  Preserve the approved product decisions and constraints.
4.  Identify genuine technical blockers and explain them precisely.
5.  Verify features through tests and real Chromium browser checks
    before claiming completion.
6.  Keep the project maintainable by a hobbyist developer.

If an implementation detail is not specified, choose the simplest
reliable, privacy-conscious solution consistent with this document.
Document the decision in the repository rather than silently changing
product scope.

------------------------------------------------------------------------

## 2. Product summary

YouTube Hanzi Companion is a free, open-source Chromium browser
extension that enhances YouTube subtitles for Mandarin learners.

It adds optional pronunciation annotations to Chinese subtitles:

-   **Hanzi** --- the Chinese subtitle text.
-   **Pinyin** --- tone-marked Mandarin pronunciation.
-   **Zhuyin/Bopomofo** --- the corresponding phonetic annotation.
-   **Tone colors** --- a consistent five-tone color system applied to
    Hanzi and pronunciation annotations.

It does not translate. Subtitles that are not Chinese are left exactly as
YouTube shows them.

The extension must preserve access to YouTube's original subtitles and
must not interfere with normal video playback.

### 2.1 Product principles

-   Local-first: pronunciation processing should run locally in the
    extension.
-   User-controlled: optional features must have clear, independent
    controls.
-   Privacy-conscious: subtitle text never leaves the browser.
-   Free to use: no paid API, subscription, mandatory hosted backend, or
    developer-operated server is required.
-   Open source: publish the source in a public GitHub repository.
-   Honest capability claims: YouTube transcript availability and
    linguistic accuracy cannot be guaranteed for every video or phrase.
-   Maintainable: prefer a small, modular JavaScript codebase over
    unnecessary infrastructure.

------------------------------------------------------------------------

## 3. Approved product decisions

These decisions are settled and must not be re-asked unless
implementation reveals a genuine conflict.

  -----------------------------------------------------------------------
  Decision                            Approved requirement
  ----------------------------------- -----------------------------------
  Project name                        YouTube Hanzi Companion

  Repository                          Public GitHub repository

  Browser platform                    Chromium-based browsers

  Extension standard                  Manifest V3

  Main language                       JavaScript only

  UI technologies                     HTML and CSS

  Distribution                        GitHub repository and GitHub
                                      Releases; no Chrome Web Store
                                      requirement

  Installation                        Load unpacked extension in Chromium

  Backend                             No mandatory backend

  Existing Chinese subtitles          Preserve their original script

  Pinyin                              Supported and ON by default

  Zhuyin                              Supported and OFF by default

  Tone colors                         ON by default

  Settings                            Persist locally

  User accounts                       Not required

  Analytics/tracking                  None by default

  Paid services                       Not required
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 4. Scope

### 4.1 MVP must include

1.  A valid, installable Manifest V3 Chromium extension.
2.  A working popup with functional settings controls.
3.  A settings/options page for detailed configuration.
4.  Persistent local settings using `chrome.storage.local`.
5.  Detection and processing of visible YouTube captions.
6.  A separate transcript acquisition adapter, implemented where
    technically feasible and with graceful failure when unavailable.
7.  Chinese language/script handling for Simplified and Traditional
    Chinese.
8.  Context-aware word segmentation and Pinyin generation.
9.  Pinyin-to-Zhuyin conversion based on the same resolved
    pronunciation.
10. Five-tone color mapping.
11. Independent Pinyin and Zhuyin toggles.
12. A caption rendering approach that does not destroy or permanently
    replace YouTube's native subtitle nodes.
13. Privacy disclosures and safe handling of subtitle text.
14. Automated tests for core logic and documented manual browser tests.
15. Public-repository documentation and a suitable open-source license.

### 4.2 Explicitly out of scope for the initial MVP

Do not add these unless the project owner later approves them:

-   User accounts or cloud synchronization.
-   Translation of any kind (removed; see the change record).
-   A developer-operated server, or any paid API.
-   Subscription plans or monetization.
-   Analytics, advertising, or tracking.
-   Support for browsers outside Chromium as a release requirement.
-   Full dictionary, flashcard, spaced-repetition, or
    vocabulary-management products.
-   Speech recognition or audio transcription.
-   Claims of perfect pronunciation or tone-sandhi
    analysis.
-   Automatic access to private or restricted YouTube content.
-   Circumvention of YouTube access controls, authentication, or
    anti-abuse mechanisms.

------------------------------------------------------------------------

## 5. Functional requirements

Requirement IDs should be used in implementation notes, tests, and issue
references.

### FR-001 --- Extension installation

The project must produce a valid unpacked Chromium extension.

**Acceptance criteria** - `manifest.json` validates against Manifest V3
requirements. - All referenced files exist in the final build output. -
The extension can be loaded through `chrome://extensions/` with
Developer Mode enabled. - No paid service or account is needed for
installation. - Installation and update steps are documented in
`README.md`.

### FR-002 --- Popup

The extension action must open a popup with the primary controls.

The popup must expose: - Master enable/disable. - Pinyin
enable/disable. - Zhuyin enable/disable. - Tone colors enable/disable. -
A route to the settings page.

Controls must be real and connected to persistent state, not decorative
mockups.

### FR-003 --- Persistent settings

Store user preferences in `chrome.storage.local`.

Requirements: - Load defaults when a key is missing. - Validate stored
values. - Recover safely from malformed or outdated settings. - Persist
changes. - Propagate settings changes to active YouTube tabs without
requiring a page reload where feasible. - Do not store subtitle history
or full transcripts by default.

### FR-004 --- Master enable/disable

When disabled, the extension must stop applying its enhancements and
remove its own annotation UI.

It must not disable YouTube's native captions or alter playback.

When re-enabled, enhancement should resume on the active supported page
without requiring a full browser restart.

### FR-005 --- Visible caption observation

Observe YouTube's rendered caption area using `MutationObserver` or
another event-driven mechanism.

Requirements: - Detect caption container creation and removal. - Detect
text changes. - Handle multiple caption segments/lines. - Avoid repeated
processing of identical text. - Handle dynamically recreated DOM
nodes. - Handle YouTube single-page navigation and video changes. -
Clean up observers and event listeners when no longer needed. - Do not
use continuous high-frequency polling as the primary mechanism.

Keep YouTube-specific selectors and DOM assumptions isolated in the
caption adapter so they can be updated when YouTube changes.

### FR-006 --- Transcript retrieval adapter

Implement a separate adapter for obtaining transcript text independently
of currently visible captions, when a supported and legitimate method is
available.

Requirements: - Return a normalized transcript representation. - Handle
unavailable transcripts, disabled transcripts, restricted videos,
unsupported languages, and changed YouTube internals. - Do not assume
undocumented internal endpoints are stable or officially supported. - Do
not bypass access controls or authentication restrictions. - Fail
gracefully and leave visible-caption support usable. - Document exactly
which retrieval paths are implemented and their limitations.

Transcript retrieval is conditional on YouTube availability and
technical access. Do not claim universal support.

### FR-007 --- Unified subtitle model

Both acquisition adapters must produce a common internal data structure.

Suggested model:

``` js
{
  id: "stable-or-generated-caption-id",
  videoId: "youtube-video-id",
  source: "visible-captions",
  language: "zh",
  startTime: 12.5,
  endTime: 15.2,
  originalText: "你好，欢迎来到中国。",
  script: "simplified"
}
```

Allowed `source` values: - `visible-captions` - `transcript`

Allowed `script` values: - `simplified` - `traditional` - `mixed` -
`unknown`

Use actual timestamps when available. Do not invent timing values when
they are unavailable.

### FR-008 --- Language and script detection

Detect or classify: - Chinese text. - Simplified Chinese. - Traditional
Chinese. - Mixed Chinese text. - Non-Chinese text. - Unknown or
ambiguous text.

Do not treat every Han-character sequence as Mandarin. Japanese text,
for example, must not automatically be sent to the Mandarin
pronunciation engine.

Detection should be conservative. If classification is uncertain,
preserve the source text and avoid confidently assigning an incorrect
language.

### FR-009 --- Preserve original Chinese

If the source subtitle is already Chinese: - Preserve its original
characters and script. - Do not silently convert Simplified to
Traditional or vice versa. - Process the source text for pronunciation
annotations. - Do not send it to any external service.

### FR-010 --- Pinyin generation

Pinyin is enabled by default.

Requirements: - Generate tone-marked Pinyin, not only numbered tones. -
Support neutral tone. - Support `ü` and valid orthographic placement of
tone marks. - Use word context to resolve polyphonic characters. -
Preserve punctuation and spacing appropriately. - Align annotations to
the corresponding word or character group. - Handle unknown words
gracefully rather than fabricating certainty.

At minimum, include regression tests for:

  Chinese   Expected Pinyin
  --------- -----------------
  银行      yín háng
  重庆      chóng qìng
  你好      nǐ hǎo
  音乐      yīn yuè
  长大      zhǎng dà

These are minimum test cases, not a claim that the engine will be
correct for every context.

### FR-011 --- Word segmentation

Use a dictionary-backed or otherwise linguistically appropriate Mandarin
segmentation approach.

`Intl.Segmenter` may be used as a helper, but it must not be treated as
sufficient by itself for reliable Mandarin word segmentation and
polyphonic pronunciation.

The implementation agent must evaluate candidate libraries for: -
Browser compatibility. - JavaScript compatibility. - License. -
Maintenance status. - Dictionary coverage. - Contextual pronunciation
support. - Bundle size. - Whether runtime network access is required.

Record the selected dependency and rationale in the repository
documentation.

### FR-012 --- Zhuyin generation

Zhuyin/Bopomofo is supported and OFF by default.

Requirements: - Generate Zhuyin from the same resolved pronunciation
data used for Pinyin. - Preserve syllable alignment. - Include
appropriate tone notation. - Support Simplified and Traditional source
text. - Allow Zhuyin and Pinyin to be shown simultaneously. - Do not
independently guess a second pronunciation during conversion.

Minimum conversion tests:

  Pinyin   Expected Zhuyin
  -------- -----------------
  nǐ       ㄋㄧˇ
  hǎo      ㄏㄠˇ
  zhōng    ㄓㄨㄥ
  guó      ㄍㄨㄛˊ

Verify the converter's conventions for neutral tones and any supported
orthographic variants.

### FR-013 --- Tone identification and colors

Tone colors are ON by default.

Use this approved palette:

  Tone           Color    Hex
  -------------- -------- -----------
  First tone     Red      `#E53935`
  Second tone    Green    `#43A047`
  Third tone     Blue     `#1976D2`
  Fourth tone    Purple   `#8E24AA`
  Neutral tone   Grey     `#808080`

Apply the corresponding tone color to: - Hanzi. - Pinyin. - Zhuyin.

Punctuation must not receive a tone color.

Tone information must also be represented by tone marks/phonetic
notation; color must not be the only carrier of meaning.

**Tone sandhi:** The initial MVP may display lexical/dictionary tones.
It must document that lexical tones do not always match surface
pronunciation in connected speech. Do not claim complete tone-sandhi
support unless it has been implemented and tested.

**Alignment policy:** For a multi-syllable word, the implementation must
define how character coloring maps to syllables. Prefer a pronunciation
result that preserves character-to-syllable alignment. If a library only
returns word-level pronunciation, do not arbitrarily color each
character; use a documented, deterministic fallback.

### FR-014 --- Caption rendering

Render annotations in a dedicated extension-owned layer or another
robust approach that preserves YouTube's native subtitle functionality.

Requirements: - Do not permanently replace or corrupt YouTube's original
caption nodes. - Do not modify video playback logic. - Avoid duplicate
overlays. - Update or remove extension-owned annotations when captions
change. - Preserve synchronization with the video. - Support multiple
lines. - Handle long captions and responsive layouts. - Avoid obscuring
player controls. - Clean up extension-owned DOM and styles when disabled
or navigating away. - Use a dedicated CSS namespace such as `yhc-`. -
Use safe DOM APIs (`createElement`, `textContent`, and safe attribute
assignment). - Never inject untrusted subtitle text
through `innerHTML`.

The implementation agent must choose and document a rendering strategy
after inspecting actual YouTube caption behavior. Do not assume a fixed
YouTube DOM structure without testing.

### FR-015 to FR-019 --- Removed

These covered translation and were removed (see the change record). The
numbers are not reused.

Non-Chinese, unknown and ambiguous subtitles must receive no overlay, and
YouTube's captions must stay visible and unchanged.

Settings stored by the earlier translation feature, including any API key,
must be deleted from local storage.

### FR-020 --- Error handling and graceful degradation

Failures in optional features must not hide or damage original
subtitles.

Examples: - Pinyin library failure: retain original subtitle. - Zhuyin
conversion failure: retain Hanzi and any available Pinyin. - Transcript unavailable: continue with
visible captions. - YouTube DOM change: show a recoverable state or
continue with supported acquisition paths. - Invalid settings: fall back
safely to defaults.

Provide useful, non-technical status/error messages in the UI where
appropriate. Avoid exposing raw stack traces to ordinary users.

------------------------------------------------------------------------

## 6. User interface requirements

### 6.1 Popup

The popup must contain: - Project name. - Master enable switch. - Pinyin
switch. - Zhuyin switch. - Tone-color switch. - Link/button to settings.

Show a clear enabled/disabled state.

Do not include decorative controls that do not work.

### 6.2 Settings page

The settings page must contain: - All popup controls. - Transcript
fallback switch. - A statement of pronunciation limitations. - Extension
version information.

Keep the UI compact and understandable to non-technical users.

### 6.3 Defaults

``` js
export const DEFAULT_SETTINGS = {
  enabled: true,
  showPinyin: true,
  showZhuyin: false,
  showToneColors: true,
  useTranscript: true,
  toneColors: {
    1: "#E53935",
    2: "#43A047",
    3: "#1976D2",
    4: "#8E24AA",
    5: "#808080"
  }
};
```

Use a settings schema/version strategy if settings may evolve. Validate
every value read from storage.

------------------------------------------------------------------------

## 7. Technical architecture

### 7.1 Platform and technologies

  Layer                 Required approach
  --------------------- --------------------------------------------------
  Extension             Chromium Manifest V3
  Main language         JavaScript ES modules
  UI markup             HTML
  Styling               CSS
  Storage               `chrome.storage.local`
  Page integration      Content scripts
  Background work       MV3 service worker when needed
  Caption observation   `MutationObserver` / event-driven
  Tests                 Vitest or a similarly lightweight JS test runner
  Build                 Vite only if needed for bundling

Use JavaScript only for application code. Do not introduce TypeScript,
Python, Rust, or a server-side language into the required runtime.

A build tool is acceptable; the delivered extension must contain
browser-ready JavaScript and assets.

### 7.2 Suggested module responsibilities

**Content script** - Starts and stops page integration. - Coordinates
caption observation and rendering. - Handles YouTube page navigation. -
Receives settings updates.

**Caption observer** - Watches visible caption DOM. - Extracts
normalized caption text. - Detects changes and duplicate content. -
Cleans up observers.

**Transcript adapter** - Attempts supported transcript acquisition. -
Normalizes entries and timestamps. - Reports availability and failure
states.

**Subtitle normalizer** - Produces the unified subtitle data model. -
Normalizes whitespace and line breaks without losing meaningful
punctuation.

**Language/script detector** - Identifies likely language and Chinese
script. - Avoids overconfident classification.

**Segmentation/pronunciation engine** - Segments Chinese text. -
Resolves contextual Pinyin. - Produces aligned syllable data. - Converts
resolved pronunciation to Zhuyin. - Exposes tone identifiers.

**Tone mapper** - Maps tone identifiers to the approved palette. -
Handles neutral and unknown tones distinctly. - Does not color
punctuation.

**Caption renderer** - Builds and updates extension-owned annotation
UI. - Keeps native captions intact. - Applies settings and cleanup.

**Settings manager** - Reads, validates, migrates, and writes local
preferences. - Notifies relevant extension components of changes.

**Background service worker** - Not needed: no feature requires
background privileges.

------------------------------------------------------------------------

## 8. Recommended repository structure

The implementation agent may refine this structure if necessary, but
must preserve clear module boundaries.

``` text
youtube-hanzi-companion/
├── manifest.json
├── package.json
├── vite.config.js
├── README.md
├── LICENSE
├── CONTRIBUTING.md
├── PRIVACY.md
├── CHANGELOG.md
├── public/
│   └── icons/
│       ├── icon16.png
│       ├── icon48.png
│       └── icon128.png
├── src/
│   ├── content/
│   │   ├── content.js
│   │   ├── caption-observer.js
│   │   ├── transcript-adapter.js
│   │   └── caption-renderer.js
│   ├── popup/
│   │   ├── popup.html
│   │   ├── popup.css
│   │   └── popup.js
│   ├── options/
│   │   ├── options.html
│   │   ├── options.css
│   │   └── options.js
│   ├── core/
│   │   ├── language-detector.js
│   │   ├── script-detector.js
│   │   ├── subtitle-normalizer.js
│   │   └── settings-form.js
│   ├── chinese/
│   │   ├── segmenter.js
│   │   ├── pinyin-engine.js
│   │   ├── zhuyin-engine.js
│   │   ├── tone-mapper.js
│   │   └── pronunciation-engine.js
│   ├── settings/
│   │   ├── defaults.js
│   │   └── settings-manager.js
│   └── styles/
│       └── captions.css
└── tests/
    ├── settings.test.js
    ├── language-detection.test.js
    ├── segmentation.test.js
    ├── pinyin.test.js
    ├── zhuyin.test.js
    ├── tone-colors.test.js
    └── subtitle-rendering.test.js
```

Do not create empty files merely to match this tree. Every created
module must have a defined purpose and working implementation.

------------------------------------------------------------------------

## 9. Manifest and permissions

A starting Manifest V3 configuration may resemble:

``` json
{
  "manifest_version": 3,
  "name": "YouTube Hanzi Companion",
  "version": "0.1.0",
  "description": "Learn Mandarin with Pinyin, Zhuyin and tone-colored YouTube subtitles.",
  "permissions": ["storage"],
  "host_permissions": ["https://www.youtube.com/*"],
  "action": {
    "default_popup": "popup/popup.html"
  },
  "options_page": "options/options.html",
  "content_scripts": [
    {
      "matches": ["https://www.youtube.com/*"],
      "js": ["content/content.js"],
      "css": ["styles/captions.css"],
      "run_at": "document_idle"
    }
  ]
}
```

This is a starting point, not a guaranteed final build manifest. The
build process may change output paths.

The implementation agent must: - Validate the manifest against current
Chromium Manifest V3 behavior. - Add only permissions actually needed. -
Request no optional or additional host permissions. - Avoid broad
`<all_urls>` access unless technically necessary and explicitly
justified. - Verify all paths against the packaged output.

------------------------------------------------------------------------

## 10. Privacy and security requirements

### 10.1 Data handling

-   User preferences remain in local browser storage.
-   Do not collect personal information.
-   Do not add analytics or advertising.
-   Do not store complete transcripts by default.
-   Do not transmit subtitle or transcript text anywhere.
-   The extension makes no network requests of its own.
-   Do not embed credentials or secrets in extension source.

### 10.2 Secure coding

-   Treat YouTube caption and transcript text as untrusted input.
-   Use safe DOM construction and `textContent`.
-   Never evaluate or execute remote content.
-   Do not load runtime JavaScript from CDNs.
-   Keep memory use bounded.
-   Request no network access.
-   Avoid logging raw subtitle content.
-   Handle unexpected data without crashing the extension.

### 10.3 Dependencies

Before adding a dependency: 1. Confirm it supports browser use. 2.
Confirm its license is compatible with the project license. 3. Check
whether dictionaries/data files have separate licenses. 4. Check
maintenance status. 5. Check bundle size. 6. Check whether it requires
network access. 7. Add attribution/notices where required.

Bundle required runtime dependencies locally.

------------------------------------------------------------------------

## 11. Performance and reliability requirements

These are engineering targets, not guaranteed measurements.

  -----------------------------------------------------------------------
  Area                                Target
  ----------------------------------- -----------------------------------
  Startup                             No noticeable YouTube playback
                                      delay

  Caption observation                 Event-driven, not continuous rapid
                                      polling

  Typical short caption processing    Aim for under 100 ms on a modern
                                      desktop

  Duplicate work                      Avoid repeated processing of
                                      unchanged captions

  Video navigation                    Stale work cancelled or ignored

  Failure handling                    Original subtitles remain available

  Memory                              No unbounded observers, DOM nodes,
                                      or caches
  -----------------------------------------------------------------------

The implementation agent must measure actual behavior and report results
honestly.

------------------------------------------------------------------------

## 12. Testing requirements

### 12.1 Unit tests

At minimum, cover: - Default settings. - Storage validation and
recovery. - Settings updates. - Chinese language/script detection. -
Segmentation. - Polyphonic pronunciation examples. - Pinyin tone
marks. - Pinyin-to-Zhuyin conversion. - Tone-to-color mapping. -
Punctuation handling. - Non-Chinese text left untouched. - Deletion of
obsolete stored settings.

### 12.2 Integration tests

Cover: - Popup to storage. - Settings page to storage. - Storage changes
to active content scripts. - Caption observer to normalizer. -
Normalizer to pronunciation engine. - Pronunciation output to
renderer. - Caption language changes to overlay removal.

### 12.3 Manual Chromium tests

Test at least: 1. A video with visible Chinese captions. 2. A video with
Traditional Chinese captions. 3. A video with English captions and
no overlay. 4. A video whose captions change between Chinese and another
language. 5. A video with no available captions. 6. A video with
transcript data available. 7. A video where transcript retrieval is
unavailable. 8. Switching videos without reloading the YouTube tab. 9.
Enabling/disabling Pinyin and Zhuyin while a video is playing. 10.
Disabling the master switch. 11. Browser restart and settings
persistence. 12. Long and multi-line captions.

Record browser version, test cases, results, and known failures in a
test report or GitHub issue.

------------------------------------------------------------------------

## 13. Acceptance criteria

The MVP is complete only when the following criteria are implemented and
verified.

-   [ ] A public GitHub repository contains the source.
-   [ ] The extension loads in Chromium using Developer Mode.
-   [ ] Manifest V3 is valid.
-   [ ] Popup controls work.
-   [ ] Settings page works.
-   [ ] Settings persist across browser restarts.
-   [ ] Master enable/disable works.
-   [ ] Visible YouTube captions are detected.
-   [ ] Caption changes are handled without duplicate annotations.
-   [ ] YouTube video navigation is handled.
-   [ ] Transcript retrieval is implemented where feasible and
    limitations are documented.
-   [ ] Unavailable transcripts do not break visible-caption support.
-   [ ] Simplified Chinese is supported.
-   [ ] Traditional Chinese is supported.
-   [ ] Original Chinese script is preserved.
-   [ ] Contextual Pinyin is generated.
-   [ ] Pinyin is ON by default.
-   [ ] Zhuyin is generated from the same pronunciation data.
-   [ ] Zhuyin is OFF by default.
-   [ ] Pinyin and Zhuyin can be shown simultaneously.
-   [ ] Tone colors use the approved five-tone palette.
-   [ ] Hanzi and pronunciation annotations receive the corresponding
    tone colors.
-   [ ] Punctuation is not tone-colored.
-   [ ] No paid API or mandatory backend is required.
-   [ ] No remote executable JavaScript is loaded.
-   [ ] No subtitle text leaves the browser.
-   [ ] Non-Chinese captions are left untouched.
-   [ ] Obsolete translation settings are deleted from storage.
-   [ ] Privacy information is documented.
-   [ ] Dependencies and data licenses are documented.
-   [ ] Automated tests pass.
-   [ ] Manual Chromium test results are documented.
-   [ ] README installation instructions are complete.

------------------------------------------------------------------------

## 14. GitHub repository requirements

The public repository must include:

  -----------------------------------------------------------------------
  File                                Required content
  ----------------------------------- -----------------------------------
  `README.md`                         Product description, features,
                                      installation, setup, limitations

  `LICENSE`                           Selected open-source license

  `CONTRIBUTING.md`                   Contribution workflow and coding
                                      expectations

  `PRIVACY.md`                        Local processing and permissions

  `CHANGELOG.md`                      Version history
  -----------------------------------------------------------------------

MIT is a reasonable candidate for the project's own source code, subject
to checking all dependency and dictionary licenses. Do not apply the
project's license to third-party data whose terms differ.

Suggested release progression:

  Version   Scope
  --------- -----------------------------------
  `0.1.0`   Extension foundation and settings
  `0.2.0`   Visible YouTube captions
  `0.3.0`   Pinyin engine
  `0.4.0`   Zhuyin and tone colors
  `0.5.0`   Transcript adapter
  `0.10.0`  Translation removed
  `1.0.0`   Tested public MVP

GitHub Releases should provide a ZIP of the ready-to-load extension
build when practical.

------------------------------------------------------------------------

## 15. Implementation sequence

Build incrementally. Keep each phase installable and testable.

### Phase 1 --- Foundation

-   Create repository and project configuration.
-   Implement Manifest V3.
-   Implement popup and settings page.
-   Implement storage defaults, validation, and persistence.
-   Implement master switch.
-   Confirm installation in Chromium.

**Exit condition:** The extension installs; settings work and persist.

### Phase 2 --- YouTube captions

-   Implement visible caption detection.
-   Implement mutation handling and deduplication.
-   Handle YouTube single-page navigation.
-   Define normalized subtitle data.
-   Implement transcript adapter where feasible.

**Exit condition:** Subtitle text is reliably detected in supported test
cases.

### Phase 3 --- Chinese processing

-   Add language/script detection.
-   Select and bundle segmentation/pronunciation dependencies.
-   Implement contextual Pinyin.
-   Implement Zhuyin conversion.
-   Implement tone mapping.

**Exit condition:** Test Chinese phrases produce aligned, testable
pronunciation data.

### Phase 4 --- Rendering

-   Implement extension-owned annotation rendering.
-   Add Pinyin and Zhuyin independent toggles.
-   Add tone colors.
-   Handle caption changes, timing, multi-line layout, and cleanup.

**Exit condition:** Annotations work on real YouTube videos without
breaking native captions or playback.

### Phase 5 --- Removed

Translation is no longer part of the product.

### Phase 6 --- Release readiness

-   Run automated tests.
-   Run manual Chromium tests.
-   Review permissions and security.
-   Verify licenses.
-   Complete documentation.
-   Package a release ZIP.

**Exit condition:** All applicable acceptance criteria are met, and
unsupported cases are documented.

------------------------------------------------------------------------

## 16. AI coding-agent operating instructions

The AI coding agent must follow these rules:

1.  **Inspect before editing.** If a repository already exists, inspect
    its files and current state before proposing replacements.
2.  **Plan briefly, then implement.** Do not spend the entire task
    producing another architecture document.
3.  **Build real files.** Implement functional modules, UI,
    configuration, and tests.
4.  **Do not fabricate verification.** Never claim a browser test,
    build, or test suite passed unless it was actually run.
5.  **Preserve settled decisions.** Do not ask again whether the project
    should use JavaScript, GitHub, Pinyin, or Zhuyin, or whether
    translation should return.
6.  **Do not over-engineer.** No server, database, login, analytics, or
    complex framework without a demonstrated need.
7.  **Resolve dependency choices explicitly.** Verify package and
    dictionary licenses, browser compatibility, and contextual
    pronunciation behavior.
8.  **Keep YouTube integration isolated.** YouTube's DOM and transcript
    behavior can change.
9.  **Preserve native captions.** Enhancements must be removable and
    must not damage YouTube's subtitle system.
10. **Protect user privacy.** Subtitle text stays in the browser.
11. **Handle partial failure.** A failure in one optional feature must
    not disable the rest of the extension.
12. **Document trade-offs.** Explain unsupported transcript cases,
    pronunciation limitations and tone-sandhi behavior.
13. **Update tests with code.** Every significant processing change
    should include or update tests.
14. **Keep the repository runnable.** Provide exact build, test, and
    load-unpacked commands.
15. **Report completion precisely.** List implemented features, commands
    run, test results, and remaining limitations.

### Required final implementation report

At the end of an implementation task, report: - Files created or
modified. - Features implemented. - Dependencies selected and license
findings. - Build command and result. - Test command and result. -
Manual browser checks completed or still required. - Known
limitations. - Exact instructions for loading the extension in Chromium.

------------------------------------------------------------------------

## 17. Definition of the intended user experience

A user opens a YouTube video with Chinese subtitles and enables YouTube
Hanzi Companion.

The extension displays the original Hanzi with Pinyin above it. If the
user enables Zhuyin, Zhuyin appears as an additional pronunciation
annotation. Both pronunciation systems and the Hanzi use the
corresponding tone colors.

If the user watches a non-Chinese video, the extension adds nothing and
YouTube's subtitles appear as usual.

The original YouTube subtitles remain accessible. If transcript retrieval
or pronunciation processing fails, the extension degrades gracefully
instead of breaking playback.

------------------------------------------------------------------------

## 18. Final instruction

**Start implementation with Phase 1.** Do not merely restate this
document or generate another high-level proposal. Create the actual
installable JavaScript-only Manifest V3 extension foundation, working
popup, settings page, persistent storage, and tests. Then proceed
through the phases in order, keeping the project runnable and
documenting verified results.

This document is the project's requirements baseline. Any change to an
approved product decision must be clearly identified and justified
rather than silently introduced.

------------------------------------------------------------------------

## Change record

**Translation removed (December 2026), at the project owner's request.**
This removes the LibreTranslate adapter, translation settings and consent,
the translation output script choice, the background service worker and
optional host permissions. FR-015 to FR-019 and Phase 5 are retired.
Support for Simplified and Traditional source subtitles is unchanged.
