import { writable } from 'svelte/store';

/**
 * The language the gallery's dates, times and numbers are written in. The kit
 * defaults to the browser's language, which mixed Russian dates into English
 * copy; the gallery picks one, and the switch shows each component localised.
 */
export const locales = [
  { value: 'en-US', label: 'English' },
  { value: 'de-DE', label: 'Deutsch' },
  { value: 'ru-RU', label: 'Русский' },
  { value: 'ja-JP', label: '日本語' },
  { value: 'ar-EG', label: 'العربية' },
];

export const locale = writable('en-US');
