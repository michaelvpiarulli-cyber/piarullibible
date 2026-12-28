# Piarulli Life

A private, dark-first personal workspace built on React, Vite, Supabase Auth, Postgres, and private Supabase Storage.

## Features

- Daily habits with custom weekdays, completion history, and streaks.
- 2027 goals with categories, targets, progress controls, and milestones.
- Notes and dated journals with moods, tags, pinning, search, and recoverable archives.
- Voice notes and journals using MediaRecorder, Safari-compatible audio, optional browser speech transcription, local IndexedDB drafts, private storage, and signed playback URLs.
- A Today dashboard based on actual saved entries, with quick capture and workspace search.
- Bible Reading and Life Group retained; other Bible destinations are removed from the main navigation without deleting their data.
- Responsive desktop, iPad, and mobile layouts; dark appearance by default, with an optional light appearance.
- Per-user local cache and pending sync queue; private data syncs through Supabase after authentication.

## Backend setup

1. Restore the existing paused Supabase project. Do not create or reset a database over existing user data.
2. Review and apply `supabase/migrations/20261227182448_life_workspace.sql` once. It creates only the new entries table, indexes, ownership policies, and private recording bucket.
3. Provision the owner through Supabase Auth using the internal identifier in `VITE_OWNER_EMAIL`. Do not store the requested password in source control, frontend code, SQL migrations, or deployment logs.
4. Configure the public project URL and publishable key through the existing deployment environment.
5. Verify login, owner-scoped read/write, rejected unauthenticated access, private recording upload, and signed audio playback before promoting to production.

The browser contains no service-role key and cannot create users. The Michael username is mapped to the provisioned Auth identity; there is no public signup form.

## Development and checks

- `npm run dev`: app preview.
- Development only: `?preview=design` opens a clearly labeled local design preview. The auth bypass is guarded by `import.meta.env.DEV` and removed from production builds.
- `npm run build`: production build.
- `npm run lint`: code checks.
- `node --test src/life/model.test.js`: calendar, goal, streak, merge, and backup validation checks.

No user data is seeded in production. Browser test entries live only in the development-preview account cache.
