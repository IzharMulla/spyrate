# SpyRate — Feature-by-Feature Study Notes & Tasks

Use this guide to revise every concept inside the codebase and prepare for full-stack interviews.

---

## 1. Layered Express Architecture (`routes -> controllers -> services -> models`)

* **Where to read:**
  * Route: `server/src/routes/seller.routes.js`
  * Controller: `server/src/controllers/seller.controller.js`
  * Service: `server/src/services/seller.service.js`
  * Model: `server/src/models/Seller.js`
* **Key Rules:**
  1. Controllers never import Mongoose models directly or build Mongo queries — they only read `req` and write `res`.
  2. Services contain business logic (normalization, duplicate checks, risk calculation) and throw `AppError(message, statusCode)`.
  3. `asyncHandler` wraps every async controller so rejected promises automatically reach the 4-argument `errorHandler(err, req, res, next)` in `server/src/middleware/error.middleware.js`.

---

## 2. Authentication, `httpOnly` Cookies & RBAC

* **Where to read:** `server/src/models/User.js`, `server/src/middleware/auth.middleware.js`, `server/src/middleware/validate.middleware.js`
* **Key Concepts:**
  * **Password Salting:** `User.js` uses a Mongoose `pre('save')` hook (`async function()` without `next`, since Mongoose 9 uses Promise hooks) with `bcrypt.hash(pw, 10)` and `select: false` on `passwordHash`.
  * **Cookie vs `localStorage`:** Storing JWT in an `httpOnly`, `SameSite=Lax` cookie protects against XSS script token theft.
  * **Mass-Assignment Prevention:** `validateBody(zodSchema)` replaces `req.body` with `result.data`, stripping extra keys like `role: "admin"` during signup.
  * **RBAC (`401` vs `403`):** `requireAuth` returns `401` when unauthenticated; `requireRole('admin')` returns `403` when authenticated but unauthorized.

---

## 3. MongoDB Indexing, `ObjectId` References & Aggregation

* **Where to read:** `server/src/models/Seller.js`, `server/src/models/Report.js`, `server/src/services/seller.service.js`
* **Key Concepts:**
  * **Partial Unique Index:** `{ platform: 1, normalizedHandle: 1 }` with `partialFilterExpression: { normalizedHandle: { $type: 'string' } }` blocks duplicate handles while allowing phone-only sellers without handles.
  * **`1:N` References + `populate`:** `Report` stores `seller` and `reporter` `ObjectId`s instead of embedding unbounded arrays in `Seller`.
  * **Aggregation Pipeline:** `getSellerProfile` uses `$match` -> `$group` (`$sum`, `$avg`) -> `$sort` inside MongoDB to summarize reported loss by category.

---

## 4. Multer Uploads, Deterministic Scoring & AI Fallback

* **Where to read:** `server/src/middleware/upload.middleware.js`, `server/src/services/upload.service.js`, `server/src/services/risk.service.js`, `server/src/services/ai.service.js`
* **Key Concepts:**
  * **Middleware Order Matters:** In `POST /api/sellers/:id/reports`, `uploadEvidenceMiddleware` runs *before* `validateBody(submitReportSchema)` so `multipart/form-data` text fields populate `req.body` before Zod checks them.
  * **Deterministic + AI Hybrid:** `calculateRiskMetrics` produces a predictable, unit-testable `0–100` score. `generateSellerAiSummary` uses Gemini Flash JSON mode when `GEMINI_API_KEY` is configured and falls back cleanly to a rule-based summary if omitted or on timeout.

---

## 5. React Patterns: `useEffect` vs Derived State, Debouncing & Protected Routes

* **Where to read:** `client/src/hooks/useDebouncedValue.js`, `client/src/pages/HomePage.jsx`, `client/src/context/AuthContext.jsx`, `client/src/components/ProtectedRoute.jsx`
* **Key Concepts:**
  * **Debounced Search + `AbortController`:** `useDebouncedValue(query, 300)` waits 300ms after typing stops; `useEffect` returns `() => controller.abort()` so older slow responses never overwrite newer search results.
  * **Derived State:** Notice `HomePage.jsx` computes `sellers.length` inline during render instead of storing a redundant `sellerCount` in `useState` + `useEffect`.
  * **Protected Routes:** `<ProtectedRoute allowedRoles={['admin']} />` waits for `loading` from `AuthContext`, redirects guests to `/login`, blocks non-admins with a `403` view, and renders `<Outlet />` for authorized admins.

---

## Practice Tasks (Try These Next to Lock It In!)

1. **Task 1 (Backend Validation + Unit Test):** Add a rule in `normalize.js` so Indian 10-digit numbers (`9876543210`) and `+91 9876543210` normalize to the exact same canonical phone string, then add a test in `tests/unit.test.mjs`.
2. **Task 2 (MongoDB Aggregation):** Add an endpoint `GET /api/sellers/trending` that uses `Report.aggregate` to return the top 5 sellers with the most verified reports in the last 30 days.
3. **Task 3 (React UI):** On `SellerProfilePage.jsx`, render live image thumbnails (`URL.createObjectURL`) for selected upload files before submission (and remember to call `URL.revokeObjectURL` in a `useEffect` cleanup!).
