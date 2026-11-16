// Generated from src/i18n/index.ts by npm run build:vercel — edit the file in src/, not this one.
                                                     
import { am } from './am.js';
import { en,                 } from './en.js';

export const LANGS         = ['en', 'am'];
export const defaultLocale       = 'en';

const dictionaries                           = { en, am };

export function getDictionary(lang       = defaultLocale)             {
  return dictionaries[lang] ?? en;
}

export function isLang(value         )                {
  return value === 'en' || value === 'am';
}

/** Pick the right language from a business-config text. Falls back to English. */
                                                   
                                                                             
export function tr(text                         , lang      )                {
  if (text === null || text === undefined) return null;
  if (typeof text === 'string') return text;
  return (lang === 'am' ? text.am : undefined) ?? text.en;
}

/** Fill {placeholders}: fmt('Hello {name}', { name: 'Abebe' }). */
export function fmt(template        , values                                 )         {
  return template.replace(/\{(\w+)\}/g, (m, key        ) => (key in values ? String(values[key]) : m));
}

/** "35 nights (about 1 month)" in the chosen language. */
export function describeDurationIn(t            , nights        )         {
  const d = t.duration;
  const nightStr = (n        ) => fmt(n === 1 ? d.night1 : d.nights, { n });
  const base = nightStr(nights);
  if (nights >= 28) {
    const months = Math.floor(nights / 30);
    return `${base} (${months >= 1 ? fmt(months === 1 ? d.month1 : d.months, { n: months }) : d.aboutFourWeeks})`;
  }
  if (nights >= 7) {
    const w = Math.floor(nights / 7);
    const r = nights % 7;
    return `${base} (${fmt(w === 1 ? d.week1 : d.weeks, { n: w })}${r ? ` + ${nightStr(r)}` : ''})`;
  }
  return base;
}
