export const SCHEMA_VERSION = 2;

export const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  showPinyin: true,
  showZhuyin: false,
  showToneColors: true,
  toneColors: Object.freeze({ 1: '#E53935', 2: '#43A047', 3: '#1976D2', 4: '#8E24AA', 5: '#808080' }),
  // Addition to the specified defaults; see docs/DECISIONS.md.
  useTranscript: true
});

// Stored by 0.9.0 for the removed translation feature (one of them is an API key).
export const OBSOLETE_KEYS = Object.freeze(['autoTranslate', 'translationProvider', 'translationEndpoint',
  'translationTargetScript', 'translationConsentEndpoint', 'translationApiKey']);
