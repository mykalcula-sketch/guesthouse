// Generated from src/views/site.ts by npm run build:vercel — edit the file in src/, not this one.
// Shared context and small building blocks for all public pages.

import { business } from '../config/business.js';
                                                                                        
import { getDictionary, tr } from '../i18n/index.js';
                                                
import { settings } from '../lib/env.js';
import { html,               } from '../lib/html.js';
import { listPhotos, PHOTO_KINDS,                } from '../lib/photos.js';

                              
                    
                
             
                                            
               
                            
                      
               
                                                                 
                            
 

export function siteContext(lang       = 'en')              {
  return {
    b: business,
    t: getDictionary(lang),
    lang,
    home: lang === 'am' ? '/am' : '/',
    showPlaceholders: settings.showPlaceholders,
    displayName: business.name ?? business.placeholderName,
    year: new Date().getFullYear(),
    x: (text      ) => tr(text, lang),
  };
}

/** Link to a section of the homepage in the current language, e.g. "/am#units". */
export function homeLink(ctx             , hash        )         {
  return `${ctx.lang === 'am' ? '/am' : '/'}${hash}`;
}

export function badge(ctx             , kind                           = 'placeholder')           {
  if (!ctx.showPlaceholders) return html``;
  return html`<span class="ph-badge" data-kind="${kind}">${kind === 'sample' ? ctx.t.placeholder.sample : ctx.t.placeholder.badge}</span>`;
}

/**
 * Shows a configured value, or — in development only — a clearly marked
 * placeholder. Returns null on the live site when the value is missing.
 */
export function valueOrPlaceholder(ctx             , value                           , what        )                  {
  if (value) return html`${value}`;
  if (!ctx.showPlaceholders) return null;
  return html`<span class="ph-text">${what}</span>${badge(ctx)}`;
}

export function unitIllustrationSrc(unit            )         {
  return `/illustrations/unit-${unit.illustrationTone}.svg`;
}

/** Localised name of a photo space ("Bedroom", "መኝታ ቤት" …). */
export function photoKindLabel(ctx             , kind           )         {
  return ctx.t.placeholder.photoSlots[PHOTO_KINDS.indexOf(kind)] ?? kind;
}

/** The five photo spaces of an apartment, each with its uploaded photo (or null). */
export function unitGallery(ctx             , unit            )                                                            {
  const name = ctx.x(unit.name);
  const uploaded = listPhotos(unit.id);
  return PHOTO_KINDS.map((kind) => {
    const p = uploaded.find((u) => u.kind === kind);
    const label = photoKindLabel(ctx, kind);
    return { kind, label, photo: p ? { src: p.src, alt: `${name} — ${label}`, isSample: false } : null };
  });
}

/** Real photos of an apartment: uploaded ones (main first), then any listed in business.ts. */
export function unitPhotos(ctx             , unit            )          {
  const uploaded = unitGallery(ctx, unit).flatMap((g) => (g.photo ? [g.photo] : []));
  return [...uploaded, ...unit.photos];
}

export function heroPhoto(ctx             )               {
  const uploaded = listPhotos('hero')[0];
  if (uploaded) return { src: uploaded.src, alt: ctx.t.hero.photoAlt, isSample: false };
  return ctx.b.hero.image;
}

/** Image with an automatic fallback to the illustration if the photo fails to load. */
export function picture(
  ctx             ,
  photo                          ,
  fallbackSrc        ,
  fallbackAlt        ,
  opts                                          = {},
)           {
  const isIllustration = !photo;
  const src = photo?.src ?? fallbackSrc;
  const alt = photo ? ctx.x(photo.alt) : fallbackAlt;
  const label = isIllustration ? ctx.t.placeholder.illustration : photo?.isSample ? ctx.t.placeholder.sampleImage : '';
  return html`<figure class="media ${opts.className ?? ''} ${photo?.tall ? 'is-tall' : ''}">
    <img src="${src}" ${photo?.small ? html`srcset="${photo.small} 800w, ${src} 1600w" sizes="(max-width: 760px) 100vw, 760px"` : ''} alt="${alt}" ${opts.eager ? html`fetchpriority="high"` : html`loading="lazy"`} decoding="async" data-fallback="${fallbackSrc}" />
    ${ctx.showPlaceholders && label ? html`<figcaption class="media-label">${label}</figcaption>` : ''}
    ${photo?.credit ? html`<figcaption class="media-credit">${photo.credit}</figcaption>` : ''}
  </figure>`;
}
