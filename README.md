# VOYEXA — One World. One Platform. Endless Possibilities.

**Current Status:** `FOUNDATION PROTOTYPE ACTIVE`  
**Governing Governance Addendum:** [`docs/voyexa-blueprint-v2.6.7.md`](docs/voyexa-blueprint-v2.6.7.md) *(referencing Master Blueprint Draft v2.6.1; historical v2.1–v2.6.1 preserved unmodified)*  
**QA Verification Report:** [`docs/QA_VERIFICATION_REPORT.md`](docs/QA_VERIFICATION_REPORT.md)

---

## Active Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4 (`#0B1F3B` / `#00D4FF` / `#F5F7FA`), Leaflet + OpenStreetMap, Workbox PWA (`vite-plugin-pwa`), IndexedDB (`idb`), Web Crypto AES-GCM-256.
- **Backend:** Node.js, Express 4, TypeScript (`tsx`), Zod validation, server-side `HTTP 403` child-safety messaging middleware, Open-Meteo / Frankfurter / Nominatim / OSRM proxies.
- **Database & Auth:** Firebase Authentication (Google Sign-In) & Cloud Firestore (19 collections with fail-closed `firestore.rules`) + offline-first local IndexedDB cache (wiped safely on Sign Out).
- **AI Companion:** Server-side `@google/genai` SDK running **`gemini-3.1-flash-lite`** (primary) with automatic transient fallback to **`gemini-3.8-flash`**, strict non-fabrication/non-medical guardrails, and `"AI Suggestion"` labeling.

---

## Implemented Foundation Prototype Capabilities (Stages 1–3D)

- **Discovery, Unified Search & Global Interactive Map:** Curated destinations, text/voice/visual image search, 6-language UI (`en`, `es`, `fr`, `ja`, `si`, `ta`), dedicated Global OpenStreetMap view with Nominatim geocoding, OSRM routing, and offline tile sector caching (`voyexa-osm-tiles`).
- **Offline-First Trip Planner, Budgets & Encrypted Vault:** Day-by-day itineraries, AI itinerary suggestions, live multi-currency FX budgets, RFC 5545 `.ics` calendar export, client-side AES-GCM-256 Document Vault, and portable `.voyexa.json` encrypted backups.
- **Stage 3B — Shared Group Trips:** Real-time itinerary & expense co-editing via `VYX-XXXX-XXXX` invite codes with strict minor/adult single-cohort isolation in Firestore rules.
- **Free Traveller Community & E2EE Messaging:** Stories with EXIF/GPS stripping, likes, comments, following, encrypted messaging rooms, and dual-layer server (`HTTP 403`) + Firestore adult-to-minor blocking with zero bypass.
- **Stage 3C — $0.00 Non-EHR Healthcare Discovery & Admin Governance:** Strictly free administrative appointment requests, independent non-paid provider verification workflow, live status sync, and append-only moderation audit log.
- **Stage 3D — Mobile UX & Offline PWA Hardening:** `<15%` combined mobile sticky height (`98px`), `>=44×44px` thumb-zone touch targets, non-overlapping mobile AI trigger, Workbox app-shell + OSM tile caching, high-visibility Offline Mode banner, startup `beforeinstallprompt` install button, and Profile iOS Safari Add to Home Screen guide.

---

## Known Sandbox Limitations (Pending Explicit Owner Approval)

- **Commercial Payments & Bookings (`DEC-17` — NOT AUTHORIZED):** Active marketplace commission is `0%`; no payment processors or live commercial booking APIs are connected.
- **Cloud PostgreSQL + PostGIS + RLS (`DEC-11` — NOT AUTHORIZED):** Current prototype uses Firebase Firestore + IndexedDB; production relational PostgreSQL/PostGIS with threat-modeled RLS is not provisioned.
- **Authoritative Emergency Numbers & External Audits (`DEC-18` / `DEC-19` — NOT VERIFIED / NOT RUN):** Country emergency contacts remain honestly marked `NOT VERIFIED`; independent third-party security, privacy, legal, clinical, and child-safety audits remain required prior to any public production launch.

---

## Development & Verification Commands

```bash
# Start full-stack dev server (Express + Vite on port 3000)
npm run dev

# Run TypeScript check
npm run lint

# Run official Firebase Security Rules ESLint
npm run lint:rules

# Run unit + Firestore governance tests
npm test

# Run full automated test suite (requires dev server on port 3000)
npm run test:all

# Build production PWA bundle (dist/sw.js + dist/manifest.webmanifest)
npm run build
```
