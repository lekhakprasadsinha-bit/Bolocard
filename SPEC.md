# MASTER BUILD SPECIFICATION: BoloCard (Voice-First Garage Job-Card and Estimate Engine)

## 1. Summary
- Hackathon: Scaler x Wispr Flow Hackathon (Round 2). Theme: Livelihoods and Small Business.
- One-liner: A voice-first job-card and transparent customer-estimate tool for local two-wheeler and four-wheeler garages in India.
- Two-sided problem:
  1. Mechanic's constraint: while working, a mechanic's hands are covered in engine oil, grease and dust. He cannot touch a phone screen or fill long digital forms. Voice is a necessity here, not a hobby.
  2. Customer's lack of trust: local garages give verbal guesses ("it will cost 1500-2000") and later hand over a long bill, causing daily arguments.
- Core flow, end to end:
  1. The mechanic inspects the vehicle and speaks in normal Hindi/Hinglish.
  2. Without touching the screen, a digital job card is created with vehicle model, number, customer name, parts, labour and total amount.
  3. If a new expense appears mid-job or a rate changes, the mechanic corrects it live by voice (self-correction).
  4. A clean estimate slip is created for the customer. The customer can receive it on WhatsApp, download it as PNG, or listen to it in Hindi voice (speaker icon).
  5. When the work is done, the mechanic says the status is Ready for Pickup, and at the end of the day he hears today's total earnings by voice ("Voice Galla").

## 2. Architecture and Tech Rules (zero secret keys)
- The whole system is 100% client-side (browser only).
- Zero paid APIs and zero secret keys. No OpenAI/Gemini API key and no paid server, so that code or live link runs instantly on a judge's laptop without errors.
- Voice input (STT): browser Web Speech API (SpeechRecognition / webkitSpeechRecognition) with hi-IN and en-IN.
- Voice output (TTS): browser window.speechSynthesis with a Hindi (hi-IN) voice.
- Storage: localStorage. The app shows an "Offline Ready" badge and data survives a page reload.
- Export and share: PNG download of the slip (built with the Canvas API) plus 1-tap WhatsApp share (wa.me link with a pre-filled itemized bill).

## 3. Must-Have Features

1. Hands-free Hinglish job-card dictation.
   One breath of speech such as:
   "गाड़ी Activa 6G, नंबर CG 04 MX 4521, कस्टमर राहुल वर्मा। इंजन ऑयल Castrol 420 रुपये, फ्रंट ब्रेक पैड 350 रुपये, जनरल सर्विस 200 रुपये, शाम 6 बजे डिलीवरी"
   must fill all fields automatically, with total bill ₹970.

2. Wispr-style live self-correction and "Messy to Clean" transcript.
   - A Live Transcript Box shows the mechanic's raw, messy speech.
   - If the mechanic changes his mind mid-sentence, e.g. "अरे यार... ब्रेक पैड 350... नहीं रुको 400 कर दो", "एयर फिल्टर भी जोड़ो 180 रुपये", or "वाशिंग हटा दो", the old or unwanted words in the transcript get a LIVE STRIKE-THROUGH and the job card updates instantly.

3. Visual Vehicle Health Badges (5 systems).
   Every job card shows 5 badges: Engine & Oil, Brakes, Clutch & Chain, Filters, General Service. The badge linked to a spoken job highlights automatically.

4. Smart auto-pricing and vehicle memory.
   - If the mechanic names a part without a price (e.g. "Splendor का इंजन ऑयल और जनरल सर्विस"), the standard rate from a local rate card fills in automatically. If a price is spoken, it overrides the default.
   - If the same vehicle number (CG 04 MX 4521) already exists in history, show a small alert: "पिछली विज़िट: 45 दिन पहले (इंजन ऑयल बदला था)".

5. Mid-job add-on approval.
   - Voice command: "गाड़ी 4521 में क्लच वायर टूटा है, 180 रुपये और लगेंगे।"
   - The part is added to the existing card with a "Pending Customer Approval" tag, and a 1-tap WhatsApp approval message is prepared to send to the customer.

6. Transparent customer estimate slip and Hindi voice readout.
   - A clean printable slip: shop name, job-card number, parts list, total bill, UPI QR placeholder, Paid/Pending toggle.
   - A button "एस्टीमेट सुनें 🔊" reads out each part's rate and the total bill in Hindi.

7. Voice status update and "Voice Galla" (daily accounts).
   - Saying "गाड़ी नंबर 4521 तैयार हो गई" sets the status to Ready for Pickup.
   - Saying "आज का हिसाब बताओ" makes the system speak in Hindi: "आज कुल X गाड़ियां हुईं, ₹Y का काम हुआ। ₹Z मिल चुके हैं और ₹W बाकी हैं।"

8. Judge "No-Mic" instant simulation mode (MOST IMPORTANT).
   - A clear button at the top of the screen: "▶ Try Live Demo (No Mic Needed)" with 3 real garage cases:
     - Case 1: new job card plus live self-correction (Activa 6G, 350 to 400, removing an item).
     - Case 2: mid-job add-on plus auto-pricing (Splendor Plus, broken clutch wire, plus WhatsApp approval).
     - Case 3: vehicle Ready status update plus Voice Galla (read out today's accounts).
   - On press, the text streams word by word, so judges can see live strike-through and cards forming without a microphone.

## 4. What Must Work Flawlessly

1. Custom Hinglish automotive parser.
   - A dictionary of at least 50 common 2W/4W parts with Hindi/Hinglish synonyms (for example: mobil oil / मोबिल, brake shoe / ब्रेक शू, clutch wire / क्लच वायर, chain set / चेन सेट, air filter, spark plug, washing / धुलाई).
   - Spoken Hindi numbers: डेढ़ सौ = 150, ढाई सौ = 250, साढ़े तीन सौ = 350, पौने पांच सौ = 475, हज़ार = 1000.
   - Vehicle number recognition: match the correct card when the mechanic says the full number (CG 04 MX 4521) or only the last 4 digits (4521).
   - Low-confidence highlight: if speech confidence is low because of noise, highlight that line item in light yellow so the mechanic can check it at a glance.

2. Greasy-hands and sunlight UI.
   - A big "Tap to Speak" button ("बोलकर लिखें") at the bottom, large enough to press with a wrist or elbow.
   - High-contrast design readable in harsh sunlight, with a layout like a real printed job sheet or receipt.

3. Real Indian language and data.
   - Real garage language, not bookish Hindi: "गाड़ी नंबर", "मोबिल ऑयल", "ब्रेक शू", "कुल बिल", "उधार / बाकी", "पर्ची भेजें".
   - On first open, 2 realistic job cards are preloaded:
     - Shop: विश्वकर्मा ऑटो वर्क्स, रायपुर
     - JC-001: customer राहुल वर्मा, Activa 6G, CG 04 MX 4521, Delivered, engine oil Castrol ₹420, Paid. Visit was 45 days ago.
     - JC-002: customer अमित साहू, Splendor Plus, CG 04 KD 7312, "काम चालू", engine oil ₹350 plus general service ₹200 = ₹550, "बाकी ₹550", delivery "शाम 6 बजे".

## 5. Strictly Forbidden
1. No AI-generated UI cliches: no purple/indigo gradients, glassmorphism, neon glow, dark-mode SaaS dashboard, or sparkle emoji.
2. No AI buzzwords such as "AI-Powered", "Revolutionize", "Seamless", "Next-Gen", "Intelligent Ecosystem".
3. No login or signup wall. The working workspace must appear immediately on opening.
4. No unnecessary bloat: no heavy analytics graphs, multi-user roles or complex settings pages.
5. No fake Western data: no "John Doe", "ABC Garage" or "$". Only ₹ and real Indian names and vehicles.
