# AndamBag: AI-Powered Typhoon Go-Bag Readiness Checker

AndamBag helps households in flood-prone barangays of Cebu City audit their emergency go-bag against the Office of Civil Defense (OCD) checklist using a single photo, supporting UN SDG 13 (Climate Action, Target 13.1).

## Problem Statement

Typhoons and severe flooding regularly threaten communities across Cebu City, yet many households pack emergency go bags hastily without verifying whether essential life-safety and 72-hour sustainment items are actually included. Supporting **UN Sustainable Development Goal 13 (Climate Action, Target 13.1 — strengthening resilience and adaptive capacity to climate-related hazards)**, AndamBag provides a fast, accessible way to audit an emergency go bag against the Philippine Office of Civil Defense (OCD) checklist before a storm arrives.

## Target Users

- **Household preparedness leads** in flood-prone Cebu barangays checking family go bags (including infant, elderly/maintenance medicine, and pet supplies).
- **University of San Carlos (USC) boarding-house students** and solo residents preparing compact emergency kits in dorms or boarding houses.

## How to Use

1. **Choose your household**: Select **Solo / Boarding House** or **Family / Household**, toggle infant, elderly/maintenance meds, or pet add-ons if applicable, and add optional household notes.
2. **Upload one photo of your go bag**: Lay items side by side in bright light with pouches open (or click **Try a sample photo** to test with the bundled sample image).
3. **Get your readiness score and shopping list**: Review your 0–100 OCD readiness score, tick **I checked this** on items needing confirmation, copy or print your missing-item shopping list, and save your checklist with a 3-month reminder.

## Features

- **Household-aware audit**: Supports Solo / Boarding House and Family / Household profiles with optional toggles for infants, elderly/maintenance medicines, and pets.
- **Privacy-first image processing**: Validates file type and size (<= 10 MB) in the browser, resizes to a maximum of 1024 px on the longest side, and re-encodes as JPEG (0.8 quality) via canvas to strip EXIF/GPS metadata. Uploaded images are kept strictly in memory on the server and never saved to disk or a database.
- **Live streaming audit**: Streams the structured JSON audit from Gemini (`gemini-4-hydrogen`, with automatic retries and fallback to `gemini-3.1-flash-lite`) to the browser via Server-Sent Events (SSE).
- **Interactive verification & offline persistence**: Confirm items marked "Needs confirmation" in the browser to recalculate your readiness score (`0-100`) and status in real time without additional API calls, print/save as PDF, and save checklists to `localStorage`.

## Technologies Used

- **Frontend**: React, TypeScript, Vite, Tailwind CSS
- **Backend**: Node.js, Express
- **AI**: `@google/genai` SDK using `gemini-4-hydrogen` (primary) with automatic fallback to `gemini-3.1-flash-lite`

## Limitations

- **Single photo audit**: Evaluates only what is clearly visible in one uploaded photo; items hidden under other gear or out of frame are marked missing or unverified.
- **Cannot verify expiry dates or closed pouches**: Expiration dates, battery charge levels, and contents inside closed or opaque pouches/containers cannot be read and are flagged for manual confirmation.
- **Requires internet connection**: An active internet connection and valid Gemini API key are needed to run AI checks (though saved checklists can still be viewed offline in browser storage).

## Developer

Developed by **Kenric Tolibas**, GE-FEL-AIS, University of San Carlos.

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

## Screenshots

_Replace these placeholders with actual captured screenshots before final submission:_

### Home Screen
<img width="800" alt="AndamBag Home Screen" src="https://github.com/user-attachments/assets/4787ab57-471f-40f3-a4a4-e654f5acb510" />

### Readiness Results
<img width="800" alt="AndamBag Audit Results" src="https://github.com/user-attachments/assets/bd6fe9da-580f-4f4b-8e17-4567cff35db9" />

### Error & Recovery State
<img width="800" alt="AndamBag Error Card" src="https://github.com/user-attachments/assets/a0498ace-9b4f-4efd-9873-97f7ef8d5ae1" />

## Safety & Advisories

AndamBag only checks what is visible in your photo. Always follow PAGASA weather bulletins and your barangay DRRMC's official evacuation advisories.
