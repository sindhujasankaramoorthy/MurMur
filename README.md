# PingUp

A modern, responsive social messaging UI built with React, Vite, Tailwind CSS, and Lucide icons.

## Project Structure
```
PingUp/
├── client/
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── assets/                # placeholder images for chat wallpaper gallery
│       ├── components/
│       │   ├── Avatar.jsx
│       │   ├── ChatHeader.jsx
│       │   ├── MessageInput.jsx
│       │   ├── MessageItem.jsx
│       │   ├── MessageList.jsx
│       │   └── Sidebar.jsx
│       ├── context/
│       │   └── ThemeContext.jsx
│       ├── data/
│       │   ├── mockConversations.js
│       │   └── mockUsers.js
│       ├── pages/
│       │   ├── Chat.jsx
│       │   ├── Dashboard.jsx
│       │   ├── FriendRequests.jsx
│       │   ├── Friends.jsx
│       │   ├── Login.jsx
│       │   ├── Profile.jsx
│       │   ├── Register.jsx
│       │   └── Settings.jsx
│       ├── App.jsx
│       ├── main.jsx
│       └── index.css
├── server/        # reserved for future backend work
├── package.json
├── tailwind.config.cjs
└── vite.config.js
```

## Getting Started
1. **Install dependencies** (already running in background; if not, run):
   ```bash
   npm install
   ```
2. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open the URL shown in the terminal (typically `http://localhost:5173`).
3. **Explore the app**:
   - Login (any credentials) → Dashboard → Chat, Friends, Requests, Profile, Settings.
   - Use the theme toggle in the sidebar to switch light/dark mode.
   - In Settings > Chat Customization you can pick a colour and a wallpaper (sample images are in `src/assets`).

## Notes
- All data is mocked; there is no real authentication or backend.
- Theme preferences are stored in `localStorage`.
- The wallpaper gallery uses placeholder images; replace them with your own assets if desired.

Enjoy building the rest of PingUp! 🚀
