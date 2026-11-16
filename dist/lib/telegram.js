// Generated from src/lib/telegram.ts by npm run build:vercel — edit the file in src/, not this one.
// Telegram: every new booking request from the website is sent to your Telegram
// group (or to you directly) by your own bot.
//
// Set-up (once, from a phone):
//   1. In Telegram, open @BotFather → /newbot → choose a name → copy the token.
//   2. Put the token in the hosting settings as TELEGRAM_BOT_TOKEN.
//   3. Add the bot to your team's Telegram group (or send the bot a message).
//   4. Admin → Telegram → "Find my group" → "Send booking requests here".
//
// Sending never blocks a booking: if Telegram is slow or down, the request is still
// saved and shown in the admin as always.

                                                                         

                              
let fetchImpl            = (...args) => fetch(...args);

/** For the tests: replace the network call. */
export function setTelegramFetch(f                  )       {
  fetchImpl = f ?? ((...args) => fetch(...args));
}

export function telegramToken()         {
  return (process.env.TELEGRAM_BOT_TOKEN || '').trim();
}

/** A bot token looks like "123456789:AA…". */
export function tokenLooksValid(token        )          {
  return /^\d{5,}:[\w-]{30,}$/.test(token);
}

async function call   (method        , body                         , timeoutMs = 5000)             {
  const token = telegramToken();
  if (!tokenLooksValid(token)) throw new Error('TELEGRAM_BOT_TOKEN is missing or not valid.');
  const res = await fetchImpl(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = (await res.json().catch(() => ({})))                                                      ;
  if (!res.ok || !data.ok) throw new Error(data.description || `Telegram answered ${res.status}.`);
  return data.result     ;
}

/** Sends one message. `button` adds a tappable link under the message (https only). */
export async function sendTelegram(chatId        , html        , button                                )                {
  await call('sendMessage', {
    chat_id: chatId,
    text: html,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(button && /^https:\/\//.test(button.url) ? { reply_markup: { inline_keyboard: [[{ text: button.text, url: button.url }]] } } : {}),
  });
}

                  
                              
                                     
                                   
 
                                                                                                                          

/** Groups and people the bot has seen recently (after it was added to a group or got a message). */
export async function findChats()                          {
  const updates = await call          ('getUpdates', { limit: 100, allowed_updates: ['message', 'my_chat_member', 'channel_post'] });
  const seen = new Map                      ();
  for (const u of updates) {
    const c = u.my_chat_member?.chat ?? u.message?.chat ?? u.channel_post?.chat;
    if (!c) continue;
    const title = c.title || [c.first_name, c.last_name].filter(Boolean).join(' ') || (c.username ? '@' + c.username : String(c.id));
    seen.set(String(c.id), { id: String(c.id), title, type: c.type });
  }
  return [...seen.values()];
}

/** Telegram HTML needs only these three characters escaped. */
export function tg(value         )         {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
