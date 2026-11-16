// Shapes of the business configuration. You normally do NOT need to edit this
// file — edit src/config/business.ts instead.

export type Currency = 'ETB' | 'USD';
export type Lang = 'en' | 'am';

/**
 * Text shown on the website. Either one string (used for both languages),
 * or an English + Amharic pair: { en: 'Hot water', am: 'ሙቅ ውሃ' }.
 */
export type Text = string | { en: string; am?: string };

export interface Photo {
  /** Path inside /public (e.g. "/images/hero.jpg") or a full https:// URL. */
  src: string;
  /** Describe what is in the photo, for blind visitors and search engines. */
  alt: Text;
  /** true = sample/stock image, NOT a real photo of the property. */
  isSample: boolean;
  /** Optional smaller copy (about 800px wide) that phones load instead. */
  small?: string;
  /** true = upright (portrait) photo; the slideshow shows it whole instead of cropping it. */
  tall?: boolean;
  credit?: string;
}

export interface RateCard {
  nightly: number | null;
  weekly: number | null;
  monthly: number | null;
}

export interface LocationConfig {
  id: string;
  /** Neighbourhood name shown to guests, e.g. "Bole Bulbula". */
  name: Text;
  /** One line about this location. */
  description: Text;
  /** Exact street address. null = not shown. */
  addressLine: string | null;
  /** Google Maps share link for this location. null = not shown. */
  googleMapsLink: string | null;
}

export interface UnitConfig {
  /** Internal id. Do not change after bookings exist (they reference it). */
  id: string;
  name: Text;
  /** Which location (from `locations`) this unit is in. */
  locationId: string;
  floor: Text | null;
  /** true until the real unit details have been filled in. */
  isSampleContent: boolean;
  shortDescription: Text;
  description: Text;
  bedrooms: number | null;
  /** e.g. "2 beds + 1 extra bed if needed" — free text. null = not shown. */
  beds: Text | null;
  bathrooms: number | null;
  /** Number of living rooms. null = not shown. */
  livingRooms: number | null;
  /** e.g. "Full kitchen". null = not shown. */
  kitchen: Text | null;
  /** How many guests, as shown to visitors, e.g. "3–5 guests". null = not shown. */
  guestsLabel: Text | null;
  /** Highest number of guests accepted in booking forms. null = no limit checked. */
  maxGuests: number | null;
  /** Amenity ids (from the amenities list) available in THIS unit. */
  amenityIds: string[];
  /**
   * Extra photos listed by hand. Usually leave empty: photos uploaded in
   * Admin → Photos (or copied into public/images/units/<unit id>/) appear automatically.
   */
  photos: Photo[];
  prices: Partial<Record<Currency, RateCard>>;
  /** Colour of the placeholder illustration only. */
  illustrationTone: 'sand' | 'clay' | 'olive';
}

export type AmenityIcon =
  | 'wifi' | 'kitchen' | 'laundry' | 'washing' | 'parking' | 'hotwater' | 'workspace'
  | 'aircon' | 'security' | 'airport' | 'tv' | 'sofa' | 'garden' | 'coffee' | 'bed';

export interface AmenityConfig {
  id: string;
  label: Text;
  icon: AmenityIcon;
  /**
   * available   = shown as a feature
   * coming-soon = shown with a "Coming soon" label
   * not-offered = hidden from guests
   */
  status: 'available' | 'coming-soon' | 'not-offered';
  note?: Text;
}

export interface BusinessConfig {
  siteUrl: string | null;
  /** Guest house name. null = not provided yet. */
  name: string | null;
  placeholderName: string;
  seoDescription: Text;
  timezone: string;
  city: Text;
  country: Text;
  contact: {
    /** International format, e.g. "+251 91 123 4567". */
    phone: string | null;
    /** A second phone number (optional). */
    phone2: string | null;
    /** International format, e.g. "+251911234567". Must start with + and the country code. */
    whatsapp: string | null;
    email: string | null;
    social: { label: string; url: string }[];
  };
  locations: LocationConfig[];
  policies: {
    checkInTime: string | null;
    checkOutTime: string | null;
    cancellation: Text | null;
    deposit: Text | null;
    paymentMethods: Text[];
    paymentArrangement: Text | null;
    houseRules: Text[];
    languages: Text[];
    minimumNights: number | null;
  };
  hero: {
    headline: Text;
    subheadline: Text;
    /** Leave null: a photo uploaded in Admin → Photos → Homepage is used automatically. */
    image: Photo | null;
    /** Optional upright photo used instead on phones. */
    imageTall?: Photo | null;
  };
  amenities: AmenityConfig[];
  units: UnitConfig[];
  /** Your own privacy text. null = the built-in neutral notice is shown. */
  privacyNotice: Text | null;
}
