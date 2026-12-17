# SpyRate — Social-Commerce Trust Intelligence Platform

SpyRate helps buyers verify Instagram, WhatsApp, and Telegram sellers before sending money. It combines normalized seller lookup, community scam reports with screenshot evidence, moderator verification (RBAC), a deterministic risk scoring engine, and AI-powered risk summaries.

## Architecture

- **Frontend (`client/`):** React 19, Vite, Tailwind CSS v4, React Router v7, `AuthContext`, `ProtectedRoute`, debounced search with `AbortController`.
- **Backend (`server/`):** Node.js, Express, MongoDB + Mongoose, layered architecture (`routes -> controllers -> services -> models`).
- **Security & Auth:** JWT in `httpOnly` `SameSite=Lax` cookies, `bcryptjs` password hashing, RBAC (`user` vs `admin`), Zod request validation (prevents mass-assignment), Helmet, CORS with credentials, `express-rate-limit`.
- **Storage & AI:** `multer` image validation with Cloudinary REST upload (plus local `/uploads` fallback) and Gemini Flash JSON summary (plus deterministic rule-based fallback).

## Local Setup

1. **Install dependencies:**
   ```bash
   cd spyrate/server && npm install
   cd ../client && npm install
   ```
2. **Configure environment (`server/.env`):**
   Copy `server/.env.example` to `server/.env` and ensure MongoDB is running locally (`mongodb://127.0.0.1:27017/spyrate`). Optional: add `CLOUDINARY_*`, `GEMINI_API_KEY`, and `GEMINI_MODEL` (`gemini-3.8-flash` by default).
3. **Seed demo data & bulk stores:**
   ```bash
   cd spyrate/server
   npm run seed
   npm run import:sellers
   ```
   Demo accounts created:
   - **Moderator (Admin):** `admin@spyrate.dev` / `Admin@12345`
   - **Community User:** `user@spyrate.dev` / `User@12345`
4. **Run dev servers (2 terminals):**
   ```bash
   # Terminal 1
   cd spyrate/server && npm run dev
   # Terminal 2
   cd spyrate/client && npm run dev
   ```
5. **Run tests:**
   ```bash
   cd spyrate/server
   npm test
   npm run test:integration
   ```
