# Backend TODO — AIQuest

> Source of truth for backend work needed because the app is currently frontend-heavy
> (identity/profile/skins live in `localStorage` and aren't server-backed for real users).
> Companion audit context: `server/src` (Express + MongoDB + Clerk + WebSocket compiler).

## Critical — data doesn't persist for real (Clerk) users

- [ ] **Persist profile/identity fields server-side**
  - `server/src/models/User.ts`: add `displayName?: string` and `ownedSkins: string[]` (default `[]`).
  - `server/src/routes/auth.ts` `/progress` (PUT): currently only reads `xpToAdd/coinsToAdd/level/questId`. Extend to also accept `avatar`, `role`, `displayName` and persist them.
  - Context: `DashboardPage.handleUpdateProfile` only sends xp/coins; `ShopTab` (avatar equip) admits it doesn't sync avatar; new `ProfilePage` saves avatar/role/name to `localStorage` only. On refresh, `/me` returns stale DB values.

- [ ] **Make owned skins server-backed**
  - `buy-skin` (auth.ts): add `skinId` to `user.ownedSkins` (don't just set `user.avatar`).
  - `/me` (auth.ts): return `ownedSkins` so the frontend renders unlocked avatars from the server instead of reading `aiquest_purchased_skins` from `localStorage`.

- [ ] **`displayName` round-trip**
  - `/me` should return `displayName` (fall back to `username` when empty), letting ProfilePage name edits persist for real users instead of the `aiquest_display_name` localStorage override.

## Needed for deployment — currently dev-only

- [ ] **Externalize URLs / CORS**
  - Frontend hardcodes `http://localhost:5001`; backend CORS (index.ts) hardcoded to `localhost:5173`.
  - Add `VITE_API_BASE_URL` (frontend) and `CLIENT_ORIGINS` env (backend), build CORS `origin` from it.

## Verify / harden (not necessarily broken)

- [ ] **WebSocket compiler** (`server/src/ws/compiler.ts`, `ws://localhost:5001/ws/execute`): confirm message contract matches `WorkspacePage`; load-test and document payload.
- [ ] **Security/posture**
  - `JWT_SECRET` has a hardcoded fallback (auth.ts) — enforce via env in prod.
  - Add rate limiting / input validation on `/signin`, `/signup`, `/buy-skin`.
  - Admin "supervisor" path uses hardcoded email+password (auth.ts) — move to env/secret manager.
- [ ] **Prune/complete dead surface**
  - Local `/signup` route never called (frontend uses Clerk).
  - `DELETE /api/projects` exists but frontend never calls delete.

## Suggested implementation order

1. User model fields (`displayName`, `ownedSkins`).
2. `/progress` accept + persist `avatar`/`role`/`displayName`.
3. `buy-skin` records ownership; `/me` returns `ownedSkins` + `displayName`.
4. Frontend consumes server values (replace `localStorage` avatar/skins/name overrides).
5. Env-based API URL + CORS origins.
6. Security + WS verification.
