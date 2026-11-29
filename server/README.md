# PingUp — Backend Server

Node.js + Express + MongoDB REST API for the PingUp messaging platform.

---

## Prerequisites

- Node.js ≥ 18
- A [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (or a local MongoDB instance)

---

## Installation

```bash
# From the project root
cd server
npm install
```

---

## Configuration

1. Copy the example file:
   ```bash
   cp .env.example .env
   ```
2. Open `server/.env` and fill in your values:

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Port the server listens on (default `5000`) |
| `NODE_ENV` | No | `development` or `production` |
| `MONGO_URI` | Yes* | MongoDB connection string |
| `JWT_SECRET` | Yes* | Long random secret for signing JWTs |
| `JWT_EXPIRES_IN` | No | Token lifetime, e.g. `7d` (default `7d`) |
| `CLIENT_ORIGIN` | No | Frontend URL for CORS (default `http://localhost:5173`) |

*Required for database-dependent features (auth, user profiles). The server starts without them and reports which features are unavailable.

### Getting a MongoDB URI

1. Create a free cluster at <https://www.mongodb.com/atlas>
2. Add a database user with read/write privileges
3. Add your IP address to the IP Access List (or use `0.0.0.0/0` for dev)
4. Click **Connect → Drivers** and copy the connection string
5. Replace `<password>` with your database user's password
6. Paste it as the value of `MONGO_URI` in `server/.env`

### Generating a JWT Secret

```bash
# macOS / Linux / Git Bash
openssl rand -hex 64

# Or use Node.js
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

## Running the server

```bash
# Development (auto-restarts on file changes)
npm run dev

# Production
npm start
```

---

## Available API Endpoints

### Health

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | Returns server status |

### Auth *(stubs — full implementation in Build 7)*

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/auth/register` | Register a new user |
| `POST` | `/api/auth/login` | Log in and receive a JWT |
| `GET` | `/api/auth/me` | Get the authenticated user's profile |

---

## Project Structure

```
server/
├── config/
│   └── db.js              # Mongoose connection
├── controllers/
│   └── authController.js  # Route handler functions
├── middleware/
│   ├── errorHandler.js    # Centralized error handler
│   └── notFound.js        # 404 catcher for /api routes
├── models/
│   └── User.js            # Mongoose User schema
├── routes/
│   └── authRoutes.js      # Auth route definitions
├── utils/
│   └── response.js        # JSON response helpers
├── server.js              # Express app + boot
├── package.json
├── .env                   # Secrets (gitignored)
└── .env.example           # Safe template to commit
```

---

## Running the Full Stack

```bash
# Terminal 1 — Backend (from project root)
cd server && npm run dev

# Terminal 2 — Frontend (from project root)
npm run dev
```

Frontend: <http://localhost:5173>  
Backend: <http://localhost:5000>
