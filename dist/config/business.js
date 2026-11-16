// Generated from src/config/business.ts by npm run build:vercel — edit the file in src/, not this one.
// ============================================================================
//  BUSINESS INFORMATION — EDIT THIS FILE TO UPDATE THE WEBSITE
// ============================================================================
//
//  Rules:
//   • `null` means "not provided yet". The site shows a clearly labelled
//     placeholder in development, and hides it on the live site.
//   • Text can be one string, or English + Amharic:  { en: 'Parking', am: 'የመኪና ማቆሚያ' }
//   • Only mark an amenity `available` if the guest house really has it.
//   • Text must stay inside quotes. If it contains an apostrophe, use double quotes.
//   • Photos: upload them in Admin → Photos (no editing needed here).
//   • After saving, restart the website (`npm run dev` restarts by itself).
//   • Run `npm run setup-check` to see what is still missing.
//
// ============================================================================

import '../lib/env.js'; // loads the .env file first, so PUBLIC_SITE_URL is available below
                                                 

// Real photos of the Lafto guest house. Both floors are the same, so both rooms show these.
const LAFTO_PHOTOS = [
  { src: '/images/units/lafto/gallery/01.jpg', small: '/images/units/lafto/gallery/01-800.jpg', alt: { en: 'Lafto Guest House — Living and dining room', am: 'ላፍቶ የእንግዳ ማረፊያ — ሳሎንና የመመገቢያ ቦታ' }, isSample: false },
  { src: '/images/units/lafto/gallery/02.jpg', small: '/images/units/lafto/gallery/02-800.jpg', alt: { en: 'Lafto Guest House — Living room', am: 'ላፍቶ የእንግዳ ማረፊያ — ሳሎን' }, isSample: false },
  { src: '/images/units/lafto/gallery/03.jpg', small: '/images/units/lafto/gallery/03-800.jpg', alt: { en: 'Lafto Guest House — Living room with balcony door', am: 'ላፍቶ የእንግዳ ማረፊያ — ሳሎን ከበረንዳ በር ጋር' }, isSample: false },
  { src: '/images/units/lafto/gallery/04.jpg', small: '/images/units/lafto/gallery/04-800.jpg', alt: { en: 'Lafto Guest House — Living room and kitchen', am: 'ላፍቶ የእንግዳ ማረፊያ — ሳሎንና ወጥ ቤት' }, isSample: false },
  { src: '/images/units/lafto/gallery/05.jpg', small: '/images/units/lafto/gallery/05-800.jpg', alt: { en: 'Lafto Guest House — Living room and kitchen', am: 'ላፍቶ የእንግዳ ማረፊያ — ሳሎንና ወጥ ቤት' }, isSample: false },
  { src: '/images/units/lafto/gallery/06.jpg', small: '/images/units/lafto/gallery/06-800.jpg', alt: { en: 'Lafto Guest House — Kitchen', am: 'ላፍቶ የእንግዳ ማረፊያ — ወጥ ቤት' }, isSample: false },
  { src: '/images/units/lafto/gallery/07.jpg', small: '/images/units/lafto/gallery/07-800.jpg', alt: { en: 'Lafto Guest House — Hallway', am: 'ላፍቶ የእንግዳ ማረፊያ — መተላለፊያ' }, isSample: false, tall: true },
  { src: '/images/units/lafto/gallery/08.jpg', small: '/images/units/lafto/gallery/08-800.jpg', alt: { en: 'Lafto Guest House — Bedroom', am: 'ላፍቶ የእንግዳ ማረፊያ — መኝታ ቤት' }, isSample: false },
  { src: '/images/units/lafto/gallery/09.jpg', small: '/images/units/lafto/gallery/09-800.jpg', alt: { en: 'Lafto Guest House — Bathroom with shower', am: 'ላፍቶ የእንግዳ ማረፊያ — መታጠቢያ ቤት ከሻወር ጋር' }, isSample: false },
  { src: '/images/units/lafto/gallery/10.jpg', small: '/images/units/lafto/gallery/10-800.jpg', alt: { en: 'Lafto Guest House — Washbasin', am: 'ላፍቶ የእንግዳ ማረፊያ — የእጅ መታጠቢያ' }, isSample: false },
  { src: '/images/units/lafto/gallery/11.jpg', small: '/images/units/lafto/gallery/11-800.jpg', alt: { en: 'Lafto Guest House — Courtyard', am: 'ላፍቶ የእንግዳ ማረፊያ — ግቢ' }, isSample: false, tall: true },
];

export const business                 = {
  // ---------------------------------------------------------------- GENERAL
  // The website's address. Usually set on the server as PUBLIC_SITE_URL, e.g. 'https://www.yourguesthouse.com'
  siteUrl: process.env.PUBLIC_SITE_URL?.trim() || null,
  name: null, // PLACEHOLDER — the guest house name
  placeholderName: 'Your Guest House',
  seoDescription: {
    en: 'A family guest house in Addis Ababa, Ethiopia — in Bole Bulbula and Lafto, with Wi-Fi, a full kitchen and parking. For a few nights, weeks or months. Book directly with the owner.',
    am: 'በአዲስ አበባ የቤተሰብ የእንግዳ ማረፊያ — በቦሌ ቡልቡላ እና በላፍቶ፣ ዋይፋይ፣ የተሟላ ኩሽናና የመኪና ማቆሚያ ያለው። ለጥቂት ቀናት፣ ለሳምንታት ወይም ለወራት። በቀጥታ ከባለቤቱ ጋር ቦታ ያስይዙ።',
  },
  timezone: 'Africa/Addis_Ababa',
  city: { en: 'Addis Ababa', am: 'አዲስ አበባ' },
  country: { en: 'Ethiopia', am: 'ኢትዮጵያ' },

  // ---------------------------------------------------------------- CONTACT
  contact: {
    phone: '+251 91 136 0572',
    phone2: '+251 90 257 5581',
    whatsapp: null, // PLACEHOLDER — e.g. '+251911234567' (country code required)
    email: null, // PLACEHOLDER — e.g. 'stay@yourguesthouse.com'
    social: [
      // e.g. { label: 'Instagram', url: 'https://instagram.com/yourguesthouse' },
    ],
  },

  // ---------------------------------------------------------------- LOCATIONS
  locations: [
    {
      id: 'bole-bulbula',
      name: { en: 'Bole Bulbula', am: 'ቦሌ ቡልቡላ' },
      description: {
        en: 'On the third floor of our family building.',
        am: 'የቤተሰባችን ሕንፃ 3ኛ ፎቅ ላይ።',
      },
      addressLine: null, // PLACEHOLDER — street / building name
      googleMapsLink: 'https://maps.app.goo.gl/DpHZfK83LdQvsFh3A',
    },
    {
      id: 'lafto',
      name: { en: 'Lafto', am: 'ላፍቶ' },
      description: {
        en: 'A separate two-storey guest house at the back of our family home.',
        am: 'ከቤተሰባችን መኖሪያ ቤት ጀርባ የሚገኝ ባለ ሁለት ፎቅ የተለየ የእንግዳ ቤት።',
      },
      addressLine: null, // PLACEHOLDER
      googleMapsLink: 'https://maps.app.goo.gl/mgj1N9trpDFowcxbA',
    },
  ],

  // ---------------------------------------------------------------- POLICIES
  policies: {
    checkInTime: null, // PLACEHOLDER — e.g. '2:00 PM'
    checkOutTime: null, // PLACEHOLDER — e.g. '11:00 AM'
    cancellation: null, // PLACEHOLDER
    deposit: null, // PLACEHOLDER
    paymentMethods: [], // PLACEHOLDER — e.g. [{ en: 'Cash (ETB or USD)', am: 'በጥሬ ገንዘብ (ብር ወይም ዶላር)' }, 'Telebirr']
    paymentArrangement: null, // PLACEHOLDER
    houseRules: [], // PLACEHOLDER
    languages: [], // PLACEHOLDER
    minimumNights: null,
  },

  // ---------------------------------------------------------------- HOMEPAGE
  hero: {
    headline: { en: 'Your Comfortable Home in Addis Ababa', am: 'በአዲስ አበባ ምቹ መኖሪያዎ' },
    subheadline: {
      en: 'A welcoming family guest house in Bole Bulbula and Lafto — for a few nights, a few weeks or a few months. Whether you live in Ethiopia or are visiting, book directly with our family.',
      am: 'በቦሌ ቡልቡላ እና በላፍቶ የሚገኝ እንግዳ ተቀባይ የቤተሰብ ማረፊያ — ለጥቂት ቀናት፣ ለሳምንታት ወይም ለወራት። በኢትዮጵያ የሚኖሩም ሆኑ ለጉብኝት የመጡ፣ በቀጥታ ከቤተሰባችን ጋር ቦታ ያስይዙ።',
    },
    // Main photo at the top of the homepage (wide screens) and an upright one for phones
    imageTall: { src: '/images/units/lafto/gallery/11.jpg', small: '/images/units/lafto/gallery/11-800.jpg', alt: { en: 'Courtyard of our Lafto guest house', am: 'የላፍቶ እንግዳ ማረፊያችን ግቢ' }, isSample: false },
    image: { src: '/images/units/lafto/gallery/01.jpg', small: '/images/units/lafto/gallery/01-800.jpg', alt: { en: 'Living room at our Lafto guest house', am: 'የላፍቶ እንግዳ ማረፊያችን ሳሎን' }, isSample: false },
  },

  // ---------------------------------------------------------------- AMENITIES
  // Shown as small boxes on the homepage (label only) and with the short note
  // inside each room's "View details".
  amenities: [
    {
      id: 'wifi', icon: 'wifi', status: 'available',
      label: { en: 'Wi-Fi', am: 'ዋይፋይ' },
      note: { en: 'Wi-Fi internet in the room', am: 'በክፍሉ ውስጥ የዋይፋይ ኢንተርኔት' },
    },
    {
      id: 'kitchen', icon: 'kitchen', status: 'available',
      label: { en: 'Full kitchen', am: 'የተሟላ ኩሽና' },
      note: { en: 'Refrigerator, cookware and everything you need to cook', am: 'ማቀዝቀዣ፣ የማብሰያ ዕቃዎችና ለምግብ ማብሰያ የሚያስፈልግ ሁሉ' },
    },
    {
      id: 'water', icon: 'hotwater', status: 'available',
      label: { en: 'Hot & cold water', am: 'ሙቅና ቀዝቃዛ ውሃ' },
      note: { en: 'Hot and cold water whenever you need it', am: 'በፈለጉት ጊዜ ሙቅና ቀዝቃዛ ውሃ' },
    },
    {
      id: 'living', icon: 'sofa', status: 'available',
      label: { en: 'Living room & TV', am: 'ሳሎንና ቴሌቪዥን' },
      note: { en: 'Sofa, TV and dining table', am: 'ሶፋ፣ ቴሌቪዥንና የመመገቢያ ጠረጴዛ' },
    },
    {
      id: 'parking', icon: 'parking', status: 'available',
      label: { en: 'Parking', am: 'የመኪና ማቆሚያ' },
      note: { en: 'Parking space for your car', am: 'ለመኪናዎ ማቆሚያ ቦታ' },
    },
    {
      id: 'laundry', icon: 'laundry', status: 'available',
      label: { en: 'Laundry service', am: 'የልብስ ማጠብ አገልግሎት' },
      note: { en: 'We can wash your clothes on request', am: 'ሲጠይቁ ልብስዎን እናጥብልዎታለን' },
    },
    {
      id: 'security', icon: 'security', status: 'available',
      label: { en: 'Security cameras', am: 'የደህንነት ካሜራዎች' },
      note: { en: 'Cameras around the buildings', am: 'በሕንፃዎቹ ዙሪያ ካሜራዎች ተገጥመዋል' },
    },
    {
      id: 'extrabed', icon: 'bed', status: 'available',
      label: { en: 'Extra bed on request', am: 'ተጨማሪ አልጋ ሲጠየቅ' },
      note: { en: 'Ask when you book', am: 'ቦታ ሲያስይዙ ይጠይቁ' },
    },
    { id: 'aircon', icon: 'aircon', status: 'not-offered', label: { en: 'Air conditioning', am: 'አየር ማቀዝቀዣ' } },
    { id: 'workspace', icon: 'workspace', status: 'not-offered', label: { en: 'Workspace', am: 'የሥራ ቦታ' } },
    // We are considering airport transfers — change to 'available' once offered.
    { id: 'airport', icon: 'airport', status: 'not-offered', label: { en: 'Airport transfer', am: 'የኤርፖርት ትራንስፖርት' } },
  ],

  // ---------------------------------------------------------------- ROOMS
  // The `id` values (unit-01 …) are internal and never shown to guests.
  units: [
    {
      id: 'unit-01',
      name: { en: 'Bole Bulbula Guest House', am: 'ቦሌ ቡልቡላ የእንግዳ ማረፊያ' },
      locationId: 'bole-bulbula',
      floor: { en: '3rd floor', am: '3ኛ ፎቅ' },
      isSampleContent: false,
      shortDescription: {
        en: 'Spacious two bedrooms and two bathrooms, on the third floor of our family building.',
        am: 'የቤተሰባችን ሕንፃ 3ኛ ፎቅ ላይ የሚገኝ ሰፊ፣ ሁለት መኝታና ሁለት መታጠቢያ ቤት ያለው።',
      },
      description: {
        en: 'A spacious, private space on the third floor of our own building in Bole Bulbula, with two bedrooms, two bathrooms, a living room with sofa and TV, a dining table and a fully equipped kitchen. Good for families and small groups.',
        am: 'በቦሌ ቡልቡላ በሚገኘው የራሳችን ሕንፃ 3ኛ ፎቅ ላይ የሚገኝ ሰፊ የግል ማረፊያ ነው። ሁለት መኝታ ቤቶች፣ ሁለት መታጠቢያ ቤቶች፣ ሶፋና ቴሌቪዥን ያለው ሳሎን፣ የመመገቢያ ጠረጴዛና የተሟላ ኩሽና አለው። ለቤተሰብና ለትንሽ ቡድን ተስማሚ ነው።',
      },
      bedrooms: 2,
      beds: { en: '2 beds + 1 extra bed if needed', am: '2 አልጋዎች + ሲያስፈልግ 1 ተጨማሪ አልጋ' },
      bathrooms: 2,
      livingRooms: 1,
      kitchen: { en: 'Full kitchen', am: 'የተሟላ ወጥ ቤት' },
      guestsLabel: { en: '3–5 guests', am: '3–5 እንግዶች' },
      maxGuests: 5,
      amenityIds: ['wifi', 'kitchen', 'water', 'living', 'parking', 'laundry', 'security', 'extrabed'],
      // Real photos, shown as a slideshow in "View details". The first one is the main photo.
      photos: [
        { src: '/images/units/unit-01/gallery/01.jpg', small: '/images/units/unit-01/gallery/01-800.jpg', alt: { en: 'Bole Bulbula Guest House — Living and dining room', am: 'ቦሌ ቡልቡላ የእንግዳ ማረፊያ — ሳሎንና የመመገቢያ ቦታ' }, isSample: false },
        { src: '/images/units/unit-01/gallery/03.jpg', small: '/images/units/unit-01/gallery/03-800.jpg', alt: { en: 'Bole Bulbula Guest House — Living room with TV', am: 'ቦሌ ቡልቡላ የእንግዳ ማረፊያ — ሳሎን ከቴሌቪዥን ጋር' }, isSample: false },
        { src: '/images/units/unit-01/gallery/04.jpg', small: '/images/units/unit-01/gallery/04-800.jpg', alt: { en: 'Bole Bulbula Guest House — Kitchen', am: 'ቦሌ ቡልቡላ የእንግዳ ማረፊያ — ወጥ ቤት' }, isSample: false },
        { src: '/images/units/unit-01/gallery/05.jpg', small: '/images/units/unit-01/gallery/05-800.jpg', alt: { en: 'Bole Bulbula Guest House — Kitchen', am: 'ቦሌ ቡልቡላ የእንግዳ ማረፊያ — ወጥ ቤት' }, isSample: false },
        { src: '/images/units/unit-01/gallery/06.jpg', small: '/images/units/unit-01/gallery/06-800.jpg', alt: { en: 'Bole Bulbula Guest House — Bedroom', am: 'ቦሌ ቡልቡላ የእንግዳ ማረፊያ — መኝታ ቤት' }, isSample: false },
        { src: '/images/units/unit-01/gallery/07.jpg', small: '/images/units/unit-01/gallery/07-800.jpg', alt: { en: 'Bole Bulbula Guest House — Bedroom with wardrobes', am: 'ቦሌ ቡልቡላ የእንግዳ ማረፊያ — መኝታ ቤት ከቁም ሳጥኖች ጋር' }, isSample: false },
        { src: '/images/units/unit-01/gallery/09.jpg', small: '/images/units/unit-01/gallery/09-800.jpg', alt: { en: 'Bole Bulbula Guest House — Main bedroom', am: 'ቦሌ ቡልቡላ የእንግዳ ማረፊያ — ዋና መኝታ ቤት' }, isSample: false },
        { src: '/images/units/unit-01/gallery/10.jpg', small: '/images/units/unit-01/gallery/10-800.jpg', alt: { en: 'Bole Bulbula Guest House — Washbasin', am: 'ቦሌ ቡልቡላ የእንግዳ ማረፊያ — የእጅ መታጠቢያ' }, isSample: false },
        { src: '/images/units/unit-01/gallery/11.jpg', small: '/images/units/unit-01/gallery/11-800.jpg', alt: { en: 'Bole Bulbula Guest House — Bathroom', am: 'ቦሌ ቡልቡላ የእንግዳ ማረፊያ — መታጠቢያ ቤት' }, isSample: false },
        { src: '/images/units/unit-01/gallery/12.jpg', small: '/images/units/unit-01/gallery/12-800.jpg', alt: { en: 'Bole Bulbula Guest House — Entrance and lift', am: 'ቦሌ ቡልቡላ የእንግዳ ማረፊያ — መግቢያና ሊፍት' }, isSample: false },
      ],
      // Monthly price. Shorter stays are quoted by the host.
      prices: { ETB: { nightly: null, weekly: null, monthly: 100000 } },
      illustrationTone: 'sand',
    },
    {
      id: 'unit-02',
      name: { en: 'Lafto Guest House · 1st Floor', am: 'ላፍቶ የእንግዳ ማረፊያ · 1ኛ ፎቅ' },
      locationId: 'lafto',
      floor: { en: '1st floor', am: '1ኛ ፎቅ' },
      isSampleContent: false,
      shortDescription: {
        en: 'A cosy space with one bedroom and its own living room, kitchen and bathroom, in our quiet guest house behind the family home.',
        am: 'ከቤተሰባችን መኖሪያ ጀርባ ባለው ጸጥ ያለ የእንግዳ ማረፊያ ውስጥ የሚገኝ፣ የራሱ ሳሎን፣ ኩሽናና መታጠቢያ ቤት ያለው ምቹ ባለ አንድ መኝታ ክፍል።',
      },
      description: {
        en: 'One of two identical spaces in our separate two-storey guest house at the back of our family home in Lafto — choose the 1st floor or the 2nd floor. Each has a bedroom, a living room with sofa and TV, a dining table, a fully equipped kitchen and its own bathroom.',
        am: 'በላፍቶ ከቤተሰባችን መኖሪያ ቤት ጀርባ በሚገኘው ባለ ሁለት ፎቅ የእንግዳ ማረፊያ ውስጥ ካሉት ሁለት ተመሳሳይ ክፍሎች አንዱ ነው — 1ኛ ወይም 2ኛ ፎቅ መምረጥ ይችላሉ። እያንዳንዳቸው መኝታ ቤት፣ ሶፋና ቴሌቪዥን ያለው ሳሎን፣ የመመገቢያ ጠረጴዛ፣ የተሟላ ኩሽናና የራሳቸው መታጠቢያ ቤት አላቸው።',
      },
      bedrooms: 1,
      beds: { en: '1 bed + 1 extra bed (extra cost)', am: '1 አልጋ + 1 ተጨማሪ አልጋ (በተጨማሪ ክፍያ)' },
      bathrooms: 1,
      livingRooms: 1,
      kitchen: { en: 'Full kitchen', am: 'የተሟላ ወጥ ቤት' },
      guestsLabel: null, // e.g. { en: '1–2 guests', am: '1–2 እንግዶች' }
      maxGuests: null,
      amenityIds: ['wifi', 'kitchen', 'water', 'living', 'parking', 'laundry', 'security', 'extrabed'],
      photos: LAFTO_PHOTOS, // real photos, shown as a slideshow in "View details"
      prices: { ETB: { nightly: null, weekly: null, monthly: 70000 } },
      illustrationTone: 'clay',
    },
    {
      id: 'unit-03',
      name: { en: 'Lafto Guest House · 2nd Floor', am: 'ላፍቶ የእንግዳ ማረፊያ · 2ኛ ፎቅ' },
      locationId: 'lafto',
      floor: { en: '2nd floor', am: '2ኛ ፎቅ' },
      isSampleContent: false,
      shortDescription: {
        en: 'A cosy space with one bedroom and its own living room, kitchen and bathroom, in our quiet guest house behind the family home.',
        am: 'ከቤተሰባችን መኖሪያ ጀርባ ባለው ጸጥ ያለ የእንግዳ ማረፊያ ውስጥ የሚገኝ፣ የራሱ ሳሎን፣ ኩሽናና መታጠቢያ ቤት ያለው ምቹ ባለ አንድ መኝታ ክፍል።',
      },
      description: {
        en: 'One of two identical spaces in our separate two-storey guest house at the back of our family home in Lafto — choose the 1st floor or the 2nd floor. Each has a bedroom, a living room with sofa and TV, a dining table, a fully equipped kitchen and its own bathroom.',
        am: 'በላፍቶ ከቤተሰባችን መኖሪያ ቤት ጀርባ በሚገኘው ባለ ሁለት ፎቅ የእንግዳ ማረፊያ ውስጥ ካሉት ሁለት ተመሳሳይ ክፍሎች አንዱ ነው — 1ኛ ወይም 2ኛ ፎቅ መምረጥ ይችላሉ። እያንዳንዳቸው መኝታ ቤት፣ ሶፋና ቴሌቪዥን ያለው ሳሎን፣ የመመገቢያ ጠረጴዛ፣ የተሟላ ኩሽናና የራሳቸው መታጠቢያ ቤት አላቸው።',
      },
      bedrooms: 1,
      beds: { en: '1 bed + 1 extra bed (extra cost)', am: '1 አልጋ + 1 ተጨማሪ አልጋ (በተጨማሪ ክፍያ)' },
      bathrooms: 1,
      livingRooms: 1,
      kitchen: { en: 'Full kitchen', am: 'የተሟላ ወጥ ቤት' },
      guestsLabel: null,
      maxGuests: null,
      amenityIds: ['wifi', 'kitchen', 'water', 'living', 'parking', 'laundry', 'security', 'extrabed'],
      photos: LAFTO_PHOTOS, // real photos, shown as a slideshow in "View details"
      prices: { ETB: { nightly: null, weekly: null, monthly: 70000 } },
      illustrationTone: 'olive',
    },
  ],

  privacyNotice: null,
};
