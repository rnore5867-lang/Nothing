# A Little World for Saranya ❤️

A romantic, personal confession website built with plain HTML, CSS, JavaScript, and a Vercel Serverless Function (`/api/send`) powered by Resend.

## Project Structure

- `index.html` — Password gate, multi-chapter story, confession, optional private response form, and final New Year screen
- `style.css` — Soft pink, lavender, cream, and white dreamy UI with responsive layout and animations
- `script.js` — Password unlock, smooth music player, story navigation, celebration confetti/petals, accessible YES/NO interactions, and form submission
- `api/send.js` — Vercel Serverless Function that validates consent, sanitizes input, applies basic spam/rate limiting, and sends email via Resend
- `assets/music/your-song.mp3` — Background song
- `assets/photos/saranya-final.jpg` — Final New Year screen photograph
- `vercel.json` — Vercel static + serverless configuration
- `.env.example` — Required and optional environment variables

## Environment Variables (Vercel)

Add these in **Vercel Project Settings → Environment Variables**:

1. `RESEND_API_KEY` *(required)* — Your Resend API key (`re_...`).
2. `FROM_EMAIL` *(optional)* — Verified sender email, e.g. `A Little World <onboarding@resend.dev>` or a verified domain address.
3. `RECIPIENT_EMAIL` *(optional)* — Private destination email override.

## Local Development

You can test the static site + `/api/send` endpoint locally using Node.js or Vercel CLI (`vercel dev`).
