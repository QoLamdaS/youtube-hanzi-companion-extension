export const SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  showPinyin: true,
  showZhuyin: false,
  showToneColors: true,
  autoTranslate: false,
  translationProvider: 'libretranslate',
  translationEndpoint: '',
  translationTargetScript: 'simplified',
  toneColors: Object.freeze({ 1: '#E53935', 2: '#43A047', 3: '#1976D2', 4: '#8E24AA', 5: '#808080' }),
  // Additions to the specified defaults; see docs/DECISIONS.md.
  translationConsentEndpoint: '',
  translationApiKey: '',
  useTranscript: true
});
