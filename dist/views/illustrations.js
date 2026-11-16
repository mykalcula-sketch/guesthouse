// Generated from src/views/illustrations.ts by npm run build:vercel — edit the file in src/, not this one.
// Built-in placeholder illustrations, used until real photographs are added.
// They are drawings, not photos, and are always labelled as illustrations in
// development mode, so nobody can mistake them for the actual property.

                                      

const TONES                                                                                              = {
  sand: { wall: '#EEE4D6', accent: '#B4654A', accent2: '#8A6A52', sky1: '#F7E9D3', sky2: '#E9C8A3' },
  clay: { wall: '#F0E2D6', accent: '#9E4F38', accent2: '#6F5646', sky1: '#F8E6D6', sky2: '#E7BFA2' },
  olive: { wall: '#E9E6DA', accent: '#5F6B4E', accent2: '#7C6450', sky1: '#F2EDDC', sky2: '#D9CFAE' },
};

export function heroIllustration()         {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1100" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration of a calm, sunlit guest room">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F8ECD9"/><stop offset="1" stop-color="#EBC7A0"/></linearGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF8EC" stop-opacity=".55"/><stop offset="1" stop-color="#FFF8EC" stop-opacity="0"/></linearGradient>
    <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE3B0" stop-opacity=".7"/><stop offset="1" stop-color="#FFE3B0" stop-opacity="0"/></radialGradient>
    <clipPath id="win"><path d="M200 780V360a210 210 0 0 1 420 0v420Z"/></clipPath>
  </defs>
  <rect width="1600" height="1100" fill="#EEE4D6"/>
  <rect y="860" width="1600" height="240" fill="#D8C5AB"/>
  <rect y="856" width="1600" height="8" fill="#CDB89C"/>
  <g clip-path="url(#win)">
    <rect x="200" y="150" width="420" height="640" fill="url(#sky)"/>
    <circle cx="470" cy="420" r="46" fill="#FBF3E4" opacity=".9"/>
    <path d="M200 640c70-50 120-70 190-50s110 10 160-30 70-30 70-30v250H200Z" fill="#D2AE8C"/>
    <path d="M200 700c80-30 150-40 230-20s130 0 190-20v120H200Z" fill="#BE9373"/>
    <path d="M200 740c90-12 190-10 270 0s110 0 150-8v50H200Z" fill="#A9805F"/>
  </g>
  <path d="M200 780V360a210 210 0 0 1 420 0v420Z" fill="none" stroke="#FBF7F0" stroke-width="16"/>
  <path d="M410 150v630M200 520h420" stroke="#FBF7F0" stroke-width="9"/>
  <rect x="180" y="780" width="460" height="22" rx="4" fill="#F7F1E7"/>
  <path d="M560 120c30 120 10 300 40 480s-10 230 10 300h70c-30-120 0-260-20-420S660 220 640 120Z" fill="#FBF7F0" opacity=".78"/>
  <path d="M600 140c18 160 6 330 26 520" stroke="#E9DFD0" stroke-width="3" fill="none" opacity=".8"/>
  <polygon points="200,780 620,780 900,1100 120,1100" fill="url(#beam)"/>
  <ellipse cx="1080" cy="1000" rx="470" ry="62" fill="#C9AE8F"/>
  <ellipse cx="1080" cy="1000" rx="430" ry="48" fill="none" stroke="#E7D7C1" stroke-width="3" stroke-dasharray="2 14"/>
  <line x1="1120" y1="0" x2="1120" y2="250" stroke="#2B2723" stroke-width="3"/>
  <circle cx="1120" cy="330" r="160" fill="url(#glow)"/>
  <path d="M1065 300a55 55 0 0 1 110 0Z" fill="#2B2723"/>
  <rect x="1060" y="298" width="120" height="6" rx="3" fill="#2B2723"/>
  <rect x="860" y="520" width="520" height="300" rx="28" fill="#8A6A52"/>
  <rect x="884" y="544" width="472" height="250" rx="18" fill="#9B7A60"/>
  <rect x="830" y="730" width="580" height="150" rx="26" fill="#FBF7F0"/>
  <path d="M830 790h580v60a26 26 0 0 1-26 26H856a26 26 0 0 1-26-26Z" fill="#F1E6D6"/>
  <rect x="1230" y="742" width="150" height="132" rx="14" fill="#B4654A"/>
  <path d="M1246 742v132M1262 742v132" stroke="#C98668" stroke-width="4"/>
  <rect x="890" y="672" width="190" height="86" rx="34" fill="#F6EFE4"/>
  <rect x="1100" y="672" width="190" height="86" rx="34" fill="#EFE5D6"/>
  <rect x="820" y="876" width="16" height="70" rx="5" fill="#6F5646"/>
  <rect x="1404" y="876" width="16" height="70" rx="5" fill="#6F5646"/>
  <rect x="680" y="690" width="130" height="16" rx="6" fill="#6F5646"/>
  <rect x="694" y="706" width="12" height="230" fill="#6F5646"/>
  <rect x="784" y="706" width="12" height="230" fill="#6F5646"/>
  <rect x="694" y="860" width="102" height="10" fill="#6F5646"/>
  <path d="M728 690c-12-14-16-40 2-58 10-10 10-26 6-38h14c-4 12-4 28 6 38 18 18 14 44 2 58Z" fill="#9E4F38"/>
  <path d="M752 640c18-8 30-4 36 8" stroke="#9E4F38" stroke-width="6" fill="none" stroke-linecap="round"/>
  <rect x="738" y="580" width="10" height="18" rx="3" fill="#7E3E2C"/>
  <path d="M460 940h90l-12 92h-66Z" fill="#C07A55"/>
  <rect x="452" y="928" width="106" height="18" rx="6" fill="#B06A47"/>
  <g fill="#6E7A5A">
    <path d="M505 930c-10-90-70-140-120-150 30 40 60 90 108 150Z"/>
    <path d="M505 930c0-110 40-170 90-200-10 60-40 120-82 200Z"/>
    <path d="M505 930c-40-60-110-80-150-70 50 20 90 40 140 72Z" fill="#7F8B69"/>
    <path d="M507 930c30-70 90-100 140-96-40 26-80 52-132 98Z" fill="#7F8B69"/>
    <path d="M506 930c-4-80-26-150-60-190 4 60 20 120 52 190Z" fill="#5C684A"/>
  </g>
</svg>`;
}

export function unitIllustration(tone      )         {
  const t = TONES[tone] ?? TONES.sand;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration of a guest room interior">
  <defs>
    <linearGradient id="s-${tone}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.sky1}"/><stop offset="1" stop-color="${t.sky2}"/></linearGradient>
    <clipPath id="w-${tone}"><rect x="470" y="110" width="210" height="270" rx="6"/></clipPath>
  </defs>
  <rect width="800" height="600" fill="${t.wall}"/>
  <rect y="450" width="800" height="150" fill="#D9C7AE"/>
  <rect y="447" width="800" height="5" fill="#CDB89C"/>
  <g clip-path="url(#w-${tone})">
    <rect x="470" y="110" width="210" height="270" fill="url(#s-${tone})"/>
    <path d="M470 320c40-30 80-36 120-24s60 0 90-20v104H470Z" fill="${t.accent2}" opacity=".35"/>
  </g>
  <rect x="470" y="110" width="210" height="270" rx="6" fill="none" stroke="#FBF7F0" stroke-width="10"/>
  <path d="M575 110v270M470 245h210" stroke="#FBF7F0" stroke-width="6"/>
  <rect x="455" y="380" width="240" height="12" rx="3" fill="#F7F1E7"/>
  <polygon points="470,392 680,392 760,600 380,600" fill="#FFF8EC" opacity=".28"/>
  <ellipse cx="300" cy="545" rx="250" ry="34" fill="#C9AE8F"/>
  <path d="M150 300h230a30 30 0 0 1 30 30v130H120V330a30 30 0 0 1 30-30Z" fill="${t.accent}"/>
  <rect x="100" y="380" width="330" height="90" rx="24" fill="${t.accent}"/>
  <rect x="140" y="370" width="250" height="44" rx="14" fill="#FBF7F0" opacity=".25"/>
  <rect x="150" y="320" width="90" height="62" rx="20" fill="#FBF7F0"/>
  <rect x="252" y="324" width="80" height="58" rx="20" fill="#F1E6D6"/>
  <rect x="120" y="470" width="12" height="40" rx="4" fill="#5A4636"/>
  <rect x="398" y="470" width="12" height="40" rx="4" fill="#5A4636"/>
  <line x1="740" y1="200" x2="740" y2="520" stroke="#2B2723" stroke-width="4"/>
  <path d="M705 205h70l-14-60h-42Z" fill="#F6EFE4" stroke="#2B2723" stroke-width="2"/>
  <ellipse cx="740" cy="522" rx="34" ry="8" fill="#2B2723"/>
  <rect x="60" y="120" width="150" height="110" rx="6" fill="#FBF7F0"/>
  <rect x="72" y="132" width="126" height="86" rx="3" fill="${t.sky2}" opacity=".7"/>
  <circle cx="160" cy="160" r="14" fill="#FBF7F0" opacity=".8"/>
  <path d="M72 218l40-40 30 26 26-18 30 32Z" fill="${t.accent2}" opacity=".6"/>
</svg>`;
}

export const ILLUSTRATION_TONES         = ['sand', 'clay', 'olive'];
