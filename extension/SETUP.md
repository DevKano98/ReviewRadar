# ReviewRadar Extension — Setup

## Load it (Chrome)
1. Go to `chrome://extensions`
2. Toggle **Developer mode** (top right)
3. Click **Load unpacked** → select this `extension/` folder
4. Click the ReviewRadar icon in your toolbar → paste your backend URL
   (defaults to `http://localhost:8000` for local testing) → **Save**
   - This will prompt a permission request for that origin. Accept it —
     this is what lets the background worker call your API without
     hitting CORS.

## Test it
1. Make sure your backend is running (`uvicorn app.main:app --reload`
   from `backend/`, or point the options page at your deployed URL)
2. Visit any Amazon product page (`/dp/XXXXXXXXXX`) or Flipkart product
   page (has `/p/` and `?pid=` in the URL)
3. Widget appears bottom-right:
   - If the product's been analyzed before → shows Trust Score instantly
   - If not → shows an "Analyze this product" button (kept manual on
     purpose so it doesn't silently burn your Gemini/ScraperAPI quota
     on every page you happen to visit — flip this to auto-trigger in
     `content.js` once you're comfortable with the cost profile)
4. Clicking Analyze streams live progress, same event flow as the web app

## What's NOT done yet (intentionally left for you)
- Firefox: manifest v3 background service workers need
  `browser_specific_settings` + a small polyfill for `chrome.*` → `browser.*`
  if you want cross-browser support. Chrome/Edge/Brave work as-is.
- No retry/backoff if the SSE stream drops mid-analysis.
- No dedupe if a user clicks "Analyze" twice rapidly.
- Real icons — current ones are placeholder circles, swap
  `icons/icon16.png` / `48` / `128` for your actual logo.
