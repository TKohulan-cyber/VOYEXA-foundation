# VOYEXA — Full Transparency Architecture & Implementation Blueprint

> **Brand:** VOYEXA — *One World. One Platform. Endless Possibilities.*  
> **Document Type:** Full Transparency As-Built Technical, Governance & Verification Blueprint (Stages 1–6B)  
> **Document Date:** 2026-12-08  
> **Prototype Status:** `FOUNDATION PROTOTYPE ACTIVE (SANDBOX — REVENUE SIMULATION ONLY)`  
> **Commercial Booking, Paid Infrastructure & Production Launch Authorization:** `NOT GRANTED (DEC-17 PENDING)`  
> **Governing Reference Lineage:** Historical Master Blueprint Version `2.6.1` (`DRAFT FOR INDEPENDENT RE-AUDIT`), Implementation Status Addendum [`docs/voyexa-blueprint-v2.6.7.md`](docs/voyexa-blueprint-v2.6.7.md), Automated QA Report [`docs/QA_VERIFICATION_REPORT.md`](docs/QA_VERIFICATION_REPORT.md), and Firestore Security Spec [`security_spec.md`](security_spec.md).  
> **Historical Preservation & Disclosure Notice:** All historical blueprint versions (`2.1` through `2.6.1`, `2.6.7`), `security_spec.md`, `QA_VERIFICATION_REPORT.md`, and `VOYEXA_Pitch_Deck.md` remain **unmodified and preserved**. As required by VOYEXA Governance Rule #5, **Version 1.3 HTML was not supplied for independent examination**, and **Version 2.6.1 remains a draft pending independent re-audit**.

---

## 1. Purpose & Strict Evidence Vocabulary

This blueprint documents **everything actually built, configured, and tested** inside the VOYEXA codebase with **100% transparency**. It explicitly separates:

1. **Live implemented code & verified automated behavior**
2. **Offline, curated, or sandbox/simulated modules** (clearly marked so no reader, investor, regulator, or auditor mistakes prototype data for live commercial operations)
3. **Unimplemented, unverified, or unapproved production scope** (`DEC-11`, `DEC-17`, `DEC-18`, `DEC-19`)

Every status tag in this document strictly follows the **VOYEXA Evidence & Status Vocabulary**:

| Status Tag | Exact Meaning |
|---|---|
| `PROPOSED` | Suggested or designed in documentation; **not** approved by the Project Owner. |
| `DOCUMENTED` | Recorded in project specifications; does **not** imply implementation. |
| `APPROVED` | Explicitly accepted by the Project Owner. |
| `IMPLEMENTED` | Actually written in the repository and inspected on disk. |
| `TESTED` | Exercised by an executed test script. |
| `VERIFIED` | Supported by recorded execution evidence in this workspace. |
| `OPERATIONAL` | Confirmed working in its intended runtime environment (currently **Sandbox only**, never Production). |
| `NOT RUN` | No test or audit has been executed yet. |
| `NOT VERIFIED` | Insufficient external or authoritative evidence exists (e.g., government emergency numbers). |

---

## 2. Executive Reality Check: Prototype vs. Production

| System Dimension | Active Prototype Reality (Today) | Production Target / Governance Gate | Status |
|---|---|---|---|
| **Web Frontend & PWA** | React 19, TypeScript 7, Vite 8, Tailwind CSS v4, Workbox PWA (`vite-plugin-pwa`), 74 React components, 71 library modules, 6 UI languages (`en`, `es`, `fr`, `ja`, `si`, `ta`), Light & Dark themes. | Production CDN + multi-browser E2E matrix + future native wrapper evaluation (Expo / React Native). | `IMPLEMENTED / VERIFIED (SANDBOX)` |
| **Backend API Server** | Single Node.js + Express 4 + TypeScript server (`server.ts`, 2,415 lines) with Zod v4 validation, 22 API endpoints (including `GET /api/blueprint/download`), child-safety HTTP 403 middleware, strict JSON error handlers, and free public proxies. | Hardened production API gateway, distributed rate limiting, structured telemetry, independent pentest (**DEC-19**). | `IMPLEMENTED / VERIFIED (SANDBOX)` |
| **Cloud Database & Auth** | Firebase Authentication (Google Sign-In) + Cloud Firestore (DB `ai-studio-77bf9dd5-f642-46b1-ab95-f6d3d9205e0e`, 27 collection paths, 1,595-line fail-closed `firestore.rules`). | Owner decision (**DEC-11**) on PostgreSQL + PostGIS + threat-modeled RLS vs. scaled Firestore architecture. | `IMPLEMENTED / OPERATIONAL (SANDBOX)` |
| **Offline-First Local Storage** | IndexedDB (`voyexa-foundation-db`, via `idb`) + scoped `localStorage` preferences + Web Crypto `AES-GCM-256` / `PBKDF2-SHA256` (`150,000` iterations) for vaults, capsules, research notes, and `.voyexa.json` backups. | Independent cryptographic & backup-restoration audit (**DEC-19**). | `IMPLEMENTED / VERIFIED` |
| **Global Interactive Map** | Leaflet 1.9.4 + **CARTO Voyager** (Light) / **CARTO Dark Matter** (Dark) retina tiles, zoom `>= 14` dynamic district labels, Workbox tile cache (`voyexa-osm-tiles`, up to 2,000 tiles / 30 days), Nominatim geocode, OSRM routing + Haversine fallback. | Commercial tile/geocoding/routing SLA & licensing evaluation for production scale. | `IMPLEMENTED / VERIFIED` |
| **AI Companion & Multimodal** | Server-side `@google/genai` SDK (`GEMINI_API_KEY` strictly server-side; zero browser exposure). Primary `gemini-3.1-flash-lite` with automatic fallback to `gemini-3.8-flash` across 12 `/api/ai/*` endpoints. | Production token budgets, abuse monitoring, and independent AI safety evaluation. | `IMPLEMENTED / VERIFIED (SANDBOX)` |
| **Healthcare Discovery & Requests** | Non-EHR administrative appointment request workflow, strictly **`$0.00`** patient fee enforced in Firestore rules (`feeUsd == 0`), zero invented verified clinics, independent admin verification, optional non-operational Sandbox test clinic flag. | Authoritative clinic credentialing, legal/privacy retention review, independent audit (**DEC-19**). | `IMPLEMENTED / VERIFIED (NON-EHR)` |
| **Public Emergency Information** | Dedicated Health & Safety hub with jurisdiction matrix, Zero-GPS Safety Check-In, and Emergency QR Card. **Every country emergency record is honestly labeled `NOT VERIFIED`.** | Authoritative jurisdiction-specific government emergency verification (**DEC-18**). | `IMPLEMENTED / NOT VERIFIED (DATA)` |
| **Commercial Hub & PartnerAPI Adapters (Stages 6A–6B)** | **100% Offline Sandbox Simulation only** (`$0.00` real charge, `0%` commission, zero real Stripe/Amadeus/Booking.com SDKs). Includes plug-and-play `PartnerBookingService` adapter layer (`src/lib/partnerAPIs.ts`, locked to `'sandbox'`), admin-only Connected Services dashboard, Partner Booking Modal across 7 verticals, VOYEXA Pro preview, Partner Monetization sub-tab + Placeholder Stripe Checkout, and locked Firestore `bookingRequests` & `subscriptions` collections. | Explicit Owner approval of commission/fee schedule & commercial APIs (**DEC-17**). | `SANDBOX ONLY / NOT AUTHORIZED` |
| **Independent Audits** | 218/218 automated unit, security-rule static, commercial-governance, partner-adapter, and live API tests passing; `tsc --noEmit` and `eslint firestore.rules` pass with 0 errors. | Independent security pentest, privacy/GDPR review, child-safety legal review, Firebase Emulator runtime suite (**DEC-19**). | `NOT RUN` |

---

## 3. Permanent Non-Negotiable Rules & Enforcement Matrix

All 17 permanent VOYEXA rules are traced directly to their concrete enforcement layer in the codebase:

| # | Permanent VOYEXA Rule | Concrete Enforcement in Codebase | Verification Status |
|---|---|---|---|
| 1 | International travel & lifestyle super-app | 7 core navigation modules (`Home`, `Explore`, `Map`, `Trips`, `Community`, `Health & Safety`, `Profile`) + `/waitlist` + 6 languages (`en`, `es`, `fr`, `ja`, `si`, `ta`). | `IMPLEMENTED / VERIFIED` |
| 2 | Social networking is free (`$0.00`) | `CommunityView`, `communityPosts`, `comments`, `GlobalMissionsBoard`, `TravelWallCard`, `messageRooms` carry zero user fees or paywalls. | `IMPLEMENTED / VERIFIED` |
| 3 | Healthcare discovery & admin requests are free (`$0.00`) | `HealthSafetyView` + Firestore rules enforce `data.feeUsd == 0` on both `/users/{userId}/appointmentRequests/{requestId}` and `/appointmentRequests/{requestId}`. | `IMPLEMENTED / VERIFIED` |
| 4 | Zero VOYEXA patient platform, booking, or convenience fees | Hard-coded `$0.00` fee invariant in UI, state types, and Firestore schema validation (`minimum: 0, maximum: 0`). | `IMPLEMENTED / VERIFIED` |
| 5 | Healthcare verification is independent of provider payment | `healthcareProviders/{providerId}` writes restricted strictly to `isAdmin()`; zero payment/boost fields exist; users can only read `verificationStatus == 'Verified'`. | `IMPLEMENTED / VERIFIED` |
| 6 | Initial healthcare scope is strictly non-EHR | Administrative scheduling fields only (preferred date/window, contact phone, note). Zero EHR storage, zero clinical diagnosis/triage, zero medical records. | `IMPLEMENTED / VERIFIED` |
| 7 | Adult-to-minor direct/group messaging blocked server-side with zero opt-in bypass | **Dual-layer lock:** (a) Express `enforceChildSafetyMessaging` middleware returns `HTTP 403` (`CHILD_SAFETY_ADULT_MINOR_BLOCKED`) on `/api/safety/check-message`, `/api/messages/direct`, `/api/messages/group`, plus `/api/missions/validate-create` & `/api/missions/validate-join`; (b) `firestore.rules` enforces `!(data.containsMinor && data.containsAdult)` on `messageRooms` and `containsMinor != containsAdult` on `sharedTrips`. | `IMPLEMENTED / VERIFIED` |
| 8 | Global Interactive Map has its own main navigation entry | Dedicated `Map` tab in both desktop `TopNav.tsx` and mobile thumb-zone `MobileBottomNav.tsx`. | `IMPLEMENTED / VERIFIED` |
| 9 | One account supports multiple profile & service experiences | Unified `UserProfile` switches seamlessly across Traveller/Audience, Business/Service Provider (`ProviderDashboardCard`), Healthcare Requester, and 6 Mission Personas (`Vacationer`, `Adventurer`, `Digital Nomad`, `Researcher`, `Local Explorer`, `Crisis Traveler`) without creating separate accounts. | `IMPLEMENTED / VERIFIED` |
| 10 | Commercial fees & commissions require explicit Owner approval | Active commission is `0%` (`$0.00` charged). Stage 6A Commercial Hub (`PartnerBookingModal`, `VoyexaProCard`, `PartnerMonetizationPanel` + Placeholder Stripe Checkout) displays verbatim `DEC-17` disclaimers; Firestore `bookingRequests` & `subscriptions` lock client writes to admin-only until `DEC-17` approval. | `IMPLEMENTED / VERIFIED` |
| 11 | Zero unverified claims about availability, bookings, providers, or emergency services | Every record carries explicit source labeling (`Editorial`, `Community`, `Partner-provided`, `Verified`, `AI Suggestion`, `SANDBOX`, or `NOT VERIFIED`). All Section 12.2 emergency numbers are labeled `NOT VERIFIED`. | `IMPLEMENTED / VERIFIED` |
| 12 | Preserve historical blueprint versions | `/docs/voyexa-blueprint-v2.6.7.md`, `/docs/QA_VERIFICATION_REPORT.md`, `/security_spec.md`, `/VOYEXA_Pitch_Deck.md` remain untouched. | `VERIFIED` |
| 13 | Version 2.6.1 remains a draft pending independent re-audit | Explicitly disclosed in document header and Section 12. | `DOCUMENTED` |
| 14 | Never claim independent audit results without evidence | Section 11 explicitly marks penetration testing, legal/privacy reviews, and Firebase Emulator runtime simulations as `NOT RUN`. | `VERIFIED` |
| 15 | Respect development & scope boundaries | This file documents as-built state only; zero unauthorized infrastructure, payments, or production deployments created. | `VERIFIED` |
| 16 | Never purchase, provision, deploy, or delete without authorization | `$0.00` sandbox architecture; zero paid subscriptions or external cloud provisioning triggered. | `VERIFIED` |
| 17 | Production development/launch authorization requires explicit Owner approval | Production Launch, **DEC-11**, **DEC-17**, **DEC-18**, and **DEC-19** remain explicitly `NOT AUTHORIZED`. | `DOCUMENTED` |

---

## 4. Technical Architecture & Dependency Stack

### 4.1 Runtime & Build Stack (Inspected from `package.json` & `vite.config.ts`)

| Layer | Technology & Version | Role in VOYEXA | Cost Tier (Prototype) |
|---|---|---|---|
| **UI Runtime** | `react@19.0.1`, `react-dom@19.0.1`, `typescript@7.0.2` | SPA client with modular functional components and strict TypeScript typing (`tsc --noEmit`). | `$0.00` (MIT/Apache) |
| **Build & Bundler** | `vite@8.3.0`, `@vitejs/plugin-react@6.1.1` | Production SPA build + Express dev middleware integration (`server.ts`). | `$0.00` (MIT) |
| **Styling & Motion** | `tailwindcss@4.3.3`, `@tailwindcss/vite@4.3.3`, `lucide-react@0.546.0`, `motion@12.23.24` | VOYEXA Royal UI/UX (`#0B1F3B` Navy, `#00D4FF` Cyan, `#F5F7FA` Canvas, glassmorphism, Dark Mode, `>=44px` touch targets). | `$0.00` (MIT/ISC) |
| **PWA & Offline Engine** | `vite-plugin-pwa@2.0.0`, Workbox, `public/sw-notifications.js` | Precached app shell, `voyexa-osm-tiles` tile caching, `/api/*` network-only protection, installable manifest, offline trip reminder notifications. | `$0.00` (MIT) |
| **Interactive Mapping** | `leaflet@1.9.4`, CARTO Voyager / Dark Matter tiles, Nominatim, OSRM | Global Interactive Map, retina light/dark basemaps, zoom `>= 14` dynamic district labels, sector caching, geocoding, and routing. | `$0.00` (Free/light tiers; commercial SLA needed for prod) |
| **Backend Server** | `express@4.21.2`, `tsx@4.21.0`, `zod@4.6.7`, `dotenv@17.2.3` | Unified Node.js server (`dev`: `tsx server.ts`, `start`: `node server.ts`) hosting Vite dev middleware / built `dist/` and 22 `/api/*` endpoints. | `$0.00` (MIT) |
| **Cloud Auth & DB** | `firebase@13.4.0`, `@firebase/eslint-plugin-security-rules@0.0.2` | Google Sign-In + Cloud Firestore cross-device sync (27 collection paths) + ESLint rules linting. | Sandbox / Firebase Spark-Blaze limits |
| **Local Storage & QR** | `idb@8.0.4`, Web Crypto API (`crypto.subtle`), `qrcode@1.5.4` | IndexedDB offline persistence, AES-GCM-256 client encryption, and offline QR code generation (Emergency Card, Travel ID, Trip Invites). | `$0.00` (Built-in / MIT) |
| **Server-Side AI** | `@google/genai@3.6.1` | Server-only Gemini integration (`GEMINI_API_KEY` in `process.env` only; never bundled in `/src`). | Server-side API usage |

### 4.2 Brand & Accessibility Design System

- **Core Palette:** Primary Navy `#0B1F3B`, Electric Cyan `#00D4FF`, Off-White Canvas `#F5F7FA`, full Dark Mode support (`voyexa_theme`), plus optional Luxury Mode (`luxuryMode.ts`) and Stealth Mode (`stealthMode.ts`).
- **Mobile Ergonomics (Verified by `tests/pwa-mobile.test.ts`):** Combined mobile sticky chrome (`TopNav` + `MobileBottomNav`) stays strictly `< 15%` of a standard `375x667` viewport; interactive controls enforce `>= 44px` touch targets; safe text truncation prevents horizontal overflow.
- **PWA Assets (`public/`):** `icon.svg`, `apple-touch-icon.png` (180px), `pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`, and `sw-notifications.js`.
- **Environment Variable Surface (`.env.example`):** Only two configuration variables exist: `GEMINI_API_KEY` (server-side AI) and `APP_URL` (self-hosted deployment URL). Zero hardcoded keys exist in client or server source code.

---

## 5. Complete Core Modules & Feature Transparency Matrix (Stages 1–6B)

Every capability in the repository is classified below by **exact implementation status**, **data truthfulness (Live vs. Offline Curated vs. Sandbox Simulated)**, and **source files**.

### Module A — Home, Mission OS & Travel Discovery (`HomeView`, `ExploreView`)

| Feature | Data Source & Honesty Classification | Offline Ready | Primary Files | Status |
|---|---|---|---|---|
| **6-Persona Mission Onboarding & Dashboard Spotlight** | Client-side adaptive OS for 6 personas (`Vacationer`, `Adventurer`, `Digital Nomad`, `Researcher`, `Local Explorer`, `Crisis Traveler`). | Yes (100%) | `OnboardingModal.tsx`, `MissionDashboardSpotlight.tsx`, `missionPersonas.ts` | `IMPLEMENTED / TESTED` |
| **Curated Destination & Place Catalog** | Offline editorial catalog (`12` global destinations + curated places, neighborhoods, tips) labeled `Editorial`. | Yes (100%) | `src/data/catalog.ts`, `ExploreView.tsx`, `DestinationVisual.tsx` | `IMPLEMENTED / TESTED` |
| **Bespoke Luxury Dossiers & "Curated by Mood" Filters** | Offline curated dossiers (`Welcome`, `Best For`, `Best Time`, `Neighbourhoods to Know`, `Signature Experiences`) + 5 mood filters (`A Celebration`, `Rainy Afternoon`, `Romantic Evening`, `Hidden Escape`, `Sunday Morning`). | Yes (100%) | `BespokeDossierView.tsx`, `src/data/bespokeDossiers.ts` | `IMPLEMENTED / TESTED` |
| **VOYEXA Editorial Engine (Collections & Weekly Dispatch)** | 5 offline editorial collections (*Villages, Wellness Retreats, Rail Journeys, African Safaris, Romantic Islands*) + 1-tap AI trip launch + Weekly Dispatch digest modal. | Yes (Catalog) / Live (AI trip gen) | `EditorialCollectionsSection.tsx`, `src/data/editorialCollections.ts`, `WeeklyDispatchModal.tsx` | `IMPLEMENTED / TESTED` |
| **Historical Heritage Timeline & Audio Guide** | Offline curated historical milestones per destination + browser Web Speech API audio narration (`$0.00`). | Yes (100%) | `HistoricalTimelineModal.tsx`, `historicalHeritage.ts`, `AudioGuidePlayer.tsx`, `audioGuide.ts` | `IMPLEMENTED / TESTED` |
| **Nomad Hub & Local Pulse** | Offline curated remote-work spots with local check-in state (`nomadSpots.ts`) + **simulated/deterministic** Local Pulse neighborhood vibe meter (explicitly non-live telemetry). | Yes (100%) | `NomadHubExploreCard.tsx`, `src/data/nomadSpots.ts`, `LocalPulseCard.tsx`, `localPulse.ts` | `IMPLEMENTED / SANDBOX` |
| **Vibe Quiz & Travel DNA** | Client-side preference quiz computing traveller archetype & destination matches. | Yes (100%) | `VibeQuizModal.tsx`, `vibeQuiz.ts`, `TravelDnaCard.tsx`, `travelDna.ts` | `IMPLEMENTED / TESTED` |
| **Next Departure Board, Countdown & Post-Trip Follow-Up** | Derived live from user's IndexedDB/Firestore trips. | Yes (100%) | `NextDepartureBoard.tsx`, `tripCountdown.ts`, `PostTripFollowUpCard.tsx`, `postTripFollowUp.ts` | `IMPLEMENTED / TESTED` |

### Module B — Global Interactive Map (`GlobalMapView`)

| Feature | Data Source & Honesty Classification | Offline Ready | Primary Files | Status |
|---|---|---|---|---|
| **Dedicated Top-Level Map Navigation** | Permanent first-class tab in `TopNav` & `MobileBottomNav`. | Yes | `GlobalMapView.tsx`, `TopNav.tsx`, `MobileBottomNav.tsx` | `IMPLEMENTED / VERIFIED` |
| **CARTO Voyager (Light) & Dark Matter (Dark) Retina Tiles** | Live CARTO raster tiles (`basemaps.cartocdn.com`) with `{s}` subdomains, `{r}` retina, language query param, and automatic Light/Dark theme switching. Attribution: `© OpenStreetMap contributors © CARTO`. | Cached (`voyexa-osm-tiles`, up to 2,000 tiles / 30d) | `GlobalMapView.tsx`, `mapLocalization.ts`, `vite.config.ts` | `IMPLEMENTED / TESTED` |
| **Zoom >= 14 Dynamic District Labels** | Curated neighborhood/district labels appear only when Leaflet zoom `>= 14` to eliminate global-view clutter. | Yes (100%) | `GlobalMapView.tsx`, `mapLocalization.ts` | `IMPLEMENTED / TESTED` |
| **Offline Sector Warming & Onboarding Tooltip** | Fetches & caches map tiles for active destination bbox into Workbox cache + dismissible `OfflineMapsTooltip` (`voyexa_offline_maps_tooltip_dismissed`). | Yes | `GlobalMapView.tsx`, `OfflineMapsTooltip.tsx` | `IMPLEMENTED / TESTED` |
| **Global Safe Corridor Overlay** | Visual safe-corridor routing layer & safety guidance for Crisis / solo travellers (advisory only; never substitutes for local authorities). | Yes (Offline logic) | `safeCorridor.ts`, `GlobalMapView.tsx` | `IMPLEMENTED / TESTED` |
| **Geocoding & Routing Proxies** | Live free Nominatim geocoding (`/api/map/geocode`) and OSRM routing (`/api/map/route`) with automatic **honest Haversine straight-line fallback** when offline or rate-limited. | Fallback Offline | `server.ts`, `routeOptimizer.ts` | `IMPLEMENTED / VERIFIED` |

### Module C — Trips, Budgeting, Collaboration & Memories (`TripsView`)

| Feature | Data Source & Honesty Classification | Offline Ready | Primary Files | Status |
|---|---|---|---|---|
| **Solo & Real-Time Shared Group Trips (`VYX-XXXX-XXXX`)** | IndexedDB + Firestore real-time sync (`sharedTrips`, `itineraryItems`, `expenses`, `proposedStops`, non-listable `tripInvites`). Strict single-cohort minor/adult isolation. | Yes (Offline queue + sync) | `TripsView.tsx`, `firestoreSync.ts`, `tripInvite.ts`, `GroupProposedStopsPanel.tsx` | `IMPLEMENTED / VERIFIED` |
| **Multi-Currency Budget, FX Alerts & Group Debt Settlement** | Live FX rates via `/api/fx` with offline fallback snapshot (`FALLBACK_OFFLINE_FX`), custom rate alerts synced to Firestore, and greedy min-transfer debt settlement. | Yes (Fallback FX) | `QuickCurrencyWidget.tsx`, `CurrencyRateAlertModal.tsx`, `ManageCurrencyAlertsCard.tsx`, `GroupDebtSettlementCard.tsx`, `fx.ts`, `currencyAlerts.ts`, `debtSettlement.ts` | `IMPLEMENTED / TESTED` |
| **Smart Packing, Pre-Departure Checklist & RFC 5545 `.ics` Export** | AI-assisted or manual packing lists, synced pre-departure tasks, offline `.ics` calendar export, and Service Worker trip reminders. | Yes (100%) | `TripPackingPanel.tsx`, `PreDepartureChecklistCard.tsx`, `calendarExport.ts`, `tripReminders.ts` | `IMPLEMENTED / VERIFIED` |
| **Travel Journal, Voice Dictation, Prompts & Research Mode** | Timestamped trip journals, Web Speech voice journal (`useVoiceJournal`), AI journal prompts/formatting, plus AES-GCM-256 encrypted Research Notebook for `Researcher` persona. | Yes (Manual/Voice local) | `TripJournalPanel.tsx`, `useVoiceJournal.ts`, `voiceJournal.ts`, `journalPrompts.ts`, `researchNotebook.ts` | `IMPLEMENTED / TESTED` |
| **Sandbox Reservations (`0%` Commission Simulation)** | Explicitly marked **Sandbox / Non-Commercial** itinerary booking placeholders (flights, stays, local guides, dining). Zero real payments or external bookings. | Yes (100%) | `SandboxReservationModal.tsx`, `TripReservationsPanel.tsx`, `sandboxReservations.ts` | `SANDBOX ONLY / TESTED` |
| **Memories, Scrapbook, Poster, Wrapped, Memoir & Postcards** | Client-side canvas/SVG/printable Travel Poster, Scrapbook, Trip Wrapped, Travel Story, Digital Postcard, Memory Timeline, and AI-assisted Trip Memoir. | Yes (Except AI Memoir) | `TripPosterModal.tsx`, `TripScrapbookModal.tsx`, `TripWrappedModal.tsx`, `TravelStoryModal.tsx`, `DigitalPostcardModal.tsx`, `TripMemoirModal.tsx`, `TravelMemoryTimelineCard.tsx` | `IMPLEMENTED / TESTED` |
| **Eco-Footprint & Weather Rescheduler** | Client-side CO₂ estimate calculator (`ecoFootprint.ts`), live Open-Meteo weather alerts (`/api/weather`), and AI smart outdoor-to-indoor rescheduler (`/api/ai/reschedule`). | Partial (Eco offline) | `TravelFootprintCard.tsx`, `ecoFootprint.ts`, `weatherAlerts.ts`, `SmartWeatherRescheduleModal.tsx`, `weatherRescheduler.ts` | `IMPLEMENTED / TESTED` |

### Module D — Healthcare Discovery & Public Emergency Safety (`HealthSafetyView`)

| Feature | Data Source & Honesty Classification | Offline Ready | Primary Files | Status |
|---|---|---|---|---|
| **Non-EHR Healthcare Provider Directory (`$0.00`)** | Starts with **0 invented verified clinics**. Only admin-verified entries (`verificationStatus == 'Verified'`) appear to users. Optional Admin Sandbox test entry clearly labeled non-operational. | Cached locally | `HealthSafetyView.tsx`, `GovernanceModerationPanel.tsx` | `IMPLEMENTED / VERIFIED` |
| **$0.00 Administrative Appointment Requests** | Non-EHR scheduling requests (`Requested` -> `Confirmed by provider` / `Declined` / `Cancelled`). `feeUsd == 0` locked in Firestore rules; patients cannot self-confirm; terminal states locked. | Syncs when online | `HealthSafetyView.tsx`, `firestore.rules` | `IMPLEMENTED / VERIFIED` |
| **Section 12.2 Emergency Matrix** | Country emergency guide where **all numbers remain honestly marked `NOT VERIFIED`** until authoritative jurisdiction verification (**DEC-18**). | Yes (100%) | `HealthSafetyView.tsx`, `src/data/catalog.ts` | `IMPLEMENTED / NOT VERIFIED (DATA)` |
| **Zero-GPS Safety Check-In** | Records **only timestamp and destination text label** (`destinationLabel`, `checkedInAt`) — **strictly zero GPS coordinates** enforced in schema and Firestore rules. | Yes + Cloud Sync | `SafetyCheckInModal.tsx`, `safetyCheckIn.ts`, `firestore.rules` | `IMPLEMENTED / VERIFIED` |
| **Offline Travel Toolkit & Emergency QR Card** | Client-side offline phrasebook, ICE emergency QR code (`qrcode`), and local safety utilities. | Yes (100%) | `OfflineTravelToolkit.tsx`, `travelToolkit.ts`, `TravelIdCardModal.tsx`, `travelIdCard.ts` | `IMPLEMENTED / TESTED` |

### Module E — Free Traveller Social Network & Missions (`CommunityView`)

| Feature | Data Source & Honesty Classification | Offline Ready | Primary Files | Status |
|---|---|---|---|---|
| **Free Community Feed, Comments & Travel Wall** | Traveller posts, comments, likes (`+/-1` delta locked in Firestore rules), EXIF-stripped image handling (`mediaSanitizer.ts`), and Member Journey Map / Travel Wall. | Offline cache + Firestore | `CommunityView.tsx`, `TravelWallCard.tsx`, `MemberJourneyMapCard.tsx`, `mediaSanitizer.ts` | `IMPLEMENTED / VERIFIED` |
| **Encrypted Messaging Rooms (E2EE + Child-Safety Locked)** | AES-GCM-256 client-encrypted messages (`encrypted == true` enforced in Firestore). Dual-layer server HTTP 403 + Firestore rules block any Adult ↔ Minor room. | Cached + Firestore | `CommunityView.tsx`, `crypto.ts`, `server.ts`, `firestore.rules` | `IMPLEMENTED / VERIFIED` |
| **Global Missions Board & Travel Buddy Matcher** | Purpose-driven collaborative travel missions with server-side adult/minor validation (`/api/missions/validate-create`, `/api/missions/validate-join`) + offline peer preference matcher. | Partial (Matcher offline) | `GlobalMissionsBoard.tsx`, `globalMissions.ts`, `TravelBuddyMatcherModal.tsx`, `travelBuddyMatcher.ts` | `IMPLEMENTED / TESTED` |

### Module F — Unified Profile, Encrypted Vaults, Loyalty & Governance (`ProfileBusinessView`)

| Feature | Data Source & Honesty Classification | Offline Ready | Primary Files | Status |
|---|---|---|---|---|
| **Unified Multi-Role Account & Provider Dashboard** | Single Google account switches Traveller, Business/Provider (`businessListings`, starts `Pending review`), and Healthcare Requester modes. | Yes + Cloud Sync | `ProfileBusinessView.tsx`, `ProviderDashboardCard.tsx`, `providerDashboard.ts` | `IMPLEMENTED / VERIFIED` |
| **AES-GCM-256 Encrypted Document Vault, Time Capsules & Travel Legacy Vault** | Passphrase-derived (`PBKDF2-SHA256`, 150k iterations) AES-GCM-256 client-side encryption for travel documents, unlock-dated Time Capsules, generational Legacy Vault entries (EXIF-stripped photos), and portable `.voyexa.json` backups. | Yes (100%) | `crypto.ts`, `TravelTimeCapsuleSection.tsx`, `timeCapsule.ts`, `LegacyVaultCard.tsx`, `legacyVault.ts` | `IMPLEMENTED / VERIFIED` |
| **Global Citizen Impact Dashboard & Weekly Travel Intelligence Report** | Client-side aggregated scorecard (local guides supported in sandbox, CO₂ offset, `$0.00` healthcare requests, community contributions) and persona-tailored Travel Intelligence digest. | Yes (100%) | `GlobalCitizenImpactCard.tsx`, `globalCitizenImpact.ts`, `TravelIntelligenceReportCard.tsx`, `travelIntelligence.ts` | `IMPLEMENTED / TESTED` |
| **Virtual Passport, Achievements, Inner Circle & Loyalty** | Offline-first gamification: country stamps, travel achievements, Inner Circle membership tier preview (`$0.00` prototype), and Voyexa Loyalty points (non-monetary). | Yes (100%) | `VirtualPassportSection.tsx`, `TravelAchievementsSection.tsx`, `InnerCircleCard.tsx`, `VoyexaLoyaltyCard.tsx` | `IMPLEMENTED / TESTED` |
| **Governance & Moderation Panel (Admin RBAC)** | Available strictly to verified bootstrap admin (`tkokula8@gmail.com`) or `/admins/{uid}`: approves/rejects business listings, manages verified healthcare providers, handles `$0.00` appointment states, and inspects append-only `moderationAudit`. | Requires Auth | `GovernanceModerationPanel.tsx`, `firestore.rules` | `IMPLEMENTED / VERIFIED` |
| **Sign-Out Privacy Wipe** | Signing out cleanly wipes personal user data from IndexedDB while preserving non-personal offline caches (such as map tiles). | Yes | `storage.ts`, `App.tsx` | `IMPLEMENTED / VERIFIED` |

### Module G — Unified Multilingual Search & VOYEXA AI Agent (`AiConciergeDrawer`, `AiVisionLensWidget`, `CultureCoachModal`)

| Feature | Data Source & Honesty Classification | Offline Ready | Primary Files | Status |
|---|---|---|---|---|
| **6-Language UI & Search (`en`, `es`, `fr`, `ja`, `si`, `ta`)** | Complete recursive key-parity dictionary verified across all 6 languages + Web Speech voice search (`useVoiceSearch.ts`). | Yes (100%) | `i18n.ts`, `useVoiceSearch.ts` | `IMPLEMENTED / VERIFIED` |
| **Agentic AI Concierge & Voice Mode** | Server-side Gemini chat (`/api/ai/chat`, `/api/ai/concierge`) with 1-tap itinerary parsing into Trips (`aiItineraryParser.ts`), trip-context grounding (`aiTripContext.ts`), and browser voice mode (`conciergeVoice.ts`). | Graceful Offline Notice | `AiConciergeDrawer.tsx`, `aiItineraryParser.ts`, `conciergeVoice.ts`, `server.ts` | `IMPLEMENTED / VERIFIED` |
| **Multimodal AI Vision Lens, Image Search & Receipt Scanner** | Server-side Gemini multimodal analysis (`/api/ai/vision-lens`, `/api/ai/image-search`, `/api/ai/receipt-scanner`) with strict base64 image MIME validation (blocks `text/html` XSS payloads). | Requires Online | `AiVisionLensWidget.tsx`, `visionLens.ts`, `receiptScanner.ts`, `server.ts` | `IMPLEMENTED / TESTED` |
| **Cultural Etiquette Coach & Bespoke Enquiry** | AI-powered destination cultural etiquette guide (`/api/ai/culture-coach`) with offline saved cheat sheets + structured concierge enquiry preview card. | Saved Sheets Offline | `CultureCoachModal.tsx`, `cultureCoach.ts`, `culturalConcierge.ts`, `BespokeEnquiryCard.tsx` | `IMPLEMENTED / TESTED` |

### Module H — Founding 100 Waitlist Landing Page (`/waitlist`)

| Feature | Data Source & Honesty Classification | Offline Ready | Primary Files | Status |
|---|---|---|---|---|
| **Standalone `/waitlist` Route** | Glassmorphic single-page waitlist (Hero + 6 Missions grid + Founder's Note + Privacy/Governance Promise). **Prototype storage:** Email signups persist client-side in `localStorage` under key `voyexa_waitlist` (no external CRM/email provider connected yet). | Yes (100%) | `WaitlistLandingPage.tsx`, `src/lib/waitlist.ts`, `src/App.tsx` | `IMPLEMENTED / TESTED (LOCAL ONLY)` |

### Module I — VOYEXA Commercial Hub & Revenue Simulation Engine (Stage 6A — `DEC-17` Gated)

> **Strict Core Care Boundary:** `HealthSafetyView.tsx` (Healthcare & Public Emergency) and `CommunityView.tsx` (Traveller Social Network) are **statically verified** by `tests/stage6a-commercial-hub.test.ts` to contain **zero** `"Book Now"` buttons, **zero** `"Subscribe"` prompts, **zero** ads/paid placements, and **zero** payment SDK references. Every commercial simulation screen displays: *"Simulated Revenue. Production Payment Integration requires DEC-17 Owner Approval."*

| Feature | Data Source & Honesty Classification | Offline Ready | Primary Files | Status |
|---|---|---|---|---|
| **Partner Booking Modal (`Explore` & `Trips`)** | `"Book Now"` buttons on all 7 non-healthcare verticals (`Hotel`, `Restaurant`, `Local Guide`, `Transport`, `Flight`, `Theatre`, `Food Delivery`, plus `Gear Rental`). Mock partner logos (`Powered by Booking.com`, `Powered by Viator`, `Powered by Uber Eats`, `Powered by Expedia`), affiliate disclosure (`DEC-17: Simulated only.`), and `"Confirm Booking"` creating a `$0.00` **Sandbox Booking Confirmation** ticket in the Trip's Reservations tab. | Yes (100%) | `PartnerBookingModal.tsx`, `commercialHub.ts`, `ExploreView.tsx`, `TripsView.tsx`, `TripReservationsPanel.tsx` | `SANDBOX ONLY / TESTED` |
| **VOYEXA Pro Subscription Preview (`Profile`)** | Free Tier vs. Pro Tier toggle displaying Pro capabilities (*Unlimited AI Itineraries, Encrypted Legacy Vault, Advanced Receipt Scanning, Priority Support*), mock `"Subscribe for $9/month"` trigger, and strict `DEC-17` simulation-only disclaimer (`$0.00` charged). | Yes (100%) | `VoyexaProCard.tsx`, `commercialHub.ts`, `ProfileBusinessView.tsx` | `SANDBOX ONLY / TESTED` |
| **Partner Monetization Dashboard & Mock Stripe Checkout (`Business Mode`)** | `"Monetization"` sub-tab inside Business & Service Provider mode showing simulated KPIs (`Active Listings: 2`, `Monthly SaaS Fee: $19 (Simulated)`, `Booking Requests: 5`, `Estimated Earnings: $95 (Simulated)`) and an `"Upgrade Plan"` button launching a dedicated glassmorphic **Placeholder Stripe Checkout** modal (zero real Stripe SDK or API keys). | Yes (100%) | `PartnerMonetizationPanel.tsx`, `ProviderDashboardCard.tsx`, `commercialHub.ts` | `SANDBOX ONLY / TESTED` |
| **Offline Blueprint Download** | Direct `.md` download via Express `GET /api/blueprint/download` with automatic offline client fallback to `/VOYEXA_FULL_TRANSPARENCY_BLUEPRINT.md`. | Yes (100%) | `blueprintDownload.ts`, `VoyexaIdentityFooter.tsx`, `ProfileBusinessView.tsx`, `server.ts` | `IMPLEMENTED / TESTED` |

---

## 6. Complete Backend API Contract Inventory (`server.ts`)

All **22 Express endpoints** in `/server.ts` (2,415 lines) enforce Zod v4 request validation, strict JSON responses (except the explicit blueprint file attachment route), and zero client-exposed secrets. Two final middleware guards (`app.use('/api/*', ...)` returning `404 JSON` and `app.use('/api', errHandler)` returning `400`/`413`/`500 JSON`) ensure `/api/*` never leaks HTML or raw SDK error traces.

### 6.1 Child-Safety & Mission Governance Endpoints (5 Routes)

| Method & Path | Middleware / Validation | Purpose & Enforcement | External Deps |
|---|---|---|---|
| `POST /api/safety/check-message` | `enforceChildSafetyMessaging` | Validates sender & recipient ages; blocks any Adult (18+) ↔ Minor (<18) combination with `HTTP 403` (`CHILD_SAFETY_ADULT_MINOR_BLOCKED`). | None (`$0.00`) |
| `POST /api/messages/direct` | `enforceChildSafetyMessaging` | Server-side gate for direct messages; enforces bidirectional adult/minor block (`HTTP 403`) with zero opt-in bypass. | None (`$0.00`) |
| `POST /api/messages/group` | `enforceChildSafetyMessaging` | Server-side gate for group messages; rejects any mixed Adult + Minor participant list (`HTTP 403`). | None (`$0.00`) |
| `POST /api/missions/validate-create` | Zod schema + age cohort check | Validates Global Mission creation cohort (`adult_only` vs. `minor_only`) preventing cross-cohort rooms. | None (`$0.00`) |
| `POST /api/missions/validate-join` | Zod schema + age cohort check | Enforces participant cohort compatibility before joining any Global Mission (`HTTP 403` on mismatch). | None (`$0.00`) |

### 6.2 Server-Side Gemini AI Endpoints (12 Routes)

All AI endpoints invoke `@google/genai` strictly server-side using `process.env.GEMINI_API_KEY`, primary model `gemini-3.1-flash-lite` with automatic fallback to `gemini-3.8-flash` on `503`/`429` transient errors, mandatory `"AI Suggestion"` labeling, strict non-fabrication rules, and strict non-medical boundaries.

| Method & Path | Input Validation | Purpose |
|---|---|---|
| `POST /api/ai/itinerary` | Zod schema (destination, days, persona, interests, language) | Generates structured day-by-day trip plans parseable into VOYEXA Trips. |
| `POST /api/ai/packing` | Zod schema (destination, dates, weather, activities) | Generates smart category-grouped packing lists. |
| `POST /api/ai/chat` | Zod schema (message, history, tripContext, language) | Primary VOYEXA AI Travel Companion chat endpoint. |
| `POST /api/ai/concierge` | Shared handler with `/api/ai/chat` | Concierge alias supporting trip-context & persona grounding. |
| `POST /api/ai/memoir` | Zod schema (trip, journal entries, stops, tone) | Synthesizes a narrative Travel Memoir from user's trip data. |
| `POST /api/ai/image-search` | Zod + strict image MIME whitelist (blocks `text/html` etc.) | Multimodal visual place/landmark recognition & search suggestions. |
| `POST /api/ai/vision-lens` | Zod + strict image MIME whitelist | Live camera/photo cultural, menu, sign, or landmark interpreter. |
| `POST /api/ai/journal-prompt` | Zod schema (destination, day, stops, mood) | Generates reflective travel journal writing prompts. |
| `POST /api/ai/receipt-scanner` | Zod + strict image MIME whitelist | Extracts structured expense line items & currency from receipt images (user confirms before saving). |
| `POST /api/ai/format-journal` | Zod schema (raw voice transcript, destination) | Cleans raw voice-dictated notes into structured journal entries. |
| `POST /api/ai/reschedule` | Zod schema (trip stops, weather alert, destination) | Proposes indoor/weather-safe itinerary swaps when rain/storm alerts occur. |
| `POST /api/ai/culture-coach` | Zod schema (destination, topic, language) | Produces practical local etiquette, tipping, dress, and phrase coaching. |

### 6.3 Free Public Data Proxy & Export Endpoints (5 Routes)

| Method & Path | Upstream Provider | Fallback / Honesty Behavior |
|---|---|---|
| `GET /api/weather` | Open-Meteo (free, no key) | Validates `lat`/`lon` via Zod; returns structured forecast or clean JSON error. |
| `GET /api/fx` | Frankfurter / free FX feed | Returns live FX snapshot; client falls back to `FALLBACK_OFFLINE_FX` with explicit offline notice. |
| `GET /api/map/geocode` | OpenStreetMap Nominatim | Validates query string, attaches compliant `User-Agent`, returns structured coordinates. |
| `GET /api/map/route` | OSRM Public Routing API | Returns walking/driving route geometry & distance; transparently falls back to labeled Haversine straight-line estimate if OSRM is unreachable. |
| `GET /api/blueprint/download` | Local workspace file (`/VOYEXA_FULL_TRANSPARENCY_BLUEPRINT.md`) | Serves `Content-Disposition: attachment` download; client falls back to static `/VOYEXA_FULL_TRANSPARENCY_BLUEPRINT.md` when offline. |

### 6.4 Connected APIs & Plug-and-Play Partner Adapter Status (Stage 6B)

VOYEXA isolates external booking providers behind a single plug-and-play adapter contract in `src/lib/partnerAPIs.ts` (`BookingProvider = 'sandbox' | 'amadeus' | 'bookingcom' | 'viator' | 'ubereats'`, `PartnerBookingService { search(params), book(id) }`). Switching from `'sandbox'` to a live provider post-`DEC-17` requires updating one configuration line (`ACTIVE_BOOKING_PROVIDER`) plus server-side proxy credentials. Verified administrators can inspect this exact matrix live inside **Profile -> Governance Mode -> Connected Services**:

> *Governance Transparency Notice: "This dashboard is for governance transparency. No external commercial APIs are connected in the sandbox."*

| Service / External API | Sandbox Connection Status | Route / Adapter Surface | Governance Gate |
|---|---|---|---|
| **Weather (Open-Meteo)** | `LIVE (FREE)` | `GET /api/weather` | Open free tier (Zod validated) |
| **FX (Frankfurter)** | `LIVE (FREE)` | `GET /api/fx` | Open free tier + offline fallback |
| **Maps (CARTO/Nominatim/OSRM)** | `LIVE (FREE)` | CARTO tiles + `GET /api/map/geocode`, `/api/map/route` | Free prototyping tier; prod SLA under `DEC-18` |
| **AI (Gemini 3.1)** | `LIVE (PAID, server-side)` | `POST /api/ai/*` (12 routes, `@google/genai` server-only) | Zero client key exposure |
| **Flights (Amadeus)** | `SANDBOX ONLY (NOT CONNECTED - DEC-17)` | `src/lib/partnerAPIs.ts` (`amadeus` fail-closed stub -> `sandbox`) | Blocked until `DEC-17` approval |
| **Hotels (Booking.com)** | `SANDBOX ONLY (NOT CONNECTED - DEC-17)` | `src/lib/partnerAPIs.ts` (`bookingcom` fail-closed stub -> `sandbox`) | Blocked until `DEC-17` approval |
| **Food Delivery (Uber Eats)** | `SANDBOX ONLY (NOT CONNECTED - DEC-17)` | `src/lib/partnerAPIs.ts` (`ubereats` fail-closed stub -> `sandbox`) | Blocked until `DEC-17` approval |
| **Theatre (Viator)** | `SANDBOX ONLY (NOT CONNECTED - DEC-17)` | `src/lib/partnerAPIs.ts` (`viator` fail-closed stub -> `sandbox`) | Blocked until `DEC-17` approval |
| **Payments (Stripe)** | `NOT CONNECTED - DEC-17` | `PaymentProvider: 'sandbox'` (zero Stripe SDK installed) | Blocked until `DEC-17` approval |

---

## 7. Complete Database, Cloud Sync & Offline Storage Blueprint

### 7.1 Cloud Firestore Architecture (`firebase-blueprint.json` — 27 Collection Paths, 24 Entities)

Deployed in sandbox Firebase project `elite-shield-sk4jk`, Firestore database `ai-studio-77bf9dd5-f642-46b1-ab95-f6d3d9205e0e`, governed by `firestore.rules` (1,595 lines, `eslint firestore.rules` = 0 errors/0 warnings, live-deployed):

**Owner-Private User Subtree (10 Paths — Strictly `isOwner(userId) || isAdmin()`):**
1. `/users/{userId}` — Private PII (`dob`, `email`, `emergencyContacts`, `savedPlaceIds`, unified profile settings)
2. `/users/{userId}/trips/{tripId}` — Personal cross-device trips
3. `/users/{userId}/itineraryItems/{itemId}` — Personal itinerary stops
4. `/users/{userId}/expenses/{expenseId}` — Personal multi-currency trip expenses
5. `/users/{userId}/journalEntries/{entryId}` — Personal timestamped journal entries
6. `/users/{userId}/timeCapsules/{capsuleId}` — **AES-GCM-256 ciphertext only** (zero plaintext) sealed until `unlockDate`
7. `/users/{userId}/preDepartureTasks/{taskId}` — Synced pre-departure checklist tasks
8. `/users/{userId}/currencyAlerts/{alertId}` — Synced FX rate alerts
9. `/users/{userId}/safetyCheckIns/{checkInId}` — Timestamp + destination label only (**strictly zero GPS coordinates**)
10. `/users/{userId}/appointmentRequests/{requestId}` — Owner-private `$0.00` non-EHR healthcare requests (`feeUsd == 0`)

**Shared, Discovery, Governance & DEC-17 Revenue-Protected Collections (17 Paths):**
11. `/publicProfiles/{userId}` — Non-PII public discovery profile (enforces `!data.isMinor || data.isPublic == false`)
12. `/communityPosts/{postId}` — Free traveller community feed (`likes` delta strictly `+/-1`)
13. `/communityPosts/{postId}/comments/{commentId}` — Community post comments
14. `/businessListings/{listingId}` — Provider submissions (create locked to `listingStatus == 'Pending review'` & `infoSource == 'Partner-provided'`; only admin can publish/reject)
15. `/healthcareProviders/{providerId}` — Admin-only write directory; users read `verificationStatus == 'Verified'` only
16. `/moderationAudit/{entryId}` — **Strictly append-only** governance/safety audit log (`allow update, delete: if false;`)
17. `/admins/{adminUid}` — Admin RBAC registry (bootstrapped by verified `tkokula8@gmail.com`)
18. `/messageRooms/{roomId}` — Participant-only rooms enforcing `!(data.containsMinor && data.containsAdult)`
19. `/messageRooms/{roomId}/messages/{messageId}` — AES-GCM-256 encrypted messages (`encrypted == true`)
20. `/sharedTrips/{tripId}` — Collaborative group trips enforcing single-cohort separation (`containsMinor != containsAdult`)
21. `/sharedTrips/{tripId}/itineraryItems/{itemId}` — Co-edited group itinerary stops (parent `memberUids` master gate)
22. `/sharedTrips/{tripId}/expenses/{expenseId}` — Co-edited group multi-currency expenses
23. `/sharedTrips/{tripId}/proposedStops/{stopId}` — Group-proposed itinerary stops with member voting
24. `/tripInvites/{inviteCode}` — Non-listable secret invite code lookups (`allow list: if isBootstrapAdmin();`)
25. `/appointmentRequests/{requestId}` — Top-level owner-private & admin-reviewable `$0.00` healthcare requests (verifies target clinic is `Verified` & `acceptsRequests == true`; locks terminal states)
26. `/bookingRequests/{requestId}` — **Stage 6A DEC-17 Protected:** Owner-private reads (`existing().ownerId == request.auth.uid || isAdmin()`), **strictly admin-only writes** (`isAdmin()`), schema-locked to `commissionPercent == 0`, `chargedUsd == 0`, `isSandboxSimulation == true`, and non-healthcare categories until `DEC-17` approval.
27. `/subscriptions/{subscriptionId}` — **Stage 6A DEC-17 Protected:** Owner-private reads (`existing().ownerId == request.auth.uid || isAdmin()`), **strictly admin-only writes** (`isAdmin()`), schema-locked to `chargedUsd == 0`, `isSandboxSimulation == true`, and `dec17Approved == false` until `DEC-17` approval.

### 7.2 Client-Side Offline Storage & Cryptography

- **IndexedDB (`src/lib/storage.ts`):** Database `voyexa-foundation-db` (v1), object store `state`, primary key `voyexa_app_state_v1` storing full `VoyexaAppState` (38 typed state slices) for 100% offline boot and instant rendering.
- **Scoped `localStorage` Keys (Audited from `/src`):**
  - `voyexa_theme` (Light/Dark theme preference)
  - `voyexa_stealth_mode_v1` (Stealth privacy UI toggle)
  - `voyexa_onboarding_completed_v1` (6-Persona onboarding flag)
  - `voyexa_near_me_alerts_enabled_v1` (Geofence alert opt-in)
  - `voyexa_trip_reminders_enabled_v1` (Trip reminder opt-in; paired with Cache API key `/__voyexa_trip_reminders__.json`)
  - `voyexa_vibe_quiz_answers_v1` (Saved Vibe Quiz preferences)
  - `voyexa_offline_maps_tooltip_dismissed` (Offline Maps onboarding tooltip state)
  - `voyexa_waitlist` (Founding 100 local waitlist entries on `/waitlist`)
- **Client-Side Encryption (`src/lib/crypto.ts`):**
  - **Algorithm:** Web Crypto `AES-GCM` (256-bit key)
  - **Key Derivation:** `PBKDF2` with `SHA-256`, **`150,000` iterations**, fresh random `16-byte` salt, and fresh random `12-byte` IV per encryption call
  - **Minimum Passphrase:** 4 characters (enforced client-side; stronger passphrases recommended in UI)
  - **Portable Backup Format:** `VOYEXA_ENCRYPTED_BACKUP_V1` (`.voyexa.json`)
  - **Protected Surfaces:** Encrypted Document Vault, Travel Legacy Vault, Travel Time Capsules, Encrypted Message Rooms, and Researcher Encrypted Notebook.
- **Media Metadata Privacy (`src/lib/mediaSanitizer.ts`):** Client-side canvas re-encoding strips EXIF GPS coordinates and camera metadata from uploaded photos before storage.

---

## 8. Security, Privacy, Child Protection & Non-EHR Healthcare Controls

### 8.1 Verified Automated Security Defenses (`security_spec.md` — 23 Threat Payloads Covered)

1. **Top-Level Default-Deny Catch-All:** `match /{document=**} { allow read, write: if false; }`.
2. **Verified Email Requirement:** All authenticated Firestore writes require `request.auth.token.email_verified == true`.
3. **Zero `get()` / `exists()` Inside `allow list` Rules:** Verified statically across all collection list rules to prevent O(n) rule-execution failures and billing amplification.
4. **Minor (<18) Hardening:**
   - Locked to `isPublic == false` in `publicProfiles`.
   - Adult ↔ Minor messaging blocked simultaneously in Express (`HTTP 403`) and Firestore rules.
   - Shared Trips enforce single-cohort isolation on both invite-code joins and owner direct-add (`lastAddedMemberUid`).
   - Zero GPS stored in Safety Check-Ins; EXIF stripped from user-uploaded photos.
5. **Anti-Self-Verification & Non-EHR Healthcare Lock:**
   - Businesses cannot self-publish (`listingStatus == 'Pending review'`).
   - Clinics cannot self-list or pay for verification (`healthcareProviders` is admin-only).
   - Appointment requests require a live `Verified` clinic with `acceptsRequests == true`, enforce `feeUsd == 0`, isolate patient contact PII strictly to owner + admin, and prevent patients from self-confirming or reopening terminal requests.
6. **Client Secret Isolation:** Statically verified that neither `GEMINI_API_KEY` nor `firebase-admin` appears anywhere inside `/src`.

### 8.1b Trusted Circle & Simulated Email OTP Age Gate (Sandbox Security Architecture)

To prevent minors from impersonating verified adults or linking directly with other minors—while keeping the VOYEXA sandbox 100% offline-capable—the **Trusted Safety Circle** enforces a strict **Simulated Email OTP Age Gate** across onboarding, UI state, and Firestore Security Rules:

- **Strict Onboarding Role Lock (`src/components/OnboardingModal.tsx`):**
  - **Parent/Guardian** and **Trusted Adult** roles must enter an email address, click **Send Verification Code**, and complete the simulated 6-digit OTP verification flow before `isVerifiedAdult: true` is persisted to the user profile (`SANDBOX SIMULATED OTP` — production launch requires cryptographic server-side transactional email verification and jurisdiction-appropriate age assurance under `DEC-19`).
  - **Minor (<18)** accounts require **no OTP**, but are immediately and strictly locked to `isMinor: true` and `isVerifiedAdult: false` (and `profileVisibility: 'Private'`).
- **Role-Gated Linking Matrix (`src/lib/familyCircle.ts`, `src/components/FamilyCircleCard.tsx`):**
  - Only accounts with `isVerifiedAdult: true` (and `isMinor: false`) can view or invoke **Generate Trusted Link Code** (`TRU-XXXX`).
  - Minors can **only** see the **Enter Trusted Link Code** input to request linking with a Verified Adult.
  - **Allowed:** Verified Adult ↔ Verified Adult (Spouse/Friend/Caregiver) and Verified Adult ↔ Minor (Parent/Child), always requiring explicit mutual consent (**Accept or Decline**).
  - **Blocked:** Minor ↔ Minor linking is strictly rejected client-side and server-side with the notice `"Minors cannot link with other minors."`
- **Fail-Closed Firestore Enforcement (`firestore.rules` & `firebase-blueprint.json`):**
  - `/users/{userId}` schema & update rules permanently lock `isMinor == true` accounts so a minor cannot bypass the UI to flip `isMinor` to `false`, set `isVerifiedAdult: true`, or persist `generatedTrustedLinkCode`.
  - `/trustedLinks/{linkId}` `allow create` strictly enforces `isVerifiedAdultAccount(request.auth.uid)` (`isVerifiedAdult == true && isMinor == false`) plus mutual-consent state transitions (`pending` -> `accepted` / `declined` by `receiverId` only) and schema-level minor-to-minor blocking.
  - `/safeCheckIns/{checkInId}` strictly preserves **ZERO continuous GPS tracking** (timestamp + destination label only).

### 8.2 Explicit Security & Legal Gaps Remaining Before Production (`DEC-19`)

- **No Independent Penetration Test Yet (`NOT RUN`).**
- **No Local Java Firebase Emulator Cross-User Runtime Suite Yet (`NOT RUN`).**
- **No Production Rate-Limiting Store (e.g., Redis/Cloud Armor):** Prototype Express server does not yet run distributed rate limiting across horizontally scaled instances.
- **No Jurisdiction-Specific Legal Review (`NOT RUN`):** Data retention windows, child-protection reporting obligations, GDPR/CCPA deletion verification (including cryptographic key erasure across backups), and healthcare non-EHR regulatory boundaries require formal legal sign-off before public launch.
- **PostgreSQL + PostGIS + Threat-Modeled RLS (`DEC-11`) Not Implemented:** If the Owner selects PostgreSQL for production, full `USING` / `WITH CHECK` policies, `FORCE ROW LEVEL SECURITY`, trusted server-side tenant binding, and negative cross-tenant tests must be built and independently verified.

---

## 9. Maps, Localization & PWA Offline Transparency

| Capability | Exact Implementation | Known Limitations / Commercial Notes |
|---|---|---|
| **Basemap Tiles** | CARTO Voyager (`https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?lang={lang}`) for Light Mode; CARTO Dark Matter (`https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?lang={lang}`) for Dark Mode. | Free for light/non-commercial prototyping. **Production scale requires reviewing CARTO commercial licensing or self-hosted vector tiles (e.g., MapLibre + Protomaps/OpenMapTiles).** |
| **Dynamic District Labels** | Curated neighborhood labels rendered dynamically at zoom `>= 14` via `mapLocalization.ts` & `GlobalMapView.tsx`. | Currently covers curated prototype destinations, not every city worldwide. |
| **Workbox Service Worker** | `vite-plugin-pwa` builds production SW with `CacheFirst` for CARTO & OSM tiles (`voyexa-osm-tiles`, max 2,000 entries, 30 days, `ignoreSearch: false`), `CacheFirst` for Google Fonts, and `navigateFallbackDenylist: [/^\/api\//]`. Dev-mode SW intentionally disabled to avoid proxy HMR issues. | Offline tile availability depends on sectors visited or explicitly pre-warmed by the user while online. |
| **Geocoding & Routing** | Free Nominatim & OSRM public servers via Express proxy, with automatic Haversine straight-line fallback. | Public Nominatim/OSRM have strict fair-use rate limits; production requires dedicated routing/geocoding capacity. |

---

## 10. Complete Repository File Inventory (Verified on Disk)

| Directory / File | Count / Size | Role |
|---|---|---|
| `/server.ts` | 2,415 lines | Express backend, 22 `/api/*` routes, child-safety middleware, Gemini AI server integration, free public proxies, blueprint download endpoint. |
| `/firestore.rules` | 1,595 lines | Fail-closed RBAC, schema validation, child-safety, `$0.00` healthcare, DEC-17 commercial locks, and audit-log rules across 27 paths. |
| `/firebase-blueprint.json` | 1,033 lines | Formal JSON Schema definitions for 24 entities & 27 Firestore collection paths. |
| `/src/App.tsx` | 3,941 lines | Main application shell, routing (including `/waitlist`), auth/sync lifecycle, Partner Booking orchestration, and module routing. |
| `/src/components/` | **74 files** | All views (`HomeView`, `ExploreView`, `GlobalMapView`, `TripsView`, `CommunityView`, `HealthSafetyView`, `ProfileBusinessView`, `WaitlistLandingPage`), Stage 6A–6B commercial simulation & governance components (`PartnerBookingModal`, `VoyexaProCard`, `PartnerMonetizationPanel`, `ConnectedServicesDashboard`), drawers, editorial cards, vault/safety widgets, and navigation. |
| `/src/lib/` | **71 files** | Crypto, IndexedDB storage, Firestore sync, i18n (6 languages), map localization, AI parsers, voice/audio/calendar/QR utilities, personas, commercial simulation engine (`commercialHub.ts`), plug-and-play PartnerAPI adapter layer (`partnerAPIs.ts`), blueprint download (`blueprintDownload.ts`), editorial/gamification engines, and waitlist storage. |
| `/src/data/` | **4 files** | `catalog.ts` (including Flight & Theatre verticals), `bespokeDossiers.ts`, `editorialCollections.ts`, `nomadSpots.ts`. |
| `/src/hooks/` | **5 files** | `useNearMeAlerts.ts`, `useOnlineStatus.ts`, `usePWAInstall.ts`, `useVoiceJournal.ts`, `useVoiceSearch.ts`. |
| `/src/types/` | **1 file** | `voyexa.ts` (strict TypeScript domain interfaces). |
| `/tests/` | **46 files** | Node.js built-in `node:test` suites covering Core Units, Security Rules (27 paths), Live API Integration, PWA/Mobile, and Stages `3E`–`6B`. |
| `/public/` | **7 files** + `assets/` | PWA icons (`192`, `512`, `maskable`, `apple-touch-icon`, `icon.svg`), `sw-notifications.js`, and offline mirror `VOYEXA_FULL_TRANSPARENCY_BLUEPRINT.md`. |
| `/docs/` | **2 files** | Preserved `voyexa-blueprint-v2.6.7.md` and `QA_VERIFICATION_REPORT.md`. |
| Root Documentation | **3 files** | Preserved `security_spec.md`, `VOYEXA_Pitch_Deck.md`, `README.md` + this `VOYEXA_FULL_TRANSPARENCY_BLUEPRINT.md`. |

---

## 11. Evidence-Based QA & Verification Ledger

All automated checks below were **freshly executed** against the live workspace on `2026-12-08`:

| Verification Check | Command Executed | Planned | Executed | Passed | Failed | Status |
|---|---|---:|---:|---:|---:|---|
| **Full Automated Test Suite** (46 test files / 23 suites: Unit, Crypto, i18n, Static Security Rules across 27 paths, Live Express API & Child-Safety HTTP 403, Mobile PWA, Stages `3E`–`6B`) | `npm run test:all` (`tsx --test tests/*.test.ts`) | 218 | 218 | 218 | 0 | **VERIFIED** |
| **TypeScript Static Type Check** | `npm run lint` (`tsc --noEmit`) | 1 | 1 | 1 | 0 | **VERIFIED** |
| **Official Firebase Security Rules Linter & Deploy** | `npm run lint:rules` (`eslint firestore.rules`) + `DeployRules` | 1 | 1 | 1 | 0 | **VERIFIED** |
| **Production Bundle & Workbox PWA Build** | `npm run build` (`vite build`) | 1 | 1 | 1 | 0 | **VERIFIED** |
| **Firebase Local Emulator Cross-Tenant Runtime Suite** | *(Not configured in sandbox)* | 1 | 0 | 0 | 0 | **NOT RUN** |
| **Cross-Browser Headless E2E & Real Mobile Device Matrix (iOS Safari / Android Chrome / Firefox)** | *(Requires external device lab / Playwright)* | 1 | 0 | 0 | 0 | **NOT RUN** |
| **Backup Restoration & High-Concurrency Load Stress Testing** | *(Pre-production gate)* | 1 | 0 | 0 | 0 | **NOT RUN** |
| **Independent Third-Party Security, Privacy, Legal & Child-Safety Audits (`DEC-19`)** | *(Requires external auditors)* | 1 | 0 | 0 | 0 | **NOT RUN** |
| **Authoritative Jurisdiction Emergency Number Verification (`DEC-18`)** | *(Requires authoritative legal/gov sourcing)* | 1 | 0 | 0 | 0 | **NOT VERIFIED** |

---

## 12. Owner Decision Register & Production Readiness Roadmap

No item marked `PROPOSED` or `NOT AUTHORIZED` below may be activated, provisioned, or monetized without explicit Project Owner approval:

| Decision ID | Decision Topic | Current Prototype State | Owner Action Required Before Production | Status |
|---|---|---|---|---|
| **DEC-11** | **Production Database Architecture** | Cloud Firestore (27 paths) + IndexedDB offline store. | Evaluate & approve whether to scale on Firestore or migrate to **PostgreSQL + PostGIS + Threat-Modeled RLS** (with cost, latency, and backup restoration modeling). | `PROPOSED / NOT AUTHORIZED` |
| **DEC-17** | **Commercial Bookings, Payments & Commission Model** | Stages 6A–6B UI-ready Commercial Hub & plug-and-play `PartnerAPI` adapter layer (`ACTIVE_BOOKING_PROVIDER = 'sandbox'`, `0%` commission, `$0.00` charged, Placeholder Stripe Checkout, Firestore `bookingRequests` & `subscriptions` write-locked to admin-only). Zero real payment or booking APIs connected. | Explicitly approve commission schedule (any 10–15% figure remains illustrative only), transparent fee disclosures, Pro/SaaS pricing, and commercial API/payment credentials while keeping Social, Healthcare, and Emergency permanently `$0.00`. | `PROPOSED / NOT AUTHORIZED` |
| **DEC-18** | **Authoritative Emergency & Geographic Data Licensing** | Section 12.2 numbers honestly labeled `NOT VERIFIED`; free CARTO/Nominatim/OSRM tiers active. | Approve authoritative government emergency data sourcing pipeline and commercial map tile/geocoding/routing SLAs. | `NOT VERIFIED / NOT AUTHORIZED` |
| **DEC-19** | **Independent Security, Privacy, Healthcare & Child-Safety Audits** | 218/218 automated internal tests passing; zero external audits run. | Commission independent penetration testing, GDPR/regional privacy & retention review, non-EHR regulatory confirmation, and jurisdiction-specific child-safety legal sign-off. | `NOT RUN / REQUIRED` |
| **DEC-20** *(Proposed)* | **Founding 100 Waitlist Backend Capture** | `/waitlist` stores signups locally in browser `localStorage` (`voyexa_waitlist`). | Approve connecting `/waitlist` to a real privacy-compliant Firestore/backend collection or transactional email provider before external marketing traffic is driven to `/waitlist`. | `PROPOSED / NOT AUTHORIZED` |

---

*End of VOYEXA Full Transparency Architecture & Implementation Blueprint. All facts, counts, endpoints, collection paths, cryptographic parameters, and test totals in this document were directly verified from disk and live command execution on 2026-12-08.*
