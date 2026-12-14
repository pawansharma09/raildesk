# RailDesk — AI Office Assistant for Indian Railways

RailDesk is a calm, executive-grade web application built for Indian Railway Clerks and Office Superintendents across Establishment, Accounts, Commercial, and General Administration offices.

## Key Capabilities
- **Overview & Office Profile**: Save your Railway Zone/Division, Branch, Station, and Signatory Designation once so every generated letter auto-fills your real office header.
- **AI Office Chat**: Multi-turn office assistant (works with or without an attached PDF/TXT file) with 1-click Copy and Word (`.doc`) downloads.
- **Noting & Letter Drafter**: 6 preset formats (`Office Note (Green Sheet)`, `Memorandum / Show Cause`, `Leave Sanction Order`, `Forwarding Letter`, `Transfer / Relieving Order`, and `RTI Reply Draft`) in English, Official Rajbhasha Hindi, or Bilingual Side-by-Side.
- **Circular Summarizer & Reply**: Paste text or upload a Railway Board / DRM circular PDF to get Action Required & Deadlines, Key Rules / Figures, and a Ready-to-Submit Put-Up Note.
- **Rajbhasha Hindi Translator**: Two-pane English ↔ Official Hindi translator plus 16 one-click Common Office Phrases.
- **Railway Calculators (100% Free & Unlimited)**: 7th CPC Pay, DA, HRA & TA Estimator (Levels 1–10) and LAP/LHAP Leave Balance Estimator with 1-click note/order drafting.
- **Free Plan & Pro Access Code System**: 10 free AI Assistant uses per day (resets automatically at midnight) plus server-verified Pro Access Codes.

## Local Development
```bash
npm install
cp .env.example .env.local
# Add your GEMINI_API_KEY and PRO_ACCESS_CODES inside .env.local
npm run dev
```

## Production Build & Vercel Deployment
1. Push this directory to GitHub and import into **Vercel**.
2. Add the following Environment Variables in **Vercel Project Settings**:
   - `GEMINI_API_KEY`
   - `PRO_ACCESS_CODES` (comma-separated list, e.g. `RAIL2026,CLERKPRO1,OFFICEVIP`)
3. Deploy — Vercel automatically builds the static frontend (`npm run build` → `dist/`) and deploys `/api/generate.js`, `/api/chat.js`, and `/api/verify-code.js` as serverless functions.
