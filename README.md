# BoloCard

Voice-first job-card and estimate tool for Indian garages.

Plain HTML, CSS and JavaScript. No build step. Open index.html in Chrome.

## Run

Option 1 (Docker):

```bash
docker compose up --build
```

Then open `http://localhost:3000`. Stop with:

```bash
docker compose down
```

Option 2 (Offline / No Docker):

Open `index.html` directly in a browser (works offline).

No API key and no `.env` file are needed. Voice input uses the browser Web Speech API and works best in Chrome on `http://localhost` or `https`; text input and Demo Mode need no microphone.

