# AlFurqan Backend

Backend API + Admin Dashboard for **AlFurqan** (Flutter app), built with **Next.js (App Router) + TypeScript + Firebase Admin** and deployable on **Vercel**.

## What it includes

- Mobile app API (compatible with current app):
  - `POST /api/v1/feedback`
  - `POST /api/v1/me/devices`
  - `GET /api/v1/me/notifications`
  - `POST /api/v1/me/notifications/:id/read`
  - `POST /api/v1/me/notifications/read-all`
  - `GET /api/v1/releases/android`
  - `POST /api/v1/releases/:platform/events`
  - `GET /api/v1/health`
- Admin API (Google/Firebase ID token + email allowlist):
  - `GET /api/v1/admin/me`
  - `GET /api/v1/admin/feedback`
  - `PATCH /api/v1/admin/feedback/:id`
  - `GET/PUT /api/v1/admin/releases/android`
  - `POST /api/v1/admin/notifications/send`
  - `GET /api/v1/admin/stats`
- Admin dashboard: `/admin` (Google Sign-In, allowlisted Gmail only)

## Tech stack

- Next.js 15 (App Router) + TypeScript
- Firebase Admin SDK (Auth verification, Firestore, FCM)
- Firebase Web SDK (admin dashboard Google login)
- Zod validation
- Tailwind CSS
- Vercel-ready serverless deployment

## Setup

1. Install deps
```bash
npm install
```

2. Create `.env.local` from `.env.example` and fill values.

Required server env vars:
- `FIREBASE_PROJECT_ID` (or `FIREBASE_SERVICE_ACCOUNT_JSON`)
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY` (keep `\n` escaped in env)
- `ADMIN_EMAILS` (comma-separated Gmail accounts allowed to access dashboard, e.g. `you@gmail.com`)

Required public env vars (for dashboard login):
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`

Optional:
- `APPCHECK_MODE` = `monitor` (default) | `enforce` | `off`
- `RATE_LIMIT_FEEDBACK_PER_DAY`
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`

3. Run locally
```bash
npm run dev
```

## Firebase setup (project: al-furqan7)

- Enable **Authentication > Google** and **Anonymous**.
- Enable **Firestore**.
- Enable **Cloud Messaging**.
- Enable **App Check** (Play Integrity for Android; debug for local/dev).
- Add Android SHA-1/SHA-256 fingerprints in Firebase project settings.

### Firestore rules (client denied; backend uses Admin SDK)
Use `firestore.rules` from this repo:

```rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

## Vercel deploy

1. Push this folder as a GitHub repo.
2. Import into Vercel.
3. Add env vars from `.env.example`.
4. Deploy.

The app should use:
`https://<your-vercel-domain>/api/v1`

## Security notes

- Admin endpoints require Firebase ID token and an allowlisted, verified Google email.
- App Check is supported (`monitor`/`enforce`).
- Firestore client access is denied by rules; backend is the only writer (Admin SDK).
- Do not commit `.env.local` or service account secrets.

## Scripts

- `npm run dev`
- `npm run build`
- `npm run typecheck`
- `npm run lint`
