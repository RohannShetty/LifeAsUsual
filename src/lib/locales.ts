export type SupportedLocale = 'en-IN' | 'hi-IN' | 'mr-IN';
export type LocaleCoverageStatus = 'pilot-active' | 'pilot-foundation';

export interface LocaleStrings {
  navHome: string;
  navStart: string;
  navChapters: string;
  navGuides: string;
  navExplore: string;
  navProgress: string;
  navPicks: string;
  navIndia: string;
  navAbout: string;
  navSettings: string;
  navOffline: string;
  navChecklists: string;
  settingsTitle: string;
  settingsClose: string;
  settingsLanguage: string;
  settingsLanguageNote: string;
  languageEnglish: string;
  languageHindi: string;
  languageMarathi: string;
  emergencyBanner: string;
  draftNotice: string;
  offlineUnavailable: string;
  checklistsEmpty: string;
  jurisdictionUnsupported: string;
  jurisdictionDraft: string;
}

export interface LocaleBundle {
  code: SupportedLocale;
  htmlLang: string;
  ogLocale: string;
  nativeName: string;
  englishName: string;
  script: 'Latin' | 'Devanagari';
  coverageStatus: LocaleCoverageStatus;
  strings: LocaleStrings;
}

export interface UiStringsRegistry {
  schemaVersion: number;
  locales: Record<SupportedLocale, LocaleBundle>;
}

export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ['en-IN', 'hi-IN', 'mr-IN'];
const DEVANAGARI_RE = /[\u0900-\u097F]/;

export function validateLocaleRegistry(registry: UiStringsRegistry): string[] {
  const errors: string[] = [];
  if (registry.schemaVersion !== 1) {
    errors.push('Unsupported locale registry schemaVersion');
  }
  const baseKeys = Object.keys(registry.locales['en-IN']?.strings ?? {}).sort();
  if (baseKeys.length === 0) {
    errors.push('en-IN base locale strings missing');
    return errors;
  }

  for (const code of SUPPORTED_LOCALES) {
    const bundle = registry.locales[code];
    if (!bundle) {
      errors.push(`Missing locale bundle: ${code}`);
      continue;
    }
    const keys = Object.keys(bundle.strings ?? {}).sort();
    for (const key of baseKeys) {
      if (!keys.includes(key)) {
        errors.push(`Locale ${code} is missing key: ${key}`);
        continue;
      }
      const val = bundle.strings[key as keyof LocaleStrings];
      if (!val || !val.trim()) {
        errors.push(`Locale ${code} has empty string for ${key}`);
      }
      if (bundle.script === 'Devanagari' && !DEVANAGARI_RE.test(val)) {
        errors.push(`Locale ${code} key ${key} must contain Devanagari script`);
      }
    }
    // Preserve emergency numbers 112 and 1930 across all locales
    if (!bundle.strings.emergencyBanner.includes('112') || !bundle.strings.emergencyBanner.includes('1930')) {
      errors.push(`Locale ${code} emergencyBanner must preserve 112 and 1930`);
    }
  }
  return errors;
}
