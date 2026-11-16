// Generated from src/views/sections/booking.ts by npm run build:vercel — edit the file in src/, not this one.
import { whatsappDigits } from '../../lib/contact.js';
import { html,               } from '../../lib/html.js';
import { icon } from '../icons.js';
                                              
import { unitOptions } from './header.js';

export function bookingSection(ctx             )           {
  const { t } = ctx;
  const b = t.booking;
  const wa = whatsappDigits(ctx.b.contact.whatsapp);
  const opt = html`<span class="optional">(${b.optional})</span>`;
  return html`<section id="booking" class="section section-booking" aria-labelledby="booking-title">
    <div class="container booking-grid">
      <div class="booking-intro reveal">
        <h2 id="booking-title" class="h2">${b.title}</h2>
        <p class="section-intro">${b.intro}</p>
        <h3 class="steps-title">${b.stepsTitle}</h3>
        <ol class="steps">
          ${b.steps.map((s, i) => html`<li><span class="step-num">${i + 1}</span><div><h3>${s.title}</h3><p>${s.body}</p></div></li>`)}
        </ol>
      </div>

      <div class="booking-card reveal">
        <form id="booking-form" class="booking-form" data-booking-form novalidate>
          <div class="form-alert" data-form-alert role="alert" hidden></div>

          <div class="form-row">
            <div class="field">
              <label for="bf-name">${b.fullName}</label>
              <input id="bf-name" name="fullName" type="text" autocomplete="name" required maxlength="120" />
              <p class="field-error" data-error-for="fullName" hidden></p>
            </div>
          </div>
          <div class="form-row two">
            <div class="field">
              <label for="bf-phone">${b.phone}</label>
              <input id="bf-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="+251 …" required maxlength="40" aria-describedby="bf-phone-hint" />
              <p class="hint" id="bf-phone-hint">${b.phoneHint}</p>
              <p class="field-error" data-error-for="phone" hidden></p>
            </div>
            <div class="field">
              <label for="bf-email">${b.email} ${opt}</label>
              <input id="bf-email" name="email" type="email" autocomplete="email" maxlength="254" aria-describedby="bf-email-hint" />
              <p class="hint" id="bf-email-hint">${b.emailHint}</p>
              <p class="field-error" data-error-for="email" hidden></p>
            </div>
          </div>
          <div class="form-row two">
            <div class="field">
              <label for="bf-country">${b.country} ${opt}</label>
              <input id="bf-country" name="country" type="text" autocomplete="country-name" maxlength="80" />
            </div>
            <div class="field">
              <label for="bf-unit">${b.unit}</label>
              <select id="bf-unit" name="unitId">${unitOptions(ctx, b.noPreference)}</select>
              <p class="field-error" data-error-for="unitId" hidden></p>
            </div>
          </div>
          <div class="form-row three">
            <div class="field">
              <label for="bf-checkin">${b.checkIn}</label>
              <input id="bf-checkin" name="checkIn" type="date" required data-min-today />
              <p class="field-error" data-error-for="checkIn" hidden></p>
            </div>
            <div class="field">
              <label for="bf-checkout">${b.checkOut}</label>
              <input id="bf-checkout" name="checkOut" type="date" required data-min-today />
              <p class="field-error" data-error-for="checkOut" hidden></p>
            </div>
            <div class="field">
              <label for="bf-guests">${b.guests}</label>
              <input id="bf-guests" name="guests" type="number" min="1" max="30" step="1" value="1" inputmode="numeric" required />
              <p class="field-error" data-error-for="guests" hidden></p>
            </div>
          </div>
          <div class="duration" aria-live="polite">
            ${icon('clock', 18)}
            <span><span class="duration-label">${b.duration}:</span> <strong data-duration>${b.durationEmpty}</strong></span>
          </div>
          <div class="estimate" data-estimate aria-live="polite">
            <p class="estimate-title">${icon('tag', 17)} ${b.estimateTitle}</p>
            <p class="estimate-body" data-estimate-body>${b.estimateChoose}</p>
            <p class="estimate-note" data-estimate-note hidden>${b.estimateNote}</p>
          </div>

          <div class="field">
            <label for="bf-message">${b.message} ${opt}</label>
            <textarea id="bf-message" name="message" rows="4" maxlength="2000" placeholder="${b.messagePlaceholder}"></textarea>
          </div>

          <fieldset class="field contact-methods">
            <legend>${b.contactMethod}</legend>
            <div class="segmented">
              <label><input type="radio" name="contactMethod" value="whatsapp" checked /><span>${icon('whatsapp', 17)} ${b.whatsapp}</span></label>
              <label><input type="radio" name="contactMethod" value="phone" /><span>${icon('phone', 17)} ${b.phoneCall}</span></label>
              <label><input type="radio" name="contactMethod" value="email" /><span>${icon('mail', 17)} ${b.emailOption}</span></label>
            </div>
            <p class="field-error" data-error-for="contactMethod" hidden></p>
          </fieldset>

          <div class="hp" aria-hidden="true">
            <label for="bf-website">${b.honeypot}</label>
            <input id="bf-website" name="website" type="text" tabindex="-1" autocomplete="off" />
          </div>

          <button type="submit" class="btn btn-primary btn-block btn-lg" data-label-busy="${b.submitting}">${b.submit}</button>
          <p class="form-privacy">${b.privacy}</p>
        </form>

        <div class="booking-success" data-booking-success hidden tabindex="-1">
          <span class="success-icon">${icon('check', 30)}</span>
          <h3>${b.successTitle}</h3>
          <p>${b.successBody}</p>
          <p class="reference">${b.reference}: <strong data-reference></strong></p>
          <p class="success-estimate" data-success-estimate hidden></p>
          <div class="success-actions">
            ${wa ? html`<a class="btn btn-primary" href="https://wa.me/${wa}" data-whatsapp-followup target="_blank" rel="noopener noreferrer">${icon('whatsapp', 18)} ${b.whatsappFollow}</a>` : ''}
            <button type="button" class="btn btn-ghost" data-new-request>${b.newRequest}</button>
          </div>
        </div>
      </div>
    </div>
  </section>`;
}
