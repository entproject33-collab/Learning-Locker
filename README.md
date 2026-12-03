# Learning Locker

Turn a PDF, Word doc, text file, or a pile of pasted notes into a multiple-choice quiz with explanations, scoring, and a review screen.

Built with Next.js 16 (App Router), React 19, Tailwind CSS 4, and the Google Gen AI SDK (Gemini). Designed to deploy on Vercel with no database for quiz content and no file storage. The optional hardware path uses Upstash Redis (Vercel KV).

## What it does

1. Upload a `.pdf`, `.docx`, `.txt`, `.md`, or `.markdown` file (up to 4 MB), or paste notes.
2. The server extracts and cleans the text, then asks Gemini for a structured quiz or a guided course at easy, medium, or hard difficulty.
3. Each question has four options, one correct answer, and a short explanation. Answer positions are shuffled server-side.
4. Take the quiz with instant feedback, keyboard shortcuts (`1`–`4`), a final score, and an expandable answer review.
5. **Locker mode:** put your phone in a lockbox and choose **Learn** (lessons + checks) or **Test** (one final quiz). The box stays locked until you hit 80%.

Files are parsed in memory and never written to disk. Nothing is stored between requests. The extracted text is sent to Google Gemini to generate the quiz or course.

> Before sharing a deployment publicly, add rate limiting or authentication to the `/api/quiz` and `/api/locker/*` routes. They call a paid model and can open a physical lock.

## Locker mode

`/locker` turns study time into a physical lockbox gate. Choose one of two modes:

- **Learn:** Gemini builds 3–5 short lessons from your material. Each lesson has teaching, key points, and two check questions with instant feedback. You need **80% across all lesson checks** to open the box.
- **Test:** One final quiz. You need **80%** on that quiz to open the box.

1. Put your phone in the box.
2. Add study material and choose Learn or Test on the device controlling the box.
3. The box locks once the course or quiz is ready.
4. Work through the lessons/checks or take the final quiz. The server grades it and only unlocks at **80% or higher**.
5. If you fail, the box stays locked. Learn generates a new learning path; Test generates a fresh quiz.

The box is **simulated by default**, so the prototype works without hardware. There are two ways to drive a real lock:

- **Direct (local app):** set `LOCKER_DEVICE_URL` to the board's LAN address and `LOCKER_DEVICE_SECRET`. The Next.js server calls the board directly. Works on the same network as the box.
- **Cloud relay (Vercel):** leave `LOCKER_DEVICE_URL` unset, add an Upstash Redis/Vercel KV store, and set `LOCKER_DEVICE_SECRET` plus `LOCKER_DEVICE_ID`. The board polls Vercel over outbound HTTPS, so the hosted app controls it without any inbound access to campus Wi-Fi.

### How the gate works

- Locker sessions are encrypted with `LOCKER_SESSION_SECRET`; Test answers never reach the browser before grading.
- In Learn mode, each check answer is recorded in the encrypted session token. The final score is computed from those recorded checks, not from a client-supplied score.
- The score is computed server-side. The client cannot submit a score.
- The unlock command is sent server-to-device with a bearer secret. The browser never talks to the lock directly.
- Sessions expire after two hours.
- The box must have a **physical emergency release**. Never rely on software alone.

### Quit button

When the box is locked and the phone sensor says the phone is inside, the locked screen and the Learn/Test screens show a red **“I am a quitter”** button. Pressing it:

- unlocks the box for the normal window;
- sends an accountability email to the address entered on the setup screen.

The email says: “*Name* has no discipline and does not care about their education.” It also names the course or quiz and the source material studied.

Email delivery supports Gmail without purchasing a domain. Set `GMAIL_USER` to the sending Google account and `GMAIL_APP_PASSWORD` to a [Google app password](https://support.google.com/accounts/answer/185833) after turning on 2-Step Verification. The email is sent from that account to the address entered by the student. Never use the normal Google password or expose these settings with a `NEXT_PUBLIC_` prefix.

For localhost, add both values to `.env.local` and restart the development server. For the live site, add both to Vercel Production and deploy the updated code. Gmail takes priority over old Resend settings. If only one Gmail setting is present, email is reported as unconfigured instead of falling back to Resend. Gmail applies account sending limits; this setup is intended for a small prototype.

[Resend](https://resend.com) remains available when neither Gmail setting is present: set `RESEND_API_KEY` and `QUIT_EMAIL_FROM`. Its test sender can send only to the Resend account email; other recipients require a verified sender domain.

If email is unconfigured or sending fails, the box still unlocks. The physical emergency release is still required.

### Device API

The controller can expose a local HTTP API, poll the hosted relay, or both.

**Local API** (used when `LOCKER_DEVICE_URL` is set):

```http
POST /lock
Authorization: Bearer <LOCKER_DEVICE_SECRET>
{ "sessionId": "..." }
→ { "ok": true, "locked": true, "phonePresent": true, "message": "Locked" }

POST /unlock
Authorization: Bearer <LOCKER_DEVICE_SECRET>
{ "sessionId": "...", "score": 8, "total": 10, "unlockSeconds": 8 }
→ { "ok": true, "locked": false, "unlockSeconds": 8, "message": "Open" }

GET /status
Authorization: Bearer <LOCKER_DEVICE_SECRET>
→ { "locked": true, "phonePresent": true, "lastUnlockAt": null }
```

**Cloud relay** (used when `LOCKER_DEVICE_URL` is unset and KV is configured):

```http
POST /api/locker/device/poll
Authorization: Bearer <LOCKER_DEVICE_SECRET>
{ "deviceId": "locker-1", "locked": true, "phonePresent": null }
→ { "ok": true, "command": { "id": "...", "action": "unlock", "unlockSeconds": 8 } }

POST /api/locker/device/ack
Authorization: Bearer <LOCKER_DEVICE_SECRET>
{ "deviceId": "locker-1", "commandId": "...", "ok": true, "locked": false, "phonePresent": null, "message": "Unlocked" }
→ { "ok": true }
```

The board polls every few seconds. Each poll reports the current latch/phone state, and the relay returns at most one pending command. The board acknowledges the result so the app can confirm the latch actually moved. Commands expire after 30 seconds, so a board that comes back online later never executes a stale unlock.

- **Fail secure:** a standard servo is not fail-secure. Add a mechanical stop or spring if the drawer must stay locked without power. Include a mechanical key.
- **Default unlocked:** the servo boots at 90° and stays unlocked after a pass or quit. It locks only when a session sends the lock command and the phone sensor is closed.
- **Refuse to lock** if no phone is detected, if you add a sensor.
- The hosted app uses the cloud relay because Vercel cannot reach a private LAN IP. The local app can still use the direct API.
- A starting point for the hardware is an ESP32 + servo-driven latch, a phone sensor, and a physical emergency release.

### Included ESP32 firmware

`firmware/learning-locker-esp32/` is a starter for an **ESP32-D0WD-V3** (4 MB flash) driving a servo lock. It includes Wi-Fi provisioning, mDNS, the local `/lock`, `/unlock`, and `/status` API, and HTTPS polling for the hosted relay.

First boot:

1. The board tries **`Tufts_Wireless`** automatically for 15 seconds.
2. If campus Wi-Fi is unavailable, it starts the **Learning-Locker-Setup** AP (password `locker-setup`). Connect to it, open `http://192.168.4.1`, and choose a **2.4 GHz** network.
3. Once connected, the board advertises `http://locker.local` and starts polling the relay if `CLOUD_URL` is set in `secrets.h`.

The TLS-enabled build needs the `huge_app` partition scheme:

```bash
arduino-cli compile --fqbn esp32:esp32:esp32:PartitionScheme=huge_app firmware/learning-locker-esp32
arduino-cli upload -p /dev/cu.usbserial-110 -b "esp32:esp32:esp32:PartitionScheme=huge_app,UploadSpeed=115200" firmware/learning-locker-esp32
```

For the local hardware demo, `.env.local` should contain:

```env
QUIZ_MOCK=1
LOCKER_SESSION_SECRET=<random>
LOCKER_DEVICE_URL=http://locker.local
LOCKER_DEVICE_SECRET=<same as DEVICE_SECRET in secrets.h>
```

Run `npm run dev` and open `/locker` on the laptop. With `LOCKER_DEVICE_URL` set, the local app talks to the board directly. The hosted Vercel app uses the cloud relay instead; it never needs the board's LAN IP.

Default wiring:

| Function | ESP32 pin | Notes |
| --- | --- | --- |
| Servo signal | GPIO 26 | Orange signal wire; servo V+ from external 5V, common ground |
| Status LED | GPIO 2 | Onboard LED |
| Phone microswitch | GPIO 25 | COM to GND, NO to GPIO 25; internal pull-up; LOW = phone present |
| Manual release (optional) | GPIO 27 | Button to GND; hold 3s; set `MANUAL_RELEASE_PIN = 27` |

The phone microswitch is wired **COM → GND** and **NO → GPIO 25**. The board reports its state to the app, which refreshes device status every 3 seconds, so the **Phone sensor** indicator updates live. The box refuses to lock while the switch says no phone.

Wire the servo’s **orange signal to GPIO 26**, **red V+ to a 5V 2A supply**, and **brown/black GND to the ESP32 ground**. Add a **470–1000µF capacitor** across the servo power. The firmware locks at approximately **0°** (currently a **-2° trim**) and unlocks at **90° clockwise**. A physical emergency release is still required. See `docs/servo-wiring.svg` and the firmware README for details.

### Locker safety and anti-cheat

- The quiz runs on the laptop/tablet controlling the box; the phone is physically inside the box.
- In Test mode, failed attempts return only “correct/incorrect” per question — no correct answers or explanations. Passed attempts unlock the full review.
- In Learn mode, each check returns feedback and an explanation, and the first answer is recorded in the encrypted session token. The final score is computed from those records.
- A determined user can replay an old encrypted token to re-answer a Learn check. For a production launch, add a server-side session store or one-time nonces.
- For a production launch, also add rate limiting and authentication. The current prototype is an internal demo.
- Always keep a mechanical emergency release accessible, and make sure the box is ventilated.

## Local development

```bash
npm install
# Only if you don't already have .env.local:
cp .env.example .env.local
# Add your GEMINI_API_KEY to .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes | — | Gemini API key used for quiz and course generation. Get one at [aistudio.google.com/apikey](https://aistudio.google.com/apikey). |
| `GEMINI_MODEL` | No | `gemini-3.1-flash-lite` | A Gemini 3+ model that supports structured outputs. Free-tier keys have low daily quotas; set `gemini-3.6-flash` (or newer) when billing is enabled. |
| `QUIZ_MOCK` | No | — | Set to `1` to return built-in demo quiz/course content without calling a model. For local UI work only. |
| `LOCKER_SESSION_SECRET` | Yes for locker mode | — | Encrypts locker session tokens. Generate with `openssl rand -base64 48`. A dev-only fallback is used outside production. |
| `LOCKER_DEVICE_URL` | No | — | Base URL of a real lock controller for direct LAN control, e.g. `http://192.168.1.50`. Leave unset to use the cloud relay or the simulated box. |
| `LOCKER_DEVICE_SECRET` | No | — | Bearer secret shared with the lock controller. Required for direct mode and for the cloud relay. |
| `LOCKER_DEVICE_ID` | No | `locker-1` | Device ID the board sends to the relay. Must match `DEVICE_ID` in `secrets.h`. |
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` | No | — | Upstash Redis REST credentials. Vercel's Upstash integration adds these automatically. `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` are also accepted. |
| `GMAIL_USER` | No | — | Gmail account used to send accountability emails. Requires `GMAIL_APP_PASSWORD`. |
| `GMAIL_APP_PASSWORD` | No | — | Google app password for the sending account. Keep secret; spaces copied from Google are removed automatically. |
| `RESEND_API_KEY` | No | — | Alternative email provider, used only when neither Gmail setting is present. |
| `QUIT_EMAIL_FROM` | No | — | Sender for Resend; ignored when using Gmail. Requires `RESEND_API_KEY`. |

### Developing the UI without an API key

```bash
QUIZ_MOCK=1 npm run dev
```

Use the **Try sample notes** link in the Paste text tab. The results screen labels mock quizzes as a “Demo quiz”.

## Deploy to Vercel

1. Push this repository to GitHub.
2. In Vercel, choose **Add New → Project** and import the repo. Next.js is detected automatically; no build settings are needed.
3. Add `GEMINI_API_KEY` and `LOCKER_SESSION_SECRET` under **Settings → Environment Variables** (and optionally `GEMINI_MODEL`).
4. For the cloud relay, install **Upstash for Redis** from the Vercel Marketplace. It adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically.
5. Add `LOCKER_DEVICE_SECRET` (same value as `DEVICE_SECRET` in `secrets.h`) and optionally `LOCKER_DEVICE_ID` (default `locker-1`).
6. For the accountability email, add `GMAIL_USER` and `GMAIL_APP_PASSWORD` (or the optional Resend fallback).
7. Deploy.

The quiz route declares `maxDuration = 60`, so generation can use up to 60 seconds on plans that allow it. If you use a slower model, keep the question count lower or raise the limit for your plan.

### CLI deploy

```bash
npx vercel
npx vercel env add GEMINI_API_KEY
npx vercel env add LOCKER_SESSION_SECRET
npx vercel install upstash/upstash-kv
npx vercel env add LOCKER_DEVICE_SECRET
npx vercel env add LOCKER_DEVICE_ID

# Optional accountability email
npx vercel env add GMAIL_USER
npx vercel env add GMAIL_APP_PASSWORD

npx vercel --prod
```

## Supported files and limits

| Format | Notes |
| --- | --- |
| PDF | Text-based PDFs. Scanned/image-only PDFs are not OCR'd. |
| DOCX | Modern Word documents. Old `.doc` files must be re-saved as `.docx`. |
| TXT | UTF-8 plain text. |
| MD / Markdown | UTF-8 Markdown. |

- **File size:** 4 MB (Vercel Functions have a 4.5 MB request body limit).
- **Source text:** up to 48,000 characters are sent. Long documents are sampled from the beginning, middle, and end; the quiz screen shows a “Trimmed” badge.
- **Questions:** 5, 10, or 15. The model may return fewer if the source is short.
- **No OCR:** scanned PDFs and photos of notes won't work. Paste the text instead.

## How it is put together

```
src/
  app/
    api/quiz/route.ts     FormData upload → extract → generate → JSON
    api/locker/           Session, check, grade, retry, quit, device-status, relay routes
    locker/page.tsx       Locker mode
    layout.tsx            Fonts, metadata, global shell
    page.tsx              Renders the client app
    globals.css           Tailwind theme, grain, animations
  components/
    quiz-app.tsx          Screen state machine and request handling
    upload-screen.tsx     Hero, dropzone, paste mode, settings
    loading-screen.tsx    Generation progress
    quiz-screen.tsx       Question player, feedback, keyboard shortcuts
    results-screen.tsx    Score ring, stats, answer review
    locker/               Setup, lock screen, lessons, quiz, results, quit screen, device card
  lib/
    extract-text.ts       PDF (unpdf), DOCX (mammoth), text extraction
    generate-quiz.ts      Gemini quiz structured output + validation
    generate-course.ts    Gemini guided-course structured output + validation
    quiz-schema.ts        Zod schema used to validate quiz output
    course-schema.ts      Zod schema used to validate course output
    gemini.ts             Shared Gemini request and error handling
    locker-session.ts     Encrypted 80% gate session tokens
    quiz-utils.ts         Option shuffling and cleanup
    mock-course.ts        Demo course content
    locker-device.ts      Simulated, direct, and cloud-relay lock client
    device-store.ts       Upstash Redis command/status/ack store
    device-auth.ts        Bearer-secret check for board requests
    quit-email.ts         Gmail/Resend accountability email
    quiz-request.ts       Shared upload parsing
    constants.ts          Limits, formats, question settings
    sample-notes.ts       Demo text for the sample link
```

Quiz and course generation use Gemini structured output (`responseJsonSchema`) and validate the returned JSON against Zod schemas before it reaches the browser. The server also checks for duplicate questions/options, shuffles answer positions, and records Learn check attempts in the encrypted session token.

## Scripts

```bash
npm run dev     # Development server
npm run build   # Production build
npm run start   # Serve the production build
npm run lint    # ESLint
```

## Troubleshooting

**“The quiz engine isn't configured yet.”** Add `GEMINI_API_KEY` to `.env.local` (or Vercel environment variables) and restart the dev server.

**“The configured Gemini model couldn't handle this request.”** The model name may not exist or may not support structured outputs. Set `GEMINI_MODEL` to a compatible Gemini 3+ model.

**“The Gemini API quota is exhausted for this key.”** The key is on a free-tier quota (20 requests/day for some models). Enable billing in Google AI Studio / Google Cloud, wait for the daily reset, or use a different key/model. The deployed demo uses `gemini-3.1-flash-lite` because newer models can hit free-tier limits first.

**“We couldn't read that PDF.”** The PDF is probably scanned, encrypted, or malformed. Try a text-based export, or paste the text.

**The upload fails with a 413.** The request exceeded Vercel's 4.5 MB body limit. Keep files under 4 MB.

**“Locker sessions aren't configured.”** Add `LOCKER_SESSION_SECRET` to `.env.local` or Vercel and redeploy.

**“The box didn't lock.”** In direct mode, check `LOCKER_DEVICE_URL`, `LOCKER_DEVICE_SECRET`, and that the controller is reachable from the server. In relay mode, check that the board is powered, online, and polling; confirm `LOCKER_DEVICE_SECRET` matches `DEVICE_SECRET` in `secrets.h`, and that `KV_REST_API_URL`/`KV_REST_API_TOKEN` are set.

**The board logs `Cloud poll HTTP 404` or `503`.** The relay routes are not deployed yet or KV is not configured. Deploy the latest app and finish the Upstash install.

**The relay says “The box hasn't checked in yet.”** The board has not completed a poll. Check its serial log for Wi-Fi and `Cloud poll` errors.

**“The quiz passed, but the box didn't respond.”** Use the physical emergency release, then retry the unlock. The box stays locked by design.

**The box stays locked after a failed quiz.** That is intended. Generate a fresh quiz from the same material and try again.
