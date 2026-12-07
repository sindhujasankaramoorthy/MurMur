<div align="center">

<img src="public/favicon.png" alt="MurMur logo" width="96" />

# MurMur

**Your people. Your conversations. Your space.**

A real-time messaging app with voice and video calls, QR friend connect and push notifications, installable on your phone as a Progressive Web App.

[Live app](https://murmur-app-1itv.onrender.com)

</div>

---

## Features

**Messaging**
- One-to-one chats in real time over Socket.IO
- Delivery ticks: single grey (sent), double grey (delivered to the device), double blue (read)
- Text, images, videos, files, voice notes and location sharing (one-off or live)
- Replies, reactions, editing, delete for everyone, and per-user "clear chat"
- Typing indicators, message search, pinned chats and chat themes and wallpapers

**Calls**
- Voice and video calls over WebRTC (peer to peer)
- Mute, camera on/off, front/back camera switch
- Rings every device you are signed in on; answering on one stops the others
- Survives short network drops; missed, declined and completed calls are logged

**People**
- Add friends by scanning their QR code or searching
- Online status and "last seen", visible to friends only
- Privacy settings for online status and last seen

**Notifications**
- Web Push notifications for messages, incoming calls and missed calls, even when the app is closed
- One notification per chat that stacks the latest messages
- Tapping a notification opens the right chat

**Accounts**
- Email sign-up with OTP verification
- Sign in with Google
- Profile setup, onboarding tour and account deletion

**App**
- Installable PWA, with new versions picked up automatically after each deploy
- Light and dark themes, responsive from phone to desktop

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, React Router |
| Real time | Socket.IO |
| Calls | WebRTC (STUN, optional TURN) |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Auth | JWT, Passport (Google OAuth 2.0), bcrypt |
| Media storage | Cloudinary |
| Email (OTP) | Brevo |
| Push | Web Push (VAPID) through a Workbox service worker |
| Maps | Leaflet |
| Hosting | Render (static site + web service), MongoDB Atlas |

---

## How it works

```
 Browser / installed PWA                         Server (Express + Socket.IO)
┌──────────────────────────┐   REST (JWT)     ┌──────────────────────────────┐
│ React app                │ ───────────────▶ │ /api  auth, users, friends,  │
│                          │                  │       messages, media, QR... │
│ Socket.IO client         │ ◀──────────────▶ │ Socket.IO: messages, ticks,  │──▶ MongoDB
│                          │   WebSocket      │ presence, call signaling     │
│ Service worker           │ ◀── Web Push ─── │ web-push (VAPID)             │──▶ Cloudinary
└──────────┬───────────────┘                  └──────────────────────────────┘
           │  WebRTC audio/video (peer to peer, via TURN when needed)
           ▼
      Other user's device
```

- **Ticks:** a message is stored as `sent`. It becomes `delivered` only when the recipient's device acknowledges it, and `seen` when they open the chat.
- **Push:** if the recipient is offline, or their device doesn't acknowledge a message within a few seconds (for example, the app is asleep in the background), the server sends a Web Push notification.
- **Calls:** the server only relays signaling (offer, answer, ICE candidates) between the two devices in the call. Audio and video travel directly between the phones.

---

## Getting started

### Prerequisites

- Node.js 18 or newer
- A MongoDB database (local or [MongoDB Atlas](https://www.mongodb.com/atlas))
- Optional: Cloudinary, Brevo and Google Cloud accounts for media, email and Google sign-in

### 1. Clone and install

```bash
git clone https://github.com/sindhujasankaramoorthy/MurMur.git
cd MurMur

npm install            # frontend
cd server && npm install
```

### 2. Configure the server

Copy the example file and fill in your values:

```bash
cp server/.env.example server/.env
```

Generate VAPID keys for push notifications, once:

```bash
npx web-push generate-vapid-keys
```

### 3. Run

```bash
# terminal 1 — backend on http://localhost:5000
cd server
npm run dev

# terminal 2 — frontend on http://localhost:5173
npm run dev
```

In development, Vite forwards `/api` and `/socket.io` to the backend, so no frontend environment variables are needed. The dev server listens on your LAN, so you can open it from a phone on the same Wi-Fi.

---

## Environment variables

### Server (`server/.env`)

| Variable | Required | Description |
|---|---|---|
| `PORT` | | Port for the API (default `5000`) |
| `NODE_ENV` | | `production` restricts CORS to `CLIENT_URL` |
| `MONGO_URI` | ✅ | MongoDB connection string |
| `JWT_SECRET` | ✅ | Long random string for signing tokens |
| `JWT_EXPIRES_IN` | | Token lifetime (default `7d`) |
| `CLIENT_URL` | ✅ | Frontend URL, used for CORS and the Google sign-in redirect |
| `CLOUDINARY_CLOUD_NAME` | | Cloudinary settings for media uploads |
| `CLOUDINARY_API_KEY` | | |
| `CLOUDINARY_API_SECRET` | | |
| `BREVO_API_KEY` | | Sends OTP verification emails |
| `SMTP_USER` | | Verified sender address used for those emails |
| `GOOGLE_CLIENT_ID` | | Google OAuth credentials |
| `GOOGLE_CLIENT_SECRET` | | |
| `GOOGLE_CALLBACK_URL` | | `https://<backend>/api/auth/google/callback` |
| `VAPID_PUBLIC_KEY` | | Web Push keys. Generate once and never change them, or existing subscriptions stop working |
| `VAPID_PRIVATE_KEY` | | |
| `VAPID_SUBJECT` | | `mailto:you@example.com` |
| `TURN_URL` | | TURN server for calls across different networks |
| `TURN_USERNAME` | | |
| `TURN_CREDENTIAL` | | |

### Frontend (build time)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API URL, e.g. `https://your-backend.onrender.com/api` |
| `VITE_SOCKET_URL` | Optional. Defaults to `VITE_API_URL` without `/api` |

> Never commit `.env` files. Secrets live only on the server; the frontend never receives them.

---

## Testing

The backend has an end-to-end suite that starts the real server against an in-memory MongoDB. It drives the server with several users and devices over REST and Socket.IO, and checks Web Push delivery against a local endpoint. It never touches your real database.

It covers authentication, QR friend connect, online status, delivery ticks, notifications, calls (including multiple devices and reconnects) and access control.

```bash
cd server
# a throwaway TLS cert for the local push endpoint
openssl req -x509 -newkey rsa:2048 -nodes -keyout /tmp/key.pem -out /tmp/cert.pem -days 2 -subj "/CN=localhost"

E2E_TLS_DIR=/tmp npm run test:e2e
```

---

## Deployment (Render)

**Backend: Web Service**
- Root directory: `server`
- Build command: `npm install`
- Start command: `npm start`
- Add the server environment variables above, with `NODE_ENV=production`

**Frontend: Static Site**
- Build command: `npm install && npm run build`
- Publish directory: `dist`
- Environment: `VITE_API_URL=https://<your-backend>.onrender.com/api`
- Redirects/Rewrites: add a **Rewrite** (not a Redirect) from `/*` to `/index.html`, so app routes work on refresh

**Google sign-in**
- In Google Cloud Console, add `https://<your-backend>.onrender.com/api/auth/google/callback` as an authorized redirect URI

> On Render's free plan the backend sleeps after 15 minutes of inactivity, and the first request after that takes about a minute.

---

## Android app

`android/` builds an installable APK (a Trusted Web Activity around the live site), so every web feature works in it unchanged:

```bash
./android/build-apk.sh   # → android/release/MurMur-v<version>.apk
```

Deploy the generated `public/.well-known/assetlinks.json` with the frontend so the app opens without an address bar. Details in [android/README.md](android/README.md).

---

## Project structure

```
MurMur/
├── android/            # Android app (Trusted Web Activity) + build script
├── client/src/
│   ├── api/            # fetch wrapper (adds the JWT)
│   ├── components/     # chat UI, call screens, QR modals, ...
│   ├── context/        # Auth, Socket, Chat, Call, Notification providers
│   ├── hooks/          # push notification helpers
│   ├── pages/          # Login, Register, Dashboard, Settings, ...
│   └── sw.js           # service worker: precache, push, notification clicks
├── public/             # icons, favicon
├── server/
│   ├── config/         # database, Passport, Cloudinary
│   ├── controllers/    # REST handlers
│   ├── middleware/     # JWT auth, errors
│   ├── models/         # Mongoose schemas
│   ├── routes/         # /api routes
│   ├── socket/         # Socket.IO: messages, presence, call signaling
│   ├── tests/          # end-to-end test suite
│   └── utils/          # email, web push
└── vite.config.js      # Vite + PWA config
```

---

## Known limitations

- **Calls between different networks** (for example Wi-Fi and mobile data) usually need a TURN server. Set the `TURN_*` variables.
- **Incoming calls while the app is closed** arrive as a notification, not a full-screen ringing screen. That requires a native app.
- **Speaker/earpiece switching** depends on the phone's browser and may not be available.
- **On iPhone**, push notifications only work after adding MurMur to the Home Screen (iOS 16.4+).
- **Active calls are kept in server memory**, so a server restart ends calls that are in progress.
