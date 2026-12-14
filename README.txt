RAITHA MITRA - voice-first farm-to-family market
================================================

HOW TO RUN (Windows)
1. Install Node.js (the LTS button at https://nodejs.org) - only once.
2. Right-click the zip > Extract All.
3. Double-click START-HERE-WINDOWS.bat (first run takes 1-2 minutes). Keep the black window open.
4. Chrome/your browser opens by itself. If not, open Google Chrome and go to  http://localhost:5173
   (If the window ever closes, it now stays open and shows the reason. Old copies on ports 5000/5173 are closed automatically.)
5. To stop: click the black window and press Ctrl + C.
To reset all data: delete the folder  server\data

QUICK DEMO (for presenting)
On the first screen choose a language, then press "Demo - Farmer" or "Demo - Buyer".
The first demo login also fills the market with sample listings from 4 sample farmers.

FEATURES
- 9 languages (English, Kannada, Hindi, Telugu, Tamil, Malayalam, Marathi, Bengali, Gujarati):
  every screen, button, crop name, unit and spoken question is translated.
- Voice AND typing: every field can be spoken or typed; type any crop name (not only the pictures) and add new crops; PIN/code entry uses a big on-screen keypad.
- Registration + login with a 4-digit PIN and phone-number verification code.
- Farmer flow: crop -> quantity -> price -> village/photo -> "Please check your details... are you sure?"
  (read aloud, answer yes/no by voice or button) -> published.
- Live market rates: today's price, 14-day trend chart, rising/falling advice, price ticker on every page.
- Freshness countdown on every listing, Quick sale (-10%) when a crop is ageing.
- Buyer flow: pick quantity -> confirmation screen -> order -> 6-digit secret code.
- Farmer sees the order on their own account (matched by phone number), enters/speaks the
  buyer's code, then presses "Money received".

AUTOMATIC (the farmer never has to tick anything)
- Stock goes down with every order; at zero the listing becomes "Sold out" by itself
  (and is closed again when the money is confirmed).
- Orders that are not collected within 24 hours are cancelled and the stock goes back on sale.
- Live freshness countdown (days / hours / minutes / seconds) on every listing.
- When a crop is about two-thirds through its fresh time it gets an automatic 10% discount.
- When the fresh time ends, the listing is hidden from buyers ("Not fresh").

FAKE / FRAUD PROTECTION
1. Phone-verified accounts with PIN (5 wrong PINs = 5 minute lock).
2. "Verified farmer" badge; only registered farmers can list.
3. Price check against today's market price (very high or very low = flagged "Unusual price").
4. Optional real crop photo from the phone camera.
5. Duplicate-listing and listing-count limits.
6. Buyers can Report a listing; 3 reports hide it for review.
7. Handover only completes with the buyer's secret 6-digit code (max 5 tries).

IMPORTANT HONEST NOTES
- Phone codes: no SMS service is connected, so the code is shown on screen as "Demo mode".
  For real use, add an SMS provider (MSG91 / Twilio) in server/server.js, function POST /api/auth/register.
- Market prices are INDICATIVE (generated daily from typical prices). For official data connect
  the Agmarknet / data.gov.in API in server/server.js (function dailyPrice).
- Voice needs Google Chrome or Edge, a microphone and internet.
- Village and farmer names stay exactly as spoken (they cannot be translated).
- Background photos load from the internet; a plain green gradient shows if offline.
