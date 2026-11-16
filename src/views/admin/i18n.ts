// Admin language (English / Amharic). Each request runs inside `withAdminLang`,
// so two team members using different languages at the same time never mix.
// Every admin text is written in English in the code and looked up in AM below;
// anything missing simply stays in English.

import { AsyncLocalStorage } from 'node:async_hooks';
import { AM } from './am.ts';

export type AdminLang = 'en' | 'am';
export const ADMIN_LANG_COOKIE = 'gh_admin_lang';

interface AdminContext { lang: AdminLang; path: string }
const store = new AsyncLocalStorage<AdminContext>();

/** Run one admin request with its language and the page address (used by the language switch to come back). */
export function withAdminLang<T>(lang: AdminLang, path: string, fn: () => T): T {
  return store.run({ lang, path }, fn);
}

export function adminLang(): AdminLang {
  return store.getStore()?.lang ?? 'en';
}

export function adminPath(): string {
  return store.getStore()?.path ?? '/admin';
}

/** Only local admin addresses are allowed as a "come back to" target. */
export function safeBack(value: string | null | undefined): string {
  return value && /^\/admin(\/[\w\-/]*)?(\?[\w=&%.\-]*)?(#[\w-]*)?$/.test(value) ? value : '/admin';
}

/** Translate an English admin text; `{name}` placeholders are filled from `vars`. */
export function L(en: string, vars?: Record<string, string | number>): string {
  const text = adminLang() === 'am' ? (AM[en] ?? en) : en;
  return vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : text;
}

export function missingTranslations(keys: string[]): string[] {
  return keys.filter((k) => !(k in AM));
}
