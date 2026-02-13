# Authentication and Route Flow Changes

## Route Analysis Findings

- The UI auth flow and API auth flow were split:
  - `app/signup/page.tsx` stored raw user credentials directly in `localStorage`.
  - `app/signin/page.tsx` validated against that local `localStorage` user object.
  - API routes (`/api/auth/signup`, `/api/auth/signin`) used MongoDB + JWT but were not used by the active pages.
- Dashboard route authorization was only client-side and depended on `localStorage("user")`, which can be stale/tampered.
- Role mapping was inconsistent:
  - Backend/User model roles: `student | security | ambulance`.
  - Frontend signup/dashboard guard used `teacher`.
  - This can break redirect logic (`/dashboard/security` vs existing `/dashboard/teacher` route).
- No middleware existed, so direct navigation to dashboard routes was not guarded server-side.
- Password compare used bcrypt, but user schema did not hash password on save in current code path.

## Changes Implemented

### 1. Unified Token/Auth Helpers

- Updated `lib/auth.ts`:
  - Switched to typed ES import for JWT.
  - Added `UserRole` and `AuthTokenPayload` types.
  - Kept JWT expiry at `1d`.
  - Reads secret from `JWT_SECRET` (fallback: `dev-only-secret-change-me`).

### 2. Password Handling Fixed

- Updated `lib/models/User.ts`:
  - Added `pre("save")` hook to hash passwords before storing.
  - Updated `comparePassword` with fallback for legacy plain-text rows.

### 3. Shared Client Session Utilities

- Added `lib/client-auth.ts` with:
  - `saveAuthSession(token, user)` for local storage + cookies.
  - `getAuthUser()`.
  - `clearAuthSession()`.
  - `getDashboardPathForRole(role)` with explicit mapping:
    - `security -> /dashboard/teacher`
    - `student -> /dashboard/student`
    - `ambulance -> /dashboard/ambulance`

### 4. Sign In Flow Refactor

- Updated `app/signin/page.tsx`:
  - Now calls `/api/auth/signin`.
  - Stores token + user via shared session helper.
  - Redirects with role mapping helper.
  - Added submit/loading and inline error handling.

### 5. Sign Up Flow Refactor

- Updated `app/signup/page.tsx`:
  - Now calls `/api/auth/signup`.
  - Removed local credential persistence.
  - Updated role option from `teacher` to `security`.
  - Added submit/loading and inline error handling.

### 6. Dashboard Guard + Logout Consistency

- Updated:
  - `app/dashboard/student/page.tsx`
  - `app/dashboard/teacher/page.tsx`
  - `app/dashboard/ambulance/page.tsx`
- Each now:
  - Uses `getAuthUser()` for guard checks.
  - Uses `clearAuthSession()` for logout.
- Security dashboard now validates `security` role (not `teacher`).

### 7. Route Protection Middleware Added

- Added `middleware.ts`:
  - Applies to `/signin`, `/signup`, `/dashboard/:path*`.
  - Redirects unauthenticated dashboard access to `/signin`.
  - Redirects authenticated users away from auth pages to their dashboard.
  - Enforces role-to-route alignment and redirects mismatches to expected dashboard.

## Resulting Auth/Route Behavior

- New users sign up through API and are stored in DB with hashed password.
- Users sign in through API and receive JWT + role-based route redirection.
- Dashboard routes are protected by middleware + client guard.
- Role mismatch bug (`teacher` vs `security`) is resolved while preserving existing `/dashboard/teacher` route path.

## Notes

- For production, set a strong `JWT_SECRET` in environment variables.
- Current middleware trusts `auth_role` cookie set by client; if needed, move to HTTP-only signed cookies for stronger tamper resistance.
