# Contributing

1. Open an issue describing the change; cite requirement IDs (FR-xxx) where they apply.
2. Branch, make the change, and add or update tests.
3. Run `npm run lint`, `npm test` and `npm run test:browser`.
4. In the pull request, say what you checked on real YouTube, with the browser version.

Use plain JavaScript ES modules. Keep YouTube selectors inside the two adapter files, never use `innerHTML` with subtitle text, do not log subtitle text, and do not add network requests or permissions without documenting them in `PRIVACY.md`.

For a wrong reading, include the sentence, the reading shown and the reading expected, and add it to `tests/pronunciation.test.js`.
