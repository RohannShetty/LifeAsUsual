import localeRegistry from '../../data/locales/ui-strings.json';
import { SUPPORTED_LOCALES, type LocaleStrings, type SupportedLocale, type UiStringsRegistry } from './locales';

const registry = localeRegistry as UiStringsRegistry;

function isSupportedLocale(value: string): value is SupportedLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

/**
 * Apply the deliberately small UI-language pilot. This changes only elements
 * explicitly marked with data-locale-key; it never translates article content.
 */
export function applyLocaleUi(documentRef: Document, requestedLocale: string): SupportedLocale {
  const locale: SupportedLocale = isSupportedLocale(requestedLocale) ? requestedLocale : 'en-IN';
  const bundle = registry.locales[locale];
  const root = documentRef.documentElement;

  root.lang = bundle.htmlLang;
  root.dataset.locale = locale;

  const openGraphLocale = documentRef.querySelector<HTMLMetaElement>('meta[property="og:locale"]');
  if (openGraphLocale) openGraphLocale.content = bundle.ogLocale;

  documentRef.querySelectorAll<HTMLElement>('[data-locale-key]').forEach((element) => {
    const key = element.dataset.localeKey as keyof LocaleStrings | undefined;
    if (!key) return;
    const translated = bundle.strings[key];
    if (typeof translated === 'string' && translated.trim()) element.textContent = translated;
  });

  documentRef.querySelectorAll<HTMLElement>('[data-locale-aria]').forEach((element) => {
    const key = element.dataset.localeAria as keyof LocaleStrings | undefined;
    if (!key) return;
    const translated = bundle.strings[key];
    if (typeof translated === 'string' && translated.trim()) {
      element.setAttribute('aria-label', translated);
      element.setAttribute('title', translated);
    }
  });

  const selector = documentRef.querySelector<HTMLSelectElement>('[data-locale-select]');
  if (selector) selector.value = locale;

  return locale;
}
