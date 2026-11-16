// Generated from src/lib/pricing.ts by npm run build:vercel — edit the file in src/, not this one.
// Indicative pricing. Prices are only shown when the owner has configured them.
// No exchange rates are used: each currency is shown exactly as configured.

                                                                         

                                                          

                                 
                     
                     
                 
 

const ORDER               = ['nightly', 'weekly', 'monthly'];

function isPrice(value         )                  {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

/** All prices the owner has actually set for a unit. */
export function configuredRates(unit            )                   {
  const rates                   = [];
  for (const currency of ['ETB', 'USD']              ) {
    const card                       = unit.prices[currency];
    if (!card) continue;
    for (const period of ORDER) {
      const amount = card[period];
      if (isPrice(amount)) rates.push({ currency, period, amount });
    }
  }
  return rates;
}

/** The headline "From …" price: the shortest configured period, per currency. */
export function headlineRates(unit            )                   {
  const rates = configuredRates(unit);
  const result                   = [];
  for (const currency of ['ETB', 'USD']              ) {
    const first = rates.find((r) => r.currency === currency);
    if (first) result.push(first);
  }
  return result;
}

export function formatMoney(amount        , currency          , lang              = 'en')         {
  const formatted = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(amount);
  if (currency === 'USD') return `US$${formatted}`;
  return `${formatted} ${lang === 'am' ? 'ብር' : 'ETB'}`;
}

/** Monthly price of a room in ETB, or null when not set. */
export function monthlyEtb(unit            )                {
  const m = unit.prices.ETB?.monthly;
  return typeof m === 'number' && m > 0 ? m : null;
}

/**
 * Estimated price for a stay of a month or longer: the monthly price times the
 * number of months (nights ÷ 30, at least one month), rounded to the nearest 1,000.
 * Shorter stays return null — the host quotes those.
 */
export function estimateStay(monthly        , nights        )                {
  if (!(nights >= 28)) return null;
  return Math.round((monthly * Math.max(1, nights / 30)) / 1000) * 1000;
}

/**
 * Which rate tier usually applies to a stay length. This is only a hint for
 * the guest; the host always confirms the final price.
 */
export function suggestedPeriod(nights        )             {
  if (nights >= 28) return 'monthly';
  if (nights >= 7) return 'weekly';
  return 'nightly';
}
