// Generated from src/lib/validation.ts by npm run build:vercel — edit the file in src/, not this one.
// Server-side validation for booking requests and availability searches.
// The browser checks the same things for convenience, but the server is the
// authority — never trust data only because the browser accepted it.

                                                           
import { fmt, getDictionary, tr } from '../i18n/index.js';
import { addDays, isValidDate, nightsBetween } from './dates.js';
import { isInternationalPhone, isValidEmail, normalizePhone } from './contact.js';

export const MAX_NIGHTS = 365;
export const MAX_ADVANCE_DAYS = 730;
export const MAX_GUESTS = 30;
export const CONTACT_METHODS = ['whatsapp', 'phone', 'email']         ;
                                                             

                                                 

                            
                  
                   
                 
                             
                        
 

                                                        
                   
                       
                
                         
                         
                               
                                                
              
 

                            
                      
                
                               
                                                       
              
                                                                                    
                      
 

function str(value         , max        )         {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function toInt(value         )                {
  if (typeof value === 'number' && Number.isInteger(value)) return value;
  if (typeof value === 'string' && /^-?\d+$/.test(value.trim())) return Number(value.trim());
  return null;
}

/** Validates dates, guests and unit. Mutates `errors`. */
function checkStay(raw                         , rules           , errors             )            {
  const lang = rules.lang ?? 'en';
  const e = getDictionary(lang).errors;
  const checkIn = str(raw.checkIn, 10);
  const checkOut = str(raw.checkOut, 10);
  const unitRaw = str(raw.unitId, 40);
  const guests = toInt(raw.guests);

  let unitId                = null;
  if (unitRaw && unitRaw !== 'any') {
    if (rules.units.some((u) => u.id === unitRaw)) unitId = unitRaw;
    else errors.unitId = e.chooseUnit;
  }

  if (!checkIn) errors.checkIn = e.checkInRequired;
  else if (!isValidDate(checkIn)) errors.checkIn = e.checkInInvalid;
  else if (checkIn < rules.today && !rules.allowPast) errors.checkIn = e.checkInPast;
  else if (checkIn > addDays(rules.today, MAX_ADVANCE_DAYS)) errors.checkIn = e.checkInTooFar;

  if (!checkOut) errors.checkOut = e.checkOutRequired;
  else if (!isValidDate(checkOut)) errors.checkOut = e.checkOutInvalid;
  else if (!errors.checkIn && checkOut <= checkIn) errors.checkOut = e.checkOutAfter;

  if (!errors.checkIn && !errors.checkOut) {
    const nights = nightsBetween(checkIn, checkOut) ?? 0;
    if (nights > MAX_NIGHTS) errors.checkOut = fmt(e.tooLong, { n: MAX_NIGHTS });
    else if (rules.minimumNights && nights < rules.minimumNights) errors.checkOut = fmt(e.minNights, { n: rules.minimumNights });
  }

  if (guests === null) errors.guests = e.guestsRequired;
  else if (guests < 1) errors.guests = e.guestsMin;
  else if (guests > MAX_GUESTS) errors.guests = e.guestsMax;
  else if (unitId) {
    const unit = rules.units.find((u) => u.id === unitId);
    if (unit?.maxGuests && guests > unit.maxGuests) errors.guests = fmt(e.unitMaxGuests, { unit: tr(unit.name, lang), n: unit.maxGuests });
  }

  return { checkIn, checkOut, guests: guests ?? 0, unitId };
}

export function validateStay(raw                         , rules           ) 
                                 
                                       {
  const errors              = {};
  const data = checkStay(raw, rules, errors);
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}

export function validateBookingRequest(raw                         , rules           ) 
                                           
                                       {
  const e = getDictionary(rules.lang ?? 'en').errors;
  const errors              = {};
  const stay = checkStay(raw, rules, errors);

  const fullName = str(raw.fullName, 120);
  const email = str(raw.email, 254).toLowerCase();
  const phone = str(raw.phone, 40);
  const country = str(raw.country, 80);
  const message = str(raw.message, 2000);
  const contactMethod = str(raw.contactMethod, 20)                 ;

  if (fullName.length < 2) errors.fullName = e.nameRequired;

  if (!phone) errors.phone = e.phoneRequired;
  else if (!isInternationalPhone(phone)) errors.phone = e.phoneCountryCode;

  if (email && !isValidEmail(email)) errors.email = e.emailInvalid;

  if (!CONTACT_METHODS.includes(contactMethod)) errors.contactMethod = e.contactMethod;
  else if (contactMethod === 'email' && !email) errors.email = e.emailRequired;

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    data: {
      ...stay,
      fullName,
      email: email || null,
      phone: normalizePhone(phone),
      country: country || null,
      message: message || null,
      contactMethod,
      lang: rules.lang ?? 'en',
    },
  };
}
