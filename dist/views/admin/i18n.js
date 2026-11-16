// Generated from src/views/admin/i18n.ts by npm run build:vercel — edit the file in src/, not this one.
// Admin language (English / Amharic). Each request runs inside `withAdminLang`,
// so two team members using different languages at the same time never mix.
// Every admin text is written in English in the code and looked up in AM below;
// anything missing simply stays in English.

import { AsyncLocalStorage } from 'node:async_hooks';
import { AM } from './am.js';

                                    
export const ADMIN_LANG_COOKIE = 'gh_admin_lang';

                                                        
const store = new AsyncLocalStorage              ();

/** Run one admin request with its language and the page address (used by the language switch to come back). */
export function withAdminLang   (lang           , path        , fn         )    {
  return store.run({ lang, path }, fn);
}

export function adminLang()            {
  return store.getStore()?.lang ?? 'en';
}

export function adminPath()         {
  return store.getStore()?.path ?? '/admin';
}

/** Only local admin addresses are allowed as a "come back to" target. */
export function safeBack(value                           )         {
  return value && /^\/admin(\/[\w\-/]*)?(\?[\w=&%.\-]*)?(#[\w-]*)?$/.test(value) ? value : '/admin';
}

/** Translate an English admin text; `{name}` placeholders are filled from `vars`. */
export function L(en        , vars                                  )         {
  const text = adminLang() === 'am' ? (AM[en] ?? en) : en;
  return vars ? text.replace(/\{(\w+)\}/g, (m, k        ) => (k in vars ? String(vars[k]) : m)) : text;
}

export function missingTranslations(keys          )           {
  return keys.filter((k) => !(k in AM));
}
