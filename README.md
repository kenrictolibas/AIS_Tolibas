# AndamBag: AI-Powered Typhoon Go-Bag Readiness Checker

AndamBag helps households in flood-prone barangays of Cebu City audit their emergency go-bag against the Office of Civil Defense (OCD) checklist using a single photo, supporting UN SDG 13 (Climate Action, Target 13.1).

## Features

- **Household-aware audit**: Supports Solo / Boarding House and Family / Household profiles with optional toggles for infants, elderly/maintenance medicines, and pets.
- **Privacy-first image processing**: Validates file type and size (<= 10 MB) in the browser, resizes to a maximum of 1024 px on the longest side, and re-encodes as JPEG (0.8 quality) via canvas to strip EXIF/GPS metadata. Uploaded images are kept strictly in memory on the server and never saved to disk or a database.
- **Live streaming audit**: Streams the structured JSON audit from Gemini (`gemini-4-hydrogen`) to the browser via Server-Sent Events (SSE).
- **Interactive verification & offline persistence**: Confirm items marked "Needs confirmation" in the browser to recalculate your readiness score (`0-100`) and status in real time without additional API calls, and save checklists to `localStorage`.

## Setup

### Prerequisites

- **Node.js 22.18 or newer** (22 LTS or 24 LTS) — required so `npm start` runs `server.ts` directly on Windows and macOS.
- A Google Gemini API key.

### Steps

1. Install dependencies (works cleanly with standard `npm install` on Windows and macOS):
   ```bash
   npm install
   ```

2. Configure environment variables:
   Create a `.env` file from `.env.example` and set your Gemini API key:

   - **macOS / Linux:**
     ```bash
     cp .env.example .env
     ```
   - **Windows (PowerShell or Command Prompt):**
     ```powershell
     copy .env.example .env
     ```

   Then edit `.env`:
   ```env
   GEMINI_API_KEY="your_gemini_api_key_here"
   ```
   The API key is read exclusively from `process.env.GEMINI_API_KEY` on the Node.js server and is never exposed to the browser.

## Run

- **Development** (Express API + Vite middleware on port 3000):
  ```bash
  npm run dev
  ```
- **Production build & start** (Windows and macOS):
  ```bash
  npm run build
  npm start
  ```
  After `npm run build`, `npm start` automatically serves the compiled `dist/` bundle on `http://localhost:3000`.

## Safety & Advisories

AndamBag only checks what is visible in your photo. Always follow PAGASA weather bulletins and your barangay DRRMC's official evacuation advisories.
