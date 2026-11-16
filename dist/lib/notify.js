// Generated from src/lib/notify.ts by npm run build:vercel — edit the file in src/, not this one.
// Sends each new website booking request to the Telegram group chosen in Admin → Telegram.

import { business } from '../config/business.js';
                                                 
import { SettingsStore } from '../db/settings.js';
                                          
import { tr } from '../i18n/index.js';
import { formatDisplayDate, nightsBetween } from './dates.js';
import { settings } from './env.js';
import { estimateStay, formatMoney, monthlyEtb } from './pricing.js';
import { sendTelegram, telegramToken, tg, tokenLooksValid } from './telegram.js';

export const TELEGRAM_CHAT_KEY = 'telegram_chat_id';
export const TELEGRAM_TITLE_KEY = 'telegram_chat_title';

/** The chat that gets booking requests: TELEGRAM_CHAT_ID if set, otherwise the one picked in the admin. */
export async function telegramChat(db    )                                                {
  const fromEnv = (process.env.TELEGRAM_CHAT_ID || '').trim();
  if (fromEnv) return { id: fromEnv, title: fromEnv };
  const s = new SettingsStore(db);
  const id = await s.get(TELEGRAM_CHAT_KEY);
  return id ? { id, title: (await s.get(TELEGRAM_TITLE_KEY)) || id } : null;
}

export function adminBookingUrl(id        )                {
  return settings.adminHost ? `https://${settings.adminHost}/admin/bookings/${id}` : null;
}

export function bookingMessage(b         )         {
  const unit = business.units.find((u) => u.id === b.requestedUnitId);
  const n = nightsBetween(b.checkIn, b.checkOut) ?? 0;
  const monthly = unit ? monthlyEtb(unit) : null;
  const estimate = monthly ? estimateStay(monthly, n) : null;
  const how = b.contactMethod === 'whatsapp' ? 'WhatsApp' : b.contactMethod === 'phone' ? 'Phone call' : 'Email';
  const lines = [
    `🔔 <b>New booking request</b> · ${tg(b.reference)}`,
    '',
    `👤 <b>${tg(b.fullName)}</b>`,
    `📞 ${tg(b.phone)}${b.email ? `\n✉️ ${tg(b.email)}` : ''}`,
    `💬 Prefers: ${how}${b.lang === 'am' ? ' · wrote in Amharic' : ''}`,
    '',
    `🏠 ${unit ? tg(tr(unit.name, 'en')) : 'No preference'}`,
    `📅 ${tg(formatDisplayDate(b.checkIn))} → ${tg(formatDisplayDate(b.checkOut))} (${n} night${n === 1 ? '' : 's'})`,
    `👥 ${b.guests} guest${b.guests === 1 ? '' : 's'}`,
    estimate ? `💰 About ${tg(formatMoney(estimate, 'ETB'))} (estimate)` : monthly ? `💰 ${tg(formatMoney(monthly, 'ETB'))} a month — shorter stay, send a price` : '',
    b.message ? `\n📝 ${tg(b.message.slice(0, 600))}` : '',
    '',
    '<i>Not confirmed yet — reply to the guest, then confirm in the admin.</i>',
  ];
  return lines.filter((l, i, all) => !(l === '' && all[i - 1] === '')).join('\n').trim();
}

/** Never throws: a Telegram problem must not stop a booking request. */
export async function notifyNewRequest(db    , b         )                   {
  try {
    if (!tokenLooksValid(telegramToken())) return false;
    const chat = await telegramChat(db);
    if (!chat) return false;
    const url = adminBookingUrl(b.id);
    await sendTelegram(chat.id, bookingMessage(b), url ? { text: 'Open in admin', url } : undefined);
    return true;
  } catch (err) {
    console.error('[telegram] could not send booking request:', err instanceof Error ? err.message : err);
    return false;
  }
}
