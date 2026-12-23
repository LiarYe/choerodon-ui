import moment from 'moment';
import defaultLocale from './default';
import type { Locale } from './index';

let runtimeLocale: Locale = { ...defaultLocale };
let hasRuntimeLocale = false;
let imperativeLocale = runtimeLocale;
const providerLocales = new Map<object, Locale>();
const listeners = new Set<() => void>();

function mergeLocale(base: Locale, locale?: Locale): Locale {
  const merged = { ...base };
  if (locale) {
    Object.keys(locale).forEach(key => {
      const value = locale[key];
      if (value !== undefined) {
        merged[key] = value && typeof value === 'object' ? { ...base[key], ...value } : value;
      }
    });
  }
  return merged;
}

function updateImperativeLocale() {
  // A separate default for imperative roots (e.g. Modal.confirm) preserves Provider compatibility
  // without leaking one Provider's overrides to React consumers in another tree.
  let providerLocale: Locale | undefined;
  providerLocales.forEach(locale => { providerLocale = locale; });
  imperativeLocale = hasRuntimeLocale ? runtimeLocale : providerLocale || runtimeLocale;
  moment.locale(imperativeLocale.locale);
  listeners.forEach(listener => listener());
}

export function changeRuntimeLocale(newLocale?: Locale) {
  hasRuntimeLocale = !!newLocale;
  runtimeLocale = newLocale
    ? mergeLocale(!newLocale.locale || newLocale.locale === runtimeLocale.locale ? runtimeLocale : defaultLocale, newLocale)
    : { ...defaultLocale };
  updateImperativeLocale();
}

export function setProviderLocale(provider: object, locale?: Locale) {
  // Only a committed locale change can become the global Provider fallback.
  providerLocales.delete(provider);
  providerLocales.set(provider, mergeLocale(defaultLocale, locale));
  updateImperativeLocale();
}

export function removeProviderLocale(provider: object) {
  if (providerLocales.delete(provider)) {
    updateImperativeLocale();
  }
}

export function subscribeRuntimeLocale(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getRuntimeLocaleDefaults() {
  return runtimeLocale;
}

export function getRuntimeLocaleCode() {
  return hasRuntimeLocale ? runtimeLocale.locale : undefined;
}

export function getRuntimeLocale() {
  return imperativeLocale;
}
