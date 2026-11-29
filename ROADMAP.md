# BoloCard: BUILD ROADMAP (0% to 100%)

Rules for the agent:
- SPEC.md has already been given to you. This roadmap says the full app will be built in 12 steps.
- I will give you only ONE step at a time. Never do work of a later step.
- Follow the WORKING PROTOCOL in every step: audit, plan, execute, verify with real evidence, report, stop.
- Never break previously working code. Change only the files listed for the current step.
- Tech rules: plain HTML + CSS + JS, no npm or framework, no API key, no type="module" (must run from file://), no external library.

File structure:
- index.html
- css/style.css
- js/numbers.js (Hindi spoken numbers to digits)
- js/dictionary.js (50+ parts, synonyms, rate card, badge mapping)
- js/parser.js (sentence to items)
- js/corrections.js (self-correction and strike-through)
- js/store.js (localStorage, job cards, history)
- js/speech.js (STT and TTS)
- js/slip.js (slip, Canvas PNG, WhatsApp)
- js/demo.js (3 cases, word-by-word streaming)
- js/app.js (main code that wires the UI)

Script loading: plain <script defer> tags in dependency order (numbers, dictionary, store, parser, corrections, speech, slip, demo, app). Each file exposes its API on a single global namespace (window.BoloCard) instead of using modules.

Core principle: the whole system is a TEXT-FIRST pipeline. The microphone only produces text, and Demo Mode feeds text into the same pipeline.

PHASE A: Foundation (0 to 16%)
STEP 1 (to 8%): Scaffold and static UI
- Files: index.html, css/style.css
- Work: high-contrast printed-job-sheet layout, big "बोलकर लिखें" button at the bottom, 2 seeded job cards (विश्वकर्मा ऑटो वर्क्स, रायपुर), 5 health badges, "Offline Ready" tag, "▶ Try Live Demo (No Mic Needed)" button at the top, empty Live Transcript Box.
- No logic and no JavaScript.
- Pass test: workspace visible immediately on open, 0 console errors, no currency other than ₹, no purple, no gradient, no sparkle emoji.

STEP 2 (to 16%): Store (data saving)
- Files: js/store.js (plus adding to js/app.js)
- Work: localStorage, seed data on first load, job-card CRUD, vehicle history, status field. Render cards from data instead of static HTML.
- Pass test: data survives a reload.

PHASE B: The language brain (16% to 50%)
STEP 3 (to 24%): Hindi spoken numbers
- File: js/numbers.js
- Work: डेढ़ सौ, ढाई सौ, साढ़े तीन सौ, पौने पांच सौ, हज़ार, "चार सौ बीस" and similar, to digits.
- Pass test: run 20+ test cases and show the result table.

STEP 4 (to 32%): Parts dictionary
- File: js/dictionary.js
- Work: 50+ 2W/4W parts, Hindi/Hinglish synonyms, default rate card, mapping to the 5 badges.
- Pass test: every synonym resolves to the correct part.

STEP 5 (to 42%): Main parser
- File: js/parser.js
- Work: vehicle model, number (full or last 4 digits), customer name, parts plus prices, delivery time.
- Pass test: "गाड़ी Activa 6G, नंबर CG 04 MX 4521, कस्टमर राहुल वर्मा। इंजन ऑयल Castrol 420 रुपये, फ्रंट ब्रेक पैड 350 रुपये, जनरल सर्विस 200 रुपये, शाम 6 बजे डिलीवरी" gives total ₹970.

STEP 6 (to 50%): Self-correction and strike-through
- File: js/corrections.js
- Work: "नहीं रुको 400", "भी जोड़ो 180 रुपये", "वाशिंग हटा दो". Data logic first, then struck-through words in the Live Transcript.
- Pass test: after 350 to 400 the total updates correctly, and a removed item disappears from the card.

PHASE C: Smart behavior (50% to 75%)
STEP 7 (to 58%): Auto-pricing, vehicle memory, low-confidence
- Work: rate-card price when no price is spoken, spoken price overrides it, "पिछली विज़िट: 45 दिन पहले" alert for a known vehicle, light-yellow highlight for low-confidence lines.
- Pass test: "Splendor का इंजन ऑयल और जनरल सर्विस" fills rates automatically.

STEP 8 (to 67%): Intent router, add-on, status, Voice Galla
- Work: detect the sentence type: new card / add-on / "तैयार हो गई" / "आज का हिसाब".
  - Add-on: "Pending Customer Approval" tag plus WhatsApp approval message.
  - Status: Ready for Pickup.
  - Voice Galla: total vehicles, total work, received, pending.
- Pass test: "गाड़ी 4521 में क्लच वायर टूटा है, 180 रुपये और लगेंगे" attaches correctly to the existing card.

STEP 9 (to 75%): Real voice (STT and TTS)
- File: js/speech.js
- Work: SpeechRecognition (hi-IN / en-IN) and speechSynthesis (hi-IN). Show a clear Hindi message if no Hindi voice is found, mic permission is denied, or there is no internet. The app must keep working without a mic.
- Pass test: in Chrome, speaking creates a card (I will test this myself).

PHASE D: Customer-facing and judge-facing (75% to 100%)
STEP 10 (to 83%): Customer estimate slip
- File: js/slip.js
- Work: printable slip (shop name, card number, parts, total bill), UPI QR / Paid-Pending toggle, "एस्टीमेट सुनें 🔊", PNG download via Canvas, wa.me share.
- Pass test: PNG downloads, and the WhatsApp link contains the full itemized bill.

STEP 11 (to 92%): No-Mic demo mode
- File: js/demo.js
- Work: 3 cases through the real pipeline, with word-by-word streaming.
  - Case 1: Activa 6G, 350 to 400, removing an item.
  - Case 2: Splendor Plus, clutch wire add-on plus WhatsApp approval.
  - Case 3: Ready status plus Voice Galla.
- Pass test: all three cases run start to finish without a mic.

STEP 12 (to 100%): Final QA and cleanup
- Work: run the full checklist and give a written report:
  1. Cases 1, 2, 3 run fully without a mic.
  2. ₹970 is correct, and 350 to 400 updates correctly.
  3. Data survives a reload.
  4. No "$", "AI-Powered", "Seamless", purple, gradient, sparkle emoji or login anywhere.
  5. 0 console errors.
  6. Tested on Chrome (desktop and Android).
  7. Works both from file:// and from a hosted link.
- Fix whatever fails and report again.
