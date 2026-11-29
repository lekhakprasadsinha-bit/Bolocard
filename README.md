# BoloCard

Voice-first job-card and estimate tool for Indian garages.

Plain HTML, CSS and JavaScript. No build step. Open index.html in Chrome.

## What It Is

BoloCard is a voice-first digital job-card and transparent estimate tool built for Indian two-wheeler and four-wheeler garages. Mechanics speak in everyday Hindi or Hinglish while working with greasy hands, and the app creates clean itemized job cards, applies live self-corrections, tracks pending customer approvals, and prepares shareable estimates in rupees (₹).

## Who It Is For

- Local two-wheeler and four-wheeler garage mechanics who need hands-free job-card entry in harsh sunlight.
- Vehicle owners who want a clear, itemized bill upfront instead of verbal guesses.

## What You Can Do

- **Voice Job Card:** Dictate vehicle model, registration number (full plate or last 4 digits), customer name, parts, prices, and delivery time in one natural sentence.
- **Live Voice Self-Correction:** Say phrases like `नहीं रुको 400`, `भी जोड़ो 180 रुपये`, or `वाशिंग हटा दो` to strike through superseded words in the Live Transcript and update totals immediately.
- **Auto-Pricing & Vehicle Memory:** Unpriced parts fill from a local 2W/4W rate card with a light-yellow check highlight; returning vehicles display how many days ago they visited.
- **Pending Add-On Approval:** Mid-job extras are tagged `Pending Customer Approval` (excluded from the approved total until `मंज़ूर` is tapped) with a 1-tap WhatsApp approval message.
- **Estimate Slip (WhatsApp / PNG / Hindi Voice):** Open any card's slip to toggle `पूरा पैसा मिला` / `फिर से बाकी करें`, share an itemized bill on WhatsApp, download a 720 px PNG receipt, or listen to the estimate read aloud in Hindi.
- **Status Updates & Voice Galla:** Say `तैयार हो गई` to mark Ready for Pickup, or `आज का हिसाब बताओ` to see and hear today's vehicle count, total work, paid amount, and pending dues.
- **No-Mic Demo Mode:** Click `▶ Try Live Demo (No Mic Needed)` to watch 3 complete garage cases stream word by word through the real pipeline.

## How It Works

BoloCard uses a text-first pipeline: the microphone, the typed input box, and Demo Mode all send plain text into the same intent router, Hindi number parser, 59-part automotive dictionary, self-correction engine, and `localStorage` store. Everything runs locally inside the browser.

## Run

Option 1 (Docker):

```bash
git clone <repo-url>
cd <project-folder>
docker compose up --build
```

Then open `http://localhost:3000`. Stop with:

```bash
docker compose down
```

Option 2 (Offline / No Docker):

Open `index.html` directly in a browser (works offline).

No API key and no `.env` file are needed. Voice input uses the browser Web Speech API and works best in Chrome on localhost or HTTPS; text input and Demo Mode need no microphone.

## Voice & Fallbacks

- Speech recognition (`hi-IN`, with one fallback retry to `en-IN`) uses the browser Web Speech API and may require an internet connection depending on the browser.
- Missing microphone, denied permission, offline speech errors, or missing Hindi TTS voices all show clear Hindi fallback messages; typed input and Demo Mode always work without a microphone.

## Demo Data Resets

Clicking `▶ Try Live Demo (No Mic Needed)` resets saved job cards back to the built-in sample seed cards (`JC-001` and `JC-002`) before running the 3 demo cases.

## Privacy

- No backend server, no login or account, no API keys, and no `.env` configuration.
- All job cards stay inside the browser's `localStorage`.
- WhatsApp sharing uses generic `wa.me` text links with no hardcoded phone numbers.
- The UPI QR box on the estimate slip is a labelled sample placeholder with no real UPI ID.

## Tech

- Plain HTML, CSS, and vanilla JavaScript (`window.BoloCard` namespace, zero frameworks, zero npm packages, zero external fonts or CDNs).
- Docker setup uses a pinned `nginx:1.27-alpine` image serving only `index.html`, `css/`, and `js/` on port `3000`.

## Hackathon

Built for the **Scaler x Wispr Flow Hackathon** (Round 2 — Livelihoods and Small Business).
