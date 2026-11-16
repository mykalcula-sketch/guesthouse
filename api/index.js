// Vercel function: every visit to the website (and the admin) comes here.
// The code itself is in dist/ — a plain-JavaScript copy of src/ made by
// `npm run build:vercel` (already included, so Vercel needs no build step).
process.env.NODE_ENV ||= 'production';
process.env.TRUST_PROXY ||= 'true'; // Vercel's network passes on the visitor's address

const { default: handler } = await import('../dist/vercel.js');

export default handler;
