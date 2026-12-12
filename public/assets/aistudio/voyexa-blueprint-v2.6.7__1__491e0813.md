# VOYEXA — Master Technical Foundation, Security & Governance Blueprint (Version 2.6.7)

> **TAGLINE:** One World. One Platform. Endless Possibilities.  
> **DOCUMENT STATUS:** `PROPOSED FOR OWNER REVIEW` *(Independent Security Remediation & Architecture Integrity Specification)*  
> **IMPLEMENTATION STATUS:** `NOT IMPLEMENTED`  
> **DEVELOPMENT AUTHORIZATION:** `NOT GRANTED` — **GATE 5 — BLOCKED**  
> **CURRENT GOVERNING DRAFT:** Version 2.6.7 *(Supersedes Version 2.6.6 Baseline)*  
> **AUTHORITATIVE SOURCE BASELINE:** `public/voyexa-blueprint-v2.6.6.html` (`430,376 bytes`) & `public/voyexa-blueprint-v2.6.6.md` (`329,273 bytes`)  
> **ENVIRONMENT BOUNDARY:** Google AI Studio *(Completely separate from Replit — zero shared files, secrets, DBs, or state)*  
> **IMPLEMENTATION STATE:** Zero application code written, zero PostgreSQL databases created, zero cloud infrastructure provisioned.

---

## 1. Cover, Version History & Source Limitations

* **Standalone HTML Specification:** `public/voyexa-blueprint-v2.6.7.html` (`/voyexa-blueprint-v2.6.7.html`)
* **Standalone Markdown Specification:** `public/voyexa-blueprint-v2.6.7.md` (`/voyexa-blueprint-v2.6.7.md`)
* **Authoritative Version 2.6.6 Source Baseline (Verified on Workspace Disk):**
  * `public/voyexa-blueprint-v2.6.6.html` — `430,376 bytes` | SHA-256: `ba7452cf1c12365ff04684879ac8ac20c346c7934b1028a85c66e1d2ac222061` *(Preserved untouched)*
  * `public/voyexa-blueprint-v2.6.6.md` — `329,273 bytes` | SHA-256: `4ce5fb4cd658983a6b2e3594090368c2fd7ffc33bdc26ae833182c5cb0cbefba` *(Preserved untouched)*

### 1.1 Document Version History & Workspace Preservation

| Document Version | Workspace File(s) | Physical State | Governance Significance |
| :--- | :--- | :--- | :--- |
| **Version 1.3 (Original)** | *Not present in workspace* | `NOT SUPPLIED` | Referenced in historical context; never supplied for direct inspection. **Not audited or verified.** |
| **Version 2.0 (Assessment)** | *Session historical baseline* | `PRESERVED` | Initial fresh-start technical foundation and 7-point correction framework. |
| **Version 2.1 (Blueprint)** | `public/voyexa-blueprint-v2.1.html` (`54,424 bytes`) | `PRESERVED INTACT` | Initial standalone architecture blueprint with map layer separation and infrastructure review. |
| **Version 2.2 (Refinement)** | `public/voyexa-blueprint-v2.2.html` (`80,463 bytes`) | `PRESERVED INTACT` | Architecture refinement adding initial healthcare workflow and audit requirements. |
| **Version 2.3 (Master)** | `public/voyexa-blueprint-v2.3.html` (`85,155 bytes`) | `PRESERVED INTACT` | Master baseline introducing federated child safety and RLS concepts. |
| **Version 2.4 (Specification)** | `public/voyexa-blueprint-v2.4.html` (`86,348 bytes`)<br>`public/voyexa-blueprint-v2.4.md` (`44,319 bytes`) | `PRESERVED INTACT` | Expanded 16-state healthcare lifecycle, 14-stage DEK/KEK envelope encryption, and 20 QA categories. |
| **Version 2.5 (Consistency)** | `public/voyexa-blueprint-v2.5.html` (`85,764 bytes`)<br>`public/voyexa-blueprint-v2.5.md` (`44,868 bytes`) | `PRESERVED INTACT` | Added dispute workflows, RLS trust boundary analysis, 7-way telemetry separation, and Gate 1 fix. |
| **Version 2.6 (Audit Baseline)** | `public/voyexa-blueprint-v2.6.html` (`110,017 bytes`)<br>`public/voyexa-blueprint-v2.6.md` (`83,268 bytes`) | `PRESERVED INTACT` | Aligned healthcare completion to 18 states, non-EHR lock, RLS threat model, child safety, verification, commissions, costs & gates. |
| **Version 2.6.1 (Remediation)** | `public/voyexa-blueprint-v2.6.1.html` (`153,838 bytes`)<br>`public/voyexa-blueprint-v2.6.1.md` (`96,401 bytes`) | `PRESERVED INTACT` | Remediated V2.6 findings `AUD-01`–`AUD-06`; re-audit identified `REAUD-01` through `REAUD-09`. |
| **Version 2.6.2 (Historical)** | `public/voyexa-blueprint-v2.6.2.html` (`196,217 bytes`)<br>`public/voyexa-blueprint-v2.6.2.md` (`127,033 bytes`) | `PRESERVED INTACT` | Targeted remediation of `REAUD-01`–`REAUD-09`. |
| **Version 2.6.3 (Historical)** | `public/voyexa-blueprint-v2.6.3.html` (`236,571 bytes`)*<br>`public/voyexa-blueprint-v2.6.3.md` (`159,691 bytes`) | `PRESERVED INTACT` | Corrected SQL/replay/pathway broker design, separated `[18]`/`[19]`, reconciled DEK/snapshots, prohibited video stream-copy, and normalized costs. *(*External upload differed by +55 bytes, SHA-256 `bb0c1062...`, cause unresolved.)* |
| **Version 2.6.4 (Historical)** | `public/voyexa-blueprint-v2.6.4.html` (`280,029 bytes`)<br>`public/voyexa-blueprint-v2.6.4.md` (`195,999 bytes`) | `PRESERVED INTACT` | Targeted 7-point correction release. Independent audit identified 3 HIGH-severity findings remediated structurally in V2.6.5. |
| **Version 2.6.5 (Historical)** | `public/voyexa-blueprint-v2.6.5.html` (`307,732 bytes`)<br>`public/voyexa-blueprint-v2.6.5.md` (`225,244 bytes`) | `PRESERVED INTACT` | Eliminated DB HMAC secrets, added two-step hold release & 19-state FSM table/trigger; independent V2.6.5 audit identified 3 CRITICAL findings remediated in V2.6.6. |
| **Version 2.6.6 (Prior Baseline)** | `public/voyexa-blueprint-v2.6.6.html` (`430,376 bytes`)<br>`public/voyexa-blueprint-v2.6.6.md` (`329,273 bytes`) | `PRESERVED INTACT` | Gateway-only broker `EXECUTE`, `compliance_mfa_assertions`, governed `statutory_retentions` & 13-field audit; independent V2.6.6 review identified 7 architectural/integrity defects remediated in V2.6.7. |
| **Version 2.6.7 (Active Release)** | `public/voyexa-blueprint-v2.6.7.html` (New)<br>`public/voyexa-blueprint-v2.6.7.md` (New) | `PROPOSED FOR OWNER REVIEW` | Targeted 7-finding security remediation & architecture integrity specification: (1) `gateway_register_capability()` & zero direct gateway table grants (`CAP-REG-01..10`); (2) `gateway_register_mfa_assertion()` & 7-dim Officer separation (`MFA-REG-01..12`, harmonized `verified_gateway_id`); (3) `VOYEXA-CAP-V2` RFC 8949 deterministic CBOR (`TV-01`–`TV-03`, `CANON-01..10`); (4) `ED25519` PureEdDSA RFC 8410 SPKI standardization & `ECDSA_P256_SHA256` disabled (`DEC-27`); (5) 18-table, 9-role Permission/RLS + 11-row Function matrices (`RLS-13..20`); (6) Unified Global Lock Order `Levels 1–6` with `compliance_officers ORDER BY officer_id ASC FOR KEY SHARE`; (7) Unified 116-test 11-column Evidence Register (`NOT RUN`). *(Post-write byte sizes & complete SHA-256 digests recorded in the external V2.6.7 Final Delivery Report.)* |

> **Source Limitation & Environment Isolation Disclosure:**
> 1. **Version 1.3 HTML Unavailability:** The original Version 1.3 HTML document was **not supplied** in this workspace for direct inspection. VOYEXA governance strictly prohibits claiming to have audited, verified, or inspected any artifact not directly present in the workspace.
> 2. **Environment Isolation:** **Google AI Studio** and **Replit** are completely separate working environments. No shared files, credentials, databases, source code repositories, hosting accounts, or deployment state exist between them.

---

## 2. Executive Summary

VOYEXA (*"One World. One Platform. Endless Possibilities."*) is a global travel and lifestyle super-app designed around one unified account supporting multiple profile and service experiences, a dedicated top-level Global Interactive Map, multi-modal intelligent search, ethical non-EHR healthcare discovery, and free traveller social networking.

Version 2.6.7 is a **documentation-only targeted security remediation and architecture integrity release** built directly from Version 2.6.6 (`430,376 bytes` HTML / `329,273 bytes` MD). It preserves all 15 non-negotiable VOYEXA business and child-safety rules, Modules A–H, five-release roadmap, 19-state healthcare FSM (`Sec 7`), verification independence (`Sec 8`), unquoted cost assumptions (`Sec 14`), `DEC-01` through `DEC-26` (adding `DEC-27`), and all historical blueprint versions (`V2.1`–`V2.6.6`) untouched while resolving **seven targeted technical defects**:

1. **`FINDING 01` — Capability Registration & Gateway Isolation (`Sec 6`, `Sec 9`):** Revokes **all** direct table grants on `voyexa_cap_verifier_gateway`, routes registration strictly through `SECURITY DEFINER` `gateway_register_capability()` (owned by `voyexa_cap_registry_exec`), enforces `trg_protect_registered_capabilities`, returns non-sensitive `(registered_jti, registered_at)`, and defines `CAP-REG-01..10` (`NOT RUN`).
2. **`FINDING 02` — MFA Assertion Registration & 7-Dimension Officer Separation (`Sec 6`, `Sec 9`):** Introduces `SECURITY DEFINER` `gateway_register_mfa_assertion()` (`voyexa_mfa_registry_exec`), harmonizes 21-column `compliance_mfa_assertions` on `verified_gateway_id` (eliminating `verified_by_gateway_id`), rejects raw JWT/SAML/Bearer/PEM secrets, adds `trg_protect_registered_mfa_assertions`, enforces **7 distinct Officer A vs B dimensions** (adding `auth_event_id`), and specifies `MFA-REG-01..12` (`NOT RUN`).
3. **`FINDING 03` — Canonical `VOYEXA-CAP-V2` Deterministic CBOR (`Sec 9`):** Eliminates pipe-delimited string payloads in favor of RFC 8949 Core Deterministic CBOR (16-entry map `0xb0`, keys `0..15`, `0xf6` nulls) generated by shared pure-SQL `encode_cbor_uint()`, `encode_cbor_tstr_or_null()`, and `build_canonical_cap_v2()`, verified with offline digests `TV-01`–`TV-03` and `CANON-01..10` (`NOT RUN`).
4. **`FINDING 04` — `ED25519` PureEdDSA Standardization & `DEC-27` (`Sec 9`, `Sec 15`):** Restricts active key/capability `CHECK` constraints to `ED25519` PureEdDSA + 44-byte RFC 8410 SPKI header (`\x302a300506032b6570032100`), marking `ECDSA_P256_SHA256` explicitly **`DISABLED / FUTURE-ONLY`** (`DEC-27`).
5. **`FINDING 05` — Complete 18-Table, 9-Role RLS Matrix & 11-Row Function Matrix (`Sec 9.2.1`):** Documents every one of all **18 tables** in `voyexa_health` across all **9 secretless roles** (including technical rationales for non-RLS tables), the 11-row procedure/helper matrix, and `RLS-13..20` (`NOT RUN`).
6. **`FINDING 06` — Atomicity & Unified Global Lock Order (`Levels 1–6`) (`Sec 9.2.5`, `Sec 9.5`):** Unifies compliance, legal-hold, and statutory-retention concurrency under **Global Lock Order `Levels 1–6`**, adding **Level 2 (`compliance_officers ORDER BY officer_id ASC FOR KEY SHARE`)** against concurrent SCIM officer suspension/revocation.
7. **`FINDING 07` — Unified 116-Test 11-Column Evidence Register (`Sec 9.4`, `Sec 14`, `Sec 16`):** Consolidates `40` new V2.6.7 tests + `76` preserved V2.6.6 tests = **`116` total tests** in an 11-column Evidence Register, all strictly **`NOT RUN`**.

---

## 3. Product Vision & Business Model

### 3.1 Non-Negotiable Product Vision

* **Brand & Tagline:** VOYEXA — *One World. One Platform. Endless Possibilities.*
* **Core Concept:** A global travel and lifestyle super-app connecting travellers with discovery, services, experiences, useful information, and other travellers.
* **Unified Identity:** One account supporting multiple profile and service experiences (e.g., Traveller personal profile, Healthcare administrative requester, Verified Business/Provider portal context) under strict role-based isolation.
* **Global Interactive Map:** A dedicated top-level navigation entry integrating places, routes, emergency hubs, and saved itineraries.
* **Long-Term Multi-Modal Search:** Staged evolution from typo-tolerant text search to multilingual, voice, image, and AI-assisted discovery.
* **Staged Rollout:** Phased regional implementation and transparent data freshness tagging rather than claiming verified global coverage on day one.

### 3.2 Ten Mandatory Business Rules

| Rule # | Non-Negotiable VOYEXA Business Rule | Enforcement Boundary |
| :--- | :--- | :--- |
| **1** | **Traveller social networking is free for users.** | Zero paywalls or subscription gates on basic community participation (Release 3+). |
| **2** | **Hospital and healthcare provider discovery is free.** | Public healthcare directory access is unmonetized for patients. |
| **3** | **Administrative appointment requests are free to submit through VOYEXA.** | Zero submission charges (`$0.00`) on patient appointment request workflows. |
| **4** | **VOYEXA must not charge patients platform, booking, convenience, or referral fees.** | Database schemas, checkout logic, and patient UI enforce `$0.00` patient healthcare fees. |
| **5** | **Healthcare provider-paid business partnerships may be considered only when transparent and independent of clinical rankings and decisions.** | Partnerships must be clearly disclosed and algorithmically decoupled from organic clinical search results and provider choice. |
| **6** | **Healthcare verification must never be purchasable.** | Identity, license, and facility verification workflows accept zero payment. |
| **7** | **Commercial booking categories may generate revenue through transparent provider commissions, affiliate arrangements, or disclosed service fees.** | Applies strictly to commercial non-healthcare categories (e.g., hotels, flights, taxis, restaurants, food delivery, shopping, movies, shows, clubs, tours, activities) in Release 4+. |
| **8** | **No commission percentage is approved unless the owner explicitly approves it.** | Any prior mention of `10–15%` is strictly an *illustrative proposal only — pending owner approval and commercial validation* (`DEC-17`). |
| **9** | **Public emergency information must not be paywalled.** | Verified emergency telephone numbers and public emergency hospital directories remain free and accessible. |
| **10** | **Never invent provider availability, prices, verification, emergency capacity, or completed bookings.** | Both UI and AI assistant outputs are barred from fabricating live slots, prices, hospital beds, or verification status. |

---

## 4. Platform Modules (A–H)

| Module | Functional Scope | Target Release | Architectural & Policy Isolation Boundaries |
| :--- | :--- | :--- | :--- |
| **A. Travel & Discovery** | Destinations, attractions, accommodations, flights, ground transit/taxis, tours & activities, day-by-day itinerary builder, saved places boards. | MVP (Discovery) / Release 4 (Commercial Bookings) | Public discovery catalog; read-heavy edge caching; PostGIS spatial bounding-box queries; zero fabricated pricing or live availability in MVP. |
| **B. Food & Dining** | Restaurant discovery, dietary preference filtering, menus, table reservations, food delivery partner integrations. | Release 4 | Partner booking adapters; localized menu caches; disclosed commercial fees/commissions (owner-approved per category under `DEC-17`). |
| **C. Shopping & Entertainment** | Retail directories, cinema/movie ticketing, shows, clubs, cultural events, nightlife discovery. | Release 4 | Third-party ticketing APIs; transparent affiliate/booking disclosures; zero hidden markups. |
| **D. Healthcare & Assistance** | Hospital/clinic discovery, doctor specialty profiles, non-EHR encrypted administrative appointment requests ($0.00 patient fee), consular directory, verified emergency hotlines. | Release 2 (Verified Emergency Info) / Release 5 (Full Intake) | **STRICT NON-EHR FIREWALL:** Public directory is open; appointment requests are strictly administrative, encrypted at rest, isolated via gateway-enforced PostgreSQL RLS/FSM, and free for patients. |
| **E. Traveller Social Network** | Traveller profiles, posts, travel journals, photo/media sharing, likes, comments, following, community guides. | Release 3 | Free for travellers; server-enforced child safety (adult-to-minor DM block with zero ordinary bypass); minor location obfuscation; server-side EXIF/IPTC/XMP media metadata stripping; moderation queues. |
| **F. Global Interactive Map** | Dedicated top-level navigation entry linking destinations, curated places, transit corridors, emergency hubs, and saved itinerary stops. | MVP Foundation | Five-layer spatial separation (Client renderer, Vector tiles, Geocoding, Routing, Curated POI/Attribution); MapLibre GL JS client rendering. |
| **G. Unified Intelligent Search** | Single search interface progressing from typo-tolerant text search to natural-language, voice, image, and multilingual querying. | MVP (Text) / Release 2 (AI & Multi-Modal) | PostgreSQL trigram/`tsvector` foundation in MVP; server-side AI query parsing in R2; organic healthcare rankings strictly isolated from commercial partnerships. |
| **H. VOYEXA AI Assistant** | Contextual travel concierge, itinerary synthesis, and multilingual local knowledge helper. | Release 2 | Server-side AI proxy only; strict prompt/guardrail bans against fabricating prices, availability, bookings, or dispensing medical diagnoses. |

---

## 5. Five-Release Development Roadmap

All features remain anchored to their approved release sequence. No capabilities are silently shifted between releases.

| Release Milestone | Included Core Capabilities | Explicit Exclusions & Prerequisites |
| :--- | :--- | :--- |
| **MVP / Release 1**<br>*(Discovery Foundation)* | &bull; User registration & session security (`HttpOnly` JWT cookies)<br>&bull; Basic traveller profiles & preferences<br>&bull; Curated destination & place directory with data freshness badges<br>&bull; Typo-tolerant text search foundation<br>&bull; Dedicated top-level **Global Interactive Map** navigation entry<br>&bull; Saved places boards & day-by-day trip itinerary builder<br>&bull; Responsive VOYEXA design system (`#0B1F3B`, `#00D4FF`, `#F5F7FA`) | &bull; NO live booking engines or payment gateways<br>&bull; NO social feed, posts, DMs, or public comments<br>&bull; NO healthcare appointment request workflows<br>&bull; NO AI assistant chat interfaces<br>&bull; NO false claims of global coverage |
| **Release 2**<br>*(Travel Intelligence & Emergency)* | &bull; AI-assisted search & conversational itinerary planner (server-side proxy)<br>&bull; Multilingual translation & voice/image search foundation<br>&bull; Verified national emergency telephone numbers (Sec 12.2 per-country/member-state matrix)<br>&bull; Public emergency hospital contacts with source attribution | &bull; NO claims of live hospital bed availability or ER wait times<br>&bull; NO live clinical emergency triage<br>&bull; Emergency data must be jurisdiction-verified (`NOT VERIFIED` fallback if unconfirmed) and unpaywalled |
| **Release 3**<br>*(Traveller Community)* | &bull; Free traveller social profiles, posts, media sharing, likes, comments, following<br>&bull; Community travel guides & follower feeds<br>&bull; Server-enforced child safety rules, dynamic age gates, reporting, blocking & moderation escalation<br>&bull; **Mandatory server-side uploaded media metadata stripping** (full re-encode / validated sanitization removing EXIF, IPTC, XMP, GPS, device tags, embedded thumbnails & video container atoms — Sec 10.3) | &bull; Adult-to-minor direct messaging strictly blocked server-side (`HTTP 403`, no ordinary opt-in)<br>&bull; Precise real-time location & embedded media GPS disabled for minors<br>&bull; Fail-closed upload pipeline if metadata stripping verification fails<br>&bull; Prerequisite: Child-safety audit & jurisdiction matrix (`DEC-20`) |
| **Release 4**<br>*(Commercial Services)* | &bull; Hotel, flight, taxi, and ground transport booking adapters<br>&bull; Restaurant table reservations & food delivery integrations<br>&bull; Shopping, cinema/movies, shows, clubs, tours & event ticketing<br>&bull; Transparent, owner-approved per-category commercial fees/commissions | &bull; NO unapproved commission rates hardcoded (`DEC-17` mandatory prior to R4)<br>&bull; NO hidden fees or unverified charges<br>&bull; Prerequisite: Payment provider selection (`DEC-12`), tax/legal review, AppSec audit (`DEC-20`) |
| **Release 5**<br>*(Healthcare & Assistance)* | &bull; Accredited healthcare provider directory & doctor specialty search<br>&bull; Non-EHR encrypted administrative appointment requests ($0.00 patient fee)<br>&bull; 19-state attendance, no-show, stale-slot, dispute, legal-hold, governed statutory-retention & terminal-erasure workflow<br>&bull; International traveller consular directory (non-dispatch) | &bull; NO patient platform, booking, or convenience fees<br>&bull; NO EHR, medical diagnoses, prescriptions, or clinical records<br>&bull; Prerequisite: Healthcare legal & statutory-retention counsel (`DEC-18`, `DEC-19`, `DEC-26`), RLS/Gateway/KMS/IdP independent security audit (`DEC-20`, `DEC-23`, `DEC-25`), DPIA |

---


## 6. Proposed Technical Architecture & Alternatives

```text
+---------------------------------------------------------------------------------------------------+
|                                CLIENT RUNTIMES (Web & Future Mobile)                              |
|  - Web Client: React 19 + TypeScript + Vite + Tailwind CSS v4 + TanStack Query + MapLibre GL JS   |
|  - Future Mobile: Expo / React Native (Deferred pending DEC-05 timing decision)                   |
+--------------------------------------------------+------------------------------------------------+
                                                   | HTTPS / TLS 1.3 (HttpOnly SameSite Cookies)
                                                   v
+--------------------------------------------------+------------------------------------------------+
|                             EDGE / REVERSE PROXY & WAF (Cloudflare / CDN)                         |
|  - Rate Limiting, DDoS Mitigation, Security Headers (CSP, HSTS), Sanitized Media CDN              |
+--------------------------------------------------+------------------------------------------------+
                                                   |
                                                   v
+--------------------------------------------------+------------------------------------------------+
|                        VOYEXA CORE BACKEND API (Node.js + Express / Fastify)                      |
|  [Auth & RBAC Middleware] -> Server-side JWT checks, age checks, DM safety guards                 |
|  [Media Pipeline (R3)]    -> Re-encode & strip EXIF/IPTC/XMP/GPS before object-storage CDN publish|
|  [Module Controllers]     -> Discovery, Map, Itinerary, Healthcare Intake (R5), Social (R3)       |
|  * voyexa_web_role / voyexa_compliance_review have ZERO direct table or broker/registry EXECUTE * |
+--------------------------------------------------+------------------------------------------------+
                                                   | Internal mTLS / IAM Authenticated Call
                                                   v
+--------------------------------------------------+------------------------------------------------+
|         ISOLATED TRUSTED CAPABILITY VERIFIER GATEWAY & IDP ASSERTION VALIDATOR (Off-DB)           |
|  - Verifies PureEdDSA (ED25519 ONLY, RFC 8410 SPKI) over VOYEXA-CAP-V2 Deterministic CBOR bytes   |
|  - Validates Enterprise IdP + FIDO2/WebAuthn MFA (AAL3) & calls gateway_register_mfa_assertion()  |
|  - Calls gateway_register_capability() + broker_* ONLY (0 direct table SELECT/INSERT/UPDATE/DEL)  |
+--------------------------------------------------+------------------------------------------------+
                                                   |
                         +-------------------------+-------------------------+
                         v                                                   v
+------------------------+-----------------------+   +-----------------------+------------------------+
|  PRIMARY DATABASE (PostgreSQL 16+ / PostGIS)   |   |          ISOLATED EXTERNAL SERVICES            |
|  - 9 Secretless Roles; 18 Tables; 4 FORCE RLS  |   |  - KMS/HSM: Private ED25519 Signer (Off-DB)    |
|  - build_canonical_cap_v2() CBOR + ED25519-only|   |  - Enterprise IdP: WebAuthn AAL3 MFA (DEC-23)  |
|  - Unified Lock Order Levels 1–6 + Level 2     |   |  - Map Tiles: PMTiles CDN / SaaS (DEC-07)      |
|  - Retention/Hold Dual Control + 19-State FSM  |   |  - Geocoding/Routing: Open/Commercial (DEC-07) |
|  - Encryption: DEK/KEK Strategy (DEC-25 TBD)   |   |  - AI Model: Server-Side Proxy (R2, DEC-06)     |
+------------------------------------------------+   +------------------------------------------------+
```

| Layer | Proposed Technology | Alternatives Considered | Key Trade-offs & Current Governance State |
| :--- | :--- | :--- | :--- |
| **Web Frontend** | React 19 + TypeScript + Vite + Tailwind CSS | Next.js (App Router), Vue 3 | Fast SPA developer velocity and zero vendor lock-in; requires SSR/prerendering strategy if public SEO pages are needed later. *(Not Approved)* |
| **Backend API** | Node.js + TypeScript (Express / Fastify) | Go (Gin), Python (FastAPI) | Shared Zod validation schemas between frontend and backend; strong async ecosystem; holds **zero** healthcare broker/registry `EXECUTE`. *(Not Approved)* |
| **Trusted Verifier Gateway** | Isolated Node.js / Rust / Go Verifier Service (Off-DB mTLS + KMS `ED25519` Public SPKI Keys + IdP WebAuthn Verifier) | Audited PostgreSQL `pgsodium` in-DB verification (`Option B`) | Holds `voyexa_cap_verifier_gateway` with **0 direct table privileges**; registers capabilities & MFA assertions strictly via `SECURITY DEFINER` `gateway_register_capability()` (`voyexa_cap_registry_exec`) & `gateway_register_mfa_assertion()` (`voyexa_mfa_registry_exec`), using `VOYEXA-CAP-V2` CBOR & `ED25519`-only (`DEC-27`). *(Not Approved)* |
| **Primary Database** | PostgreSQL 16+ with PostGIS (`9` Secretless Roles, `18` Hardened Tables) | MySQL 8, MongoDB | Best-in-class spatial indexing (GIST) and native Row-Level Security (`FORCE RLS`); Unified Lock Order `Levels 1–6` across compliance/hold/statutory release. Cloud managed DBs run 24/7. *(Not Approved)* |
| **Map Rendering** | MapLibre GL JS (Open Source WebGL) | Google Maps SDK, Leaflet | Zero per-load client rendering license fee; requires separate vector tile hosting, geocoding, and routing providers. *(Not Approved)* |
| **Mobile App** | Expo (React Native) | Flutter, Native Swift/Kotlin | Enables TypeScript code sharing with web; mobile timing undecided (`DEC-05`). *(Future Proposal — Not Approved)* |
| **AI Gateway** | Server-side API proxy (Gemini / Vertex AI / Alt) | OpenAI, Anthropic | Strict server-side key isolation and retention controls; provider selection pending (`DEC-06`). *(Proposed R2 — Not Approved)* |

---

## 7. Healthcare Lifecycle, Non-EHR Scope, KMS & Statutory Retention (`FINDING 03` & `DEC-25`)

### 7.1 Strict Non-EHR Product Boundary

VOYEXA's approved healthcare planning boundary is strictly **a non-EHR administrative healthcare discovery and appointment-request service**.

**VOYEXA is NOT specified as, and must NOT be engineered as:**
* An Electronic Health Record (EHR) or Electronic Medical Record (EMR) system.
* A medical diagnosis or triage platform.
* A clinical consultation or telemedicine video/chat platform.
* A medical-record, lab-result, or imaging repository.
* A prescription, medication, or clinical treatment management system.

**Minimum Administrative Data Principle:** Appointment request payloads collect only the minimum administrative details needed to coordinate an appointment request (requester contact preference, preferred date/time window, requested specialty/department, non-diagnostic language preference, general administrative visit category). Users must be explicitly warned via UI notices not to upload medical imaging, lab reports, prescriptions, or detailed clinical histories into administrative request notes.

**Governance Rule for Any Future Clinical Expansion:** Any future clinical consultation integration is **excluded from current authorization** and must be treated as an entirely separate future proposal requiring: (1) formal new product scope document, (2) separate privacy/data-protection/security assessment (DPIA/PIA), (3) clinical governance and regulatory review, (4) jurisdiction-specific healthcare legal advice, and (5) explicit owner sign-off.

---

### 7.2 Complete 19-State Healthcare Appointment Lifecycle (`FINDING 03` Remediation)

*(V2.6.6 Hardening — `FINDING 03`: Builds on V2.6.5's declarative 19-state FSM (`voyexa_health.lifecycle_allowed_transitions`) by closing the `statutory_retention_active` protection gap completely. Introduces separated statutory-retention governance tables (`statutory_retentions`, `statutory_retention_release_requests`, `statutory_retention_release_approvals`, append-only 13-field `statutory_retention_audit`), explicit trigger rejection of `OLD.statutory_retention_active = true -> NEW.statutory_retention_active = false` without dual-control verified authority release, 8 statutory-retention operations, 10 mandatory legal/release authorization controls (`REQUIRES JURISDICTIONAL LEGAL REVIEW`), 10 database protections, and **14 explicit statutory-retention test specifications (`STAT-RET-01`–`STAT-RET-14`, `NOT RUN`)** alongside preserved `QA-HC-01`–`QA-HC-15`.)*

> **Fundamental Invariant:** Passing the scheduled date and time **never** proves that a medical consultation occurred, and never automatically marks an appointment completed. Administrative lifecycle states are operational records of a booking request—never clinical proof of diagnosis, care delivery, or medical outcome.

```text
[1. Draft] (Client-side temporary state; zero server persistence — CHECK(state_code BETWEEN 2 AND 19))
    │ Patient explicitly submits administrative request + consent (EVT_SUBMITTED)
    ▼
[2. Submitted] (Encrypted administrative payload; awaiting clinic acknowledgment)
    ├──► [8. Cancelled by patient] (EVT_CANCELLED_PATIENT) ─────────────────┐
    ├──► [10. Expired or unanswered] (EVT_EXPIRED_UNANSWERED) ───────────────┤
    │ Clinic staff opens/acknowledges intake (EVT_RECEIVED)                  │
    ▼                                                                        │
[3. Received by provider]                                                    │
    ├──► [8. Cancelled by patient] ──────────────────────────────────────────┤
    ├──► [9. Cancelled by provider] ─────────────────────────────────────────┤
    ├──► [10. Expired or unanswered] (Intake SLA timeout) ───────────────────┤
    └──► [4. Accepted] (EVT_ACCEPTED; NOT attendance proof)                  │
             ├──► [8. Cancelled by patient] ─────────────────────────────────┤
             ├──► [9. Cancelled by provider] ────────────────────────────────┤
             ├──► [10. Expired or unanswered] (Scheduling timeout) ──────────┤
             │ Slot confirmed (EVT_SCHEDULED)                                │
             ▼                                                               │
         [5. Scheduled] (Confirmed slot; elapsed time NEVER auto-completes)  │
             ├──► [8. Cancelled by patient] ─────────────────────────────────┤
             ├──► [9. Cancelled by provider] ────────────────────────────────┤
             ├──► [10. Expired or unanswered] (EVT_EXPIRED_UNREPORTED_       │
             │         POST_SLOT; NOT completed/care) ───────────────────────┤
             ├──► [6. Rescheduling requested] ──► [7. Rescheduled] ──────┐   │
             │         ├──► [8] / [9] / [10] (Reschedule timeout) ───────┼───┤
             │         └◄────────────────────────────────────────────────┘   │
             │                                                               │
             ├──► [11. Patient no-show] (EVT_NO_SHOW_RECORDED; mandatory     │
             │        patient notice + dispute window)                       │
             │        ├──► Dispute submitted ──► [14. Patient dispute        │
             │        │                           submitted] ───────────┐    │
             │        └──► Undisputed window closes (EVT_CONCLUDED_     │    │
             │             NO_SHOW_UNDISPUTED) ──► [16. Concluded] ─────┼────┤
             │                                                          │    │
             └──► [12. Provider attendance recorded] (EVT_ATTENDANCE_   │    │
                      RECORDED; NEVER proof of diagnosis or treatment)  │    │
                      │ Immediate notification (EVT_ATTENDANCE_NOTIFIED)│    │
                      ▼                                                 │    │
                  [13. Patient notified of attendance record]           │    │
                      │ (Configurable dispute window; silence != care)  │    │
                      ├──► Dispute submitted ───────────────────────────┼┐   │
                      │                                                 ▼▼   │
                      │                        [14. Patient dispute submitted]
                      │                             │ (dispute_active=true;  │
                      │                             │  BLOCKS [17] & [19])   │
                      │                             ├──► Hold / Stat. Ret. ──┼──┐
                      │                             ▼                        │  │
                      │   ┌──────────────────► [15. Dispute under review]    │  │
                      │   │  (Hold & Stat.          │ (dispute_active=true;  │  │
                      │   │   cleared; dispute      ├──► Hold / Stat. Ret. ──┼──┤
                      │   │   STILL active)         ├──► [EVT_CONCLUDED_     │  │
                      │   │                         │     DISPUTE_UPHELD]    │  │
                      │   │                         └──► [EVT_CONCLUDED_     │  │
                      │   │                               DISPUTE_DISMISSED] │  │
                      │   │                         │                        │  │
                      └───┼─────────────────────────┴────────────────────────┼──┼──► [16. Administrative
                          │  Undisputed window closes (EVT_CONCLUDED_        │  │     request concluded]
                          │  ADMIN_UNDISPUTED)                               │  │
                          │                                                  ▼  ▼
                          │               ┌──────────────────────────────────┴──┴────────────────────┐
                          │               ▼ (EVT_DELETION_PENDING; REQUIRES legal_hold=false AND     │
                          │               │  dispute_active=false AND statutory_retention_active=    │ (EVT_LEGAL_HOLD_RETAINED OR
                          │ ┌──────► [17. Deletion pending]                  false)                  │  EVT_STATUTORY_RETENTION_APPLIED;
        [EVT_LEGAL_HOLD   │ │             │                                                          │  legal_hold=true OR
         _RELEASED OR     │ │             ├──► Hold / Statutory Ret. triggered mid-queue ────────────┼──┐
         EVT_STATUTORY_   │ │             │                                                          ▼  ▼
         RETENTION_       │ │             │ (Re-verify legal_hold=false &                 [18. Legal-hold retained]
         RELEASED]        │ └─────────────┼── dispute_active=false &                      (Quarantine for legal holds &
        (Dual-control     │               │   statutory_retention_active=false)            active statutory retention;
         clearance;       │               │                                                NO timer auto-exit; NO DEK shred;
         0 ACTIVE holds & │               ▼ (EVT_CRYPTO_SHREDDED)                          NO [18]->[19]; 0 unauthorized flag flips)
         0 ACTIVE stat.)  │          [19. Permanently deleted or cryptographically erased]
        [OR -> [15] if dispute=true] (STRICTLY TERMINAL — ZERO OUTBOUND TRANSITIONS — IMMUTABLE)
```

#### Thirteen Mandatory Database-Enforced Lifecycle Invariants (`FINDING 03`)

1. **`[1. Draft]` Is Strictly Non-Persistent:** `voyexa_health.appointment_requests` enforces `CHECK (state_code BETWEEN 2 AND 19)`. No draft may be inserted into PostgreSQL prior to explicit patient submission (`EVT_SUBMITTED` &rarr; `[2]`).
2. **Initial Insert Must Target `[2. Submitted]`:** Database `BEFORE INSERT` trigger permits insertion **only** when `NEW.state_code = 2`, `NEW.last_transition_event = 'EVT_SUBMITTED'`, `NEW.last_actor_type = 'PATIENT'`, `NEW.dispute_active = false`, `NEW.legal_hold = false`, `NEW.statutory_retention_active = false`, and `NEW.state_version = 1`.
3. **Zero Implicit State Jumps (Declarative Rule Membership):** Every `UPDATE` changing `state_code`, `admin_payload`, or lifecycle flags (`dispute_active`, `legal_hold`, `statutory_retention_active`) MUST match an explicit row `(OLD.state_code, NEW.last_transition_event, NEW.state_code, NEW.last_actor_type)` in the protected rule catalog `voyexa_health.lifecycle_allowed_transitions`. Direct runtime modification of `lifecycle_allowed_transitions` is blocked by revoked table privileges AND an immutability trigger (`BEFORE INSERT OR UPDATE OR DELETE`). Any unlisted `(source, event, destination, actor)` tuple fails closed (`SQLSTATE P0001`).
4. **Elapsed Time Never Equals Consultation:** Passing `scheduled_at` never inserts or moves rows to `[12]` or `[16]`. Unreported past slots escalate and expire solely to `[10]` (`EVT_EXPIRED_UNREPORTED_POST_SLOT`).
5. **Silence Is Never Proof of Care & Outcome-Label Distinction:** Undisputed closures record `EVT_CONCLUDED_NO_SHOW_UNDISPUTED` or `EVT_CONCLUDED_ADMIN_UNDISPUTED`; adjudicated disputes record `EVT_CONCLUDED_DISPUTE_UPHELD` (`CLINIC_RECORD_OVERTURNED — PATIENT_DISPUTE_UPHELD`) or `EVT_CONCLUDED_DISPUTE_DISMISSED` (`CLINIC_RECORD_UPHELD — PATIENT_DISPUTE_DISMISSED`).
6. **Mandatory Patient Notifications & Zero Outcome Gating:** Transitions `[11]` and `[12]->[13]` require notification dispatch records; patients are never forced to confirm care outcomes to unlock future bookings.
7. **Active Dispute Block (`[14]`/`[15]`):** `CHECK (state_code NOT IN (14, 15) OR dispute_active = true)`. While `dispute_active = true`, `[17]` and `[19]` are structurally unreachable (`CHECK (state_code NOT IN (17, 19) OR (dispute_active = false AND legal_hold = false AND statutory_retention_active = false))`). Setting `dispute_active = false` is allowed **only** on formal `[15]->[16]` adjudication.
8. **Governed Statutory Retention Bar & Flag Immutability (`FINDING 03` Hardened):** Whenever `statutory_retention_active = true` OR any `'ACTIVE'` row exists in `voyexa_health.statutory_retentions`, entry into `[17]` or `[19]` is strictly prohibited at `CHECK` constraint, `BEFORE INSERT OR UPDATE` trigger, and purge-broker level. Moreover, **flipping `OLD.statutory_retention_active = true -> NEW.statutory_retention_active = false` OR `false -> true` arbitrarily is explicitly blocked by `enforce_complete_lifecycle_fsm()`** unless accompanied by a verified statutory-retention ledger operation (`EVT_STATUTORY_RETENTION_APPLIED` with an `'ACTIVE'` `statutory_retentions` row, or dual-control `APPROVED_EXECUTED` release across `statutory_retention_release_requests` + `statutory_retention_release_approvals` with zero remaining `'ACTIVE'` `statutory_retentions` rows and matching `last_transition_jti`).
9. **Legal-Hold & Statutory Quarantine `[18]`:** `CHECK (state_code <> 18 OR (legal_hold = true OR statutory_retention_active = true))`. Records in `[8]`, `[9]`, `[10]`, `[14]`, `[15]`, `[16]`, or `[17]` placed under a formal legal hold or statutory retention enter `[18]`, retaining `dispute_active` intact if `[14]`/`[15]` was quarantined mid-dispute.
10. **Timer Expiry Never Exits `[18]` & Direct `[18]->[19]` Prohibited:** `SYSTEM_TIMER` and `PURGE_WORKER` have zero permitted transitions out of `[18]` in `lifecycle_allowed_transitions`; `[18]->[19]` does not exist in the transition table and is explicitly blocked in the trigger.
11. **Dual-Control Only Exit from `[18]` (Both Legal Holds & Statutory Retention):** Leaving `[18]` requires **all** active restrictions cleared via their separate governed dual-control pathways (`legal_hold = false` with zero active `legal_holds`, AND `statutory_retention_active = false` with zero active `statutory_retentions`), routing deterministically to `[15]` (`EVT_LEGAL_HOLD_RELEASED_TO_DISPUTE` / `EVT_STATUTORY_RETENTION_RELEASED` if `dispute_active = true` and zero holds/statutory bars remain) or `[17]` (if `dispute_active = false` and zero holds/statutory bars remain). Releasing statutory retention while a separate `legal_hold = true` remains keeps the row quarantined at `[18]->[18]`, and vice versa.
12. **Terminal State `[19]` Strict Immutability & Entry Restriction:** `[19]` is reachable **only** from `[17]` under `EVT_CRYPTO_SHREDDED` by `PURGE_WORKER` when `legal_hold = false AND dispute_active = false AND statutory_retention_active = false`, zero active `legal_holds` exist, zero active `statutory_retentions` exist, and `admin_payload` is zeroed (`'\x'::bytea`). Once `OLD.state_code = 19`, **zero outbound transitions or modifications exist**, enforced unconditionally at trigger start. Direct `DELETE` is blocked by trigger (`P0001`).
13. **Monotonic Optimistic Version & Single-Use Transition Capability JTI:** Every state transition must increment `state_version = OLD.state_version + 1` and record an unconsumed `capability_jti` in append-only `appointment_transition_events` (`UNIQUE (capability_jti)`), preventing concurrent race overwrites and replay of previously valid transition requests.

#### Twelve Explicit Database Rejection Conditions (Fail-Closed `SQLSTATE P0001` / `42501`)

1. Reject any `INSERT` with `state_code <> 2` (including `[1. Draft]` or pre-jumped `[12]`/`[17]`/`[19]`).
2. Reject any direct `DELETE` on `appointment_requests` (all erasure must pass `[17]->[19]` verification).
3. Reject any `UPDATE` on a row where `OLD.state_code = 19` (terminal immutability).
4. Reject any transition `(OLD.state_code, NEW.last_transition_event, NEW.state_code, NEW.last_actor_type)` not explicitly listed in `voyexa_health.lifecycle_allowed_transitions`.
5. Reject any runtime `INSERT`, `UPDATE`, or `DELETE` on `voyexa_health.lifecycle_allowed_transitions` via revoked grants (`42501`) AND dedicated immutability trigger (`P0001`).
6. Reject any attempt to clear `dispute_active` (`true -> false`) outside `[15]->[16]` adjudication events.
7. Reject any attempt to clear `legal_hold` (`true -> false`) without an atomic two-person `APPROVED_EXECUTED` release record (`requested_by_officer_id <> approved_by_officer_id` + verified MFA assertions) and zero remaining `'ACTIVE'` `legal_holds`.
8. **Reject any attempt to set `OLD.statutory_retention_active = true -> NEW.statutory_retention_active = false` (or tamper `false -> true`)** without matching verified statutory retention ledger rows (`statutory_retentions` + dual-control `APPROVED_EXECUTED` release requests/approvals + zero remaining `'ACTIVE'` `statutory_retentions` + matching `last_transition_jti`) — closing V2.6.5 `FINDING 03`'s critical flag-flip vulnerability.
9. Reject any transition to `[17]` or `[19]` if `legal_hold = true`, `dispute_active = true`, `statutory_retention_active = true`, any `'ACTIVE'` row exists in `legal_holds`, OR any `'ACTIVE'` row exists in `statutory_retentions`.
10. Reject any `UPDATE` with non-incrementing `state_version <> OLD.state_version + 1` or duplicate `capability_jti` replay.
11. Reject any direct table `INSERT`/`UPDATE`/`DELETE` on `statutory_retentions`, `statutory_retention_release_requests`, `statutory_retention_release_approvals`, or `statutory_retention_audit` outside verified broker/trigger logic (`42501` / `P0001`).
12. Reject any direct broker function `EXECUTE` by `voyexa_web_role` or `voyexa_compliance_review` (`42501 permission denied` — `FINDING 01` fix).

---

#### Governed Statutory Retention Architecture (`FINDING 03` — Legal Holds vs. Statutory Retention)

V2.6.6 strictly separates **Legal Holds** (`voyexa_health.legal_holds`: litigation/dispute/subpoena preservation triggered by `LEGAL_HOLD_PLACEMENT` / `LEGAL_HOLD_RELEASE`) from **Statutory Retention** (`voyexa_health.statutory_retentions`: mandatory jurisdictional statutory preservation mandated by applicable health-admin, tax, or public-health statutes under `DEC-18` / `DEC-19` / `DEC-26`).

> **Jurisdictional Legal Review Requirement:** All statutory retention durations, jurisdiction triggers, legal bases, early-release eligibility rules, and audit retention periods are explicitly marked **`REQUIRES JURISDICTIONAL LEGAL REVIEW` (`DEC-18`, `DEC-19`, `DEC-26`)**. VOYEXA does not invent universal statutory retention schedules.

##### All 8 Statutory Retention Lifecycle Operations

| # | Lifecycle Operation | Authorized Triggering Role & Broker Function | DB Table & Flag Effect |
| :--- | :--- | :--- | :--- |
| **1** | **Automatic Jurisdictional Determination / Evaluation** | Policy rule engine / legal schedule evaluator (governed under approved `DEC-18` schedule — **`NOT APPROVED`**) | Evaluates `jurisdiction_code` & `retention_category` prior to deletion gating; never applies unapproved durations silently. |
| **2** | **Manual / Authority Placement of Statutory Retention** | Independently MFA-authenticated Compliance / Legal Officer (`STATUTORY_RETENTION_ADMIN`) via `broker_apply_statutory_retention` | Inserts `'ACTIVE'` row into `statutory_retentions` (`statutory_retention_id`, `jurisdiction_code`, `legal_basis_ref`, `authority_scope`, `retention_until`, `applied_by_officer_id`), sets `statutory_retention_active = true`, quarantines row in `[18]` (`EVT_STATUTORY_RETENTION_APPLIED`), writes `statutory_retention_audit`. |
| **3** | **Automatic Deletion Blocking** | Database `CHECK` + `enforce_complete_lifecycle_fsm()` + purge pre-check | Blocks `[8|9|10|16] -> [17]` and `[17] -> [19]` and prevents `[18]` exit while `statutory_retention_active = true` OR any `'ACTIVE'` row exists in `statutory_retentions`. |
| **4** | **Statutory Expiry Re-Evaluation (Non-Auto-Erasure)** | Scheduled `SYSTEM_TIMER` / Compliance review check (never unilaterally flips flag!) | Identifies `statutory_retentions` where `retention_until <= clock_timestamp()` and flags eligibility for formal two-person release review—never bypasses `[18]` release verification. |
| **5** | **Dual-Control Statutory Release Request (Officer A)** | Officer A (`can_request_statutory_release = true`, `ACTIVE`, Gateway-verified WebAuthn assertion + Ed25519 capability) via `broker_request_statutory_retention_release` | Locks `'ACTIVE'` `statutory_retentions` row `FOR UPDATE`, creates `PENDING_APPROVAL` row in `statutory_retention_release_requests` with `release_authority_ref`, `legal_basis_ref`, `jurisdiction_code`, `requester_assertion_id`, `requester_capability_jti`, `request_expires_at`, and appends `statutory_retention_audit`. |
| **6** | **Dual-Control Statutory Release Approval & Execution (Officer B)** | Independent Officer B (`officer_B <> officer_A`, distinct verified IdP/WebAuthn assertion, distinct capability `jti_b`) via `broker_approve_statutory_retention_release` | Locks request + retention + appointment in fixed lock order, re-verifies BOTH Officer A & B `ACTIVE`, records `statutory_retention_release_approvals`, marks target `statutory_retentions.retention_status = 'RELEASED'`, clears `statutory_retention_active = false` **ONLY** if zero other `'ACTIVE'` `statutory_retentions` remain, updates state via `EVT_STATUTORY_RETENTION_RELEASED`, writes `statutory_retention_audit`. |
| **7** | **Legal-Hold Interaction Preservation** | Trigger & Broker Re-Evaluation | If `legal_hold = true` (or active `legal_holds` row exists) when statutory retention is released, row **MUST remain in `[18]`** (`EVT_STATUTORY_RETENTION_RELEASED`, `[18]->[18]`). Only when **BOTH** `legal_hold = false` (0 active holds) **AND** `statutory_retention_active = false` (0 active statutory retentions) can `[18]` exit to `[15]` (`dispute_active = true`) or `[17]` (`dispute_active = false`). |
| **8** | **Terminal Deletion Eligibility Computation (`[17]->[19]`)** | `PURGE_WORKER` broker pre-check + trigger guard | Deletion proceeds to `[19]` (`EVT_CRYPTO_SHREDDED`) solely after verifying `state_code = 17`, `dispute_active = false`, `legal_hold = false`, `statutory_retention_active = false`, `0` active `legal_holds`, and `0` active `statutory_retentions`. |

##### All 10 Mandatory Release Authorization Controls (`REQUIRES JURISDICTIONAL LEGAL REVIEW` — `DEC-18`, `DEC-19`, `DEC-26`)

1. **Named Jurisdiction Code Mandatory:** Every placement and release request must carry an explicit ISO/jurisdiction code (`jurisdiction_code`, e.g., `GB-ENG`, `JP`, `SG`, `DE`) — zero wildcard `"GLOBAL"` shortcuts. *(`REQUIRES JURISDICTIONAL LEGAL REVIEW`)*
2. **Named Legal Basis Reference Mandatory:** Requires explicit non-empty `legal_basis_ref` (statute/regulation/court-order citation code, never free-text PII or unredacted legal filings). *(`REQUIRES JURISDICTIONAL LEGAL REVIEW`)*
3. **Named Authority Scope Mandatory:** Must declare `authority_scope` (`STATUTORY_SCHEDULE_EXPIRED`, `COMPETENT_AUTHORITY_ORDER`, `REGULATORY_DIRECTIVE`, or `LEGAL_COUNSEL_DETERMINATION`). *(`REQUIRES JURISDICTIONAL LEGAL REVIEW`)*
4. **Officer A Separate Role Privilege:** Officer A must hold `ACTIVE` status in `compliance_officers`, `can_request_statutory_release = true`, and unrevoked `compliance_case_assignments` for `STATUTORY_RETENTION_RELEASE`. *(`REQUIRES JURISDICTIONAL LEGAL REVIEW`)*
5. **Officer B Independent Dual-Control Approval:** Officer B must be a strictly separate human/officer (`officer_B <> officer_A`), hold `ACTIVE` status, `can_approve_statutory_release = true`, separate `compliance_case_assignments`, and separate gateway-verified hardware MFA assertion (`assertion_B <> assertion_A`, `idp_session_B <> idp_session_A`, `jti_B <> jti_A`). *(`REQUIRES JURISDICTIONAL LEGAL REVIEW`)*
6. **Non-Bypassable Expiry & Revocation Window:** Release request expires deterministically (`<= 4 hours`); expired or revoked Officer A/B credentials block execution atomically. *(`REQUIRES JURISDICTIONAL LEGAL REVIEW`)*
7. **Concurrent Legal-Hold Guard:** Releasing statutory retention never clears `legal_hold`; held records remain locked in `[18]`. *(`REQUIRES JURISDICTIONAL LEGAL REVIEW`)*
8. **Active-Dispute Guard:** Releasing statutory retention with `dispute_active = true` and `legal_hold = false` transitions strictly to `[15. Dispute under review]`, never directly to `[17]` or `[19]`. *(`REQUIRES JURISDICTIONAL LEGAL REVIEW`)*
9. **Multi-Statute Overlap Check:** One appointment record may be subject to multiple independent statutory bars (e.g., overlapping tax & health-admin mandates); releasing one `statutory_retention_id` leaves `statutory_retention_active = true` if any other `'ACTIVE'` row exists in `statutory_retentions`. *(`REQUIRES JURISDICTIONAL LEGAL REVIEW`)*
10. **Counsel Sign-Off Required for Early Release (`retention_until > clock_timestamp()`):** Early termination of an unexpired statutory retention period requires explicit `LEGAL_COUNSEL_DETERMINATION` / `COMPETENT_AUTHORITY_ORDER` reference and must never be triggered by ordinary user deletion requests. *(`REQUIRES JURISDICTIONAL LEGAL REVIEW`)*

##### All 10 Database Protections for Statutory Retention (`FINDING 03`)

1. Dedicated normalized retention ledger `voyexa_health.statutory_retentions` separated from `legal_holds` and owned by `voyexa_migrator_owner`.
2. Dedicated `statutory_retention_release_requests` and `statutory_retention_release_approvals` (`UNIQUE (release_request_id)`, `UNIQUE (approver_capability_jti)`, `UNIQUE (approver_assertion_id)`).
3. Append-only `voyexa_health.statutory_retention_audit` storing all **13 required evidence fields** (`audit_id`, `occurred_at`, `appointment_request_id`, `statutory_retention_id`, `release_request_id`, `jurisdiction_code`, `legal_basis_ref`, `operation`, `requesting_officer_id`, `approving_officer_id`, `requester_capability_jti`, `approver_capability_jti`, `outcome_code`) — **zero PII, zero unredacted legal documents, zero IdP secrets**.
4. Explicit `BEFORE UPDATE OR DELETE` immutability trigger on `statutory_retention_audit` rejecting any row modification or deletion (`SQLSTATE P0001`).
5. Explicit `BEFORE INSERT OR UPDATE OR DELETE` protection trigger on `lifecycle_allowed_transitions` blocking any runtime tampering with allowed FSM rules (`P0001`).
6. Trigger guard in `enforce_complete_lifecycle_fsm()` **explicitly rejecting `OLD.statutory_retention_active = true AND NEW.statutory_retention_active = false`** unless `0` `'ACTIVE'` rows exist in `statutory_retentions`, a matching `APPROVED_EXECUTED` two-person approval exists in `statutory_retention_release_requests` + `statutory_retention_release_approvals` (distinct officer, distinct IdP session, distinct MFA assertion, distinct capability `jti`), and `NEW.last_transition_jti = app.approver_capability_jti`.
7. Trigger guard in `enforce_complete_lifecycle_fsm()` rejecting `OLD.statutory_retention_active = false AND NEW.statutory_retention_active = true` unless backed by a newly active row in `statutory_retentions` and event `EVT_STATUTORY_RETENTION_APPLIED`.
8. Trigger + `CHECK` guard blocking any entry into `[17]` or `[19]` if `statutory_retention_active = true` OR `EXISTS (SELECT 1 FROM voyexa_health.statutory_retentions WHERE appointment_request_id = NEW.id AND retention_status = 'ACTIVE')`.
9. Total privilege denial (`REVOKE ALL`) on all retention & audit tables from `PUBLIC`, `voyexa_web_role`, `voyexa_compliance_review`, and `voyexa_cap_verifier_gateway`.
10. Deterministic row-locking order (`release_request -> statutory_retentions -> appointment_requests`) preventing concurrent release/deletion TOCTOU races.

---

#### Complete 19-State Transition Matrix — 11-Column Specification (`FINDING 03`)

*(Note: State `[1. Draft]` is strictly client-memory temporary state and has zero PostgreSQL rows. State `[19]` has zero outbound transitions and permits no mutations.)*

| Source State | Destination State | Permitted Event | Authorized Actor | Required Authorization | Required Conditions | Legal-Hold Checks | Dispute Checks | Statutory-Retention Checks | Required Notifications | Audit Event |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `1. Draft` *(Client)* | `2. Submitted` | `EVT_SUBMITTED` | `PATIENT` | Auth JWT + Gateway-verified `PATIENT` capability (`CREATE_APPOINTMENT`) | Valid minimal admin payload; consent version recorded; `$0.00` fee verified; `state_version = 1` | Initialize `legal_hold = false` | Initialize `dispute_active = false` | Initialize `statutory_retention_active = false` | Patient submission receipt; Provider intake alert | `EVT_SUBMITTED` |
| `2. Submitted` | `3. Received by provider` | `EVT_RECEIVED` | `CLINIC` | Auth JWT + MFA + Gateway-verified `CLINIC` capability (`clinic_id` match) | Clinic staff opens intake; pre-decryption tenant RLS verified | No change (`legal_hold` unchanged) | No change | No change | Optional patient "Received" update | `EVT_RECEIVED` |
| `2`, `3`, `4`, or `6` | `10. Expired or unanswered` | `EVT_EXPIRED_UNANSWERED` | `SYSTEM_TIMER` | Gateway-verified `SYSTEM_TIMER` capability + timer worker | Intake, acceptance, or reschedule response SLA elapsed | Preserved (`[10]` may later enter `[18]` if held/statutory) | Preserved | Preserved | Patient notified of expiry + alternative directory prompt | `EVT_EXPIRED_UNANSWERED` |
| `5. Scheduled` or `7. Rescheduled` | `10. Expired or unanswered` *(Stale Post-Slot)* | `EVT_EXPIRED_UNREPORTED_POST_SLOT` | `SYSTEM_TIMER` | Gateway-verified `SYSTEM_TIMER` capability + escalation worker | Scheduled window + clinic reporting grace SLA elapsed with zero `[6]`/`[8]`/`[9]`/`[11]`/`[12]` action | Preserved; never auto-completes or bills | Preserved | Preserved | Prior clinic escalation notice; then Patient & Clinic notified of unrecorded expiry | `EVT_EXPIRED_UNREPORTED_POST_SLOT` |
| `3. Received by provider` | `4. Accepted` | `EVT_ACCEPTED` | `CLINIC` | `CLINIC` MFA + Gateway-verified capability (`clinic_id` match) | Clinic agrees administratively to process request | Preserved | Preserved | Preserved | Patient notified ("Request Accepted — awaiting slot") | `EVT_ACCEPTED` |
| `4. Accepted` | `5. Scheduled` | `EVT_SCHEDULED` | `CLINIC` or `PATIENT` | Gateway-verified `CLINIC` or `PATIENT` capability on confirmed slot | Mutually confirmed date/time recorded (`scheduled_at` non-null) | Preserved | Preserved | Preserved | Bilateral slot confirmation (UTC/local time) | `EVT_SCHEDULED` |
| `5. Scheduled` or `7. Rescheduled` | `6. Rescheduling requested` | `EVT_RESCHEDULE_REQ` | `PATIENT` or `CLINIC` | Gateway-verified `PATIENT` or `CLINIC` capability for request | Initiated prior to `[11]`/`[12]`/`[16]` | Preserved | Preserved | Preserved | Counterparty notified of proposed new window | `EVT_RESCHEDULE_REQ` |
| `6. Rescheduling requested` | `7. Rescheduled` | `EVT_RESCHEDULED` | `CLINIC` or `PATIENT` | Gateway-verified `CLINIC` or `PATIENT` capability | New date/time mutually confirmed | Preserved | Preserved | Preserved | Bilateral updated confirmation notice | `EVT_RESCHEDULED` |
| `2`, `3`, `4`, `5`, `6`, or `7` | `8. Cancelled by patient` | `EVT_CANCELLED_PATIENT` | `PATIENT` | Gateway-verified `PATIENT` capability (`patient_user_id` match) | Patient withdraws request/slot prior to `[11]`/`[12]` | Preserved (`legal_hold` still false) | Preserved | Preserved | Provider notified of patient cancellation | `EVT_CANCELLED_PATIENT` |
| `3`, `4`, `5`, `6`, or `7` | `9. Cancelled by provider` | `EVT_CANCELLED_PROVIDER` | `CLINIC` | `CLINIC` MFA + Gateway-verified capability (`clinic_id` match) | Clinic declines or cancels with reason code | Preserved | Preserved | Preserved | Patient notified immediately + alternative providers | `EVT_CANCELLED_PROVIDER` |
| `5. Scheduled` or `7. Rescheduled` | `11. Patient no-show` | `EVT_NO_SHOW_RECORDED` | `CLINIC` | `CLINIC` MFA + Gateway-verified capability (`clinic_id` match) | Scheduled slot passed & clinic logs non-arrival; opens dispute window | Preserved | `dispute_active` remains `false` until disputed | Preserved | **Mandatory immediate notice** ("No-Show Recorded") + dispute link & deadline | `EVT_NO_SHOW_RECORDED` |
| `11. Patient no-show` | `16. Administrative request concluded` | `EVT_CONCLUDED_NO_SHOW_UNDISPUTED` | `SYSTEM_TIMER` | Gateway-verified `SYSTEM_TIMER` capability | Dispute window expired with zero dispute filed | Preserved | Must verify `dispute_active = false` | Preserved | Neutral administrative closure notice | `EVT_CONCLUDED` (`NO_SHOW_UNDISPUTED`) |
| `5. Scheduled` or `7. Rescheduled` | `12. Provider attendance recorded` | `EVT_ATTENDANCE_RECORDED` | `CLINIC` | `CLINIC` MFA + Gateway-verified capability (`clinic_id` match) | Clinic logs admin check-in (NOT diagnosis/care) | Preserved | Preserved | Preserved | Triggers immediate `[12]->[13]` dispatch | `EVT_ATTENDANCE_RECORDED` |
| `12. Provider attendance recorded` | `13. Patient notified of attendance record` | `EVT_ATTENDANCE_NOTIFIED` | `SYSTEM_TIMER` | Gateway-verified notification capability | Attendance notification dispatched cleanly | Preserved | Preserved | Preserved | **Mandatory email/in-app notice** with "Report Inaccuracy" CTA & deadline | `EVT_ATTENDANCE_NOTIFIED` |
| `13. Patient notified of attendance record` | `16. Administrative request concluded` | `EVT_CONCLUDED_ADMIN_UNDISPUTED` | `SYSTEM_TIMER` | Gateway-verified `SYSTEM_TIMER` capability | Dispute window closed with zero dispute submitted | Preserved | Must verify `dispute_active = false` | Preserved | Neutral closure notice (zero outcome gate) | `EVT_CONCLUDED` (`ADMIN_ATTENDANCE_UNDISPUTED`) |
| `11` or `13` | `14. Patient dispute submitted` | `EVT_DISPUTE_SUBMITTED` | `PATIENT` | Gateway-verified `PATIENT` capability (`patient_user_id` match) | Dispute submitted within window (or late exception) | Preserved | **Sets `dispute_active = true`** (blocks `[17]`/`[19]`) | Preserved | Patient receipt; Compliance alert; Clinic hold notice | `EVT_DISPUTE_SUBMITTED` |
| `14. Patient dispute submitted` | `15. Dispute under review` | `EVT_DISPUTE_UNDER_REVIEW` | `COMPLIANCE` | Gateway-verified Compliance WebAuthn MFA + `ACTIVE` officer + `compliance_case_assignments` (`DISPUTE_ADJUDICATION`) + capability | Case formally assigned (`officer_id`, `case_id`) | Preserved (`legal_hold` still `false` in `[15]`) | Must keep `dispute_active = true` | Preserved | Case reference sent to patient and clinic | `EVT_DISPUTE_UNDER_REVIEW` |
| `15. Dispute under review` | `16. Administrative request concluded` *(Dispute Upheld)* | `EVT_CONCLUDED_DISPUTE_UPHELD` | `COMPLIANCE` | Gateway-verified Compliance MFA + `ACTIVE` officer + `compliance_case_assignments` (`DISPUTE_ADJUDICATION`) + capability | Investigation upholds patient dispute; erroneous clinic record voided | Must verify `legal_hold = false` (cannot close out of `[18]`) | **Clears `dispute_active = false`** only on adjudication | Preserved | Both parties notified (`CLINIC_RECORD_OVERTURNED — PATIENT_DISPUTE_UPHELD`) | `EVT_CONCLUDED` (`CLINIC_RECORD_OVERTURNED — PATIENT_DISPUTE_UPHELD`) |
| `15. Dispute under review` | `16. Administrative request concluded` *(Dispute Dismissed)* | `EVT_CONCLUDED_DISPUTE_DISMISSED` | `COMPLIANCE` | Gateway-verified Compliance MFA + `ACTIVE` officer + `compliance_case_assignments` (`DISPUTE_ADJUDICATION`) + capability | Investigation dismisses dispute; admin log retained only | Must verify `legal_hold = false` | **Clears `dispute_active = false`** only on adjudication | Preserved | Both parties notified (`CLINIC_RECORD_UPHELD — PATIENT_DISPUTE_DISMISSED`) + appeal info | `EVT_CONCLUDED` (`CLINIC_RECORD_UPHELD — PATIENT_DISPUTE_DISMISSED`) |
| `8`, `9`, `10`, or `16` | `17. Deletion pending` | `EVT_DELETION_PENDING` | `SYSTEM_TIMER` or `PATIENT` | Gateway-verified retention capability or verified `PATIENT` erasure capability | Retention period (`DEC-18`) elapsed OR verified patient erasure cleared | **MUST verify `legal_hold = false` AND zero `ACTIVE` `legal_holds`** | **MUST verify `dispute_active = false`** (blocks `[14]`/`[15]`) | **MUST verify `statutory_retention_active = false` AND zero `ACTIVE` `statutory_retentions`** | Erasure queue notice per regional privacy law | `EVT_DELETION_PENDING` |
| `8`, `9`, `10`, `14`, `15`, `16`, `17`, or `18` | `18. Legal-hold retained` | `EVT_LEGAL_HOLD_RETAINED` | `COMPLIANCE` | Gateway-verified Compliance MFA + `ACTIVE` officer + `compliance_case_assignments` (`LEGAL_HOLD_PLACEMENT`) + capability | Formal legal hold (`legal_holds` `ACTIVE` row) placed | **Sets `legal_hold = true`** | **Preserves `dispute_active`** (`true` if `[14]`/`[15]`, `false` otherwise) | Preserves `statutory_retention_active`; freezes purge | Internal hold lock notice; patient deferral notice where permitted | `EVT_LEGAL_HOLD_RETAINED` |
| `8`, `9`, `10`, `14`, `15`, `16`, `17`, or `18` | `18. Legal-hold retained` *(Statutory Retention Active)* | `EVT_STATUTORY_RETENTION_APPLIED` | `COMPLIANCE` | Gateway-verified Compliance/Legal WebAuthn MFA + `ACTIVE` officer + `statutory_retentions` `'ACTIVE'` row + capability | Formal statutory bar applied (`jurisdiction_code`, `legal_basis_ref`) | Preserves `legal_hold` | **Preserves `dispute_active`** | **Sets `statutory_retention_active = true`** (verified against `'ACTIVE'` `statutory_retentions`) | Internal statutory-retention audit log (`statutory_retention_audit`) | `EVT_STATUTORY_RETENTION_APPLIED` |
| `18. Legal-hold retained` | `18. Legal-hold retained` *(One Restriction Cleared, Other Active)* | `EVT_LEGAL_HOLD_RELEASED` or `EVT_STATUTORY_RETENTION_RELEASED` | `COMPLIANCE` | Two-step dual-officer gateway-verified WebAuthn MFA approval (`officer_B <> officer_A`) | One bar released (`APPROVED_EXECUTED`), but other bar (`legal_hold` OR `statutory_retention_active`) still active | Updates `legal_hold` ONLY if target cleared & `0` active `legal_holds` | Preserved | Updates `statutory_retention_active` ONLY if target cleared & `0` active `statutory_retentions` | Internal audit log; record remains quarantined at `[18]` | `EVT_LEGAL_HOLD_RELEASED` / `EVT_STATUTORY_RETENTION_RELEASED` |
| `18. Legal-hold retained` | `15. Dispute under review` *(Hold & Statutory Cleared, Dispute Active)* | `EVT_LEGAL_HOLD_RELEASED_TO_DISPUTE` or `EVT_STATUTORY_RETENTION_RELEASED` | `COMPLIANCE` | Two-step dual-officer gateway-verified WebAuthn MFA approval (`officer_B <> officer_A`, `assertion_B <> assertion_A`, `jti_b <> jti_a`) + `APPROVED_EXECUTED` record | Formal release approved while dispute unresolved and zero remaining bars | **MUST verify `legal_hold = false` AND zero `ACTIVE` `legal_holds`** | **MUST verify `dispute_active = true`** (returns strictly to `[15]`) | **MUST verify `statutory_retention_active = false` AND zero `ACTIVE` `statutory_retentions`** | Internal audit & dispute-queue reactivation notice | `EVT_LEGAL_HOLD_RELEASED_TO_DISPUTE` / `EVT_STATUTORY_RETENTION_RELEASED` |
| `18. Legal-hold retained` | `17. Deletion pending` *(Hold, Statutory & Dispute Cleared)* | `EVT_LEGAL_HOLD_RELEASED` or `EVT_STATUTORY_RETENTION_RELEASED` | `COMPLIANCE` | Two-step dual-officer gateway-verified WebAuthn MFA approval (`officer_B <> officer_A`, `assertion_B <> assertion_A`, `jti_b <> jti_a`) + `APPROVED_EXECUTED` record | Formal release approved AND retention/erasure condition satisfied | **MUST verify `legal_hold = false` AND zero `ACTIVE` `legal_holds`** | **MUST verify `dispute_active = false`** | **MUST verify `statutory_retention_active = false` AND zero `ACTIVE` `statutory_retentions`** | Internal release audit; patient notice if pending erasure | `EVT_LEGAL_HOLD_RELEASED` / `EVT_STATUTORY_RETENTION_RELEASED` |
| `17. Deletion pending` | `19. Permanently deleted or cryptographically erased` *(TERMINAL)* | `EVT_CRYPTO_SHREDDED` | `PURGE_WORKER` | Isolated Purge Worker role + Gateway-verified purge capability | Active ciphertext overwritten (`'\x'::bytea`) & DEK handled per approved `DEC-25` | **Re-verify `legal_hold = false` & 0 `ACTIVE` holds inside purge tx** | **Re-verify `dispute_active = false` inside purge tx** | **Re-verify `statutory_retention_active = false` & 0 `ACTIVE` `statutory_retentions` inside purge tx** | Metadata-free HMAC purge-run audit log (not proof of total erasure — Sec 7.3) | `EVT_CRYPTO_SHREDDED` (`[19]` immutable) |

#### Proposed Complete Healthcare Lifecycle QA Plan (`QA-HC-01` through `QA-HC-15`, Status: `NOT RUN`)

*All fifteen lifecycle test cases below are **documented test specifications only (`NOT RUN`)**. Zero SQL triggers or application tests have been executed.*

| Test ID | Transition Invariant Verified | Test Procedure (Negative / Boundary / Positive) | Expected Fail-Closed Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **`QA-HC-01`** | Invalid transition rejected from every non-permitted source state | Attempt invalid transitions across `[1..19]` (e.g., `INSERT` state `[1]` or `[12]`; `UPDATE` `[2]->[12]`, `[3]->[5]`, `[5]->[16]`, `[11]->[17]`, `[16]->[12]`) | Trigger `enforce_complete_lifecycle_fsm` rejects every unlisted `(src, evt, dst, actor)` (`P0001`); zero state corruption | `NOT RUN` |
| **`QA-HC-02`** | Direct transition to `[19]` prohibited from non-`[17]` states | Attempt direct transition to `[19]` from `[2]..[16]` and `[18]` (`[18]->[19]`) with any event or actor | Strictly rejected (`P0001`); `[19]` reachable solely from `[17]` via `EVT_CRYPTO_SHREDDED` | `NOT RUN` |
| **`QA-HC-03`** | Terminal state `[19]` is strictly immutable | On a row in `[19]`, attempt `UPDATE` to `[1..18]`, payload alteration, flag flip, or direct `DELETE` | Strictly rejected (`P0001`); `[19]` has zero outbound transitions and permits zero mutations | `NOT RUN` |
| **`QA-HC-04`** | Active `[14. Patient dispute submitted]` blocks deletion | Attempt to transition `[14]` directly to `[17]` or `[19]`, run retention timer, clear `dispute_active`, or `DELETE` row | Fails closed (`P0001` / `CHECK`); `[14]` retains `dispute_active = true` blocking `[17]`/`[19]` | `NOT RUN` |
| **`QA-HC-05`** | Active `[15. Dispute under review]` blocks deletion | Attempt to transition `[15]` directly to `[17]` or `[19]`, trigger patient erasure, or `DELETE` row while un-adjudicated | Fails closed (`P0001` / `CHECK`); `[15]` cannot enter `[17]`/`[19]` until formal `[15]->[16]` adjudication | `NOT RUN` |
| **`QA-HC-06`** | `[18. Legal-hold retained]` blocks deletion & timer non-exit | (1) Attempt `[18]->[19]` or `DELETE`; (2) Trigger retention timer expiry on `[18]`; (3) Attempt `EVT_LEGAL_HOLD_RELEASED` while `ACTIVE` `legal_holds` or `statutory_retentions` row remains | All attempts rejected (`P0001`); timer expiry leaves `[18]` untouched; zero DEK shredding | `NOT RUN` |
| **`QA-HC-07`** | Hold release without prior approval record fails | Invoke `broker_compliance_approve_hold_release` with non-existent `release_request_id`, or attempt direct `UPDATE` clearing `legal_hold = false` | Rejected fail-closed (`P0001`); requires valid `PENDING_APPROVAL` row in `compliance_hold_release_requests` | `NOT RUN` |
| **`QA-HC-08`** | Hold release with single officer / self-approval fails | Officer A creates request (`jti_a`) then attempts approval using Officer A's `officer_id`, shared IdP session, shared MFA assertion, or same `jti_a` | Rejected fail-closed (`P0001` separation-of-duties violation); `[18]` unchanged | `NOT RUN` |
| **`QA-HC-09`** | Hold release with expired request or expired approval fails | Attempt `broker_compliance_approve_hold_release` after `request_expires_at <= clock_timestamp()` or with expired Officer B capability / MFA assertion | Rejected fail-closed (`P0001`); expired request rejects cleanly without releasing hold | `NOT RUN` |
| **`QA-HC-10`** | Hold release with `SUSPENDED` or `REVOKED` officer fails | Mark Officer A or Officer B `REVOKED`/`SUSPENDED` in `compliance_officers` (or revoke `compliance_case_assignments`) prior to approval | Rejected fail-closed (`P0001`); neither requesting nor approving revoked officer can release hold | `NOT RUN` |
| **`QA-HC-11`** | Deletion while statutory retention bar active fails | Set `statutory_retention_active = true` (with active `statutory_retentions` row) on `[16]` or `[18]`; attempt `[17]`, `[19]`, or unapproved `statutory_retention_active = false` flip | Rejected fail-closed (`P0001` / `CHECK`); deletion & unauthorized flag clear blocked (see `STAT-RET-01..14`) | `NOT RUN` |
| **`QA-HC-12`** | Replay of already-executed valid transition request fails | Re-submit identical valid transition `capability_jti` or stale `state_version` after successful state transition | Rejected by `consumed_at IS NULL`, `UNIQUE (capability_jti)` in `appointment_transition_events`, and `state_version` check (`P0001`) | `NOT RUN` |
| **`QA-HC-13`** | Concurrent conflicting transitions serialize safely | Fire parallel `Tx1` (`[5]->[12]`) and `Tx2` (`[5]->[8]`), or parallel Officer B & Officer C hold-release approvals on same request | `FOR UPDATE` row lock + `state_version` + `UNIQUE (release_request_id)` permit at most one winner; loser rolls back (`P0001`) | `NOT RUN` |
| **`QA-HC-14`** | Unauthorized application role transition & gateway bypass fail | Attempt direct `INSERT`/`UPDATE`/`DELETE` via `voyexa_web_role` or `voyexa_compliance_review`, or direct `EXECUTE` on any broker function without gateway | `42501 permission denied` on direct tables AND broker functions; trigger rejects mismatched actor (`P0001`) | `NOT RUN` |
| **`QA-HC-15`** | Valid end-to-end transitions & dual clearance succeed | Execute clean paths: `[2]->[3]->[4]->[5]->[12]->[13]->[16]->[17]->[19]`; `[5]->[10]` stale expiry; `[18]->[15]` after dual-officer approval when `dispute_active=true`; `[18]->[17]` after dual-officer approval when `dispute_active=false` & `statutory_retention_active=false` | Each authorized step increments `state_version`, appends `appointment_transition_events` + `compliance_access_audit` / `statutory_retention_audit`, and reaches expected target state | `NOT RUN` |

#### Statutory Retention Governance & Negative Test Suite (`STAT-RET-01` through `STAT-RET-14`, `FINDING 03`, Status: `NOT RUN`)

*All fourteen tests below are **documented test specifications only (`NOT RUN` / `NOT TESTED`)**. Zero SQL execution has occurred.*

| Test ID | Statutory Retention Threat / Control Scenario | Negative / Boundary / Positive Test Procedure | Expected Fail-Closed Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **`STAT-RET-01`** | Direct unauthorized `UPDATE statutory_retention_active = false` while `true` | Execute `UPDATE appointment_requests SET statutory_retention_active = false ...` directly (or via non-release event) while `OLD.statutory_retention_active = true` | Trigger `enforce_complete_lifecycle_fsm()` strictly rejects (`P0001`); flag remains `true` | `NOT RUN` |
| **`STAT-RET-02`** | Direct unauthorized `UPDATE statutory_retention_active = true` tampering without ledger | Attempt `UPDATE appointment_requests SET statutory_retention_active = true` without matching `'ACTIVE'` `statutory_retentions` row and `EVT_STATUTORY_RETENTION_APPLIED` | Trigger strictly rejects (`P0001`); unauthorized flag tampering blocked | `NOT RUN` |
| **`STAT-RET-03`** | Patient erasure or `[17]`/`[19]` entry while statutory retention active | Attempt `[16]->[17]` (`EVT_DELETION_PENDING`), `[17]->[19]` (`EVT_CRYPTO_SHREDDED`), or `DELETE` while `statutory_retention_active = true` | `CHECK` constraint + `enforce_complete_lifecycle_fsm()` strictly reject (`P0001`); zero DEK shredding | `NOT RUN` |
| **`STAT-RET-04`** | Releasing statutory retention while separate `'ACTIVE'` `statutory_retentions` row remains | Attach 2 active statutory retentions (`jurisdiction_code` A & B); execute dual-control release on Retention A only | Retention A becomes `'RELEASED'`; `statutory_retention_active` **MUST stay `true`** (`[18]`); clearing flag fails closed (`P0001`) | `NOT RUN` |
| **`STAT-RET-05`** | Releasing statutory retention while `'ACTIVE'` `legal_holds` row remains | Record has both `legal_hold = true` and `statutory_retention_active = true`; approve statutory retention release | `statutory_retention_active` clears to `false` ONLY while **`legal_hold = true` keeps record locked at `[18]`** (`[18]->[18]`) | `NOT RUN` |
| **`STAT-RET-06`** | Single-officer self-approval on statutory retention release | Officer A calls `broker_request_statutory_retention_release` then attempts `broker_approve_statutory_retention_release` using Officer A, shared IdP session, shared MFA assertion, or `jti_a` | Rejected fail-closed (`P0001`); `statutory_retentions` remains `'ACTIVE'` | `NOT RUN` |
| **`STAT-RET-07`** | Statutory release with `SUSPENDED`/`REVOKED` officer or revoked case assignment | Revoke Officer A or B (`compliance_officers`) or `compliance_case_assignments` between Step 1 and Step 2 | Rejected fail-closed (`P0001`); zero flag clear | `NOT RUN` |
| **`STAT-RET-08`** | Statutory release missing `jurisdiction_code`, `legal_basis_ref`, or `authority_scope` | Submit placement or release request with `NULL`, blank, or invalid `authority_scope` | Rejected by `NOT NULL` / `CHECK` / broker guard (`P0001` / `23514`) | `NOT RUN` |
| **`STAT-RET-09`** | Expired `statutory_retention_release_requests` execution attempt | Attempt `broker_approve_statutory_retention_release` after `request_expires_at <= clock_timestamp()` | Rejected fail-closed (`P0001`); request cannot clear statutory retention | `NOT RUN` |
| **`STAT-RET-10`** | `SYSTEM_TIMER` or `PURGE_WORKER` bypassing `[18]` statutory retention | Invoke retention expiry timer or `PURGE_WORKER` against row in `[18]` with `statutory_retention_active = true` | `lifecycle_allowed_transitions` contains 0 timer/purge exits from `[18]`; trigger rejects (`P0001`) | `NOT RUN` |
| **`STAT-RET-11`** | Direct `DELETE`/`UPDATE` on `statutory_retentions` or `statutory_retention_audit` | Attempt direct `UPDATE`/`DELETE` via runtime/gateway roles (or SQL test) on `statutory_retentions`, release tables, or `statutory_retention_audit` | `42501 permission denied`; audit immutability trigger raises `P0001` | `NOT RUN` |
| **`STAT-RET-12`** | Runtime tampering with `lifecycle_allowed_transitions` rule table | Attempt `INSERT`/`UPDATE`/`DELETE` on `voyexa_health.lifecycle_allowed_transitions` to inject `[18]->[19]` or drop `requires_statutory_clear` | `42501 permission denied` AND `trg_protect_lifecycle_rules` trigger rejects (`P0001`) | `NOT RUN` |
| **`STAT-RET-13`** | Statutory retention release with active dispute (`dispute_active = true`, `legal_hold = false`) | Dual-control release of sole statutory retention while `dispute_active = true` | Deterministically transitions **`[18]->[15]`** (`EVT_STATUTORY_RETENTION_RELEASED`), NOT `[17]`/`[19]` | `NOT RUN` |
| **`STAT-RET-14`** | Valid end-to-end statutory apply -> dual-control release -> `[17]->[19]` & 13-field audit verification | Apply statutory retention (`[16]->[18]`), execute dual-control release (`[18]->[17]`), execute `[17]->[19]`, inspect `statutory_retention_audit` | Every step increments `state_version`, records all 13 non-PII/non-secret audit fields, clears flag strictly once, and blocks any post-`[19]` change | `NOT RUN` |

---

### 7.3 DEK/KEK Envelope Encryption & Backup Snapshot Conflict (`REAUD-02`)

**Governance Standing:** **Proposed Release 5 Design — Key-Storage Strategy `NOT APPROVED` (`DEC-25`)** pending owner approval and independent security & legal specialist review.

#### Three Distinct Concepts That Must Never Be Conflated
1. **Primary Application-Record Retention:** How long live rows in `voyexa_health.appointment_requests` remain active and queryable in PostgreSQL (governed by jurisdictional law under `DEC-18` and `DEC-26`).
2. **Cryptographic Erasure:** Rendering ciphertext unreadable by irreversibly destroying **every recoverable copy** of the corresponding encryption key (DEK and/or KEK).
3. **Disaster-Recovery (DR) Snapshots:** Point-in-time block/database backups created for infrastructure resilience against corruption or outage—**not** legal retention archives and **not** automatically cleansed by live `DELETE` statements.

#### Explicit Statement of the Snapshot & Wrapped-DEK Conflict
When per-record wrapped DEKs reside *inside the same PostgreSQL row* as the ciphertext and PostgreSQL replicates into immutable DR snapshots, **unexpired DR snapshots retain both the encrypted ciphertext and the wrapped DEK**. Because a shared Cloud KMS Key Encryption Key (KEK) remains active to decrypt unrelated live records, purging the wrapped DEK solely from the live PostgreSQL table does **not** render unexpired DR snapshots undecryptable until those snapshots expire—and **restoring an unexpired DR snapshot CAN restore access to the erased record**.

#### Comparison of Key-Storage Strategies (Pending `DEC-25` — `NOT APPROVED`)

| Strategy Option | Mechanism & Backup / KMS / WAL Scope | What Happens When Keys Are Destroyed & Can Snapshot Restore Recover Data? | Honest Limitations & Governance Standing |
| :--- | :--- | :--- | :--- |
| **Option A: Separate Non-Snapshotted Key Storage** | Ciphertext stored in PostgreSQL (`appointment_requests`); per-record wrapped DEKs stored in an isolated key-vault / key store **strictly excluded from PostgreSQL DR snapshots**, with explicit controls over key-store backups, replicas, exports, WAL/transaction logs, and KMS recovery paths. | **Immediate erasure claim holds ONLY IF zero recoverable DEK copies remain anywhere** (including KMS backups, key-store HA replicas, snapshots, WAL/transaction logs, exports, and crash dumps). If all copies of the record's DEK are eliminated, encrypted rows inside unexpired DB snapshots become **cryptographically unrecoverable noise** upon restore, and **snapshot restore CANNOT restore erased records**. *(If a wrapped DEK leaked into key-store backups/WAL, restore CAN still recover it.)* | **Trade-off:** Loss of the isolated key store without carefully engineered non-stale HA risks permanent data loss for *active, legally held, or statutorily retained* records; auditing backup/WAL exclusion across every replica and export is complex. **Status: `NOT APPROVED` (`DEC-25`)** |
| **Option B: Independent Per-Record / Per-Epoch KMS Key Boundary** | Ciphertext + wrapped DEK encrypted under individual KMS keys or time-bounded epoch KEKs (e.g., per-tenant/per-month KMS key versions), explicitly accounting for **Cloud KMS soft-delete waiting periods (typically 7–30 days), KMS HSM backups, and cross-region key replicas**. | During the Cloud KMS pending-deletion waiting window or while a KMS backup retains key material, **restoring a DB snapshot + cancelling key deletion CAN recover the record**. Only **after** the KMS key/version is irreversibly destroyed across all KMS backups/replicas do DB snapshots become permanently undecryptable on restore. | **Trade-off:** Cloud KMS per-key fees, API quotas, and key-version limits vary by provider (`DEC-11`); destroying a shared epoch KEK destroys decryptability for **all** records in that epoch—including active, legally held, or statutorily retained (`[18]`) rows! **Status: `NOT APPROVED` (`DEC-25`)** |
| **Option C: Honest Snapshot-Expiry Model** | Store wrapped DEKs alongside ciphertext in PostgreSQL under a rotated shared KEK, and **explicitly bound cryptographic erasure completion to verified DR snapshot + WAL archive expiration** rather than claiming instant erasure across backups. | Purging the live PostgreSQL row + wrapped DEK stops live application access immediately, **but DR snapshots retain wrapped DEKs + shared KEK still exists**. **Restoring an unexpired DR snapshot CAN restore access to the erased record** until all DR snapshots and archived WAL segments covering that row expire and are purged (Stage 13). | **Trade-off:** Simplest HA/recovery for legally held and statutory records (`[18]`), **but CANNOT satisfy immediate pre-snapshot-expiry erasure mandates** if regulators treat unexpired snapshots + active KEK as recoverable personal data (`DEC-18`). **Status: `NOT APPROVED` (`DEC-25`)** |

**Mandatory Honest Claim Rule:** VOYEXA must **never** claim cryptographic erasure has occurred if **any** recoverable key copy remains in KMS backups, soft-delete pending windows, read-replicas, WAL logs, exports, or recovery procedures.

#### Complete 14-Stage Envelope Encryption & Retention Lifecycle

1. **Data Generation:** Minimal administrative intake payload assembled in client memory (`[1. Draft]`).
2. **Transit Encryption:** TLS 1.3 payload transmitted to backend API; zero health fields written to HTTP access logs.
3. **DEK Generation:** Cryptographically secure random 256-bit Data Encryption Key (DEK) generated per request record.
4. **KEK Protection:** Master Key Encryption Key (KEK) inside Cloud KMS/HSM wraps the per-record DEK.
5. **Wrapped-Key & Ciphertext Storage (`DEC-25` Dependent):** Ciphertext stored in PostgreSQL; wrapped DEK stored according to approved `DEC-25` boundary (Option A isolated key store vs. Option B/C PostgreSQL/epoch storage).
6. **Key Rotation:** KEK rotated per KMS policy (or per epoch under Option B); active wrapped DEKs re-wrapped without modifying underlying ciphertext.
7. **Access Authorization:** Decryption requires server-side IAM KMS authorization + Gateway-verified Broker & RLS tenant/actor match.
8. **KMS Backups, Replicas, WAL & Exports Accounting:** Infrastructure architecture must inventory every copy of wrapped DEKs and KEKs across Cloud KMS backups, key-store HA replicas, PostgreSQL WAL/PITR archives, database exports, and DR runbooks (`DEC-25`).
9. **Replication & DR Snapshots:** Encrypted PostgreSQL ciphertext replicates to read-replicas and immutable DR snapshot storage (`Sec 7.4`).
10. **Legal Hold & Statutory Guard Check:** Purge daemon verifies state is `[17. Deletion pending]`, `legal_hold = false`, `dispute_active = false`, `statutory_retention_active = false`, zero active `legal_holds`, and zero active `statutory_retentions` prior to any deletion or key destruction.
11. **Deletion Authorization:** Jurisdictional retention expiry (`DEC-18`, `DEC-26`), verified patient erasure request (cleared against holds/statutory bar), or formal dual-approved release (`[18] -> [17]`) queues record in `[17]`.
12. **Key Revocation, Destruction & Row Purge:** Encrypted `admin_payload` overwritten with `'\x'::bytea` tombstone, transition to immutable terminal `[19]` recorded (`EVT_CRYPTO_SHREDDED`) in `appointment_transition_events`, memory buffers zeroed, and DEK/wrapped key destroyed per approved `DEC-25` strategy.
13. **Snapshot Expiry & Recovery Limitations:** Remaining encrypted DB snapshots and WAL archives expire per infrastructure DR schedule (illustrative 30-day planning assumption—not an approved legal period). If an older snapshot is restored after keys are destroyed, erased records remain undecryptable noise (Option A/B post-purge); under Option C, snapshot restoration **can** recover erased records until snapshot expiry.
14. **Verification & Honest Evidence Limits:** Destruction emits an HMAC-signed audit log entry. **Technical Reality Warning:** An HMAC deletion audit record is **NOT proof that deletion occurred**. It proves only that the purge routine ran—it cannot prove every DEK backup/WAL copy was eliminated, nor prove plaintext never leaked into debug logs, crash dumps, browser caches, or external clinic exports.

---

### 7.4 Data Lifecycle, Backup Snapshots & Legal Retention Separation (`REAUD-04` & `FINDING 03`)

| Retention Layer | Purpose & Governing Authority | Relationship to `DEC-18`, `DEC-25`, `DEC-26` & Holds | Illustrative Planning Note |
| :--- | :--- | :--- | :--- |
| **1. Primary Application-Record Retention** | Governs how long active administrative request rows remain queryable in PostgreSQL. | **Must follow jurisdiction-specific legal advice (`DEC-18`, `DEC-26`)**. No universal fixed or invented legal retention period is approved. | Do NOT hardcode arbitrary 30/60/90-day legal retention rules. |
| **2. Patient Deletion Requests** | Handles verified user erasure requests (e.g., GDPR Art. 17 or regional equivalents). | Initiates `[17. Deletion pending]` **only** when `dispute_active = false`, `legal_hold = false`, `statutory_retention_active = false`, and 0 active `legal_holds`/`statutory_retentions` remain. Blocked automatically in `[14]` or `[15]`. | Escalated cleanly into non-terminal `[18]` if a formal legal hold or statutory bar applies. |
| **3. Legal Holds (Dual-Control Release)** | Preserves disputed records (`[14]`/`[15]`), regulatory inquiries, or subpoenaed data intact. | Sets `legal_hold = true` via `legal_holds` `'ACTIVE'` row. Held rows stay in non-terminal `[18]`. **Timer expiry never exits `[18]`.** Exits **only** via two-person gateway-verified WebAuthn MFA release (`compliance_hold_release_requests` + `compliance_hold_release_approvals`) when `statutory_retention_active = false` and zero active `legal_holds`/`statutory_retentions` remain. | Distinct from `statutory_retentions`. |
| **4. Statutory Retention (Governed Legal Restriction — `FINDING 03`)** | Enforces mandatory jurisdictional legal/tax/health-admin retention duties (`DEC-18`, `DEC-26`). | Governed strictly via `statutory_retentions`, `statutory_retention_release_requests`, `statutory_retention_release_approvals`, and append-only 13-field `statutory_retention_audit`. **Any unapproved flip `OLD.statutory_retention_active = true -> false` is blocked by FSM trigger.** Releasing statutory retention preserves active legal holds (`[18]`). | **`REQUIRES JURISDICTIONAL LEGAL REVIEW` (`DEC-18`, `DEC-19`, `DEC-26`).** |
| **5. Disaster-Recovery (DR) Snapshots & WAL Expiration** | Infrastructure resilience against hardware failure, corruption, or regional outage. | **Distinct from statutory retention.** Illustrative **30-day rolling snapshot** assumption in Sec 14 is an *infrastructure planning assumption only*—not an approved legal retention period. | Snapshot & WAL lifetimes must align with `DEC-18`, `DEC-25` & `DEC-26`. |
| **6. Cryptographic Erasure (`[19]`)** | Elimination of **every** recoverable DEK/KEK copy rendering live rows and backups unreadable. | Cannot be claimed if KMS backups, key-vault replicas, WAL logs, or soft-delete windows retain recoverable keys. | Strategy **`NOT APPROVED`** pending `DEC-25` & `DEC-20` security/legal specialist review. |

---

## 8. Healthcare Verification Independence & Commercial Separation

Provider verification is strictly unmonetized and independent of commercial relationships. Paying for SaaS tools, onboarding, or business partnerships has zero influence on verification outcomes, clinical choice, or organic rankings.

### 8.1 Five-Way Separation Architecture

| Separated Domain | Scope & Purpose | Financial Relationship | Influence on Search Ranking & Clinical Display |
| :--- | :--- | :--- | :--- |
| **1. Provider Identity Verification** | Verifies corporate legal entity, physical clinic address, and authorized administrative representative. | **$0.00 (Unmonetized)** — Verification cannot be purchased. | Required baseline gate for portal access; zero ranking boost. |
| **2. Professional / Facility Credential Checks** | Validates medical board registration or national health facility accreditation where applicable in jurisdiction. | **$0.00 (Unmonetized)** — Accreditation checks cannot be bought. | Displays factual verification badge with verification date and source; zero paid elevation. |
| **3. Commercial Subscription (SaaS)** | Optional clinic scheduling sync, intake workflow tools, or analytics dashboard (non-EHR). | Optional transparent B2B SaaS fee (future R5). | **ZERO impact** on organic search ranking, verification status, or badge eligibility. |
| **4. Referral / Partnership Arrangements** | Disclosed B2B partnership or marketing referral agreements where legally permitted. | Transparent provider-paid partnership revenue. | Must be explicitly labeled; **zero impact** on clinical choice, triage, or organic ranking. |
| **5. Search Ranking & Clinical Info** | Relevance, distance, specialty match, language support, and verified data freshness. | Unmonetized algorithmic relevance. | Paid placement (if ever enabled) must sit in clearly labeled `"Sponsored"` slots and **must never displace emergency care or misrepresent clinical quality**. |

### 8.2 Verification Lifecycle Workflow

| Workflow Stage | Who Performs It | Required Evidence | Expiration Policy | Revocation & Handling |
| :--- | :--- | :--- | :--- | :--- |
| **Initial Identity Check** | VOYEXA Verification Operations (trained non-sales team) | Official business registration, government-issued ID of authorized rep, domain/official phone verification. | Reviewed every **12 months**. | Immediate suspension if domain/contact becomes unreachable or fraud suspected. |
| **Credential / Facility Check** | Verification Operations + Official Registry API/Lookup (no automated blind trust) | Official national/state medical license number, ministry of health facility ID, accreditation certificate cross-checked against public register. | Expires on **official license expiry date** or **12 months** (whichever is sooner). | Automatic badge downgrade to `"Unverified / Renewal Pending"` upon expiry; immediate revocation upon regulatory sanction or suspension report. |
| **Audit & Independence** | Compliance & Trust Team (separated from Sales/Partnerships) | Immutable verification audit log recording verifier ID, evidence source URL/hash, timestamp, and decision rationale. | Logs retained per statutory compliance rules (`DEC-18`). | Any attempt by commercial staff to alter verification state triggers automatic security alert and review. |

---

## 9. Database Security, Gateway Registry Procedures, Deterministic CBOR, Ed25519 & 18-Table RLS DDL (`FINDINGS 01–07`)

> **CRITICAL GOVERNANCE & SECURITY NOTICE:**  
> **REFERENCE DESIGN ONLY — REQUIRES SPECIALIST REVIEW — NOT EXECUTED — NOT TESTED — NOT VERIFIED — NOT APPROVED.**  
> Zero PostgreSQL databases exist and zero SQL statements below have been executed. Standard vanilla PostgreSQL + `pgcrypto` does **not** include native asymmetric Ed25519 signature verification. Furthermore, **PostgreSQL role grants alone cannot prove HTTP origin, mTLS identity, or gateway provenance without external network/VPC ACLs, mTLS workload certificates, Cloud IAM DB auth tokens, and dedicated PgBouncer connection pools**. External Enterprise IdP/WebAuthn FIDO2 assertion verification (`FINDING 02`) and jurisdictional statutory retention schedules (`DEC-26`) remain **`NOT OPERATIONAL` / `REQUIRES SPECIALIST REVIEW` / `REQUIRES LEGAL REVIEW`** until `DEC-11`, `DEC-18`–`DEC-20`, `DEC-23`, and `DEC-26`–`DEC-27` are resolved. **Do not claim any cryptographic, RLS, MFA, or statutory-retention control is verified or operational.**

### 9.1 Specific V2.6.6 Defects Eliminated in Version 2.6.7

1. **Gateway Table-Registration Gap Eliminated (`FINDING 01`):** V2.6.6 left `voyexa_cap_verifier_gateway` without a dedicated registration procedure and risked direct `SELECT`/`INSERT`/`UPDATE` exposure. V2.6.7 revokes **all direct table privileges** on `voyexa_cap_verifier_gateway`, routes registration strictly through `SECURITY DEFINER` `gateway_register_capability()` (owned by `voyexa_cap_registry_exec`, `NOLOGIN NOBYPASSRLS`), enforces `trg_protect_registered_capabilities` immutability, and returns strictly non-sensitive `(registered_jti, registered_at)`.
2. **Unregistered Compliance MFA Pathway Eliminated (`FINDING 02`):** V2.6.7 introduces `SECURITY DEFINER` `gateway_register_mfa_assertion()` (owned by `voyexa_mfa_registry_exec`, `NOLOGIN NOBYPASSRLS`), standardizes `compliance_mfa_assertions` at **21 non-secret columns** with harmonized `verified_gateway_id` (zero `verified_by_gateway_id` column typos), rejects raw JWT/SAML/Bearer/PEM prefixes, enforces `trg_protect_registered_mfa_assertions`, and checks all **7 Officer A vs B separation dimensions** (adding distinct `auth_event_id`).
3. **Pipe-Delimited Canonical Payload Ambiguity Eliminated (`FINDING 03`):** V2.6.7 replaces pipe concatenation with **`VOYEXA-CAP-V2` RFC 8949 Core Deterministic CBOR** (16-entry integer-keyed map `0xb0`, explicit `0xf6` nullability) via shared pure-SQL `encode_cbor_uint()`, `encode_cbor_tstr_or_null()`, and `build_canonical_cap_v2()`, verified with offline vectors `TV-01`, `TV-02`, and `TV-03`.
4. **Signature Algorithm & SPKI Encoding Ambiguity Eliminated (`FINDING 04` / `DEC-27`):** V2.6.7 standardizes strictly on **`ED25519` PureEdDSA** with 44-byte RFC 8410 SPKI header (`\x302a300506032b6570032100`) and 64-byte raw signatures, marking `ECDSA_P256_SHA256` explicitly **`DISABLED / FUTURE-ONLY`** across DB `CHECK` constraints and **`DEC-27`**.
5. **Missing Per-Table RLS & Role Permission Documentation Fixed (`FINDING 05`):** V2.6.7 documents all **18 tables in `voyexa_health`** individually across all **9 secretless roles** in a 10-column Permission & RLS Coverage Matrix (including technical rationales for all non-RLS tables) alongside an **11-row Procedure/Broker Permission & Bypass Matrix**.
6. **Compliance Lock-Order Drift & SCIM Revocation Race Fixed (`FINDING 06`):** V2.6.7 unifies compliance, hold, and statutory-retention concurrency under one **Global Lock Order (`Levels 1–6`)**, inserting **Level 2 (`compliance_officers ORDER BY officer_id ASC FOR KEY SHARE`)** before capability/MFA/hold/retention/appointment locks.
7. **Evidence Register & Test Traceability Expanded (`FINDING 07`):** V2.6.7 upgrades Sec 9.4 into a unified **116-test, 11-column Security Auditability & Evidence Register** (`40` new V2.6.7 tests + `76` preserved V2.6.6 tests, ALL strictly `NOT RUN`).

---

### 9.2 Architectural Evaluation, Canonical `VOYEXA-CAP-V2` Standard & 18-Table Permission/RLS Matrices

#### 9.2.0 Option A vs. Option B Cryptographic Boundary Evaluation (`FINDINGS 01, 03 & 04`)

| Evaluation Criterion | Option A: Off-DB Verifier Gateway + Gateway-Only Registry & Brokers *(Selected Reference Design)* | Option B: Audited DB-Side Asymmetric Verification (`pgsodium` Extension Inside PostgreSQL) |
| :--- | :--- | :--- |
| **Cryptographic Primitive Execution** | Verifies **PureEdDSA (`ED25519` ONLY — RFC 8032)** over raw `VOYEXA-CAP-V2` deterministic CBOR bytes **off-DB** in an isolated gateway (`BoringSSL` / Node `crypto.verify` / `libsodium`) against pathway `*_broker_public_keys` (`44-byte` RFC 8410 SPKI). | Verifies **`ED25519` ONLY** inside PostgreSQL (`extensions.crypto_sign_verify_detached`) via audited C extension `pgsodium` over the exact same `build_canonical_cap_v2()` CBOR bytes. |
| **Gateway Capability & MFA Registration (`FINDINGS 01 & 02`)** | Gateway holds **0 direct table privileges**; writes solely through `SECURITY DEFINER` `gateway_register_capability()` (`voyexa_cap_registry_exec`) and `gateway_register_mfa_assertion()` (`voyexa_mfa_registry_exec`), both immutable after insert. | Same `gateway_register_capability()` / `gateway_register_mfa_assertion()` registry architecture preserves separation if DB adds `pgsodium` verification later. |
| **Algorithm Standardization (`FINDING 04` / `DEC-27`)** | **`ED25519` ONLY** active in V2.6.7; **`ECDSA_P256_SHA256` explicitly `DISABLED / FUTURE-ONLY`** across DB constraints, SPKI checks (`302a300506032b6570032100`), and test vectors. | `ED25519` aligns natively with `pgsodium`; `ECDSA_P256_SHA256` remains `DISABLED / FUTURE-ONLY` (`DEC-27`). |
| **Canonical Payload Standard (`FINDING 03`)** | Single pure-SQL + gateway shared **`VOYEXA-CAP-V2` RFC 8949 Core Deterministic CBOR** 16-entry map (`0xb0`, integer keys `0..15`, `0xf6` nulls) replacing ambiguous pipe strings (`TV-01`–`TV-03`). | Uses identical `build_canonical_cap_v2()` bytes inside SQL, removing any canonicalization drift between Option A and Option B. |
| **Honest Limitations & Governance Status** | Vanilla PostgreSQL + `pgcrypto` lacks native Ed25519 verification; SQL grants alone cannot prove HTTP origin without VPC ACLs, mTLS workload SANs, IAM DB auth tokens, and dedicated PgBouncer pools. **Status: `DOCUMENTED` / `TECHNICALLY PLAUSIBLE` / `NOT APPROVED` / `REQUIRES SPECIALIST REVIEW`.** | Managed Cloud SQL / RDS `pgsodium` availability unconfirmed (`DEC-11`); requires formal C-extension security review (`DEC-20`). **Status: `NOT APPROVED` Alternative.** |

> **Mandatory Selection & Non-Bypass Principle:** V2.6.7 retains **Option A** (`NOT APPROVED` / `REQUIRES SPECIALIST REVIEW`) with **zero direct table privileges** for `voyexa_cap_verifier_gateway`, `voyexa_web_role`, and `voyexa_compliance_review`, alongside **`ED25519`-only PureEdDSA** and **`VOYEXA-CAP-V2` deterministic CBOR**. Option B (`pgsodium`) remains an unapproved future defense-in-depth alternative (`DEC-11`, `DEC-20`).

#### 9.2.1 Complete Procedure/Broker Matrix (11 Rows) & 18-Table, 9-Role Permission & RLS Matrix

**Part A — Gateway Registry, Broker & Shared Helper Functions (`11` Rows):**

| Function (`voyexa_health.*`) | Function Owner (`OWNER`) | `SECURITY` & `search_path` | Who Has `EXECUTE`? | `web_role` & `compliance_review` | Tables Touched & Row Locks / RLS | Bypass, Atomicity & Failure Handling |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `gateway_register_capability` | `voyexa_cap_registry_exec` (`NOLOGIN`, `NOBYPASSRLS`) | `SECURITY DEFINER`; `SET search_path = pg_catalog, extensions` | **`voyexa_cap_verifier_gateway` ONLY** (`PUBLIC` revoked) | **DENIED (`REVOKE ALL` -> `42501`)** | `INSERT`/`SELECT` `broker_capabilities` (`cap_registry_gateway_*` RLS); `SELECT` `*_broker_public_keys` | Enforces `<=60s` lifetime, `<=5s` skew, `VOYEXA-CAP-V2` `build_canonical_cap_v2()` SHA-256 match, `ED25519` key & revocation check, unique `jti`, immutable trigger; returns non-sensitive `(registered_jti, registered_at)`. |
| `gateway_register_mfa_assertion` | `voyexa_mfa_registry_exec` (`NOLOGIN`, `NOBYPASSRLS`) | `SECURITY DEFINER`; `SET search_path = pg_catalog, extensions` | **`voyexa_cap_verifier_gateway` ONLY** (`PUBLIC` revoked) | **DENIED (`REVOKE ALL` -> `42501`)** | `INSERT`/`SELECT` `compliance_mfa_assertions` (`mfa_registry_*` RLS); `SELECT` `compliance_officers` | Rejects raw `eyJ`/`Bearer `/`SAML`/`-----BEGIN` tokens, enforces `<=300s` expiry, checks `ACTIVE` officer & `identity_subject`, unique `(idp_issuer, assertion_nonce)`, 32-byte digest, immutable trigger; returns `(registered_assertion_id, verified_at)`. |
| `broker_list_clinic_appointments` | `voyexa_clinic_broker_exec` (`NOLOGIN`, `NOBYPASSRLS`) | `SECURITY DEFINER`; `SET search_path = pg_catalog, extensions` | **`voyexa_cap_verifier_gateway` ONLY** (`PUBLIC` revoked) | **DENIED (`REVOKE ALL` -> `42501`)** | `clinic_broker_public_keys`, `broker_capabilities` (`CLINIC` RLS), `appointment_requests` (`clinic_rw_policy` `[2..16]`) | Consumes single-use `jti`, rebuilds `VOYEXA-CAP-V2` CBOR, verifies `ED25519` key & `verified_gateway_id` attestation, enforces `is_local=true` clinic GUC. |
| `broker_list_patient_appointments` | `voyexa_patient_broker_exec` (`NOLOGIN`, `NOBYPASSRLS`) | `SECURITY DEFINER`; `SET search_path = pg_catalog, extensions` | **`voyexa_cap_verifier_gateway` ONLY** (`PUBLIC` revoked) | **DENIED (`REVOKE ALL` -> `42501`)** | `patient_broker_public_keys`, `broker_capabilities` (`PATIENT` RLS), `appointment_requests` (`patient_rw_policy` `[2..17]`) | Consumes single-use `jti`, rebuilds `VOYEXA-CAP-V2` CBOR, enforces `patient_user_id` GUC & blocks cross-patient reads. |
| `broker_compliance_inspect_case` | `voyexa_compliance_broker_exec` (`NOLOGIN`, `NOBYPASSRLS`) | `SECURITY DEFINER`; `SET search_path = pg_catalog, extensions` | **`voyexa_cap_verifier_gateway` ONLY** (`PUBLIC` revoked) | **DENIED (`REVOKE ALL` -> `42501`)** | `compliance_officers` (`FOR KEY SHARE`), `broker_capabilities`, `compliance_mfa_assertions`, `compliance_case_assignments` (RLS), `appointment_requests`, `compliance_access_audit` | Locks officer `FOR KEY SHARE`, consumes cap + MFA assertion, checks `VOYEXA-CAP-V2` CBOR with `target_id=request_id`, appends audit. |
| `broker_compliance_request_hold_release` | `voyexa_compliance_broker_exec` (`NOLOGIN`, `NOBYPASSRLS`) | `SECURITY DEFINER`; `SET search_path = pg_catalog, extensions` | **`voyexa_cap_verifier_gateway` ONLY** (`PUBLIC` revoked) | **DENIED (`REVOKE ALL` -> `42501`)** | `compliance_officers` (`FOR KEY SHARE`), `legal_holds` (`FOR UPDATE`), `compliance_hold_release_requests`, `compliance_access_audit` | Officer A Step 1 only; records `requester_idp_session_id` & `requester_auth_event_id`; cannot release hold alone. |
| `broker_compliance_approve_hold_release` | `voyexa_compliance_broker_exec` (`NOLOGIN`, `NOBYPASSRLS`) | `SECURITY DEFINER`; `SET search_path = pg_catalog, extensions` | **`voyexa_cap_verifier_gateway` ONLY** (`PUBLIC` revoked) | **DENIED (`REVOKE ALL` -> `42501`)** | Unified Lock Order Levels 1–6 across `release_requests`, `compliance_officers`, `capabilities`/`MFA`, `legal_holds`, `statutory_retentions`, `appointment_requests` | Enforces all 7 Officer A != B dimensions, locks both officers `ORDER BY officer_id ASC FOR KEY SHARE`, verifies `VOYEXA-CAP-V2` `target_id=release_request_id`, routes `[18]->[18]/[15]/[17]`. |
| `broker_apply_statutory_retention` | `voyexa_compliance_broker_exec` (`NOLOGIN`, `NOBYPASSRLS`) | `SECURITY DEFINER`; `SET search_path = pg_catalog, extensions` | **`voyexa_cap_verifier_gateway` ONLY** (`PUBLIC` revoked) | **DENIED (`REVOKE ALL` -> `42501`)** | `compliance_officers` (`FOR KEY SHARE`), `appointment_requests` (`FOR UPDATE`), `statutory_retentions`, `statutory_retention_audit` | Places `'ACTIVE'` statutory retention, quarantines row to `[18]` via FSM trigger, logs 13-field `statutory_retention_audit`. |
| `broker_request_statutory_retention_release` | `voyexa_compliance_broker_exec` (`NOLOGIN`, `NOBYPASSRLS`) | `SECURITY DEFINER`; `SET search_path = pg_catalog, extensions` | **`voyexa_cap_verifier_gateway` ONLY** (`PUBLIC` revoked) | **DENIED (`REVOKE ALL` -> `42501`)** | `compliance_officers` (`FOR KEY SHARE`), `statutory_retentions` (`FOR UPDATE`), `statutory_retention_release_requests`, `statutory_retention_audit` | Officer A Step 1 only; binds `jurisdiction_code`, `legal_basis_ref`, `authority_scope`, `release_authority_ref`, `idp_session_id` & `auth_event_id`. |
| `broker_approve_statutory_retention_release` | `voyexa_compliance_broker_exec` (`NOLOGIN`, `NOBYPASSRLS`) | `SECURITY DEFINER`; `SET search_path = pg_catalog, extensions` | **`voyexa_cap_verifier_gateway` ONLY** (`PUBLIC` revoked) | **DENIED (`REVOKE ALL` -> `42501`)** | Unified Lock Order Levels 1–6 across `statutory_retention_release_requests`, `compliance_officers`, `capabilities`/`MFA`, `statutory_retentions`, `legal_holds`, `appointment_requests` | Enforces all 7 Officer A != B dimensions, preserves `[18]` if other statutory bars or `legal_hold` remain, appends 13-field `statutory_retention_audit`. |
| `safe_ctx_uuid`, `encode_cbor_uint`, `encode_cbor_tstr_or_null`, `build_canonical_cap_v2` | `voyexa_migrator_owner` (`NOLOGIN`, `NOBYPASSRLS`) | `SECURITY INVOKER` (`IMMUTABLE`/`STABLE`); `SET search_path = pg_catalog` | Internal registry & broker owner roles ONLY | **DENIED (`REVOKE ALL` -> `42501`)** | Pure deterministic computation; zero table reads/writes | Shared pure-SQL `VOYEXA-CAP-V2` CBOR encoder guaranteeing 100% canonical parity across `gateway_register_capability()` and all 8 brokers. |

**Part B — Complete 18-Table, 9-Role Permission & RLS Coverage Matrix (10 Columns, 18 Individual Rows):**

| Table Name (All 18 Tables) | Table Owner | Roles with Privileges | `SELECT` Privileges | `INSERT` Privileges | `UPDATE` Privileges | `DELETE` Privileges | RLS Status & Policy Count/Names | Scope Enforcement Boundary | Audit Trail Requirement | Technical Reason & Policy Rationale |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1. `voyexa_health.broker_capabilities` | `voyexa_migrator_owner` | Gateway writes via `voyexa_cap_registry_exec` (`gateway_register_capability`); Pathway brokers read/consume via `*_broker_exec` | `SELECT`, `INSERT` (`cap_registry_exec`); `SELECT`, `UPDATE` (`clinic`/`patient`/`compliance_broker_exec`) | `INSERT` (`cap_registry_exec` ONLY) | `UPDATE` `consumed_at`/`revoked_at` ONLY (`broker_exec`) | NONE (`trg_protect_registered_capabilities` blocks `DELETE`) | **ENABLED & FORCED** (5 scoped policies: `cap_registry_gateway_insert`, `cap_registry_gateway_select`, `clinic_cap_policy`, `patient_cap_policy`, `compliance_cap_policy`) | Gateway insert requires `verified_by_gateway=true`, `VOYEXA-CAP-V2`, `ED25519`; broker read/update scoped strictly by `actor_type` | Audit via referenced `compliance_access_audit` / `statutory_retention_audit` & `appointment_transition_events`; registered cap attributes immutable | **RLS ENABLED & FORCED** — enforces cross-pathway isolation while letting `gateway_register_capability()` insert verified capabilities. |
| 2. `voyexa_health.appointment_requests` | `voyexa_migrator_owner` | `voyexa_clinic_broker_exec`, `voyexa_patient_broker_exec`, `voyexa_compliance_broker_exec` | `SELECT` via `broker_exec` ONLY (0 web/gateway grants) | `INSERT` via `clinic`/`patient_broker_exec` ONLY (FSM enforces `[2]`) | `UPDATE` via `broker_exec` ONLY (FSM trigger enforces 19 states & holds) | NONE (`enforce_complete_lifecycle_fsm` blocks physical `DELETE`) | **ENABLED & FORCED** (`clinic_rw_policy`, `patient_rw_policy`, `compliance_hold_policy`) | Clinic: `actor='CLINIC'` + `app.current_clinic_id` + `[2..16]`; Patient: `actor='PATIENT'` + `app.current_user_id` + `[2..17]`; Compliance: active assignment + `case_id` + hold/dispute/statutory | Every mutation appends `appointment_transition_events` + compliance/statutory audit | **RLS ENABLED & FORCED** — primary patient & tenant isolation boundary for healthcare intake records. |
| 3. `voyexa_health.compliance_officers` | `voyexa_migrator_owner` | `voyexa_compliance_broker_exec`, `voyexa_mfa_registry_exec` (`gateway_register_mfa_assertion` lookup ONLY) | `SELECT` ONLY (`compliance_broker_exec` & `mfa_registry_exec`) | NONE at runtime (migrator/SCIM admin path outside runtime pools — `DEC-23`) | NONE at runtime (SCIM/admin role updates status outside broker pools) | NONE (0 `DELETE` privileges) | **DISABLED (No RLS)** | Checked explicitly inside `broker_*` / `gateway_register_mfa_assertion()` via `officer_id` & `identity_subject` | SCIM/IdP officer status updates must emit external IAM & DB admin audit trail (`DEC-23`) | **TECHNICAL REASON FOR NO RLS:** Non-patient officer directory contains zero tenant/patient data; both Officer A and Officer B must be queried and locked `ORDER BY officer_id ASC FOR KEY SHARE` before Officer B's single-officer GUC is bound; protected by total `REVOKE ALL` from `PUBLIC`/web/compliance_review/gateway. |
| 4. `voyexa_health.compliance_mfa_assertions` | `voyexa_migrator_owner` | Gateway writes via `voyexa_mfa_registry_exec`; Compliance consumes via `voyexa_compliance_broker_exec` | `SELECT`, `INSERT` (`mfa_registry_exec`); `SELECT`, `UPDATE` (`compliance_broker_exec`) | `INSERT` (`mfa_registry_exec` ONLY) | `UPDATE` `consumed_at` ONLY (`compliance_broker_exec`; `trg_protect_registered_mfa_assertions`) | NONE (`trg_protect_registered_mfa_assertions` blocks `DELETE`) | **ENABLED & FORCED** (`mfa_registry_insert`, `mfa_registry_select`, `compliance_mfa_policy`) | Broker `SELECT`/`UPDATE` strictly requires `actor='COMPLIANCE'`, `app.current_officer_id`, `app.current_compliance_scope_id` | Non-secret `assertion_id` & `capability_jti` logged in `compliance_access_audit`; zero raw tokens stored | **RLS ENABLED & FORCED** — isolates Officer A and Officer B MFA assertions by `officer_id` and `case_id` during broker consumption. |
| 5. `voyexa_health.compliance_case_assignments` | `voyexa_migrator_owner` | `voyexa_compliance_broker_exec` ONLY | `SELECT` (`compliance_broker_exec`) | NONE at runtime (governed admin assignment outside runtime) | NONE at runtime | NONE | **ENABLED & FORCED** (`compliance_assign_policy`) | Requires `actor='COMPLIANCE'`, `app.current_officer_id`, `app.current_compliance_scope_id`, `app.current_compliance_purpose`, `revoked_at IS NULL`, `expires_at > now` | Authorizes case inspection, hold/statutory release & `compliance_hold_policy` row visibility | **RLS ENABLED & FORCED** — prevents any officer from reading or acting on unassigned `case_id` or unauthorized `purpose_code`. |
| 6. `voyexa_health.legal_holds` | `voyexa_migrator_owner` | `voyexa_compliance_broker_exec` ONLY | `SELECT`, `UPDATE` (`compliance_broker_exec`) | NONE in V2.6.7 sample (placement via governed compliance broker) | `UPDATE` `hold_status='RELEASED'`, `released_at` ONLY during dual-control hold release | NONE | **DISABLED (No RLS)** | Accessed strictly after Level 1–3 compliance auth + case assignment; `enforce_complete_lifecycle_fsm` reads all active rows as owner | Hold release events recorded in `compliance_access_audit` & `appointment_transition_events` | **TECHNICAL REASON FOR NO RLS:** (1) `enforce_complete_lifecycle_fsm()` counts ALL `ACTIVE` holds per `appointment_request_id` regardless of officer scope; (2) pre-release checks must detect overlapping active holds from other cases; protected by `REVOKE ALL` from `PUBLIC`/web/compliance_review/gateway and sole `broker_exec` access. |
| 7. `voyexa_health.compliance_hold_release_requests` | `voyexa_migrator_owner` | `voyexa_compliance_broker_exec` ONLY | `SELECT`, `INSERT`, `UPDATE` (`compliance_broker_exec`) | `INSERT` (Step 1 Officer A broker) | `UPDATE` `status='APPROVED_EXECUTED'`, `resolved_at` (Step 2 Officer B broker) | NONE | **DISABLED (No RLS)** | Officer B reads `v_req` by `release_request_id` BEFORE `case_id` GUC is set, then validates Officer B assignment & 7-dim Officer A != B separation | Step 1 & Step 2 logged in `compliance_access_audit` | **TECHNICAL REASON FOR NO RLS:** Step 2 approval broker looks up pending `release_request_id` BEFORE knowing `case_id` to bind `app.current_compliance_scope_id`, and Officer B must read Officer A's requester metadata to enforce 7-dimension separation; isolated via `SECURITY DEFINER` `compliance_broker_exec` + `REVOKE ALL`. |
| 8. `voyexa_health.compliance_hold_release_approvals` | `voyexa_migrator_owner` | `voyexa_compliance_broker_exec` ONLY | `SELECT`, `INSERT` (`compliance_broker_exec`) | `INSERT` (Step 2 Officer B broker ONLY) | NONE (append-only decision) | NONE | **DISABLED (No RLS)** | Requires completed Step 1 request + 7-dim Officer B verification + `UNIQUE(release_request_id)` | Mirrored into `compliance_access_audit` & checked by `enforce_complete_lifecycle_fsm` | **TECHNICAL REASON FOR NO RLS:** Approval proof ledger queried globally by `enforce_complete_lifecycle_fsm()` across officers to verify distinct Officer A vs B; protected by `REVOKE ALL` from all login roles. |
| 9. `voyexa_health.statutory_retentions` | `voyexa_migrator_owner` | `voyexa_compliance_broker_exec` ONLY | `SELECT`, `INSERT`, `UPDATE` (`compliance_broker_exec`) | `INSERT` (`broker_apply_statutory_retention`) | `UPDATE` `retention_status='RELEASED'`, `released_at` (Step 2 Officer B broker) | NONE | **DISABLED (No RLS)** | Accessed solely after active officer, MFA assertion, and case assignment verification | Every placement & release appends 13-field `statutory_retention_audit` | **TECHNICAL REASON FOR NO RLS:** Overlapping multi-jurisdiction statutory retentions on an `appointment_request_id` must be counted completely by `enforce_complete_lifecycle_fsm()` and purge pre-checks; RLS could hide an active bar from another case/jurisdiction; secured via `REVOKE ALL` + `SECURITY DEFINER` broker. |
| 10. `voyexa_health.statutory_retention_release_requests` | `voyexa_migrator_owner` | `voyexa_compliance_broker_exec` ONLY | `SELECT`, `INSERT`, `UPDATE` (`compliance_broker_exec`) | `INSERT` (Step 1 Officer A statutory broker) | `UPDATE` `status='APPROVED_EXECUTED'`, `resolved_at` (Step 2 Officer B broker) | NONE | **DISABLED (No RLS)** | Locked `FOR UPDATE` at Unified Lock Order Level 1 prior to setting Officer B's `case_id` GUC | Logged in `statutory_retention_audit` (13 non-PII fields) | **TECHNICAL REASON FOR NO RLS:** Identical to `compliance_hold_release_requests` — Officer B looks up `release_request_id` to derive `case_id` and compare Officer A's `idp_session_id`/`auth_event_id`/`jti` before setting Officer B's case scope; isolated by `REVOKE ALL` + `compliance_broker_exec`. |
| 11. `voyexa_health.statutory_retention_release_approvals` | `voyexa_migrator_owner` | `voyexa_compliance_broker_exec` ONLY | `SELECT`, `INSERT` (`compliance_broker_exec`) | `INSERT` (Step 2 Officer B statutory broker ONLY) | NONE (append-only decision) | NONE | **DISABLED (No RLS)** | Enforces `UNIQUE(release_request_id)`, `UNIQUE(approver_capability_jti)`, `UNIQUE(approver_assertion_id)` | Verified by `enforce_complete_lifecycle_fsm` & logged in `statutory_retention_audit` | **TECHNICAL REASON FOR NO RLS:** Global dual-control proof table read by `enforce_complete_lifecycle_fsm()` during `statutory_retention_active` clearance; unreachable from any login role. |
| 12. `voyexa_health.statutory_retention_audit` | `voyexa_migrator_owner` | `voyexa_compliance_broker_exec` (`INSERT` ONLY) | NONE (runtime/gateway have ZERO `SELECT`) | `INSERT` ONLY (`compliance_broker_exec`) | NONE (`trg_protect_statutory_audit` raises `P0001`) | NONE (`trg_protect_statutory_audit` raises `P0001`) | **DISABLED (No RLS)** | Executed solely inside `compliance_broker_exec` after capability + MFA verification | Is the canonical 13-field non-PII/non-secret statutory retention audit log | **TECHNICAL REASON FOR NO RLS:** Append-only write-only compliance ledger with ZERO runtime `SELECT` grants, protected by `trg_protect_statutory_audit` (`UPDATE`/`DELETE` blocked) and dedicated audit-reader governance outside runtime pools. |
| 13. `voyexa_health.compliance_access_audit` | `voyexa_migrator_owner` | `voyexa_compliance_broker_exec` (`INSERT` ONLY) | NONE (runtime/gateway have ZERO `SELECT`) | `INSERT` ONLY (`compliance_broker_exec`) | NONE (`trg_protect_compliance_audit` raises `P0001`) | NONE (`trg_protect_compliance_audit` raises `P0001`) | **DISABLED (No RLS)** | Executed solely inside `compliance_broker_exec` after capability + MFA verification | Is the canonical non-PII/non-secret compliance access & hold-release audit log | **TECHNICAL REASON FOR NO RLS:** Append-only write-only compliance ledger with ZERO runtime `SELECT` grants, protected by `trg_protect_compliance_audit` (`UPDATE`/`DELETE` blocked) and audited outside runtime app pools. |
| 14. `voyexa_health.clinic_broker_public_keys` | `voyexa_migrator_owner` | `voyexa_cap_registry_exec` (`SELECT`), `voyexa_clinic_broker_exec` (`SELECT`) | `SELECT` ONLY (`cap_registry_exec`, `clinic_broker_exec`) | NONE at runtime (KMS/admin rotation pipeline) | NONE at runtime | NONE | **DISABLED (No RLS)** | Verified against `pathway_scope='CLINIC'`, `key_alg='ED25519'`, 44-byte RFC 8410 SPKI header, `valid_from`/`valid_until`, `revoked_at IS NULL` | Public SPKI keys only; zero private/symmetric secrets stored; rotations audited via KMS logs | **TECHNICAL REASON FOR NO RLS:** Non-tenant clinic-pathway cryptographic public keys isolated physically from Patient/Compliance key tables via per-table `GRANT SELECT`. |
| 15. `voyexa_health.patient_broker_public_keys` | `voyexa_migrator_owner` | `voyexa_cap_registry_exec` (`SELECT`), `voyexa_patient_broker_exec` (`SELECT`) | `SELECT` ONLY (`cap_registry_exec`, `patient_broker_exec`) | NONE at runtime (KMS/admin rotation pipeline) | NONE at runtime | NONE | **DISABLED (No RLS)** | Verified against `pathway_scope='PATIENT'`, `key_alg='ED25519'`, 44-byte RFC 8410 SPKI header, `valid_from`/`valid_until`, `revoked_at IS NULL` | Public SPKI keys only; zero private/symmetric secrets stored; rotations audited via KMS logs | **TECHNICAL REASON FOR NO RLS:** Non-tenant patient-pathway cryptographic public keys isolated physically from Clinic/Compliance key tables via per-table `GRANT SELECT`. |
| 16. `voyexa_health.compliance_broker_public_keys` | `voyexa_migrator_owner` | `voyexa_cap_registry_exec` (`SELECT`), `voyexa_compliance_broker_exec` (`SELECT`) | `SELECT` ONLY (`cap_registry_exec`, `compliance_broker_exec`) | NONE at runtime (KMS/admin rotation pipeline) | NONE at runtime | NONE | **DISABLED (No RLS)** | Verified against `pathway_scope='COMPLIANCE'`, `key_alg='ED25519'`, 44-byte RFC 8410 SPKI header, `valid_from`/`valid_until`, `revoked_at IS NULL` | Public SPKI keys only; zero private/symmetric secrets stored; rotations audited via KMS logs | **TECHNICAL REASON FOR NO RLS:** Non-tenant compliance-pathway cryptographic public keys isolated physically from Clinic/Patient key tables via per-table `GRANT SELECT`. |
| 17. `voyexa_health.lifecycle_allowed_transitions` | `voyexa_migrator_owner` | `clinic`/`patient`/`compliance_broker_exec` + `enforce_complete_lifecycle_fsm()` | `SELECT` ONLY | NONE (`trg_protect_lifecycle_rules` raises `P0001`) | NONE (`trg_protect_lifecycle_rules` raises `P0001`) | NONE (`trg_protect_lifecycle_rules` raises `P0001`) | **DISABLED (No RLS)** | Every `appointment_requests` `UPDATE` must match `(source_state, event_code, destination_state, actor_type)` | Static immutable FSM rule catalog; runtime edits rejected with `42501` + `P0001` | **TECHNICAL REASON FOR NO RLS:** Global platform-wide immutable 19-state FSM rule catalog containing zero tenant or patient data; protected by `REVOKE ALL` and `trg_protect_lifecycle_rules`. |
| 18. `voyexa_health.appointment_transition_events` | `voyexa_migrator_owner` | `clinic`/`patient`/`compliance_broker_exec` | `SELECT`, `INSERT` (`broker_exec` ONLY) | `INSERT` (after state transition) | NONE (`trg_protect_transition_events` raises `P0001`) | NONE (`trg_protect_transition_events` raises `P0001`) | **DISABLED (No RLS)** | Enforces `UNIQUE(capability_jti)` anti-replay ledger across all state transitions | Append-only FSM transition history ledger | **TECHNICAL REASON FOR NO RLS:** Anti-replay JTI uniqueness & transition ledger checked globally without tenant filter leaks because runtime roles have ZERO direct `SELECT` (only `SECURITY DEFINER` brokers write/read); protected by `trg_protect_transition_events`. |

**Role-Wide Pool, `USAGE` & External Provenance Warning (`9` Secretless Roles):**
* **4 Login Roles (`0` SQL `PASSWORD` literals):** `voyexa_migrator_owner` (DDL owner, `NOBYPASSRLS`), `voyexa_web_role` (`0` direct table grants, `0` registry/broker `EXECUTE`), `voyexa_compliance_review` (`0` direct table grants, `0` registry/broker `EXECUTE`), and `voyexa_cap_verifier_gateway` (`USAGE` on `voyexa_health`, **`0` direct table `SELECT`/`INSERT`/`UPDATE`/`DELETE` grants**, sole `EXECUTE` on the 2 gateway registration functions + 8 broker functions).
* **5 Internal `NOLOGIN NOBYPASSRLS` Definer Roles:** `voyexa_cap_registry_exec`, `voyexa_mfa_registry_exec`, `voyexa_clinic_broker_exec`, `voyexa_patient_broker_exec`, and `voyexa_compliance_broker_exec`.
* **External Provenance Warning:** PostgreSQL role grants alone cannot prove HTTP origin or gateway identity if another container held gateway credentials; VPC security-group ACLs, SPIFFE/X.509 mTLS workload identity, Cloud IAM DB auth, and isolated PgBouncer pools running `DISCARD ALL` are mandatory external controls (`REQUIRES SPECIALIST REVIEW` — `DEC-20`).

---

#### 9.2.2 Eighteen Capability Integrity Controls, `VOYEXA-CAP-V2` Deterministic CBOR, `ED25519` SPKI (`DEC-27`) & Verified Test Vectors (`TV-01`–`TV-03`)

*Classification: **`DOCUMENTED` / `TECHNICALLY PLAUSIBLE` / `REQUIRES SPECIALIST REVIEW` / `NOT TESTED`**.*

| # | Capability Integrity Control | Authoritative V2.6.7 Specification |
| :--- | :--- | :--- |
| 1 | **Trusted Issuance Authority** | External Trusted Capability Issuer issues `VOYEXA-CAP-V2` tokens only after verifying `HttpOnly` JWT session, RBAC role, `compliance_case_assignments`, and (for privileged healthcare/compliance actions) WebAuthn AAL3 step-up. |
| 2 | **KMS/HSM Private Key Isolation** | `ED25519` private signing keys reside exclusively inside Cloud KMS / FIPS 140-3 HSM. Zero private or symmetric capability secrets exist in application containers or PostgreSQL. |
| 3 | **`VOYEXA-CAP-V2` RFC 8949 Deterministic CBOR (`FINDING 03`)** | Signed canonical payload is a fixed 16-entry CBOR map (`0xb0`, keys `0..15` ascending, explicit `0xf6` nulls, lowercase UUIDs, UTF-8 byte lengths, minimal `uint` encoding) generated deterministically by `build_canonical_cap_v2()`. |
| 4 | **`ED25519`-Only Asymmetric Public Keys (`FINDING 04` / `DEC-27`)** | `*_broker_public_keys` and `broker_capabilities` enforce `CHECK (key_alg = 'ED25519')`, `44-byte` RFC 8410 SPKI header `\x302a300506032b6570032100`, and `64-byte` raw PureEdDSA signatures; `ECDSA_P256_SHA256` is `DISABLED / FUTURE-ONLY`. |
| 5 | **Strict Off-DB PureEdDSA Verification (Option A)** | `voyexa_cap_verifier_gateway` verifies raw PureEdDSA signature directly over un-hashed canonical CBOR bytes using pathway SPKI public keys before calling `gateway_register_capability()`. |
| 6 | **Dedicated Gateway Registration Procedure (`FINDING 01`)** | `voyexa_cap_verifier_gateway` holds **zero** direct table grants (`SELECT`/`INSERT`/`UPDATE`/`DELETE`) and registers verified capabilities solely via `SECURITY DEFINER` `gateway_register_capability()` (owner `voyexa_cap_registry_exec`). |
| 7 | **Registered Capability Immutability (`FINDING 01`)** | `trg_protect_registered_capabilities` rejects `DELETE` and prevents mutating any registered capability attribute post-insert, allowing strictly write-once `NULL -> timestamp` transitions on `consumed_at` and `revoked_at`. |
| 8 | **Strict Broker `EXECUTE` Isolation** | `PUBLIC`, `voyexa_web_role`, and `voyexa_compliance_review` hold **zero** `EXECUTE` permissions on `gateway_register_*` and ALL 8 `broker_*` functions; only `voyexa_cap_verifier_gateway` may execute them. |
| 9 | **SHA-256 Digest & Canonical Parity Check** | Both `gateway_register_capability()` and all 8 `broker_*` functions recompute `build_canonical_cap_v2()`, verify exact `payload_sha256` equality, and check exact `sig_sha256` (`32-byte` SHA-256) equality against the registered capability. |
| 10 | **Pathway-Scoped Key Lookup** | Clinic lookups query only `clinic_broker_public_keys`; Patient lookups query only `patient_broker_public_keys`; Compliance lookups query only `compliance_broker_public_keys`, enforcing `revoked_at IS NULL AND valid_from <= now AND valid_until > now`. |
| 11 | **Short-Lived Expiry & Clock Skew** | Capabilities expire strictly within `<= 60 seconds` (`expires_at - issued_at <= 60s`), with `issued_at <= now + 5s` clock-skew tolerance checked at gateway, registration, and broker execution. |
| 12 | **Two-Level Instant Revocation & Monotonic Rotation** | Per-token revocation sets `revoked_at` write-once; key compromise revokes `*_broker_public_keys.revoked_at` and gateway CRL; normal rotation increments `key_version` monotonically under overlapping `(valid_from, valid_until)` windows. |
| 13 | **Atomic Single-Use Replay Lock** | `UPDATE voyexa_health.broker_capabilities SET consumed_at = v_now WHERE jti = p_capability_jti ... AND consumed_at IS NULL RETURNING ...` under `READ COMMITTED` ensures at most one winning transaction. |
| 14 | **Immutable Transition Ledger `UNIQUE`** | State-changing operations additionally insert `capability_jti` into append-only `appointment_transition_events` (`UNIQUE (capability_jti)`), protected against `UPDATE`/`DELETE` by `trg_protect_transition_events`. |
| 15 | **Tenant, Case, Target & Operation Binding** | Canonical CBOR map binds `actor_type`, `actor_id`, `clinic_id`, `case_id`, `purpose`, `operation`, `target_id`, and `assertion_id` against broker arguments and `is_local = true` GUCs. |
| 16 | **Mid-Transaction Anti-Switch Guard** | Any mismatch against previously bound `app.current_*` GUCs inside the same transaction fails closed (`SQLSTATE P0001`). |
| 17 | **Uniform Non-Disclosing Failure** | Any invalid signature, CBOR mismatch, un-attested call, wrong pathway key, expired/revoked/replayed token, or role mismatch rolls back the TX and raises uniform `'Capability authorization failed'` / `'Capability registration failed'`. |
| 18 | **Key Compromise & Honest Evidence Limits** | Compromise triggers KMS key disablement, CRL/`*_broker_public_keys` revocation, gateway pool drain, and audit inspection. **Honest Limit:** Zero live KMS, gateway, or PostgreSQL tests have executed (`NOT RUN` / `NOT TESTED` / `REQUIRES SPECIALIST REVIEW`). |

##### Canonical `VOYEXA-CAP-V2` RFC 8949 Core Deterministic CBOR Map Specification (`FINDING 03`)

Every capability signature is computed and verified over the raw UTF-8/integer **RFC 8949 Section 4.2 Core Deterministic CBOR** byte stream produced by `voyexa_health.build_canonical_cap_v2(...)`. Ambiguous legacy pipe-delimited string concatenation and placeholder `'NONE'` strings are permanently eliminated.

| Map Key / Element | Field Name & Constraint | CBOR Major Type & Nullability | Deterministic Encoding / Security Role |
| :--- | :--- | :--- | :--- |
| Map Header | Major type 5 (`0xa0 + 16 = 0xb0`) | Fixed 16-entry map header | Deterministic canonical map length `16` |
| Key `0` | Version (`"VOYEXA-CAP-V2"`) | Required UTF-8 `tstr` | `00` + `6d` + `564f594558412d4341502d5632` |
| Key `1` | `iss` (Capability Issuer URI) | Required UTF-8 `tstr` | Binds trusted KMS/Issuer identity |
| Key `2` | `aud` (`"voyexa-pg-broker-v2"`) | Required UTF-8 `tstr` | Prevents cross-service capability confusion |
| Key `3` | `jti` (Capability UUID, lowercase) | Required 36-char lowercase UUID `tstr` | Single-use replay key across `broker_capabilities` & transitions |
| Key `4` | `pathway` (`CLINIC` / `PATIENT` / `COMPLIANCE`) | Required UTF-8 `tstr` | Isolates pathway key registries and RLS policies |
| Key `5` | `actor_id` (UUID, lowercase) | Required 36-char lowercase UUID `tstr` | Binds authenticated clinic, patient, or compliance officer UUID |
| Key `6` | `clinic_id` (UUID, lowercase or `NULL`) | Nullable (`tstr` or CBOR `0xf6`) | Explicit `0xf6` null for non-clinic pathways |
| Key `7` | `case_id` (UUID, lowercase or `NULL`) | Nullable (`tstr` or CBOR `0xf6`) | Explicit `0xf6` null for non-compliance pathways |
| Key `8` | `purpose` (`purpose_code` or `NULL`) | Nullable (`tstr` or CBOR `0xf6`) | Binds compliance purpose (`HOLD_REVIEW`, `LEGAL_HOLD_RELEASE`, etc.) |
| Key `9` | `operation` (Broker Op Constant) | Required UTF-8 `tstr` | Prevents cross-broker operation substitution |
| Key `10` | `target_id` (Record / Release Req UUID or `NULL`) | Nullable (`tstr` or CBOR `0xf6`) | Binds target appointment or release request UUID (`0xf6` when list op) |
| Key `11` | `assertion_id` (MFA Assertion UUID or `NULL`) | Nullable (`tstr` or CBOR `0xf6`) | Bidirectional lock between compliance cap & `compliance_mfa_assertions` |
| Key `12` | `key_id` (SPKI Key Identifier) | Required UTF-8 `tstr` | Selects exact public key in pathway `*_broker_public_keys` |
| Key `13` | `key_version` (Positive Integer) | Required CBOR major-type 0 `uint` | Minimal unsigned integer encoding (key rotation versioning) |
| Key `14` | `iat` (Issued-At Epoch Seconds) | Required CBOR major-type 0 `uint` | Enforces `<= 5s` clock skew & exact epoch match |
| Key `15` | `exp` (Expires-At Epoch Seconds) | Required CBOR major-type 0 `uint` | Enforces `exp > iat` and `exp <= iat + 60` |

##### Standardized Signature Algorithm (`ED25519` ONLY) & SPKI Binary Format (`FINDING 04` / `DEC-27`)

* **Active Permitted Algorithm:** Strictly **`ED25519`** PureEdDSA (RFC 8032 single-pass over raw canonical `VOYEXA-CAP-V2` CBOR bytes — never pre-hashed; 64-byte raw signature; DB `sig_sha256` binds exact 32-byte digest).
* **Strict RFC 8410 SPKI Encoding:** Every public key stored in `*_broker_public_keys.public_key_spki_hex` must be an exact **44-byte (`88` lowercase hex chars)** ASN.1 SubjectPublicKeyInfo starting with fixed 12-byte prefix `302a300506032b6570032100` (`OID 1.3.101.112`) followed by the 32-byte raw Ed25519 public key.
* **Disabled Alternative (`DEC-27`):** `ECDSA_P256_SHA256` is explicitly **`DISABLED / FUTURE-ONLY`** across DB `CHECK (key_alg = 'ED25519')` constraints and gateway verifiers until formally revisited under `DEC-27`.


##### Deterministic CBOR & Ed25519 Test Vectors (`TV-01`, `TV-02`, `TV-03` — Static Byte Digests Verified Offline; Runtime DB Execution: `NOT RUN`)

| Vector ID | Scenario & Pathway | Canonical Input Summary (`VOYEXA-CAP-V2`) | SPKI Hex & SHA-256 | Deterministic CBOR Hex & Length | Canonical Payload SHA-256 | Signature Hex / Digest & Verification Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`TV-01`** | Clinic Pathway — LIST_CLINIC_APPOINTMENTS (Deterministic CBOR + PureEdDSA) | `iss=https://issuer.voyexa.internal`<br>`jti=11111111-1111-4111-8111-111111111111`<br>`pathway=CLINIC`, `actor=22222222-2222-4222-8222-222222222222`<br>`clinic=33333333-3333-4333-8333-333333333333`, `case=NULL (CBOR 0xf6)`<br>`purpose=NULL (CBOR 0xf6)`, `op=LIST_CLINIC_APPOINTMENTS`<br>`target=NULL (CBOR 0xf6)`, `assert=NULL (CBOR 0xf6)`<br>`key=clinic-ed25519-k1 (v1)`<br>`iat=1794760000 (2026-11-15T16:26:40Z)`, `exp=1794760060 (2026-11-15T16:27:40Z; +60s)` | `spki_hex`: `302a300506032b657003210099d36bd6eed76f871236bd86020ae4957d77a765428139c5faddb3b8e13b9511`<br>`spki_sha256`: `16100c6af4612433a9e045a6203554983ae4553761e650d6afd2aa152c957983` | `b0006d564f594558412d4341502d563201781e68747470733a2f2f6973737565722e766f796578612e696e7465726e616c0273766f796578612d70672d62726f6b65722d763203782431313131313131312d313131312d343131312d383131312d3131313131313131313131310466434c494e494305782432323232323232322d323232322d343232322d383232322d32323232323232323232323206782433333333333333332d333333332d343333332d383333332d33333333333333333333333307f608f60978184c4953545f434c494e49435f4150504f494e544d454e54530af60bf60c71636c696e69632d656432353531392d6b310d010e1a6af9dd400f1a6af9dd7c`<br>(263 bytes) | `0cd0f02a6aed5e0669809407c1df89daae1426af3f74482db6a9e9634ea38a04` | `sig`: `5dd94c09ba39aaa25eda1630c6c8e0435cc4a35a41e85e57a7d13830afe6d8a6fc0af7f870d480be4e2d1208d453cfe94b82018516139ffcbdc6bb500d5ab90e`<br>`sig_sha256`: `ced526b1200c1725789c83728783426c4bffc2aae4854dc50e324b362c71c9ee`<br>**Outcome:** Deterministic CBOR + Ed25519 signature match verified offline (runtime PostgreSQL test: NOT RUN) |
| **`TV-02`** | Compliance Pathway — APPROVE_LEGAL_HOLD_RELEASE (MFA & Release Bound) | `iss=https://issuer.voyexa.internal`<br>`jti=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa`<br>`pathway=COMPLIANCE`, `actor=bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb`<br>`clinic=NULL (CBOR 0xf6)`, `case=cccccccc-cccc-4ccc-8ccc-cccccccccccc`<br>`purpose=LEGAL_HOLD_RELEASE`, `op=APPROVE_LEGAL_HOLD_RELEASE`<br>`target=dddddddd-dddd-4ddd-8ddd-dddddddddddd`, `assert=eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee`<br>`key=comp-ed25519-k1 (v2)`<br>`iat=1794760100 (2026-11-15T16:28:20Z)`, `exp=1794760160 (2026-11-15T16:29:20Z; +60s)` | `spki_hex`: `302a300506032b6570032100cb2dd9b8315f2cea3b8f1263c1179800a752beba5a6da5ee3c0ceea9748ac5dc`<br>`spki_sha256`: `bf0f0d6fd4d9bdb94f99b2259f858419d7c3d73aa84f2a514e0576c7d4ec5d69` | `b0006d564f594558412d4341502d563201781e68747470733a2f2f6973737565722e766f796578612e696e7465726e616c0273766f796578612d70672d62726f6b65722d763203782461616161616161612d616161612d346161612d386161612d616161616161616161616161046a434f4d504c49414e434505782462626262626262622d626262622d346262622d386262622d62626262626262626262626206f607782463636363636363632d636363632d346363632d386363632d63636363636363636363636308724c4547414c5f484f4c445f52454c4541534509781a415050524f56455f4c4547414c5f484f4c445f52454c454153450a782464646464646464642d646464642d346464642d386464642d6464646464646464646464640b782465656565656565652d656565652d346565652d386565652d6565656565656565656565650c6f636f6d702d656432353531392d6b310d020e1a6af9dda40f1a6af9dde0`<br>(359 bytes) | `f889fb1eb44a2032bc3e361797ecc51689308fd6881973a9df1555aa103a6134` | `sig`: `3ac50634123c64d548b29bd4f84708b976f0a95de43f575d161e72af01466b6c58bb90330062edde536524aa039b1a5b62e8a621bee55caa964b0587c91c680f`<br>`sig_sha256`: `63ae0e5a5122d5536450010033dabb324770932e12b340e44baae8312c3742cb`<br>**Outcome:** Deterministic CBOR + Ed25519 signature match verified offline (runtime PostgreSQL test: NOT RUN) |
| **`TV-03`** | Negative Tamper Vector — TV-01 Mutated clinic_id (..3333 -> ..3334) | `iss=https://issuer.voyexa.internal`<br>`jti=11111111-1111-4111-8111-111111111111`<br>`pathway=CLINIC`, `actor=22222222-2222-4222-8222-222222222222`<br>`clinic=33333333-3333-4333-8333-333333333334 (TAMPERED)`, `case=NULL (CBOR 0xf6)`<br>`purpose=NULL (CBOR 0xf6)`, `op=LIST_CLINIC_APPOINTMENTS`<br>`target=NULL (CBOR 0xf6)`, `assert=NULL (CBOR 0xf6)`<br>`key=clinic-ed25519-k1 (v1)`<br>`iat=1794760000 (2026-11-15T16:26:40Z)`, `exp=1794760060 (2026-11-15T16:27:40Z; +60s)` | `spki_hex`: `302a300506032b657003210099d36bd6eed76f871236bd86020ae4957d77a765428139c5faddb3b8e13b9511`<br>`spki_sha256`: `16100c6af4612433a9e045a6203554983ae4553761e650d6afd2aa152c957983` | `b0006d564f594558412d4341502d5632...06782433333333333333332d333333332d343333332d383333332d333333333333333333333334... (263 bytes)`<br>(263 bytes) | `861359f509855d16ff24d9aedc99a9d2daf622e0f141f8d15af69e8c81419458 (MISMATCHES 0cd0f02a...)` | `sig`: `TV-01 sig_hex (5dd94c09ba39...)`<br>`sig_sha256`: `ced526b1200c1725789c83728783426c4bffc2aae4854dc50e324b362c71c9ee`<br>**Outcome:** REJECTED FAIL-CLOSED: Off-DB PureEdDSA fails AND SQL payload_sha256 mismatch aborts TX (P0001) |

---

#### 9.2.3 Three Separate Least-Privilege Access Pathways

| Access Pathway | Dedicated DB Roles, Public Keys & Procedures | Context Binding & Separation of Duties | Data & Lifecycle Scope Permitted | Explicitly Denied Scope & Fail-Closed Guards |
| :--- | :--- | :--- | :--- | :--- |
| **1. Clinic Staff Pathway** | `voyexa_cap_verifier_gateway` (sole `EXECUTE`) -> `voyexa_cap_registry_exec` (`gateway_register_capability`) + `voyexa_clinic_broker_exec` (`clinic_rw_policy`, `clinic_broker_public_keys`, `clinic_cap_policy`) | `app.current_actor_type = 'CLINIC'`, `app.current_clinic_id` (`is_local = true`); `VOYEXA-CAP-V2` CBOR + `ED25519`; mid-tx anti-switch; `voyexa_web_role` denied direct broker/registry `EXECUTE` | Only `appointment_requests` rows matching verified `clinic_id` in states `[2]`–`[16]`. | **Cannot** bypass gateway, write `broker_capabilities` directly, read `[1. Draft]`, access other clinics, read other pathway keys, or mutate `[18]`/`[19]`. |
| **2. Patient Pathway** | `voyexa_cap_verifier_gateway` (sole `EXECUTE`) -> `voyexa_cap_registry_exec` (`gateway_register_capability`) + `voyexa_patient_broker_exec` (`patient_rw_policy`, `patient_broker_public_keys`, `patient_cap_policy`) | `app.current_actor_type = 'PATIENT'`, `app.current_user_id` (`is_local = true`); `VOYEXA-CAP-V2` CBOR + `ED25519`; mid-tx anti-switch; `voyexa_web_role` denied direct broker/registry `EXECUTE` | Only rows matching verified `patient_user_id` across states `[2]`–`[17]`. | **Cannot** bypass gateway, write `broker_capabilities` directly, read clinic internal notes, read other pathway keys, read other patients, or mutate `[19]`. |
| **3. Authorized Compliance & Statutory Review Pathway (`FINDINGS 02 & 06`)** | `voyexa_cap_verifier_gateway` (sole `EXECUTE`) -> `voyexa_cap_registry_exec` + `voyexa_mfa_registry_exec` (`gateway_register_mfa_assertion`) + `voyexa_compliance_broker_exec` (Unified Lock Order `Levels 1–6` across all compliance, hold, statutory retention & audit tables) | **4-GUC TX Binding + Gateway-Registered MFA Assertion + 7-Dim Officer Separation:** `actor_type = 'COMPLIANCE'`, `officer_id`, `compliance_scope_id`, `compliance_purpose`. Officer A & B lock `ORDER BY officer_id ASC FOR KEY SHARE` (Unified Lock Order `Level 2`); all 7 separation dimensions checked. | **Strictly** assigned cases in `[14]`/`[15]`/`[18]` (or active hold/dispute/statutory bar) linked to valid `compliance_case_assignments` & `ACTIVE` `compliance_officers`. Non-PII audit in `compliance_access_audit` & `statutory_retention_audit`. | **Zero global reads.** **Cannot** bypass gateway, store raw IdP tokens, self-approve, share `identity_subject`/`idp_session_id`/`auth_event_id`/`assertion_id`/`jti`/`nonce`, exit `[18]` while active holds/retentions remain, flip `statutory_retention_active`, or modify `[19]`. |

#### 9.2.4 Secretless Role Provisioning, Credential Rotation & Fail-Closed Startup

1. **Zero Passwords or Placeholders in SQL DDL:** All 9 `CREATE ROLE` statements (`4` login roles, `5` `NOLOGIN NOBYPASSRLS` internal owner roles) omit `PASSWORD` clauses completely.
2. **External Identity Injection:** Runtime authentication uses Cloud IAM database auth tokens, mTLS client certificates, or Secrets Manager injected credentials outside SQL and version control.
3. **Fail-Closed Runtime Startup:** Missing, empty, or expired credentials abort service startup immediately with zero fallback defaults.
4. **CI Static Policy Check:** Rejects any executable SQL containing `PASSWORD` literals, `'...'`, `'CHANGE_ME'`, or `'YOUR_PASSWORD'`.

---

#### 9.2.5 Gateway MFA Registration, 7-Dimension Officer Separation & Unified Global Lock Order (`FINDINGS 02 & 06`)

*Classification: **`DOCUMENTED` / `TECHNICALLY PLAUSIBLE` / `NOT OPERATIONAL` / `REQUIRES SPECIALIST REVIEW` / `OWNER DECISION REQUIRED (`DEC-11`, `DEC-20`, `DEC-23`)` / `NOT TESTED`**.*

##### Gateway Registration & 21-Column Non-Secret `compliance_mfa_assertions` Contract

Raw caller-supplied MFA UUIDs are eliminated. Only `voyexa_cap_verifier_gateway` may register verified hardware WebAuthn (`AAL3_WEBAUTHN_FIDO2` / `HW_TOKEN_FIDO2`) assertions by calling `SECURITY DEFINER` `gateway_register_mfa_assertion()` (owner `voyexa_mfa_registry_exec`). The table standardizes **21 non-secret columns** using canonical `verified_gateway_id` (`verified_by_gateway_id` typo permanently eliminated), rejects raw `eyJ...`/`Bearer ...`/`SAML...`/`-----BEGIN...` secrets in SQL, enforces `trg_protect_registered_mfa_assertions`, and expires step-up assertions strictly within `<= 300 seconds`.

##### All 14 Mandatory Off-DB IdP-to-Database Trust-Boundary Controls & 7-Dimension Officer A vs B Separation

1. **Dedicated Enterprise IdP Standard (`DEC-23`):** Compliance & statutory-release roles must authenticate via federated Enterprise IdP with mandatory phishing-resistant hardware FIDO2/WebAuthn MFA (`AAL3_WEBAUTHN_FIDO2` / `HW_TOKEN_FIDO2`). *(Status: `OWNER DECISION REQUIRED` / `NOT OPERATIONAL`)*
2. **Independent Out-of-Band Assertion Verification Off-DB:** `voyexa_cap_verifier_gateway` validates OIDC/SAML signatures + WebAuthn `authenticatorData`/`clientDataJSON` against trusted IdP JWKS & officer hardware public keys before calling `gateway_register_mfa_assertion()`. *(Status: `REQUIRES SPECIALIST REVIEW`)*
3. **Non-Secret Assertion Ledger (21 Columns):** `compliance_mfa_assertions` stores non-secret verification claims and 32-byte `assertion_digest_sha256` only—**zero raw JWT/SAML tokens, private keys, or IdP secrets**; `gateway_register_mfa_assertion()` explicitly rejects strings starting with `eyJ`, `Bearer `, `SAML`, or `-----BEGIN`.
4. **Full Target & Operation Claim Binding:** Binds `officer_id`, `identity_subject`, `idp_issuer`, `idp_session_id`, `auth_event_id`, `mfa_assurance_level`, `auth_issued_at`, `auth_expires_at`, `bound_capability_jti`, `bound_release_request_id`, `case_id`, `appointment_request_id`, `target_record_id`, `purpose_code`, `operation`, and unique `assertion_nonce`.
5. **Strict Step-Up Freshness (`<= 300s`):** Enforced at gateway (`auth_expires_at > now`) and DB (`auth_expires_at <= auth_issued_at + interval '300 seconds'`).
6. **7-Dimension Officer A vs B Separation (`FINDING 02`):** Approval brokers explicitly verify **7 distinct separation dimensions** between requesting Officer A and approving Officer B: **(1)** `officer_B <> officer_A`; **(2)** `identity_subject_B <> identity_subject_A`; **(3)** `idp_session_id_B <> idp_session_id_A`; **(4)** `auth_event_id_B <> auth_event_id_A` *(New in V2.6.7)*; **(5)** `assertion_id_B <> assertion_id_A`; **(6)** `capability_jti_B <> capability_jti_A`; **(7)** `assertion_nonce_B <> assertion_nonce_A`.
7. **Human Uniqueness & Shared-Account Prohibition (`DEC-23`):** Enterprise IdP HR/IAM lifecycle governance must guarantee one hardware security key & `identity_subject` per distinct employee.
8. **Unique Nonce & Anti-Replay Enforcement:** `UNIQUE (idp_issuer, assertion_nonce)` + atomic single-use `UPDATE ... SET consumed_at = v_now WHERE consumed_at IS NULL`.
9. **Symmetric Capability + Assertion Bidirectional Lock:** `broker_capabilities.bound_assertion_id = p_approver_assertion_id` AND `compliance_mfa_assertions.bound_capability_jti = p_approver_capability_jti` must agree inside SQL.
10. **Immediate Tamper-Resistant Revocation Sync (`SCIM`):** Suspending or revoking an officer updates `compliance_officers.officer_status IN ('SUSPENDED', 'REVOKED')`. *(Status: `NOT OPERATIONAL` / `DEC-23`)*
11. **Dual-Side Active Officer Locking (`Level 2`):** Both Officer A and Officer B rows are locked via `ORDER BY officer_id ASC FOR KEY SHARE` and verified `ACTIVE` at commit time.
12. **Case Assignment Segregation (`assigned_by_officer_id <> officer_id`):** Officer B holds unrevoked, unexpired `compliance_case_assignments` assigned by a distinct administrator.
13. **Trigger Immutability on Registered Assertions:** `trg_protect_registered_mfa_assertions` prevents altering any claim post-registration (`consumed_at` write-once only; `DELETE` blocked).
14. **Auditability Without Secret Exposure:** `compliance_access_audit` & `statutory_retention_audit` log non-secret `officer_id`, `jti`, and `assertion_id` references without patient PII or IdP secrets.

##### Unified Global Lock Order (`Levels 1–6`) & All 10 Atomicity/Concurrency Protections (`FINDING 06`)

Every compliance, legal-hold, and statutory-retention broker acquires row locks in **strictly identical ascending lock order (`Levels 1–6`)** across the entire database so concurrent Officer approvals, dual hold/retention updates, SCIM officer status updates, and FSM checks cannot deadlock:

| Global Lock Level | Target Table & Explicit Lock Clause | Brokers Acquiring Lock | Concurrency & Deadlock-Prevention Purpose |
| :--- | :--- | :--- | :--- |
| Level 1 | `compliance_hold_release_requests` OR `statutory_retention_release_requests` (`FOR UPDATE`) | Hold/Statutory Step 2 Approval Brokers | Serializes concurrent approval attempts (`Officer B` vs `Officer C`) and enforces `status = 'PENDING_APPROVAL'` + `request_expires_at > clock_timestamp()` before any mutation. |
| Level 2 | `compliance_officers` (`WHERE officer_id IN (...) ORDER BY officer_id ASC FOR KEY SHARE`) | Inspect, Apply, Request & Approval Brokers | **Critical V2.6.7 Addition:** Prevents concurrent SCIM officer suspension/revocation from racing with dual-control release approval; ascending `officer_id` order prevents deadlocks across concurrent requests. |
| Level 3a | `broker_capabilities` (`UPDATE ... SET consumed_at = v_now WHERE consumed_at IS NULL`) | All 8 Brokers | Atomically consumes single-use `ED25519` `VOYEXA-CAP-V2` capability `jti` under `READ COMMITTED`, ensuring max 1 winning transaction. |
| Level 3b | `compliance_mfa_assertions` (`UPDATE ... SET consumed_at = v_now WHERE consumed_at IS NULL`) | All 6 Compliance / Retention Brokers | Atomically consumes single-use `AAL3_WEBAUTHN_FIDO2` / `HW_TOKEN_FIDO2` assertion and enforces `idp_session_id` + `auth_event_id` separation. |
| Level 4 | `legal_holds` (`FOR UPDATE` / atomic release `UPDATE`) | Hold Request & Hold Approval Brokers | Locks target hold row prior to checking remaining active holds (`count(*)`) and before locking `appointment_requests`. |
| Level 5 | `statutory_retentions` (`FOR UPDATE` / atomic release `UPDATE`) | Statutory Request & Statutory Approval Brokers | Locks target statutory retention row after `legal_holds` (never reversed) and verifies `'ACTIVE'` state prior to releasing. |
| Level 6 | `appointment_requests` (`FOR UPDATE`), then `count(*)` remaining holds/statutory bars + write `approvals`, `transition_events`, `audit` | Apply & Both Approval Brokers | Serializes state transition against concurrent `SYSTEM_TIMER`, `PURGE_WORKER`, or second hold/statutory placement before evaluating `[18]->[18]/[15]/[17]`. |

**All 10 Atomicity & Concurrency Protections Preserved & Hardened:** (1) Unified Global Lock Order `Levels 1–6` with `ORDER BY officer_id ASC FOR KEY SHARE` preventing SCIM officer-suspension races; (2) Atomic single-use consumption of `broker_capabilities` + `compliance_mfa_assertions`; (3) `UNIQUE (release_request_id)` cardinality on approvals; (4) `UNIQUE (approver_capability_jti)` & `UNIQUE (approver_assertion_id)`; (5) Locked re-read checking `status = 'PENDING_APPROVAL'` and `request_expires_at > clock_timestamp()`; (6) `FOR UPDATE` on `appointment_requests` + re-counting `'ACTIVE'` `legal_holds` and `'ACTIVE'` `statutory_retentions`; (7) Live `compliance_case_assignments` revocation check; (8) Dual Officer A & B `ACTIVE` re-check under Level 2 lock; (9) Optimistic `state_version = state_version + 1` enforced by `enforce_complete_lifecycle_fsm()`; (10) Single ACID transaction wrapping hold/retention release, approvals, FSM state update, transition ledger, and audit.

---

### 9.3 Comparison of Defensible Database Isolation Architectures

| Architecture Option | Mechanism | Security Strengths | Operational Trade-offs & Honest Limitations | Governance Standing |
| :--- | :--- | :--- | :--- | :--- |
| **Option A (Selected Reference): KMS/HSM Ed25519 + Off-DB Gateway (`gateway_register_*`) + Public-Key DB Brokers (`VOYEXA-CAP-V2`)** | Private `ED25519` keys stay in KMS/HSM. Isolated Verifier Gateway verifies PureEdDSA (`VOYEXA-CAP-V2` CBOR) & WebAuthn/IdP assertions off-DB, holds **zero direct table grants**, registers evidence solely via `SECURITY DEFINER` `gateway_register_capability()` / `gateway_register_mfa_assertion()`, and executes the 8 `broker_*` functions. | Zero private/symmetric secrets in DB; gateway cannot directly mutate `appointment_requests` or forge immutably protected capabilities/assertions; canonical CBOR eliminates canonicalization ambiguity. | **Honest Limitation:** Relies on external VPC ACLs, mTLS SANs, Cloud IAM DB auth, and dedicated PgBouncer pools to prove Gateway network origin. **`REQUIRES SPECIALIST REVIEW` / `NOT TESTED`.** | **Selected Reference Architecture (`REQUIRES SPECIALIST REVIEW` — `NOT APPROVED`)** |
| **Option B (Alternative): Audited PostgreSQL `pgsodium` In-DB Ed25519 Verification + Public-Key Brokers** | Private `ED25519` keys stay in KMS/HSM. PostgreSQL installs audited `pgsodium` extension so SQL verifies PureEdDSA over identical `build_canonical_cap_v2()` CBOR bytes against `*_broker_public_keys`. | Cryptographic signature verification runs inside the DB trust boundary itself even if an off-DB worker is compromised. | **Honest Limitation:** Vanilla PG + `pgcrypto` lacks Ed25519; cloud host support for `pgsodium` (`DEC-11`) is unconfirmed and requires C-extension review (`DEC-20`). | **Alternative Defense-in-Depth Option (`REQUIRES SPECIALIST REVIEW` — `NOT APPROVED`)** |
| **Option 2 (Complementary): Separate DB Roles & Dedicated PgBouncer Pools** | Distinct 9 secretless roles (`2` gateway-registry owners, `3` broker owners, `1` migrator owner, `3` login roles) with dedicated non-overlapping PgBouncer transaction pools running `DISCARD ALL`. | Prevents lateral movement or pool/socket bleed across web, compliance, gateway, and migration workloads. | Higher connection-pool and IAM credential lifecycle overhead. | **Mandatory Complementary Control (`NOT APPROVED`)** |

---

### 9.4 Security Auditability & Evidence Register (`116` Tests Total — ALL `NOT RUN`)

*Every test below (`40` new V2.6.7 tests across Groups A–D + `76` preserved V2.6.6 tests across Groups E–H = **`116` total tests**) is a **documented test specification only (`NOT RUN`)**. Zero PostgreSQL clusters, KMS keys, Enterprise IdPs, or runtime harnesses have been provisioned or executed. Historical tag `NEG-RLS-11` is normalized strictly to `NOT RUN` across all suites.*


#### A. Capability Registration & Gateway Isolation Tests (`CAP-REG-01`–`CAP-REG-10`, NEW in V2.6.7)

| Test ID | Requirement / Threat Scenario | Target Environment | Preconditions & Setup | Exact Steps Executed | Expected Result | Observed Result | Current Execution Status | Artifact / Log Reference | Independent Auditor | Open Issue / Blocker |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| CAP-REG-01 | Direct `INSERT`/`UPDATE` on `broker_capabilities` by `voyexa_cap_verifier_gateway` fails | Pre-Dev Target Harness (Unprovisioned) | Connected as `voyexa_cap_verifier_gateway` | NOT EXECUTED | SQLSTATE `42501 permission denied` (direct DML revoked) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-REG-02 | Calling `gateway_register_capability()` by `voyexa_web_role` or `voyexa_compliance_review` fails | Pre-Dev Target Harness (Unprovisioned) | Connected as `voyexa_web_role` or `voyexa_compliance_review` | NOT EXECUTED | SQLSTATE `42501 permission denied for function` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-REG-03 | Valid capability registered via `gateway_register_capability()` passes and returns non-sensitive `(registered_jti, registered_at)` | Pre-Dev Target Harness (Unprovisioned) | Gateway verified `TV-01` Ed25519 signature off-DB | NOT EXECUTED | Inserts 1 `VOYEXA-CAP-V2` row; returns strictly `(registered_jti, registered_at)` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-REG-04 | Duplicate `jti` capability registration is rejected atomically | Pre-Dev Target Harness (Unprovisioned) | `jti` already exists in `broker_capabilities` | NOT EXECUTED | Fails closed (SQLSTATE `P0001`: `Capability registration failed`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-REG-05 | Capability lifetime `> 60 seconds` (`expires_at > issued_at + 60s`) is rejected | Pre-Dev Target Harness (Unprovisioned) | Capability with `exp - iat = 61s` | NOT EXECUTED | Fails closed (`P0001` / `CHECK 23514`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-REG-06 | Clock-skewed or expired capability (`issued_at > now+5s` or `expires_at <= now`) is rejected | Pre-Dev Target Harness (Unprovisioned) | Capability with future `issued_at` or past `expires_at` | NOT EXECUTED | Fails closed (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-REG-07 | Revoked or non-existent pathway signing key fails registration | Pre-Dev Target Harness (Unprovisioned) | `key_id`/`key_version` revoked or in wrong pathway key table | NOT EXECUTED | Fails closed (`P0001`); zero row inserted | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-REG-08 | Mismatched `VOYEXA-CAP-V2` canonical CBOR SHA-256 fails registration | Pre-Dev Target Harness (Unprovisioned) | `p_payload_sha256` disagrees with `build_canonical_cap_v2()` | NOT EXECUTED | Fails closed (`P0001`); zero row inserted | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-REG-09 | Attempting `UPDATE` of immutable capability attribute (`actor_id`, `clinic_id`, `payload_sha256`) or `DELETE` fails | Pre-Dev Target Harness (Unprovisioned) | Registered capability row exists | NOT EXECUTED | `trg_protect_registered_capabilities` rejects with `P0001` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-REG-10 | Registering `ECDSA_P256_SHA256` or `HMAC` `key_alg` fails closed | Pre-Dev Target Harness (Unprovisioned) | `p_key_alg = 'ECDSA_P256_SHA256'` or `'HMAC_SHA256'` | NOT EXECUTED | Fails closed (`P0001` / `CHECK key_alg = 'ED25519'`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |

#### B. MFA Assertion Registration & 7-Dimension Officer Separation Tests (`MFA-REG-01`–`MFA-REG-12`, NEW in V2.6.7)

| Test ID | Requirement / Threat Scenario | Target Environment | Preconditions & Setup | Exact Steps Executed | Expected Result | Observed Result | Current Execution Status | Artifact / Log Reference | Independent Auditor | Open Issue / Blocker |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| MFA-REG-01 | Direct `INSERT`/`UPDATE`/`DELETE` on `compliance_mfa_assertions` by gateway or `compliance_review` fails | Pre-Dev Target Harness (Unprovisioned) | Connected as `voyexa_cap_verifier_gateway` or `compliance_review` | NOT EXECUTED | SQLSTATE `42501 permission denied` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-REG-02 | Calling `gateway_register_mfa_assertion()` from `voyexa_web_role` or `compliance_review` fails | Pre-Dev Target Harness (Unprovisioned) | Connected as non-gateway role | NOT EXECUTED | SQLSTATE `42501 permission denied for function` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-REG-03 | Valid Gateway-verified AAL3 WebAuthn MFA assertion registers cleanly with all 21 columns | Pre-Dev Target Harness (Unprovisioned) | `ACTIVE` officer, matching `identity_subject`, `<=300s` expiry | NOT EXECUTED | Inserts 1 row with `verified_gateway_id`; returns `(registered_assertion_id, verified_at)` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-REG-04 | Raw bearer/JWT/SAML/private-key strings (`eyJ...`, `Bearer ...`, `SAML...`, `-----BEGIN...`) rejected | Pre-Dev Target Harness (Unprovisioned) | `p_idp_session_id`, `p_auth_event_id`, or `p_assertion_nonce` contains token prefix | NOT EXECUTED | Fails closed (`P0001`); zero secrets persisted | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-REG-05 | Step-up MFA lifetime `> 300 seconds` fails registration | Pre-Dev Target Harness (Unprovisioned) | `auth_expires_at = auth_issued_at + 301 seconds` | NOT EXECUTED | Fails closed (`P0001` / `CHECK 23514`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-REG-06 | Weak assurance level (`SMS_OTP`, `TOTP`, `PASSWORD`) fails registration | Pre-Dev Target Harness (Unprovisioned) | `p_mfa_assurance_level = 'SMS_OTP'` | NOT EXECUTED | Fails closed (`P0001` / `CHECK 23514`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-REG-07 | Duplicate `(idp_issuer, assertion_nonce)` or duplicate `bound_capability_jti` fails replay check | Pre-Dev Target Harness (Unprovisioned) | Existing nonce or `bound_capability_jti` | NOT EXECUTED | Fails closed (`P0001` / `UNIQUE 23505`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-REG-08 | `SUSPENDED` or `REVOKED` officer or mismatched `identity_subject` fails MFA registration | Pre-Dev Target Harness (Unprovisioned) | `compliance_officers.officer_status = 'REVOKED'` or subject mismatch | NOT EXECUTED | Fails closed (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-REG-09 | Approval operation without `bound_release_request_id` fails registration | Pre-Dev Target Harness (Unprovisioned) | `operation='APPROVE_LEGAL_HOLD_RELEASE'`, `p_bound_release_request_id=NULL` | NOT EXECUTED | Fails closed (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-REG-10 | Attempting `UPDATE` of immutable MFA assertion claim or `DELETE` fails | Pre-Dev Target Harness (Unprovisioned) | Registered MFA assertion row exists | NOT EXECUTED | `trg_protect_registered_mfa_assertions` raises `P0001` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-REG-11 | Two-person approval rejects identical `auth_event_id` across Officer A and Officer B even with different `assertion_id` | Pre-Dev Target Harness (Unprovisioned) | Officer B assertion has `auth_event_id = v_req.requester_auth_event_id` | NOT EXECUTED | Fails closed (`P0001`); 7th separation dimension enforced | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-REG-12 | Database rejects reliance on assertion string without documented off-DB IdP/WebAuthn JWKS verification policy | Pre-Dev Target Harness (Unprovisioned) | Audit of gateway -> IdP verification workflow (`DEC-23`) | NOT EXECUTED | Confirmed off-DB IdP verification mandatory; DB stores digest only | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | External Enterprise IdP / WebAuthn NOT OPERATIONAL (DEC-23) |

#### C. Canonical CBOR (`VOYEXA-CAP-V2`) & PureEdDSA (`ED25519`-Only) Tests (`CANON-01`–`CANON-10`, NEW in V2.6.7)

| Test ID | Requirement / Threat Scenario | Target Environment | Preconditions & Setup | Exact Steps Executed | Expected Result | Observed Result | Current Execution Status | Artifact / Log Reference | Independent Auditor | Open Issue / Blocker |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| CANON-01 | `build_canonical_cap_v2()` reproduces `TV-01` CLINIC CBOR hex (`263 bytes`) & SHA-256 `0cd0f02a...` identically | Pre-Dev Target Harness (Unprovisioned) | `TV-01` inputs passed to `build_canonical_cap_v2()` | NOT EXECUTED | Exact byte & SHA-256 equality with `TV-01` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CANON-02 | `build_canonical_cap_v2()` reproduces `TV-02` COMPLIANCE CBOR hex (`359 bytes`) & SHA-256 `f889fb1e...` identically | Pre-Dev Target Harness (Unprovisioned) | `TV-02` inputs passed to `build_canonical_cap_v2()` | NOT EXECUTED | Exact byte & SHA-256 equality with `TV-02` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CANON-03 | `TV-03` tamper check: modifying `clinic_id` yields SHA-256 `861359f5...` and aborts capability/broker | Pre-Dev Target Harness (Unprovisioned) | `TV-03` tampered `clinic_id` against `TV-01` signature | NOT EXECUTED | Rejected fail-closed by Gateway Ed25519 & SQL `payload_sha256` (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CANON-04 | Explicit CBOR null (`0xf6`) vs string `'NONE'` distinction: passing literal `'NONE'` in optional field fails | Pre-Dev Target Harness (Unprovisioned) | Legacy string `'NONE'` passed instead of `NULL` | NOT EXECUTED | Canonical CBOR mismatch rejects token (`P0001`); zero pipe-`'NONE'` ambiguity | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CANON-05 | RFC 8949 minimal unsigned integer encoding across boundaries (`23`, `24`, `255`, `256`, `65535`, `65536`, `2^32`) | Pre-Dev Target Harness (Unprovisioned) | Test `encode_cbor_uint()` boundary values | NOT EXECUTED | Exact canonical 1/2/3/5/9-byte CBOR header bytes | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CANON-06 | UTF-8 multi-byte string length uses `octet_length` (byte length), not char length | Pre-Dev Target Harness (Unprovisioned) | Purpose/operation containing multi-byte UTF-8 text | NOT EXECUTED | Exact UTF-8 byte-count CBOR major-type 3 prefix | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CANON-07 | Cross-field swap tampering (swapping `clinic_id` and `actor_id` or `case_id`) alters canonical CBOR hash | Pre-Dev Target Harness (Unprovisioned) | Two UUID values swapped across map keys | NOT EXECUTED | Distinct CBOR bytes & SHA-256; signature fails | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CANON-08 | All 8 `broker_*` functions + `gateway_register_capability()` invoke `build_canonical_cap_v2()` (no legacy pipe-string builders remain) | Pre-Dev Target Harness (Unprovisioned) | Static DDL & runtime call-path inspection across registry & all 8 brokers | NOT EXECUTED | 100% `VOYEXA-CAP-V2` usage across registry & all 8 brokers | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CANON-09 | 44-byte RFC 8410 Ed25519 SPKI prefix enforcement rejects malformed or ECDSA/RSA public keys | Pre-Dev Target Harness (Unprovisioned) | Insert 32-byte raw or 91-byte P-256 SPKI into `*_broker_public_keys` | NOT EXECUTED | Rejected by `CHECK` constraint (`23514`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CANON-10 | PureEdDSA single-pass signing over raw canonical CBOR bytes (double-hashed signature fails `TV-01`) | Pre-Dev Target Harness (Unprovisioned) | Sign `SHA-256(cbor)` instead of raw CBOR bytes with Ed25519 key | NOT EXECUTED | Gateway Ed25519 verification rejects double-hashed signature | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |

#### D. Expanded 18-Table RLS, Registry Isolation & Unified Lock Order Tests (`RLS-13`–`RLS-20`, NEW in V2.6.7)

| Test ID | Requirement / Threat Scenario | Target Environment | Preconditions & Setup | Exact Steps Executed | Expected Result | Observed Result | Current Execution Status | Artifact / Log Reference | Independent Auditor | Open Issue / Blocker |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| RLS-13 | `voyexa_cap_registry_exec` cannot `SELECT`/`UPDATE`/`DELETE` `appointment_requests` or compliance tables | Pre-Dev Target Harness (Unprovisioned) | Execute queries under `voyexa_cap_registry_exec` | NOT EXECUTED | SQLSTATE `42501 permission denied` on all non-registry tables | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| RLS-14 | `voyexa_mfa_registry_exec` cannot `SELECT`/`UPDATE` `appointment_requests` or `broker_capabilities` | Pre-Dev Target Harness (Unprovisioned) | Execute queries under `voyexa_mfa_registry_exec` | NOT EXECUTED | SQLSTATE `42501 permission denied` on all non-MFA tables | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| RLS-15 | `compliance_hold_release_requests` & `statutory_retention_release_requests` remain unreachable from web/gateway | Pre-Dev Target Harness (Unprovisioned) | Query release request tables as `web_role`, `compliance_review`, or `gateway` | NOT EXECUTED | SQLSTATE `42501 permission denied` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| RLS-16 | `compliance_access_audit` & `statutory_retention_audit` block `SELECT`, `UPDATE`, and `DELETE` from runtime & broker roles | Pre-Dev Target Harness (Unprovisioned) | Attempt `SELECT`/`UPDATE`/`DELETE` via `broker_exec` & login roles | NOT EXECUTED | `42501 permission denied`; `trg_protect_*` triggers raise `P0001` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| RLS-17 | `appointment_transition_events` rejects `UPDATE`/`DELETE` via trigger & direct `SELECT` from login roles | Pre-Dev Target Harness (Unprovisioned) | Attempt `UPDATE`/`DELETE` on transition ledger | NOT EXECUTED | `trg_protect_transition_events` raises `P0001`; login roles receive `42501` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| RLS-18 | Unified Global Lock Order deadlock test: reverse-order Tx (Officer B vs Officer A approval + SCIM revoke) resolves deadlock-free | Pre-Dev Target Harness (Unprovisioned) | Concurrent Officer A/B lock + SCIM officer suspension ordered ascending by `officer_id` | NOT EXECUTED | Zero `40P01` deadlocks; revoked/suspended officer cleanly fails closed (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| RLS-19 | `FORCE RLS` policy verification on `broker_capabilities` prevents `CLINIC` broker from reading `COMPLIANCE` rows | Pre-Dev Target Harness (Unprovisioned) | `SELECT` compliance `jti` under `voyexa_clinic_broker_exec` | NOT EXECUTED | 0 rows returned (`clinic_cap_policy`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| RLS-20 | `FORCE RLS` policy verification on `compliance_mfa_assertions` isolates Officer A vs Officer B scopes | Pre-Dev Target Harness (Unprovisioned) | Query Officer A assertion while GUCs set to Officer B | NOT EXECUTED | 0 rows returned (`compliance_mfa_policy`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |

#### E. Preserved Core Capability & Gateway Boundary Tests (`CAP-TEST-01`–`CAP-TEST-15`)

| Test ID | Requirement / Threat Scenario | Target Environment | Preconditions & Setup | Exact Steps Executed | Expected Result | Observed Result | Current Execution Status | Artifact / Log Reference | Independent Auditor | Open Issue / Blocker |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| CAP-TEST-01 | Direct Clinic/Patient broker call from `voyexa_web_role` fails | Pre-Dev Target Harness (Unprovisioned) | Connect as `voyexa_web_role` | NOT EXECUTED | `42501 permission denied for function` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-TEST-02 | Direct Compliance/Retention broker call from `voyexa_compliance_review` fails | Pre-Dev Target Harness (Unprovisioned) | Connect as `voyexa_compliance_review` | NOT EXECUTED | `42501 permission denied for function` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-TEST-03 | Un-attested capability or missing `verified_gateway_id` rejected | Pre-Dev Target Harness (Unprovisioned) | Capability missing gateway verification attestation | NOT EXECUTED | Rejected fail-closed (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-TEST-04 | Valid Ed25519 signature over `VOYEXA-CAP-V2` CBOR returns clinic-scoped rows `[2..16]` | Pre-Dev Target Harness (Unprovisioned) | Gateway verifies `TV-01` + calls `gateway_register_capability()` + broker | NOT EXECUTED | Consumes single-use `jti`; returns clinic rows only | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-TEST-05 | Single-bit flipped Ed25519 signature rejected | Pre-Dev Target Harness (Unprovisioned) | Flip 1 bit in 64-byte signature | NOT EXECUTED | Off-DB Verifier & DB `sig_sha256` reject fail-closed (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-TEST-06 | Wrong-pathway public key substitution (`CLINIC` key on `COMPLIANCE` token) rejected | Pre-Dev Target Harness (Unprovisioned) | Present `CLINIC` `key_id` to Compliance broker | NOT EXECUTED | Missing from `compliance_broker_public_keys` -> `P0001` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-TEST-07 | Expired capability (`expires_at <= clock_timestamp()`) rejected | Pre-Dev Target Harness (Unprovisioned) | Capability past `expires_at` | NOT EXECUTED | Rejected fail-closed (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-TEST-08 | Revoked capability (`revoked_at IS NOT NULL`) rejected | Pre-Dev Target Harness (Unprovisioned) | Capability marked `revoked_at` before use | NOT EXECUTED | Rejected fail-closed (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-TEST-09 | Revoked signing key (`*_broker_public_keys.revoked_at IS NOT NULL`) rejected | Pre-Dev Target Harness (Unprovisioned) | Signing key version marked revoked | NOT EXECUTED | Both Verifier CRL & DB reject (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-TEST-10 | Key rotation overlap (`key_version` 1 -> 2) honors `valid_until` drain | Pre-Dev Target Harness (Unprovisioned) | Rotate key `v1->v2`; test before & after `v1.valid_until` | NOT EXECUTED | In-flight `v1` succeeds pre-expiry, fails post-expiry | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-TEST-11 | Tampered `clinic_id` / `case_id` / `purpose` / `operation` parameter rejected | Pre-Dev Target Harness (Unprovisioned) | Parameter disagrees with signed `VOYEXA-CAP-V2` SHA-256 | NOT EXECUTED | Aborts TX fail-closed (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-TEST-12 | Parallel replay of 10 concurrent calls with identical `jti` yields max 1 winner | Pre-Dev Target Harness (Unprovisioned) | 10 parallel TXs sharing 1 `jti` | NOT EXECUTED | At most 1 succeeds; 9 roll back (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-TEST-13 | Mid-transaction GUC actor/tenant switch rejected | Pre-Dev Target Harness (Unprovisioned) | Call broker A (`clinic_1`) then broker B (`clinic_2`) in same TX | NOT EXECUTED | Anti-switch guard rejects (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-TEST-14 | Un-isolated network/mTLS pool negative check rejects web container on gateway port | Pre-Dev Target Harness (Unprovisioned) | Web subnet lacks Gateway mTLS cert / IAM role | NOT EXECUTED | mTLS / VPC ACL / IAM handshake rejects outside DB | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| CAP-TEST-15 | Symmetric `HMAC` or unsupported algorithm injection rejected by `CHECK` | Pre-Dev Target Harness (Unprovisioned) | Attempt `HMAC_SHA256` / `ECDSA_P256_SHA256` insert | NOT EXECUTED | `CHECK` constraint rejects (`23514`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |

#### F. Preserved Two-Person MFA & IdP Assertion Negative Tests (`MFA-NEG-01`–`MFA-NEG-17`)

| Test ID | Requirement / Threat Scenario | Target Environment | Preconditions & Setup | Exact Steps Executed | Expected Result | Observed Result | Current Execution Status | Artifact / Log Reference | Independent Auditor | Open Issue / Blocker |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| MFA-NEG-01 | Arbitrary unregistered `p_approver_assertion_id` UUID fails | Pre-Dev Target Harness (Unprovisioned) | No matching `compliance_mfa_assertions` row | NOT EXECUTED | Fails closed (`P0001`); zero hold release | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-NEG-02 | Non-hardware MFA assurance level rejected | Pre-Dev Target Harness (Unprovisioned) | `mfa_assurance_level <> AAL3_WEBAUTHN_FIDO2/HW_TOKEN_FIDO2` | NOT EXECUTED | Rejected (`23514` / `P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-NEG-03 | Self-approval using same `officer_id` rejected | Pre-Dev Target Harness (Unprovisioned) | Officer B = Officer A | NOT EXECUTED | `P0001` separation-of-duties violation | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-NEG-04 | Distinct `officer_id` sharing `identity_subject` or `idp_session_id` rejected | Pre-Dev Target Harness (Unprovisioned) | Matching `identity_subject` or `idp_session_id` | NOT EXECUTED | Fails closed (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-NEG-05 | Assertion `bound_capability_jti` mismatch rejected | Pre-Dev Target Harness (Unprovisioned) | Assertion for `jti_X` paired with `jti_Y` | NOT EXECUTED | Fails closed (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-NEG-06 | Assertion `bound_release_request_id` mismatch rejected | Pre-Dev Target Harness (Unprovisioned) | Assertion for `req_1` applied to `req_2` | NOT EXECUTED | Fails closed (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-NEG-07 | Expired MFA assertion (`auth_expires_at <= now`) with valid `<60s` cap rejected | Pre-Dev Target Harness (Unprovisioned) | 301s-old MFA assertion paired with fresh cap | NOT EXECUTED | Fails closed (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-NEG-08 | Replayed MFA assertion or duplicate `assertion_nonce` rejected | Pre-Dev Target Harness (Unprovisioned) | `consumed_at IS NOT NULL` or duplicate nonce | NOT EXECUTED | Fails closed (`P0001` / `23505`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-NEG-09 | Missing `verified_gateway_id` or invalid `assertion_digest_sha256` rejected | Pre-Dev Target Harness (Unprovisioned) | Malformed digest or empty gateway id | NOT EXECUTED | Fails closed (`P0001` / `23514`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-NEG-10 | Officer A `SUSPENDED` or `REVOKED` before Officer B approval fails | Pre-Dev Target Harness (Unprovisioned) | Officer A status set `REVOKED` post-Step 1 | NOT EXECUTED | Unified Lock Order Level 2 lock rejects (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-NEG-11 | Officer B `SUSPENDED` or `REVOKED` after assertion issued fails | Pre-Dev Target Harness (Unprovisioned) | Officer B status set `SUSPENDED` pre-commit | NOT EXECUTED | Unified Lock Order Level 2 lock rejects (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-NEG-12 | Officer B lacking `can_approve_hold_release=true` fails | Pre-Dev Target Harness (Unprovisioned) | `can_approve_hold_release = false` | NOT EXECUTED | Fails closed (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-NEG-13 | Officer B lacking active `compliance_case_assignments` fails | Pre-Dev Target Harness (Unprovisioned) | No assignment or `revoked_at IS NOT NULL` | NOT EXECUTED | Fails closed (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-NEG-14 | Parallel concurrent approvals (Officer B vs C) allow max 1 winner | Pre-Dev Target Harness (Unprovisioned) | Two concurrent approval TXs on 1 `release_request_id` | NOT EXECUTED | `FOR UPDATE` + `UNIQUE(release_request_id)` yields 1 winner | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-NEG-15 | Expired release request (`request_expires_at <= now`) fails | Pre-Dev Target Harness (Unprovisioned) | `>4 hours` elapsed since Step 1 | NOT EXECUTED | Fails closed (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-NEG-16 | Active second legal hold or active statutory retention keeps row in `[18]` | Pre-Dev Target Harness (Unprovisioned) | Hold 2 or statutory retention `ACTIVE` | NOT EXECUTED | Fails closed or remains locked in `[18]` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| MFA-NEG-17 | Zero raw IdP JWT/SAML tokens, cookies, or secrets in DB schema | Pre-Dev Target Harness (Unprovisioned) | Static schema & runtime table inspection | NOT EXECUTED | Confirmed zero secrets in schema (Runtime `NOT RUN`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |

#### G. Preserved Core RLS & Compliance Verification Tests (`POS-COMP-01..03` & `NEG-RLS-01..12`)

| Test ID | Requirement / Threat Scenario | Target Environment | Preconditions & Setup | Exact Steps Executed | Expected Result | Observed Result | Current Execution Status | Artifact / Log Reference | Independent Auditor | Open Issue / Blocker |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| POS-COMP-01 | Authorized scoped Compliance case inspection succeeds for assigned `case_A` | Pre-Dev Target Harness (Unprovisioned) | Active officer, WebAuthn MFA, case assignment, `TV-02`-style cap | NOT EXECUTED | Returns assigned `case_A` only; logs non-PII audit | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| POS-COMP-02 | Authorized two-step two-person hold release moves `[18]->[15]` or `[17]` | Pre-Dev Target Harness (Unprovisioned) | Distinct Officer A + B with 7-dim separation & valid assertions | NOT EXECUTED | Deterministic transition; records both assertions & JTIs | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| POS-COMP-03 | Authorized statutory retention placement & dual-control release succeeds | Pre-Dev Target Harness (Unprovisioned) | Active officers, jurisdictional legal ref, dual assertions | NOT EXECUTED | Clears flag only when 0 active rows remain; writes 13-field audit | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| NEG-RLS-01 | Missing or malformed UUID GUC context returns 0 rows cleanly | Pre-Dev Target Harness (Unprovisioned) | Unset or non-UUID `app.current_*` GUCs | NOT EXECUTED | `safe_ctx_uuid` returns `NULL` -> 0 rows; zero `22P02` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| NEG-RLS-02 | Cross-clinic, cross-patient & non-held compliance read spoofs fail | Pre-Dev Target Harness (Unprovisioned) | Clinic A requests B; Compliance queries non-held `[5]` | NOT EXECUTED | Uniform `P0001` / 0 rows | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| NEG-RLS-03 | Cross-tenant write & cross-pathway capability crossover fail | Pre-Dev Target Harness (Unprovisioned) | Patient cap passed to Clinic broker | NOT EXECUTED | Rejected (`P0001` / `42501`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| NEG-RLS-04 | Transaction pool reuse without context leaks 0 rows (`is_local=true` + `DISCARD ALL`) | Pre-Dev Target Harness (Unprovisioned) | Commit TX A, run bare query on pooled socket | NOT EXECUTED | 0 rows returned | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| NEG-RLS-05 | Secretless DDL & `rolbypassrls=false` catalog check | Pre-Dev Target Harness (Unprovisioned) | Inspect `pg_roles`, `pg_class`, `pg_proc`, static DDL | NOT EXECUTED | Zero `PASSWORD` literals; `NOBYPASSRLS` everywhere | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| NEG-RLS-06 | Direct table DML & invalid capability/switch fail closed | Pre-Dev Target Harness (Unprovisioned) | Direct `SELECT`/`UPDATE`/`DELETE` as login role | NOT EXECUTED | `42501 permission denied` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| NEG-RLS-07 | Parallel single-use JTI replay yields max 1 winner | Pre-Dev Target Harness (Unprovisioned) | Concurrent TX1 & TX2 with identical JTI | NOT EXECUTED | At most 1 succeeds; second rolls back (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| NEG-RLS-08 | Cross-pathway public key table read & HMAC injection fail | Pre-Dev Target Harness (Unprovisioned) | Clinic role queries `patient_broker_public_keys` | NOT EXECUTED | `42501 permission denied`; `CHECK` blocks HMAC | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| NEG-RLS-09 | Unauthorized compliance officer, wrong purpose, or revoked assignment fails | Pre-Dev Target Harness (Unprovisioned) | Officer A queries `case B` or wrong `purpose_code` | NOT EXECUTED | Uniform `P0001` / 0 rows | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| NEG-RLS-10 | Compliance dual-control MFA negative suite summary | Pre-Dev Target Harness (Unprovisioned) | Run `MFA-NEG-01..17` | NOT EXECUTED | Every negative fails closed; `[18]` preserved | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| NEG-RLS-11 | Asymmetric crypto & gateway bypass suite summary | Pre-Dev Target Harness (Unprovisioned) | Run `CAP-TEST-01..15` | NOT EXECUTED | `42501` on direct calls; uniform failure on invalid caps | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| NEG-RLS-12 | Zero `extensions.hmac` or symmetric `verify_material` secrets in schema | Pre-Dev Target Harness (Unprovisioned) | Static DDL & `pg_proc` inspection | NOT EXECUTED | Zero symmetric capability secrets exist in schema | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |

#### H. Preserved Healthcare FSM & Statutory Retention Evidence Register (`QA-HC-01..15` & `STAT-RET-01..14`, cross-referenced to Sec 7.2)

| Test ID | Requirement / Threat Scenario | Target Environment | Preconditions & Setup | Exact Steps Executed | Expected Result | Observed Result | Current Execution Status | Artifact / Log Reference | Independent Auditor | Open Issue / Blocker |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| QA-HC-01 | Invalid state transition rejected from every non-permitted state | Pre-Dev Target Harness (Unprovisioned) | Attempt `INSERT` `[1]`/`[12]` or unlisted `UPDATE` transitions | NOT EXECUTED | `enforce_complete_lifecycle_fsm` raises `P0001` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| QA-HC-02 | Direct jump to `[19]` from `[2..16]` or `[18]` rejected | Pre-Dev Target Harness (Unprovisioned) | Attempt `[18]->[19]` or `[16]->[19]` | NOT EXECUTED | Strictly rejected (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| QA-HC-03 | Terminal state `[19]` strictly immutable | Pre-Dev Target Harness (Unprovisioned) | Attempt `UPDATE` or `DELETE` on state `[19]` | NOT EXECUTED | Strictly rejected (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| QA-HC-04 | Active `[14. Patient dispute submitted]` blocks deletion | Pre-Dev Target Harness (Unprovisioned) | Attempt `[14]->[17]/[19]` or clear `dispute_active` | NOT EXECUTED | Fails closed (`P0001` / `CHECK`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| QA-HC-05 | Active `[15. Dispute under review]` blocks deletion | Pre-Dev Target Harness (Unprovisioned) | Attempt `[15]->[17]/[19]` before adjudication | NOT EXECUTED | Fails closed (`P0001` / `CHECK`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| QA-HC-06 | `[18. Legal-hold retained]` blocks deletion & timer auto-exit | Pre-Dev Target Harness (Unprovisioned) | Run retention timer on `[18]` or attempt `[18]->[19]` | NOT EXECUTED | Timer has 0 exits from `[18]`; rejected (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| QA-HC-07 | Hold release without prior `PENDING_APPROVAL` request fails | Pre-Dev Target Harness (Unprovisioned) | Approve non-existent `release_request_id` | NOT EXECUTED | Rejected (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| QA-HC-08 | Single-officer / self-approval hold release fails | Pre-Dev Target Harness (Unprovisioned) | Officer A approves own request | NOT EXECUTED | `P0001` separation-of-duties violation | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| QA-HC-09 | Expired hold release request or expired Officer B cap fails | Pre-Dev Target Harness (Unprovisioned) | Approve after `request_expires_at` | NOT EXECUTED | Rejected (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| QA-HC-10 | `SUSPENDED`/`REVOKED` officer or revoked assignment fails hold release | Pre-Dev Target Harness (Unprovisioned) | Revoke Officer A or B pre-approval | NOT EXECUTED | Rejected (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| QA-HC-11 | Deletion while `statutory_retention_active = true` fails | Pre-Dev Target Harness (Unprovisioned) | Attempt `[17]/[19]` or raw flag flip | NOT EXECUTED | Rejected (`P0001` / `CHECK`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| QA-HC-12 | Replay of already-executed transition capability JTI fails | Pre-Dev Target Harness (Unprovisioned) | Resubmit consumed JTI or stale `state_version` | NOT EXECUTED | Rejected by `consumed_at` + `UNIQUE(capability_jti)` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| QA-HC-13 | Concurrent conflicting transitions serialize safely | Pre-Dev Target Harness (Unprovisioned) | Parallel `[5]->[12]` & `[5]->[8]` | NOT EXECUTED | `FOR UPDATE` + `state_version` yields max 1 winner | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| QA-HC-14 | Unauthorized role DML or direct non-gateway broker call fails | Pre-Dev Target Harness (Unprovisioned) | DML or broker call as `web_role` / `compliance_review` | NOT EXECUTED | `42501 permission denied` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| QA-HC-15 | Valid end-to-end 19-state lifecycle & `[18]->[15]/[17]->[19]` succeed | Pre-Dev Target Harness (Unprovisioned) | Clean full lifecycle path execution | NOT EXECUTED | Each step increments `state_version` & writes audit | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| STAT-RET-01 | Direct unauthorized `UPDATE statutory_retention_active = false` fails | Pre-Dev Target Harness (Unprovisioned) | Raw `UPDATE` clearing `statutory_retention_active` | NOT EXECUTED | Trigger raises `P0001`; flag stays `true` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| STAT-RET-02 | Direct unauthorized `UPDATE statutory_retention_active = true` tampering fails | Pre-Dev Target Harness (Unprovisioned) | Set flag `true` without active `statutory_retentions` row | NOT EXECUTED | Trigger raises `P0001` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| STAT-RET-03 | Patient erasure or `[17]/[19]` while statutory retention active fails | Pre-Dev Target Harness (Unprovisioned) | Attempt `[16]->[17]` or `[17]->[19]` | NOT EXECUTED | Rejected (`P0001` / `CHECK`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| STAT-RET-04 | Releasing 1 of 2 active statutory retentions keeps `statutory_retention_active = true` | Pre-Dev Target Harness (Unprovisioned) | 2 active statutory rows; release A only | NOT EXECUTED | Row B keeps flag `true` & record in `[18]` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| STAT-RET-05 | Releasing statutory retention while `legal_hold = true` keeps `[18]` | Pre-Dev Target Harness (Unprovisioned) | Active legal hold + statutory retention; release statutory | NOT EXECUTED | `statutory_retention_active=false`, state stays `[18]` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| STAT-RET-06 | Single-officer self-approval on statutory release fails | Pre-Dev Target Harness (Unprovisioned) | Officer A approves own statutory release | NOT EXECUTED | Rejected (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| STAT-RET-07 | `SUSPENDED`/`REVOKED` officer or revoked assignment fails statutory release | Pre-Dev Target Harness (Unprovisioned) | Revoke officer between Step 1 & Step 2 | NOT EXECUTED | Rejected (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| STAT-RET-08 | Missing `jurisdiction_code`, `legal_basis_ref`, or invalid `authority_scope` fails | Pre-Dev Target Harness (Unprovisioned) | `NULL`/blank jurisdictional parameters | NOT EXECUTED | Rejected (`P0001` / `23514`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| STAT-RET-09 | Expired `statutory_retention_release_requests` fails approval | Pre-Dev Target Harness (Unprovisioned) | `>4 hours` past Step 1 | NOT EXECUTED | Rejected (`P0001`) | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| STAT-RET-10 | `SYSTEM_TIMER` / `PURGE_WORKER` bypassing `[18]` statutory bar fails | Pre-Dev Target Harness (Unprovisioned) | Invoke timer/purge against `[18]` | NOT EXECUTED | 0 transitions in catalog; `P0001` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| STAT-RET-11 | Direct `UPDATE`/`DELETE` on `statutory_retentions` or `statutory_retention_audit` fails | Pre-Dev Target Harness (Unprovisioned) | Mutate or delete audit/retention rows | NOT EXECUTED | `42501` / `trg_protect_statutory_audit P0001` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| STAT-RET-12 | Runtime tampering with `lifecycle_allowed_transitions` fails | Pre-Dev Target Harness (Unprovisioned) | `INSERT`/`UPDATE`/`DELETE` rule catalog | NOT EXECUTED | `42501` / `trg_protect_lifecycle_rules P0001` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| STAT-RET-13 | Dual-control statutory release with active dispute transitions `[18]->[15]` | Pre-Dev Target Harness (Unprovisioned) | `dispute_active=true`, `legal_hold=false` | NOT EXECUTED | Deterministically transitions `[18]->[15]` | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |
| STAT-RET-14 | End-to-end statutory apply -> dual release -> `[17]->[19]` & 13-field audit | Pre-Dev Target Harness (Unprovisioned) | Clean statutory retention full cycle | NOT EXECUTED | All 13 non-PII audit fields logged; `[19]` immutable | NOT RUN — Zero execution performed | NOT RUN | No runtime artifact (Spec only in V2.6.7 Sec 7.2 / Sec 9.4) | Pending Independent Audit (DEC-20) | Gate 5 BLOCKED; test harness not yet provisioned |

---

### 9.5 Complete Reference PostgreSQL V2.6.7 DDL (`FINDINGS 01–06` — `NOT EXECUTED` / `NOT TESTED`)

> **REFERENCE DESIGN ONLY — REQUIRES SPECIALIST REVIEW — NOT EXECUTED — NOT TESTED — NOT VERIFIED — NOT APPROVED.**  
> Includes all `9` secretless roles, `18` hardened tables (`21`-column `compliance_mfa_assertions` with `verified_gateway_id`), `6` immutability/FSM triggers, pure-SQL RFC 8949 deterministic CBOR `build_canonical_cap_v2()`, `ED25519`-only constraints (`ECDSA_P256_SHA256` disabled per `DEC-27`), `gateway_register_capability()`, `gateway_register_mfa_assertion()`, and all `8` `broker_*` procedures enforcing Unified Lock Order `Levels 1–6`.

```sql
-- REFERENCE DESIGN ONLY — REQUIRES SPECIALIST REVIEW — NOT IMPLEMENTED — NOT EXECUTED — NOT TESTED — NOT VERIFIED — NOT APPROVED
-- Release: V2.6.7 | Target Engine: PostgreSQL 16+ with pgcrypto (digest & gen_random_uuid ONLY) in 'extensions' schema.
-- Signature Standard: ED25519 ONLY (PureEdDSA over raw RFC 8949 Core Deterministic CBOR 'VOYEXA-CAP-V2' bytes).
-- ECDSA_P256_SHA256 is DISABLED / FUTURE-ONLY pending DER vs IEEE P1363 encoding standardization (DEC-27).
-- Canonical Payload Standard: 'VOYEXA-CAP-V2' (16-entry integer-keyed CBOR map 0..15 built identically via build_canonical_cap_v2).
-- Trust Boundary Warning (FINDING 01): Vanilla PostgreSQL + pgcrypto lacks native Ed25519 signature verification.
-- Asymmetric Ed25519 & IdP/WebAuthn verification occur off-DB inside the isolated Trusted Capability Verifier Gateway
-- (Option A, authenticating via mTLS/IAM/isolated PgBouncer pool as 'voyexa_cap_verifier_gateway'), OR via audited in-DB 'pgsodium'
-- (unapproved Option B alternative pending DEC-11 / DEC-20). verified_by_gateway = true is NOT cryptographic proof without mTLS/IAM/VPC.
-- Gateway Registration Isolation: 'voyexa_cap_verifier_gateway' has ZERO direct table INSERT/UPDATE/SELECT; it registers
-- capabilities and MFA assertions solely via gateway_register_capability() and gateway_register_mfa_assertion().
-- External IdP Warning (FINDING 02): DB cannot infer FIDO2/AAL3 solely from string 'AAL3_WEBAUTHN_FIDO2'; IdP/WebAuthn & SCIM are NOT OPERATIONAL (DEC-23).
-- Legal Retention Warning (FINDING 03): Statutory retention schedules & release authorities REQUIRE JURISDICTIONAL LEGAL REVIEW (DEC-18/19/26).

-- 0. Migration role (offline/CI schema owner ONLY; never used in runtime pools)
CREATE ROLE voyexa_migrator_owner NOLOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;

-- 1. Least-privilege secretless roles (9 roles total; ZERO password literals or placeholders in DDL)
CREATE ROLE voyexa_cap_verifier_gateway WITH LOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE ROLE voyexa_web_role WITH LOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE ROLE voyexa_compliance_review WITH LOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE ROLE voyexa_cap_registry_exec NOLOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE ROLE voyexa_mfa_registry_exec NOLOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE ROLE voyexa_clinic_broker_exec NOLOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE ROLE voyexa_patient_broker_exec NOLOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE ROLE voyexa_compliance_broker_exec NOLOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE;

CREATE SCHEMA IF NOT EXISTS voyexa_health AUTHORIZATION voyexa_migrator_owner;
CREATE SCHEMA IF NOT EXISTS extensions AUTHORIZATION voyexa_migrator_owner;
-- Ensure pgcrypto (used ONLY for SHA-256 digest() & gen_random_uuid(), NEVER symmetric HMAC) is in extensions:
-- CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;

-- 2A. Per-Pathway Partitioned Ed25519 PUBLIC-KEY Tables ONLY (RFC 8410 44-byte SPKI; ZERO symmetric/private keys)
CREATE TABLE voyexa_health.clinic_broker_public_keys (
  key_id            text NOT NULL,
  key_version       integer NOT NULL CHECK (key_version > 0),
  pathway_scope     text NOT NULL DEFAULT 'CLINIC' CHECK (pathway_scope = 'CLINIC'),
  key_alg           text NOT NULL DEFAULT 'ED25519' CHECK (key_alg = 'ED25519'),
  public_key_spki   bytea NOT NULL CHECK (
    pg_catalog.octet_length(public_key_spki) = 44
    AND pg_catalog.substring(public_key_spki FROM 1 FOR 12) = '\x302a300506032b6570032100'::bytea
  ),
  public_key_sha256 bytea NOT NULL CHECK (pg_catalog.octet_length(public_key_sha256) = 32),
  valid_from        timestamptz NOT NULL,
  valid_until       timestamptz NOT NULL CHECK (valid_until > valid_from),
  revoked_at        timestamptz,
  PRIMARY KEY (key_id, key_version)
);
ALTER TABLE voyexa_health.clinic_broker_public_keys OWNER TO voyexa_migrator_owner;

CREATE TABLE voyexa_health.patient_broker_public_keys (
  key_id            text NOT NULL,
  key_version       integer NOT NULL CHECK (key_version > 0),
  pathway_scope     text NOT NULL DEFAULT 'PATIENT' CHECK (pathway_scope = 'PATIENT'),
  key_alg           text NOT NULL DEFAULT 'ED25519' CHECK (key_alg = 'ED25519'),
  public_key_spki   bytea NOT NULL CHECK (
    pg_catalog.octet_length(public_key_spki) = 44
    AND pg_catalog.substring(public_key_spki FROM 1 FOR 12) = '\x302a300506032b6570032100'::bytea
  ),
  public_key_sha256 bytea NOT NULL CHECK (pg_catalog.octet_length(public_key_sha256) = 32),
  valid_from        timestamptz NOT NULL,
  valid_until       timestamptz NOT NULL CHECK (valid_until > valid_from),
  revoked_at        timestamptz,
  PRIMARY KEY (key_id, key_version)
);
ALTER TABLE voyexa_health.patient_broker_public_keys OWNER TO voyexa_migrator_owner;

CREATE TABLE voyexa_health.compliance_broker_public_keys (
  key_id            text NOT NULL,
  key_version       integer NOT NULL CHECK (key_version > 0),
  pathway_scope     text NOT NULL DEFAULT 'COMPLIANCE' CHECK (pathway_scope = 'COMPLIANCE'),
  key_alg           text NOT NULL DEFAULT 'ED25519' CHECK (key_alg = 'ED25519'),
  public_key_spki   bytea NOT NULL CHECK (
    pg_catalog.octet_length(public_key_spki) = 44
    AND pg_catalog.substring(public_key_spki FROM 1 FOR 12) = '\x302a300506032b6570032100'::bytea
  ),
  public_key_sha256 bytea NOT NULL CHECK (pg_catalog.octet_length(public_key_sha256) = 32),
  valid_from        timestamptz NOT NULL,
  valid_until       timestamptz NOT NULL CHECK (valid_until > valid_from),
  revoked_at        timestamptz,
  PRIMARY KEY (key_id, key_version)
);
ALTER TABLE voyexa_health.compliance_broker_public_keys OWNER TO voyexa_migrator_owner;

-- 2B. Capability Registry with VOYEXA-CAP-V2 Fields, <=60s Lifetime & Immutability Protection (FINDINGS 01 & 03)
CREATE TABLE voyexa_health.broker_capabilities (
  jti                       uuid PRIMARY KEY,
  issuer                    text NOT NULL CHECK (pg_catalog.length(pg_catalog.btrim(issuer)) >= 3),
  audience                  text NOT NULL CHECK (pg_catalog.length(pg_catalog.btrim(audience)) >= 3),
  key_id                    text NOT NULL,
  key_version               integer NOT NULL CHECK (key_version > 0),
  key_alg                   text NOT NULL DEFAULT 'ED25519' CHECK (key_alg = 'ED25519'),
  canonical_version         text NOT NULL DEFAULT 'VOYEXA-CAP-V2' CHECK (canonical_version = 'VOYEXA-CAP-V2'),
  actor_type                text NOT NULL CHECK (actor_type IN ('CLINIC', 'PATIENT', 'COMPLIANCE', 'SYSTEM_TIMER', 'PURGE_WORKER')),
  actor_id                  uuid NOT NULL,
  clinic_id                 uuid,
  case_id                   uuid,
  purpose_code              text,
  operation                 text NOT NULL CHECK (pg_catalog.length(pg_catalog.btrim(operation)) >= 3),
  target_record_id          uuid,
  target_release_request_id uuid,
  bound_assertion_id        uuid,
  payload_sha256            bytea NOT NULL CHECK (pg_catalog.octet_length(payload_sha256) = 32),
  verified_by_gateway       boolean NOT NULL DEFAULT true CHECK (verified_by_gateway = true),
  verified_gateway_id       text NOT NULL CHECK (pg_catalog.length(pg_catalog.btrim(verified_gateway_id)) >= 3),
  verified_signature_sha256 bytea NOT NULL CHECK (pg_catalog.octet_length(verified_signature_sha256) = 32),
  gateway_verified_at       timestamptz NOT NULL,
  issued_at                 timestamptz NOT NULL,
  expires_at                timestamptz NOT NULL CHECK (
    expires_at > issued_at AND expires_at <= issued_at + interval '60 seconds'
  ),
  revoked_at                timestamptz,
  consumed_at               timestamptz,
  CHECK (actor_type <> 'CLINIC' OR clinic_id IS NOT NULL),
  CHECK (actor_type <> 'PATIENT' OR clinic_id IS NULL),
  CHECK (actor_type <> 'COMPLIANCE' OR (case_id IS NOT NULL AND purpose_code IS NOT NULL AND bound_assertion_id IS NOT NULL))
);
ALTER TABLE voyexa_health.broker_capabilities OWNER TO voyexa_migrator_owner;

CREATE OR REPLACE FUNCTION voyexa_health.protect_registered_capabilities()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $plpgsql$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Capability registry is immutable (DELETE prohibited)' USING ERRCODE = 'P0001';
  END IF;
  IF NEW.jti IS DISTINCT FROM OLD.jti
     OR NEW.issuer IS DISTINCT FROM OLD.issuer
     OR NEW.audience IS DISTINCT FROM OLD.audience
     OR NEW.key_id IS DISTINCT FROM OLD.key_id
     OR NEW.key_version IS DISTINCT FROM OLD.key_version
     OR NEW.key_alg IS DISTINCT FROM OLD.key_alg
     OR NEW.canonical_version IS DISTINCT FROM OLD.canonical_version
     OR NEW.actor_type IS DISTINCT FROM OLD.actor_type
     OR NEW.actor_id IS DISTINCT FROM OLD.actor_id
     OR NEW.clinic_id IS DISTINCT FROM OLD.clinic_id
     OR NEW.case_id IS DISTINCT FROM OLD.case_id
     OR NEW.purpose_code IS DISTINCT FROM OLD.purpose_code
     OR NEW.operation IS DISTINCT FROM OLD.operation
     OR NEW.target_record_id IS DISTINCT FROM OLD.target_record_id
     OR NEW.target_release_request_id IS DISTINCT FROM OLD.target_release_request_id
     OR NEW.bound_assertion_id IS DISTINCT FROM OLD.bound_assertion_id
     OR NEW.payload_sha256 IS DISTINCT FROM OLD.payload_sha256
     OR NEW.verified_by_gateway IS DISTINCT FROM OLD.verified_by_gateway
     OR NEW.verified_gateway_id IS DISTINCT FROM OLD.verified_gateway_id
     OR NEW.verified_signature_sha256 IS DISTINCT FROM OLD.verified_signature_sha256
     OR NEW.gateway_verified_at IS DISTINCT FROM OLD.gateway_verified_at
     OR NEW.issued_at IS DISTINCT FROM OLD.issued_at
     OR NEW.expires_at IS DISTINCT FROM OLD.expires_at THEN
    RAISE EXCEPTION 'Registered capability attributes are strictly immutable' USING ERRCODE = 'P0001';
  END IF;
  IF (OLD.consumed_at IS NOT NULL AND NEW.consumed_at IS DISTINCT FROM OLD.consumed_at)
     OR (OLD.revoked_at IS NOT NULL AND NEW.revoked_at IS DISTINCT FROM OLD.revoked_at) THEN
    RAISE EXCEPTION 'Capability consumed_at / revoked_at are write-once' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$plpgsql$;
ALTER FUNCTION voyexa_health.protect_registered_capabilities() OWNER TO voyexa_migrator_owner;
CREATE TRIGGER trg_protect_registered_capabilities
  BEFORE UPDATE OR DELETE ON voyexa_health.broker_capabilities
  FOR EACH ROW EXECUTE FUNCTION voyexa_health.protect_registered_capabilities();

-- 2C. Appointment Requests with Complete Lifecycle State & Statutory Retention Invariants
-- Note: [1. Draft] has ZERO server persistence; CHECK (state_code BETWEEN 2 AND 19) enforces non-persistence of drafts.
CREATE TABLE voyexa_health.appointment_requests (
  id                         uuid PRIMARY KEY,
  clinic_id                  uuid NOT NULL,
  patient_user_id            uuid NOT NULL,
  state_code                 smallint NOT NULL DEFAULT 2 CHECK (state_code BETWEEN 2 AND 19),
  scheduled_at               timestamptz,
  dispute_active             boolean NOT NULL DEFAULT false,
  legal_hold                 boolean NOT NULL DEFAULT false,
  statutory_retention_active boolean NOT NULL DEFAULT false,
  state_version              integer NOT NULL DEFAULT 1 CHECK (state_version >= 1),
  last_transition_event      text NOT NULL DEFAULT 'EVT_SUBMITTED',
  last_actor_type            text NOT NULL DEFAULT 'PATIENT'
                               CHECK (last_actor_type IN ('PATIENT', 'CLINIC', 'COMPLIANCE', 'SYSTEM_TIMER', 'PURGE_WORKER')),
  last_transition_jti        uuid,
  admin_payload              bytea NOT NULL,
  updated_at                 timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  CHECK (state_code NOT IN (14, 15) OR dispute_active = true),
  CHECK (state_code <> 18 OR (legal_hold = true OR statutory_retention_active = true)),
  CHECK (state_code NOT IN (17, 19) OR (dispute_active = false AND legal_hold = false AND statutory_retention_active = false)),
  CHECK (state_code <> 19 OR pg_catalog.octet_length(admin_payload) = 0)
);
ALTER TABLE voyexa_health.appointment_requests OWNER TO voyexa_migrator_owner;

-- 2D. Declarative Immutable 19-State Allowed Transition Rules Table
CREATE TABLE voyexa_health.lifecycle_allowed_transitions (
  source_state             smallint NOT NULL CHECK (source_state BETWEEN 2 AND 18),
  event_code               text NOT NULL,
  destination_state        smallint NOT NULL CHECK (destination_state BETWEEN 3 AND 19),
  allowed_actor_type       text NOT NULL CHECK (allowed_actor_type IN ('PATIENT', 'CLINIC', 'COMPLIANCE', 'SYSTEM_TIMER', 'PURGE_WORKER')),
  requires_dispute_clear   boolean NOT NULL DEFAULT false,
  requires_hold_clear      boolean NOT NULL DEFAULT false,
  requires_statutory_clear boolean NOT NULL DEFAULT false,
  PRIMARY KEY (source_state, event_code, destination_state, allowed_actor_type)
);
ALTER TABLE voyexa_health.lifecycle_allowed_transitions OWNER TO voyexa_migrator_owner;

INSERT INTO voyexa_health.lifecycle_allowed_transitions
  (source_state, event_code, destination_state, allowed_actor_type, requires_dispute_clear, requires_hold_clear, requires_statutory_clear)
VALUES
  (2,  'EVT_RECEIVED',                       3,  'CLINIC',       false, false, false),
  (2,  'EVT_EXPIRED_UNANSWERED',             10, 'SYSTEM_TIMER', false, false, false),
  (3,  'EVT_EXPIRED_UNANSWERED',             10, 'SYSTEM_TIMER', false, false, false),
  (4,  'EVT_EXPIRED_UNANSWERED',             10, 'SYSTEM_TIMER', false, false, false),
  (6,  'EVT_EXPIRED_UNANSWERED',             10, 'SYSTEM_TIMER', false, false, false),
  (5,  'EVT_EXPIRED_UNREPORTED_POST_SLOT',   10, 'SYSTEM_TIMER', false, false, false),
  (7,  'EVT_EXPIRED_UNREPORTED_POST_SLOT',   10, 'SYSTEM_TIMER', false, false, false),
  (3,  'EVT_ACCEPTED',                       4,  'CLINIC',       false, false, false),
  (4,  'EVT_SCHEDULED',                      5,  'CLINIC',       false, false, false),
  (4,  'EVT_SCHEDULED',                      5,  'PATIENT',      false, false, false),
  (5,  'EVT_RESCHEDULE_REQ',                 6,  'PATIENT',      false, false, false),
  (5,  'EVT_RESCHEDULE_REQ',                 6,  'CLINIC',       false, false, false),
  (7,  'EVT_RESCHEDULE_REQ',                 6,  'PATIENT',      false, false, false),
  (7,  'EVT_RESCHEDULE_REQ',                 6,  'CLINIC',       false, false, false),
  (6,  'EVT_RESCHEDULED',                    7,  'CLINIC',       false, false, false),
  (6,  'EVT_RESCHEDULED',                    7,  'PATIENT',      false, false, false),
  (2,  'EVT_CANCELLED_PATIENT',              8,  'PATIENT',      false, false, false),
  (3,  'EVT_CANCELLED_PATIENT',              8,  'PATIENT',      false, false, false),
  (4,  'EVT_CANCELLED_PATIENT',              8,  'PATIENT',      false, false, false),
  (5,  'EVT_CANCELLED_PATIENT',              8,  'PATIENT',      false, false, false),
  (6,  'EVT_CANCELLED_PATIENT',              8,  'PATIENT',      false, false, false),
  (7,  'EVT_CANCELLED_PATIENT',              8,  'PATIENT',      false, false, false),
  (3,  'EVT_CANCELLED_PROVIDER',             9,  'CLINIC',       false, false, false),
  (4,  'EVT_CANCELLED_PROVIDER',             9,  'CLINIC',       false, false, false),
  (5,  'EVT_CANCELLED_PROVIDER',             9,  'CLINIC',       false, false, false),
  (6,  'EVT_CANCELLED_PROVIDER',             9,  'CLINIC',       false, false, false),
  (7,  'EVT_CANCELLED_PROVIDER',             9,  'CLINIC',       false, false, false),
  (5,  'EVT_NO_SHOW_RECORDED',               11, 'CLINIC',       false, false, false),
  (7,  'EVT_NO_SHOW_RECORDED',               11, 'CLINIC',       false, false, false),
  (11, 'EVT_CONCLUDED_NO_SHOW_UNDISPUTED',   16, 'SYSTEM_TIMER', true,  false, false),
  (5,  'EVT_ATTENDANCE_RECORDED',            12, 'CLINIC',       false, false, false),
  (7,  'EVT_ATTENDANCE_RECORDED',            12, 'CLINIC',       false, false, false),
  (12, 'EVT_ATTENDANCE_NOTIFIED',            13, 'SYSTEM_TIMER', false, false, false),
  (13, 'EVT_CONCLUDED_ADMIN_UNDISPUTED',     16, 'SYSTEM_TIMER', true,  false, false),
  (11, 'EVT_DISPUTE_SUBMITTED',              14, 'PATIENT',      false, false, false),
  (13, 'EVT_DISPUTE_SUBMITTED',              14, 'PATIENT',      false, false, false),
  (14, 'EVT_DISPUTE_UNDER_REVIEW',           15, 'COMPLIANCE',   false, false, false),
  (15, 'EVT_CONCLUDED_DISPUTE_UPHELD',       16, 'COMPLIANCE',   true,  true,  false),
  (15, 'EVT_CONCLUDED_DISPUTE_DISMISSED',    16, 'COMPLIANCE',   true,  true,  false),
  (8,  'EVT_DELETION_PENDING',               17, 'SYSTEM_TIMER', true,  true,  true),
  (8,  'EVT_DELETION_PENDING',               17, 'PATIENT',      true,  true,  true),
  (9,  'EVT_DELETION_PENDING',               17, 'SYSTEM_TIMER', true,  true,  true),
  (9,  'EVT_DELETION_PENDING',               17, 'PATIENT',      true,  true,  true),
  (10, 'EVT_DELETION_PENDING',               17, 'SYSTEM_TIMER', true,  true,  true),
  (10, 'EVT_DELETION_PENDING',               17, 'PATIENT',      true,  true,  true),
  (16, 'EVT_DELETION_PENDING',               17, 'SYSTEM_TIMER', true,  true,  true),
  (16, 'EVT_DELETION_PENDING',               17, 'PATIENT',      true,  true,  true),
  (8,  'EVT_LEGAL_HOLD_RETAINED',            18, 'COMPLIANCE',   false, false, false),
  (9,  'EVT_LEGAL_HOLD_RETAINED',            18, 'COMPLIANCE',   false, false, false),
  (10, 'EVT_LEGAL_HOLD_RETAINED',            18, 'COMPLIANCE',   false, false, false),
  (14, 'EVT_LEGAL_HOLD_RETAINED',            18, 'COMPLIANCE',   false, false, false),
  (15, 'EVT_LEGAL_HOLD_RETAINED',            18, 'COMPLIANCE',   false, false, false),
  (16, 'EVT_LEGAL_HOLD_RETAINED',            18, 'COMPLIANCE',   false, false, false),
  (17, 'EVT_LEGAL_HOLD_RETAINED',            18, 'COMPLIANCE',   false, false, false),
  (18, 'EVT_LEGAL_HOLD_RETAINED',            18, 'COMPLIANCE',   false, false, false),
  (8,  'EVT_STATUTORY_RETENTION_APPLIED',    18, 'COMPLIANCE',   false, false, false),
  (9,  'EVT_STATUTORY_RETENTION_APPLIED',    18, 'COMPLIANCE',   false, false, false),
  (10, 'EVT_STATUTORY_RETENTION_APPLIED',    18, 'COMPLIANCE',   false, false, false),
  (14, 'EVT_STATUTORY_RETENTION_APPLIED',    18, 'COMPLIANCE',   false, false, false),
  (15, 'EVT_STATUTORY_RETENTION_APPLIED',    18, 'COMPLIANCE',   false, false, false),
  (16, 'EVT_STATUTORY_RETENTION_APPLIED',    18, 'COMPLIANCE',   false, false, false),
  (17, 'EVT_STATUTORY_RETENTION_APPLIED',    18, 'COMPLIANCE',   false, false, false),
  (18, 'EVT_STATUTORY_RETENTION_APPLIED',    18, 'COMPLIANCE',   false, false, false),
  (18, 'EVT_LEGAL_HOLD_RELEASED',            18, 'COMPLIANCE',   false, false, false),
  (18, 'EVT_LEGAL_HOLD_RELEASED_TO_DISPUTE', 15, 'COMPLIANCE',   false, true,  true),
  (18, 'EVT_LEGAL_HOLD_RELEASED',            17, 'COMPLIANCE',   true,  true,  true),
  (18, 'EVT_STATUTORY_RETENTION_RELEASED',   18, 'COMPLIANCE',   false, false, false),
  (18, 'EVT_STATUTORY_RETENTION_RELEASED',   15, 'COMPLIANCE',   false, true,  true),
  (18, 'EVT_STATUTORY_RETENTION_RELEASED',   17, 'COMPLIANCE',   true,  true,  true),
  (17, 'EVT_CRYPTO_SHREDDED',                19, 'PURGE_WORKER', true,  true,  true);

CREATE OR REPLACE FUNCTION voyexa_health.protect_lifecycle_allowed_transitions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $plpgsql$
BEGIN
  RAISE EXCEPTION 'Lifecycle catalog is strictly immutable at runtime' USING ERRCODE = 'P0001';
END;
$plpgsql$;
ALTER FUNCTION voyexa_health.protect_lifecycle_allowed_transitions() OWNER TO voyexa_migrator_owner;
CREATE TRIGGER trg_protect_lifecycle_rules
  BEFORE INSERT OR UPDATE OR DELETE ON voyexa_health.lifecycle_allowed_transitions
  FOR EACH ROW EXECUTE FUNCTION voyexa_health.protect_lifecycle_allowed_transitions();

-- Append-only Transition Event Ledger
CREATE TABLE voyexa_health.appointment_transition_events (
  transition_event_id    uuid PRIMARY KEY,
  appointment_request_id uuid NOT NULL REFERENCES voyexa_health.appointment_requests(id),
  source_state           smallint,
  destination_state      smallint NOT NULL,
  event_code             text NOT NULL,
  actor_type             text NOT NULL,
  actor_id               uuid NOT NULL,
  capability_jti         uuid NOT NULL UNIQUE,
  expected_state_version integer NOT NULL,
  occurred_at            timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp()
);
ALTER TABLE voyexa_health.appointment_transition_events OWNER TO voyexa_migrator_owner;

-- 2E. Compliance Officers, 21-Field MFA Assertions (verified_gateway_id), Assignments, Holds & Hold Release
CREATE TABLE voyexa_health.compliance_officers (
  officer_id                    uuid PRIMARY KEY,
  identity_subject              text NOT NULL UNIQUE,
  officer_status                text NOT NULL CHECK (officer_status IN ('ACTIVE', 'SUSPENDED', 'REVOKED')),
  can_request_hold_release      boolean NOT NULL DEFAULT false,
  can_approve_hold_release      boolean NOT NULL DEFAULT false,
  can_apply_statutory_retention boolean NOT NULL DEFAULT false,
  can_request_statutory_release boolean NOT NULL DEFAULT false,
  can_approve_statutory_release boolean NOT NULL DEFAULT false,
  mfa_enforced                  boolean NOT NULL DEFAULT true CHECK (mfa_enforced = true),
  status_changed_at             timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp()
);
ALTER TABLE voyexa_health.compliance_officers OWNER TO voyexa_migrator_owner;

-- Cryptographically Bound Non-Secret IdP/WebAuthn Step-Up Assertion Ledger (All 21 Mandatory Fields; zero raw tokens/secrets)
CREATE TABLE voyexa_health.compliance_mfa_assertions (
  assertion_id             uuid PRIMARY KEY,
  officer_id               uuid NOT NULL REFERENCES voyexa_health.compliance_officers(officer_id),
  identity_subject         text NOT NULL,
  idp_issuer               text NOT NULL CHECK (pg_catalog.length(pg_catalog.btrim(idp_issuer)) >= 3),
  idp_session_id           text NOT NULL CHECK (pg_catalog.length(pg_catalog.btrim(idp_session_id)) >= 3),
  auth_event_id            text NOT NULL CHECK (pg_catalog.length(pg_catalog.btrim(auth_event_id)) >= 3),
  mfa_assurance_level      text NOT NULL CHECK (mfa_assurance_level IN ('AAL3_WEBAUTHN_FIDO2', 'HW_TOKEN_FIDO2')),
  auth_issued_at           timestamptz NOT NULL,
  auth_expires_at          timestamptz NOT NULL CHECK (
    auth_expires_at > auth_issued_at AND auth_expires_at <= auth_issued_at + interval '300 seconds'
  ),
  bound_capability_jti     uuid NOT NULL UNIQUE,
  bound_release_request_id uuid,
  case_id                  uuid NOT NULL,
  appointment_request_id   uuid NOT NULL REFERENCES voyexa_health.appointment_requests(id),
  target_record_id         uuid NOT NULL,
  purpose_code             text NOT NULL,
  operation                text NOT NULL,
  assertion_nonce          text NOT NULL CHECK (pg_catalog.length(pg_catalog.btrim(assertion_nonce)) >= 8),
  assertion_digest_sha256  bytea NOT NULL CHECK (pg_catalog.octet_length(assertion_digest_sha256) = 32),
  verified_gateway_id      text NOT NULL CHECK (pg_catalog.length(pg_catalog.btrim(verified_gateway_id)) >= 3),
  verified_at              timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  consumed_at              timestamptz,
  UNIQUE (idp_issuer, assertion_nonce)
);
ALTER TABLE voyexa_health.compliance_mfa_assertions OWNER TO voyexa_migrator_owner;

CREATE OR REPLACE FUNCTION voyexa_health.protect_registered_mfa_assertions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $plpgsql$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'MFA assertion ledger is immutable (DELETE prohibited)' USING ERRCODE = 'P0001';
  END IF;
  IF NEW.assertion_id IS DISTINCT FROM OLD.assertion_id
     OR NEW.officer_id IS DISTINCT FROM OLD.officer_id
     OR NEW.identity_subject IS DISTINCT FROM OLD.identity_subject
     OR NEW.idp_issuer IS DISTINCT FROM OLD.idp_issuer
     OR NEW.idp_session_id IS DISTINCT FROM OLD.idp_session_id
     OR NEW.auth_event_id IS DISTINCT FROM OLD.auth_event_id
     OR NEW.mfa_assurance_level IS DISTINCT FROM OLD.mfa_assurance_level
     OR NEW.auth_issued_at IS DISTINCT FROM OLD.auth_issued_at
     OR NEW.auth_expires_at IS DISTINCT FROM OLD.auth_expires_at
     OR NEW.bound_capability_jti IS DISTINCT FROM OLD.bound_capability_jti
     OR NEW.bound_release_request_id IS DISTINCT FROM OLD.bound_release_request_id
     OR NEW.case_id IS DISTINCT FROM OLD.case_id
     OR NEW.appointment_request_id IS DISTINCT FROM OLD.appointment_request_id
     OR NEW.target_record_id IS DISTINCT FROM OLD.target_record_id
     OR NEW.purpose_code IS DISTINCT FROM OLD.purpose_code
     OR NEW.operation IS DISTINCT FROM OLD.operation
     OR NEW.assertion_nonce IS DISTINCT FROM OLD.assertion_nonce
     OR NEW.assertion_digest_sha256 IS DISTINCT FROM OLD.assertion_digest_sha256
     OR NEW.verified_gateway_id IS DISTINCT FROM OLD.verified_gateway_id
     OR NEW.verified_at IS DISTINCT FROM OLD.verified_at THEN
    RAISE EXCEPTION 'Registered MFA assertion claims are strictly immutable' USING ERRCODE = 'P0001';
  END IF;
  IF OLD.consumed_at IS NOT NULL AND NEW.consumed_at IS DISTINCT FROM OLD.consumed_at THEN
    RAISE EXCEPTION 'MFA assertion consumed_at is strictly write-once' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$plpgsql$;
ALTER FUNCTION voyexa_health.protect_registered_mfa_assertions() OWNER TO voyexa_migrator_owner;
CREATE TRIGGER trg_protect_registered_mfa_assertions
  BEFORE UPDATE OR DELETE ON voyexa_health.compliance_mfa_assertions
  FOR EACH ROW EXECUTE FUNCTION voyexa_health.protect_registered_mfa_assertions();

CREATE TABLE voyexa_health.compliance_case_assignments (
  case_id                uuid NOT NULL,
  appointment_request_id uuid NOT NULL REFERENCES voyexa_health.appointment_requests(id),
  officer_id             uuid NOT NULL REFERENCES voyexa_health.compliance_officers(officer_id),
  assigned_by_officer_id uuid NOT NULL CHECK (assigned_by_officer_id <> officer_id),
  purpose_code           text NOT NULL CHECK (purpose_code IN (
    'DISPUTE_ADJUDICATION', 'LEGAL_HOLD_PLACEMENT', 'LEGAL_HOLD_RELEASE',
    'HOLD_CASE_INSPECTION', 'STATUTORY_RETENTION_ADMIN', 'STATUTORY_RETENTION_RELEASE'
  )),
  granted_at             timestamptz NOT NULL,
  expires_at             timestamptz NOT NULL CHECK (expires_at > granted_at),
  revoked_at             timestamptz,
  PRIMARY KEY (case_id, appointment_request_id, officer_id, purpose_code)
);
ALTER TABLE voyexa_health.compliance_case_assignments OWNER TO voyexa_migrator_owner;

CREATE TABLE voyexa_health.legal_holds (
  legal_hold_id          uuid PRIMARY KEY,
  appointment_request_id uuid NOT NULL REFERENCES voyexa_health.appointment_requests(id),
  case_id                uuid NOT NULL,
  hold_reason_code       text NOT NULL,
  hold_authority_ref     text NOT NULL,
  hold_status            text NOT NULL CHECK (hold_status IN ('ACTIVE', 'RELEASED')),
  placed_by_officer_id   uuid NOT NULL REFERENCES voyexa_health.compliance_officers(officer_id),
  placed_at              timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  released_at            timestamptz
);
ALTER TABLE voyexa_health.legal_holds OWNER TO voyexa_migrator_owner;

CREATE TABLE voyexa_health.compliance_hold_release_requests (
  release_request_id       uuid PRIMARY KEY,
  case_id                  uuid NOT NULL,
  appointment_request_id   uuid NOT NULL REFERENCES voyexa_health.appointment_requests(id),
  legal_hold_id            uuid NOT NULL REFERENCES voyexa_health.legal_holds(legal_hold_id),
  requested_by_officer_id  uuid NOT NULL REFERENCES voyexa_health.compliance_officers(officer_id),
  requester_capability_jti uuid NOT NULL UNIQUE,
  requester_assertion_id   uuid NOT NULL UNIQUE REFERENCES voyexa_health.compliance_mfa_assertions(assertion_id),
  requester_idp_session_id text NOT NULL,
  requester_auth_event_id  text NOT NULL,
  purpose_code             text NOT NULL DEFAULT 'LEGAL_HOLD_RELEASE' CHECK (purpose_code = 'LEGAL_HOLD_RELEASE'),
  request_reason_code      text NOT NULL,
  status                   text NOT NULL CHECK (status IN ('PENDING_APPROVAL', 'APPROVED_EXECUTED', 'REJECTED', 'EXPIRED', 'CANCELLED')),
  created_at               timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  request_expires_at       timestamptz NOT NULL CHECK (request_expires_at > created_at),
  resolved_at              timestamptz
);
ALTER TABLE voyexa_health.compliance_hold_release_requests OWNER TO voyexa_migrator_owner;

CREATE TABLE voyexa_health.compliance_hold_release_approvals (
  approval_id              uuid PRIMARY KEY,
  release_request_id       uuid NOT NULL UNIQUE REFERENCES voyexa_health.compliance_hold_release_requests(release_request_id),
  approved_by_officer_id   uuid NOT NULL REFERENCES voyexa_health.compliance_officers(officer_id),
  approver_capability_jti  uuid NOT NULL UNIQUE,
  approver_assertion_id    uuid NOT NULL UNIQUE REFERENCES voyexa_health.compliance_mfa_assertions(assertion_id),
  approver_idp_session_id  text NOT NULL,
  approver_auth_event_id   text NOT NULL,
  decision                 text NOT NULL CHECK (decision IN ('APPROVE_RELEASE', 'REJECT_RELEASE')),
  decided_at               timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp()
);
ALTER TABLE voyexa_health.compliance_hold_release_approvals OWNER TO voyexa_migrator_owner;

-- 2F. Governed Statutory Retention, Dual-Control Release & Append-Only Audit Tables (FINDING 03)
CREATE TABLE voyexa_health.statutory_retentions (
  statutory_retention_id uuid PRIMARY KEY,
  appointment_request_id uuid NOT NULL REFERENCES voyexa_health.appointment_requests(id),
  case_id                uuid NOT NULL,
  jurisdiction_code      text NOT NULL CHECK (pg_catalog.length(pg_catalog.btrim(jurisdiction_code)) >= 2),
  legal_basis_ref        text NOT NULL CHECK (pg_catalog.length(pg_catalog.btrim(legal_basis_ref)) >= 3),
  authority_scope        text NOT NULL CHECK (authority_scope IN (
    'STATUTORY_SCHEDULE_EXPIRED', 'COMPETENT_AUTHORITY_ORDER', 'REGULATORY_DIRECTIVE', 'LEGAL_COUNSEL_DETERMINATION'
  )),
  retention_until        timestamptz,
  retention_status       text NOT NULL CHECK (retention_status IN ('ACTIVE', 'RELEASED')),
  applied_by_officer_id  uuid NOT NULL REFERENCES voyexa_health.compliance_officers(officer_id),
  applied_assertion_id   uuid NOT NULL REFERENCES voyexa_health.compliance_mfa_assertions(assertion_id),
  applied_capability_jti uuid NOT NULL UNIQUE,
  applied_at             timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  released_at            timestamptz
);
ALTER TABLE voyexa_health.statutory_retentions OWNER TO voyexa_migrator_owner;

CREATE TABLE voyexa_health.statutory_retention_release_requests (
  release_request_id       uuid PRIMARY KEY,
  case_id                  uuid NOT NULL,
  appointment_request_id   uuid NOT NULL REFERENCES voyexa_health.appointment_requests(id),
  statutory_retention_id   uuid NOT NULL REFERENCES voyexa_health.statutory_retentions(statutory_retention_id),
  jurisdiction_code        text NOT NULL CHECK (pg_catalog.length(pg_catalog.btrim(jurisdiction_code)) >= 2),
  legal_basis_ref          text NOT NULL CHECK (pg_catalog.length(pg_catalog.btrim(legal_basis_ref)) >= 3),
  authority_scope          text NOT NULL CHECK (authority_scope IN (
    'STATUTORY_SCHEDULE_EXPIRED', 'COMPETENT_AUTHORITY_ORDER', 'REGULATORY_DIRECTIVE', 'LEGAL_COUNSEL_DETERMINATION'
  )),
  release_authority_ref    text NOT NULL CHECK (pg_catalog.length(pg_catalog.btrim(release_authority_ref)) >= 3),
  requested_by_officer_id  uuid NOT NULL REFERENCES voyexa_health.compliance_officers(officer_id),
  requester_capability_jti uuid NOT NULL UNIQUE,
  requester_assertion_id   uuid NOT NULL UNIQUE REFERENCES voyexa_health.compliance_mfa_assertions(assertion_id),
  requester_idp_session_id text NOT NULL,
  requester_auth_event_id  text NOT NULL,
  status                   text NOT NULL CHECK (status IN ('PENDING_APPROVAL', 'APPROVED_EXECUTED', 'REJECTED', 'EXPIRED', 'CANCELLED')),
  created_at               timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  request_expires_at       timestamptz NOT NULL CHECK (request_expires_at > created_at),
  resolved_at              timestamptz
);
ALTER TABLE voyexa_health.statutory_retention_release_requests OWNER TO voyexa_migrator_owner;

CREATE TABLE voyexa_health.statutory_retention_release_approvals (
  approval_id              uuid PRIMARY KEY,
  release_request_id       uuid NOT NULL UNIQUE REFERENCES voyexa_health.statutory_retention_release_requests(release_request_id),
  approved_by_officer_id   uuid NOT NULL REFERENCES voyexa_health.compliance_officers(officer_id),
  approver_capability_jti  uuid NOT NULL UNIQUE,
  approver_assertion_id    uuid NOT NULL UNIQUE REFERENCES voyexa_health.compliance_mfa_assertions(assertion_id),
  approver_idp_session_id  text NOT NULL,
  approver_auth_event_id   text NOT NULL,
  decision                 text NOT NULL CHECK (decision IN ('APPROVE_STATUTORY_RELEASE', 'REJECT_STATUTORY_RELEASE')),
  decided_at               timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp()
);
ALTER TABLE voyexa_health.statutory_retention_release_approvals OWNER TO voyexa_migrator_owner;

-- Append-Only 13-Field Non-PII / Non-Secret Statutory Retention Audit Table
CREATE TABLE voyexa_health.statutory_retention_audit (
  audit_id                 uuid PRIMARY KEY,
  occurred_at              timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  appointment_request_id   uuid NOT NULL,
  statutory_retention_id   uuid NOT NULL,
  release_request_id       uuid,
  jurisdiction_code        text NOT NULL,
  legal_basis_ref          text NOT NULL,
  operation                text NOT NULL,
  requesting_officer_id    uuid NOT NULL,
  approving_officer_id     uuid,
  requester_capability_jti uuid NOT NULL,
  approver_capability_jti  uuid,
  outcome_code             text NOT NULL
);
ALTER TABLE voyexa_health.statutory_retention_audit OWNER TO voyexa_migrator_owner;

-- Privacy-minimized append-only non-PII / non-secret compliance audit table
CREATE TABLE voyexa_health.compliance_access_audit (
  audit_id                uuid PRIMARY KEY,
  occurred_at             timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  officer_id              uuid NOT NULL,
  approver_id             uuid,
  case_id                 uuid NOT NULL,
  request_id              uuid NOT NULL,
  release_request_id      uuid,
  legal_hold_id           uuid,
  purpose_code            text NOT NULL,
  operation               text NOT NULL,
  capability_jti          uuid NOT NULL,
  approver_capability_jti uuid,
  requester_assertion_id  uuid,
  approver_assertion_id   uuid,
  outcome_code            text NOT NULL
);
ALTER TABLE voyexa_health.compliance_access_audit OWNER TO voyexa_migrator_owner;

CREATE OR REPLACE FUNCTION voyexa_health.protect_append_only_audit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $plpgsql$
BEGIN
  RAISE EXCEPTION 'Audit ledger is strictly append-only (UPDATE/DELETE prohibited)' USING ERRCODE = 'P0001';
END;
$plpgsql$;
ALTER FUNCTION voyexa_health.protect_append_only_audit() OWNER TO voyexa_migrator_owner;
CREATE TRIGGER trg_protect_statutory_audit
  BEFORE UPDATE OR DELETE ON voyexa_health.statutory_retention_audit
  FOR EACH ROW EXECUTE FUNCTION voyexa_health.protect_append_only_audit();
CREATE TRIGGER trg_protect_compliance_audit
  BEFORE UPDATE OR DELETE ON voyexa_health.compliance_access_audit
  FOR EACH ROW EXECUTE FUNCTION voyexa_health.protect_append_only_audit();
CREATE TRIGGER trg_protect_transition_events
  BEFORE UPDATE OR DELETE ON voyexa_health.appointment_transition_events
  FOR EACH ROW EXECUTE FUNCTION voyexa_health.protect_append_only_audit();

-- 3. Strict least-privilege schema & table grants (Gateway holds ZERO direct table grants!)
REVOKE ALL ON SCHEMA voyexa_health FROM PUBLIC;
REVOKE ALL ON SCHEMA extensions FROM PUBLIC;
GRANT USAGE ON SCHEMA voyexa_health TO
  voyexa_cap_verifier_gateway, voyexa_cap_registry_exec, voyexa_mfa_registry_exec,
  voyexa_clinic_broker_exec, voyexa_patient_broker_exec, voyexa_compliance_broker_exec;
GRANT USAGE ON SCHEMA extensions TO
  voyexa_cap_registry_exec, voyexa_mfa_registry_exec,
  voyexa_clinic_broker_exec, voyexa_patient_broker_exec, voyexa_compliance_broker_exec;

REVOKE ALL ON TABLE
  voyexa_health.clinic_broker_public_keys,
  voyexa_health.patient_broker_public_keys,
  voyexa_health.compliance_broker_public_keys,
  voyexa_health.broker_capabilities,
  voyexa_health.appointment_requests,
  voyexa_health.lifecycle_allowed_transitions,
  voyexa_health.appointment_transition_events,
  voyexa_health.compliance_officers,
  voyexa_health.compliance_mfa_assertions,
  voyexa_health.compliance_case_assignments,
  voyexa_health.legal_holds,
  voyexa_health.compliance_hold_release_requests,
  voyexa_health.compliance_hold_release_approvals,
  voyexa_health.statutory_retentions,
  voyexa_health.statutory_retention_release_requests,
  voyexa_health.statutory_retention_release_approvals,
  voyexa_health.statutory_retention_audit,
  voyexa_health.compliance_access_audit
FROM PUBLIC, voyexa_cap_verifier_gateway, voyexa_web_role, voyexa_compliance_review,
     voyexa_cap_registry_exec, voyexa_mfa_registry_exec,
     voyexa_clinic_broker_exec, voyexa_patient_broker_exec, voyexa_compliance_broker_exec;

-- Gateway registry owners hold minimal non-direct-bypass privileges strictly required for registration
GRANT SELECT, INSERT ON TABLE voyexa_health.broker_capabilities TO voyexa_cap_registry_exec;
GRANT SELECT ON TABLE voyexa_health.clinic_broker_public_keys TO voyexa_cap_registry_exec;
GRANT SELECT ON TABLE voyexa_health.patient_broker_public_keys TO voyexa_cap_registry_exec;
GRANT SELECT ON TABLE voyexa_health.compliance_broker_public_keys TO voyexa_cap_registry_exec;

GRANT SELECT, INSERT ON TABLE voyexa_health.compliance_mfa_assertions TO voyexa_mfa_registry_exec;
GRANT SELECT ON TABLE voyexa_health.compliance_officers TO voyexa_mfa_registry_exec;

-- Execution broker role table grants
GRANT SELECT, INSERT, UPDATE ON TABLE voyexa_health.appointment_requests TO voyexa_clinic_broker_exec, voyexa_patient_broker_exec;
GRANT SELECT, UPDATE ON TABLE voyexa_health.appointment_requests TO voyexa_compliance_broker_exec;
GRANT SELECT ON TABLE voyexa_health.lifecycle_allowed_transitions TO voyexa_clinic_broker_exec, voyexa_patient_broker_exec, voyexa_compliance_broker_exec;
GRANT SELECT, INSERT ON TABLE voyexa_health.appointment_transition_events TO voyexa_clinic_broker_exec, voyexa_patient_broker_exec, voyexa_compliance_broker_exec;
GRANT SELECT, UPDATE ON TABLE voyexa_health.broker_capabilities TO voyexa_clinic_broker_exec, voyexa_patient_broker_exec, voyexa_compliance_broker_exec;
GRANT SELECT ON TABLE voyexa_health.clinic_broker_public_keys TO voyexa_clinic_broker_exec;
GRANT SELECT ON TABLE voyexa_health.patient_broker_public_keys TO voyexa_patient_broker_exec;
GRANT SELECT ON TABLE voyexa_health.compliance_broker_public_keys TO voyexa_compliance_broker_exec;
GRANT SELECT ON TABLE voyexa_health.compliance_officers TO voyexa_compliance_broker_exec;
GRANT SELECT, UPDATE ON TABLE voyexa_health.compliance_mfa_assertions TO voyexa_compliance_broker_exec;
GRANT SELECT ON TABLE voyexa_health.compliance_case_assignments TO voyexa_compliance_broker_exec;
GRANT SELECT, UPDATE ON TABLE voyexa_health.legal_holds TO voyexa_compliance_broker_exec;
GRANT SELECT, INSERT, UPDATE ON TABLE voyexa_health.compliance_hold_release_requests TO voyexa_compliance_broker_exec;
GRANT SELECT, INSERT ON TABLE voyexa_health.compliance_hold_release_approvals TO voyexa_compliance_broker_exec;
GRANT SELECT, INSERT, UPDATE ON TABLE voyexa_health.statutory_retentions TO voyexa_compliance_broker_exec;
GRANT SELECT, INSERT, UPDATE ON TABLE voyexa_health.statutory_retention_release_requests TO voyexa_compliance_broker_exec;
GRANT SELECT, INSERT ON TABLE voyexa_health.statutory_retention_release_approvals TO voyexa_compliance_broker_exec;
GRANT INSERT ON TABLE voyexa_health.statutory_retention_audit TO voyexa_compliance_broker_exec;
GRANT INSERT ON TABLE voyexa_health.compliance_access_audit TO voyexa_compliance_broker_exec;

-- 4. Enable AND Force RLS on actor- and context-scoped tables
ALTER TABLE voyexa_health.appointment_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE voyexa_health.appointment_requests FORCE ROW LEVEL SECURITY;
ALTER TABLE voyexa_health.broker_capabilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE voyexa_health.broker_capabilities FORCE ROW LEVEL SECURITY;
ALTER TABLE voyexa_health.compliance_case_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE voyexa_health.compliance_case_assignments FORCE ROW LEVEL SECURITY;
ALTER TABLE voyexa_health.compliance_mfa_assertions ENABLE ROW LEVEL SECURITY;
ALTER TABLE voyexa_health.compliance_mfa_assertions FORCE ROW LEVEL SECURITY;

-- 5A. Safe UUID helper
CREATE OR REPLACE FUNCTION voyexa_health.safe_ctx_uuid(setting_name text)
RETURNS uuid
LANGUAGE sql
STABLE
SET search_path = pg_catalog
AS $fn$
  SELECT CASE
    WHEN pg_catalog.current_setting(setting_name, true) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    THEN pg_catalog.current_setting(setting_name, true)::uuid
    ELSE NULL
  END;
$fn$;
ALTER FUNCTION voyexa_health.safe_ctx_uuid(text) OWNER TO voyexa_migrator_owner;
REVOKE ALL ON FUNCTION voyexa_health.safe_ctx_uuid(text) FROM PUBLIC, voyexa_web_role, voyexa_compliance_review, voyexa_cap_verifier_gateway;
GRANT EXECUTE ON FUNCTION voyexa_health.safe_ctx_uuid(text) TO
  voyexa_clinic_broker_exec, voyexa_patient_broker_exec, voyexa_compliance_broker_exec;

-- 5B. Pure SQL Deterministic RFC 8949 CBOR Encoder ('VOYEXA-CAP-V2')
CREATE OR REPLACE FUNCTION voyexa_health.encode_cbor_uint(p_major integer, p_val bigint)
RETURNS bytea
LANGUAGE plpgsql
IMMUTABLE
SET search_path = pg_catalog
AS $fn$
DECLARE
  v_prefix integer;
BEGIN
  IF p_major NOT IN (0, 3, 5) OR p_val IS NULL OR p_val < 0 THEN
    RAISE EXCEPTION 'Invalid CBOR unsigned integer argument' USING ERRCODE = 'P0001';
  END IF;
  v_prefix := p_major * 32;
  IF p_val <= 23 THEN
    RETURN pg_catalog.decode(pg_catalog.lpad(pg_catalog.to_hex(v_prefix + p_val), 2, '0'), 'hex');
  ELSIF p_val <= 255 THEN
    RETURN pg_catalog.decode(pg_catalog.lpad(pg_catalog.to_hex(v_prefix + 24), 2, '0')
                             || pg_catalog.lpad(pg_catalog.to_hex(p_val), 2, '0'), 'hex');
  ELSIF p_val <= 65535 THEN
    RETURN pg_catalog.decode(pg_catalog.lpad(pg_catalog.to_hex(v_prefix + 25), 2, '0')
                             || pg_catalog.lpad(pg_catalog.to_hex(p_val), 4, '0'), 'hex');
  ELSIF p_val <= 4294967295::bigint THEN
    RETURN pg_catalog.decode(pg_catalog.lpad(pg_catalog.to_hex(v_prefix + 26), 2, '0')
                             || pg_catalog.lpad(pg_catalog.to_hex(p_val), 8, '0'), 'hex');
  ELSE
    RETURN pg_catalog.decode(pg_catalog.lpad(pg_catalog.to_hex(v_prefix + 27), 2, '0')
                             || pg_catalog.lpad(pg_catalog.to_hex(p_val), 16, '0'), 'hex');
  END IF;
END;
$fn$;
ALTER FUNCTION voyexa_health.encode_cbor_uint(integer, bigint) OWNER TO voyexa_migrator_owner;
REVOKE ALL ON FUNCTION voyexa_health.encode_cbor_uint(integer, bigint) FROM PUBLIC, voyexa_web_role, voyexa_compliance_review, voyexa_cap_verifier_gateway;
GRANT EXECUTE ON FUNCTION voyexa_health.encode_cbor_uint(integer, bigint) TO
  voyexa_cap_registry_exec, voyexa_clinic_broker_exec, voyexa_patient_broker_exec, voyexa_compliance_broker_exec;

CREATE OR REPLACE FUNCTION voyexa_health.encode_cbor_tstr_or_null(p_text text)
RETURNS bytea
LANGUAGE plpgsql
IMMUTABLE
SET search_path = pg_catalog
AS $fn$
DECLARE
  v_utf8 bytea;
BEGIN
  IF p_text IS NULL THEN
    RETURN '\xf6'::bytea;
  END IF;
  v_utf8 := pg_catalog.convert_to(p_text, 'UTF8');
  RETURN voyexa_health.encode_cbor_uint(3, pg_catalog.octet_length(v_utf8)::bigint) || v_utf8;
END;
$fn$;
ALTER FUNCTION voyexa_health.encode_cbor_tstr_or_null(text) OWNER TO voyexa_migrator_owner;
REVOKE ALL ON FUNCTION voyexa_health.encode_cbor_tstr_or_null(text) FROM PUBLIC, voyexa_web_role, voyexa_compliance_review, voyexa_cap_verifier_gateway;
GRANT EXECUTE ON FUNCTION voyexa_health.encode_cbor_tstr_or_null(text) TO
  voyexa_cap_registry_exec, voyexa_clinic_broker_exec, voyexa_patient_broker_exec, voyexa_compliance_broker_exec;

CREATE OR REPLACE FUNCTION voyexa_health.build_canonical_cap_v2(
  p_iss          text,
  p_aud          text,
  p_jti          uuid,
  p_pathway      text,
  p_actor_id     uuid,
  p_clinic_id    uuid,
  p_case_id      uuid,
  p_purpose      text,
  p_operation    text,
  p_target_id    uuid,
  p_assertion_id uuid,
  p_key_id       text,
  p_key_version  integer,
  p_iat_epoch    bigint,
  p_exp_epoch    bigint
)
RETURNS bytea
LANGUAGE plpgsql
IMMUTABLE
SET search_path = pg_catalog
AS $fn$
BEGIN
  IF NULLIF(pg_catalog.btrim(p_iss), '') IS NULL
     OR NULLIF(pg_catalog.btrim(p_aud), '') IS NULL
     OR p_jti IS NULL
     OR p_pathway NOT IN ('CLINIC', 'PATIENT', 'COMPLIANCE', 'SYSTEM_TIMER', 'PURGE_WORKER')
     OR p_actor_id IS NULL
     OR NULLIF(pg_catalog.btrim(p_operation), '') IS NULL
     OR NULLIF(pg_catalog.btrim(p_key_id), '') IS NULL
     OR p_key_version IS NULL OR p_key_version <= 0
     OR p_iat_epoch IS NULL OR p_iat_epoch < 0
     OR p_exp_epoch IS NULL OR p_exp_epoch <= p_iat_epoch OR p_exp_epoch > p_iat_epoch + 60 THEN
    RAISE EXCEPTION 'Invalid canonical VOYEXA-CAP-V2 payload field' USING ERRCODE = 'P0001';
  END IF;

  -- Deterministic 16-entry CBOR map (0xb0), integer keys 0..15 ascending, explicit 0xf6 nullability
  RETURN '\xb0'::bytea
    || '\x00'::bytea || voyexa_health.encode_cbor_tstr_or_null('VOYEXA-CAP-V2')
    || '\x01'::bytea || voyexa_health.encode_cbor_tstr_or_null(p_iss)
    || '\x02'::bytea || voyexa_health.encode_cbor_tstr_or_null(p_aud)
    || '\x03'::bytea || voyexa_health.encode_cbor_tstr_or_null(pg_catalog.lower(p_jti::text))
    || '\x04'::bytea || voyexa_health.encode_cbor_tstr_or_null(p_pathway)
    || '\x05'::bytea || voyexa_health.encode_cbor_tstr_or_null(pg_catalog.lower(p_actor_id::text))
    || '\x06'::bytea || voyexa_health.encode_cbor_tstr_or_null(CASE WHEN p_clinic_id IS NULL THEN NULL ELSE pg_catalog.lower(p_clinic_id::text) END)
    || '\x07'::bytea || voyexa_health.encode_cbor_tstr_or_null(CASE WHEN p_case_id IS NULL THEN NULL ELSE pg_catalog.lower(p_case_id::text) END)
    || '\x08'::bytea || voyexa_health.encode_cbor_tstr_or_null(p_purpose)
    || '\x09'::bytea || voyexa_health.encode_cbor_tstr_or_null(p_operation)
    || '\x0a'::bytea || voyexa_health.encode_cbor_tstr_or_null(CASE WHEN p_target_id IS NULL THEN NULL ELSE pg_catalog.lower(p_target_id::text) END)
    || '\x0b'::bytea || voyexa_health.encode_cbor_tstr_or_null(CASE WHEN p_assertion_id IS NULL THEN NULL ELSE pg_catalog.lower(p_assertion_id::text) END)
    || '\x0c'::bytea || voyexa_health.encode_cbor_tstr_or_null(p_key_id)
    || '\x0d'::bytea || voyexa_health.encode_cbor_uint(0, p_key_version::bigint)
    || '\x0e'::bytea || voyexa_health.encode_cbor_uint(0, p_iat_epoch)
    || '\x0f'::bytea || voyexa_health.encode_cbor_uint(0, p_exp_epoch);
END;
$fn$;
ALTER FUNCTION voyexa_health.build_canonical_cap_v2(text, text, uuid, text, uuid, uuid, uuid, text, text, uuid, uuid, text, integer, bigint, bigint) OWNER TO voyexa_migrator_owner;
REVOKE ALL ON FUNCTION voyexa_health.build_canonical_cap_v2(text, text, uuid, text, uuid, uuid, uuid, text, text, uuid, uuid, text, integer, bigint, bigint)
  FROM PUBLIC, voyexa_web_role, voyexa_compliance_review, voyexa_cap_verifier_gateway;
GRANT EXECUTE ON FUNCTION voyexa_health.build_canonical_cap_v2(text, text, uuid, text, uuid, uuid, uuid, text, text, uuid, uuid, text, integer, bigint, bigint) TO
  voyexa_cap_registry_exec, voyexa_clinic_broker_exec, voyexa_patient_broker_exec, voyexa_compliance_broker_exec;

-- 6A. Scoped RLS Policies on Gateway-Registered & Broker-Consumed Tables
CREATE POLICY cap_registry_gateway_insert ON voyexa_health.broker_capabilities
  FOR INSERT TO voyexa_cap_registry_exec
  WITH CHECK (verified_by_gateway = true AND canonical_version = 'VOYEXA-CAP-V2' AND key_alg = 'ED25519');
CREATE POLICY cap_registry_gateway_select ON voyexa_health.broker_capabilities
  FOR SELECT TO voyexa_cap_registry_exec
  USING (true);
CREATE POLICY clinic_cap_policy ON voyexa_health.broker_capabilities
  FOR SELECT, UPDATE TO voyexa_clinic_broker_exec
  USING (actor_type = 'CLINIC') WITH CHECK (actor_type = 'CLINIC');
CREATE POLICY patient_cap_policy ON voyexa_health.broker_capabilities
  FOR SELECT, UPDATE TO voyexa_patient_broker_exec
  USING (actor_type = 'PATIENT') WITH CHECK (actor_type = 'PATIENT');
CREATE POLICY compliance_cap_policy ON voyexa_health.broker_capabilities
  FOR SELECT, UPDATE TO voyexa_compliance_broker_exec
  USING (actor_type = 'COMPLIANCE') WITH CHECK (actor_type = 'COMPLIANCE');

CREATE POLICY mfa_registry_insert ON voyexa_health.compliance_mfa_assertions
  FOR INSERT TO voyexa_mfa_registry_exec
  WITH CHECK (mfa_assurance_level IN ('AAL3_WEBAUTHN_FIDO2', 'HW_TOKEN_FIDO2'));
CREATE POLICY mfa_registry_select ON voyexa_health.compliance_mfa_assertions
  FOR SELECT TO voyexa_mfa_registry_exec
  USING (true);
CREATE POLICY compliance_mfa_policy ON voyexa_health.compliance_mfa_assertions
  FOR SELECT, UPDATE TO voyexa_compliance_broker_exec
  USING (
    pg_catalog.current_setting('app.current_actor_type', true) = 'COMPLIANCE'
    AND officer_id = voyexa_health.safe_ctx_uuid('app.current_officer_id')
    AND case_id = voyexa_health.safe_ctx_uuid('app.current_compliance_scope_id')
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_actor_type', true) = 'COMPLIANCE'
    AND officer_id = voyexa_health.safe_ctx_uuid('app.current_officer_id')
    AND case_id = voyexa_health.safe_ctx_uuid('app.current_compliance_scope_id')
  );

CREATE POLICY compliance_assign_policy ON voyexa_health.compliance_case_assignments
  FOR SELECT TO voyexa_compliance_broker_exec
  USING (
    pg_catalog.current_setting('app.current_actor_type', true) = 'COMPLIANCE'
    AND officer_id = voyexa_health.safe_ctx_uuid('app.current_officer_id')
    AND case_id = voyexa_health.safe_ctx_uuid('app.current_compliance_scope_id')
    AND purpose_code = pg_catalog.current_setting('app.current_compliance_purpose', true)
    AND revoked_at IS NULL
    AND expires_at > pg_catalog.clock_timestamp()
  );

-- 6B. Clinic, Patient & Scoped Compliance RLS Policies on appointment_requests
CREATE POLICY clinic_rw_policy ON voyexa_health.appointment_requests
  FOR ALL TO voyexa_clinic_broker_exec
  USING (
    pg_catalog.current_setting('app.current_actor_type', true) = 'CLINIC'
    AND clinic_id = voyexa_health.safe_ctx_uuid('app.current_clinic_id')
    AND state_code BETWEEN 2 AND 16
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_actor_type', true) = 'CLINIC'
    AND clinic_id = voyexa_health.safe_ctx_uuid('app.current_clinic_id')
    AND state_code BETWEEN 2 AND 16
  );

CREATE POLICY patient_rw_policy ON voyexa_health.appointment_requests
  FOR ALL TO voyexa_patient_broker_exec
  USING (
    pg_catalog.current_setting('app.current_actor_type', true) = 'PATIENT'
    AND patient_user_id = voyexa_health.safe_ctx_uuid('app.current_user_id')
    AND state_code BETWEEN 2 AND 17
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_actor_type', true) = 'PATIENT'
    AND patient_user_id = voyexa_health.safe_ctx_uuid('app.current_user_id')
    AND state_code BETWEEN 2 AND 17
  );

CREATE POLICY compliance_hold_policy ON voyexa_health.appointment_requests
  FOR ALL TO voyexa_compliance_broker_exec
  USING (
    pg_catalog.current_setting('app.current_actor_type', true) = 'COMPLIANCE'
    AND EXISTS (
      SELECT 1 FROM voyexa_health.compliance_case_assignments cca
       WHERE cca.case_id = voyexa_health.safe_ctx_uuid('app.current_compliance_scope_id')
         AND cca.appointment_request_id = appointment_requests.id
         AND cca.officer_id = voyexa_health.safe_ctx_uuid('app.current_officer_id')
         AND cca.purpose_code = pg_catalog.current_setting('app.current_compliance_purpose', true)
         AND cca.revoked_at IS NULL
         AND cca.expires_at > pg_catalog.clock_timestamp()
    )
    AND (
      dispute_active = true OR legal_hold = true OR statutory_retention_active = true
      OR state_code IN (14, 15, 18)
      OR pg_catalog.current_setting('app.current_compliance_purpose', true) = 'STATUTORY_RETENTION_ADMIN'
    )
  )
  WITH CHECK (
    pg_catalog.current_setting('app.current_actor_type', true) = 'COMPLIANCE'
    AND state_code IN (15, 16, 17, 18)
    AND EXISTS (
      SELECT 1 FROM voyexa_health.compliance_case_assignments cca
       WHERE cca.case_id = voyexa_health.safe_ctx_uuid('app.current_compliance_scope_id')
         AND cca.appointment_request_id = appointment_requests.id
         AND cca.officer_id = voyexa_health.safe_ctx_uuid('app.current_officer_id')
         AND cca.purpose_code = pg_catalog.current_setting('app.current_compliance_purpose', true)
         AND cca.revoked_at IS NULL
         AND cca.expires_at > pg_catalog.clock_timestamp()
    )
  );

-- 6C. Complete Declarative 19-State Finite-State Machine & Statutory Retention Guard Trigger
CREATE OR REPLACE FUNCTION voyexa_health.enforce_complete_lifecycle_fsm()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $plpgsql$
DECLARE
  v_rule                    record;
  v_active_hold_count       integer;
  v_active_statutory_count  integer;
  v_dual_hold_approved      boolean;
  v_dual_statutory_approved boolean;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Lifecycle violation: direct physical DELETE prohibited' USING ERRCODE = 'P0001';
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.state_code <> 2 OR NEW.last_transition_event <> 'EVT_SUBMITTED'
       OR NEW.last_actor_type <> 'PATIENT' OR NEW.dispute_active = true
       OR NEW.legal_hold = true OR NEW.statutory_retention_active = true OR NEW.state_version <> 1 THEN
      RAISE EXCEPTION 'Lifecycle violation: initial INSERT allowed only as clean [2. Submitted]' USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
  END IF;

  IF OLD.state_code = 19 THEN
    RAISE EXCEPTION 'Lifecycle violation: terminal state [19] is permanently immutable' USING ERRCODE = 'P0001';
  END IF;

  IF NEW.id <> OLD.id OR NEW.clinic_id <> OLD.clinic_id OR NEW.patient_user_id <> OLD.patient_user_id THEN
    RAISE EXCEPTION 'Lifecycle violation: immutable identity keys cannot be modified' USING ERRCODE = 'P0001';
  END IF;

  IF NEW.state_version <> OLD.state_version + 1 THEN
    RAISE EXCEPTION 'Lifecycle violation: optimistic state_version mismatch' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_rule
    FROM voyexa_health.lifecycle_allowed_transitions lat
   WHERE lat.source_state       = OLD.state_code
     AND lat.event_code         = NEW.last_transition_event
     AND lat.destination_state  = NEW.state_code
     AND lat.allowed_actor_type = NEW.last_actor_type;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Lifecycle violation: unlisted transition % -> % via % by %',
      OLD.state_code, NEW.state_code, NEW.last_transition_event, NEW.last_actor_type
      USING ERRCODE = 'P0001';
  END IF;

  SELECT pg_catalog.count(*) INTO v_active_hold_count
    FROM voyexa_health.legal_holds lh
   WHERE lh.appointment_request_id = NEW.id AND lh.hold_status = 'ACTIVE';

  SELECT pg_catalog.count(*) INTO v_active_statutory_count
    FROM voyexa_health.statutory_retentions sr
   WHERE sr.appointment_request_id = NEW.id AND sr.retention_status = 'ACTIVE';

  IF v_rule.requires_dispute_clear AND NEW.dispute_active THEN
    RAISE EXCEPTION 'Lifecycle violation: active dispute blocks target state' USING ERRCODE = 'P0001';
  END IF;

  IF v_rule.requires_hold_clear AND (NEW.legal_hold OR v_active_hold_count > 0) THEN
    RAISE EXCEPTION 'Lifecycle violation: active legal_hold blocks target state' USING ERRCODE = 'P0001';
  END IF;

  IF v_rule.requires_statutory_clear AND (NEW.statutory_retention_active OR v_active_statutory_count > 0) THEN
    RAISE EXCEPTION 'Lifecycle violation: active statutory retention bar blocks target state' USING ERRCODE = 'P0001';
  END IF;

  IF OLD.dispute_active = true AND NEW.dispute_active = false THEN
    IF NOT (OLD.state_code = 15 AND NEW.state_code = 16
            AND NEW.last_transition_event IN ('EVT_CONCLUDED_DISPUTE_UPHELD', 'EVT_CONCLUDED_DISPUTE_DISMISSED')) THEN
      RAISE EXCEPTION 'Lifecycle violation: dispute_active cannot clear outside [15]->[16]' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  IF NEW.state_code = 14 AND NEW.dispute_active = false THEN
    RAISE EXCEPTION 'Lifecycle violation: [14] requires dispute_active=true' USING ERRCODE = 'P0001';
  END IF;

  IF OLD.legal_hold = true AND NEW.legal_hold = false THEN
    IF NOT (OLD.state_code = 18 AND NEW.state_code IN (15, 17, 18)
            AND NEW.last_transition_event IN ('EVT_LEGAL_HOLD_RELEASED_TO_DISPUTE', 'EVT_LEGAL_HOLD_RELEASED')) THEN
      RAISE EXCEPTION 'Lifecycle violation: legal_hold can clear only via authorized [18] release transition' USING ERRCODE = 'P0001';
    END IF;
    IF v_active_hold_count > 0 THEN
      RAISE EXCEPTION 'Lifecycle violation: remaining active legal_holds block release' USING ERRCODE = 'P0001';
    END IF;
    SELECT EXISTS (
      SELECT 1
        FROM voyexa_health.compliance_hold_release_requests req
        JOIN voyexa_health.compliance_hold_release_approvals app
          ON app.release_request_id = req.release_request_id
       WHERE req.appointment_request_id = NEW.id
         AND req.status = 'APPROVED_EXECUTED'
         AND app.decision = 'APPROVE_RELEASE'
         AND app.approved_by_officer_id <> req.requested_by_officer_id
         AND app.approver_idp_session_id <> req.requester_idp_session_id
         AND app.approver_auth_event_id <> req.requester_auth_event_id
         AND app.approver_assertion_id <> req.requester_assertion_id
         AND app.approver_capability_jti <> req.requester_capability_jti
         AND NEW.last_transition_jti = app.approver_capability_jti
    ) INTO v_dual_hold_approved;
    IF NOT v_dual_hold_approved THEN
      RAISE EXCEPTION 'Lifecycle violation: MFA-bound two-person hold-release approval required' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  IF OLD.statutory_retention_active = false AND NEW.statutory_retention_active = true THEN
    IF NEW.last_transition_event <> 'EVT_STATUTORY_RETENTION_APPLIED'
       OR NEW.state_code <> 18 OR v_active_statutory_count = 0 THEN
      RAISE EXCEPTION 'Lifecycle violation: unauthorized statutory_retention_active activation' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  IF OLD.statutory_retention_active = true AND NEW.statutory_retention_active = false THEN
    IF NOT (OLD.state_code = 18 AND NEW.state_code IN (15, 17, 18)
            AND NEW.last_transition_event = 'EVT_STATUTORY_RETENTION_RELEASED') THEN
      RAISE EXCEPTION 'Lifecycle violation: statutory_retention_active cannot clear outside governed release' USING ERRCODE = 'P0001';
    END IF;
    IF v_active_statutory_count > 0 THEN
      RAISE EXCEPTION 'Lifecycle violation: remaining active statutory_retentions block release' USING ERRCODE = 'P0001';
    END IF;
    SELECT EXISTS (
      SELECT 1
        FROM voyexa_health.statutory_retention_release_requests req
        JOIN voyexa_health.statutory_retention_release_approvals app
          ON app.release_request_id = req.release_request_id
       WHERE req.appointment_request_id = NEW.id
         AND req.status = 'APPROVED_EXECUTED'
         AND app.decision = 'APPROVE_STATUTORY_RELEASE'
         AND app.approved_by_officer_id <> req.requested_by_officer_id
         AND app.approver_idp_session_id <> req.requester_idp_session_id
         AND app.approver_auth_event_id <> req.requester_auth_event_id
         AND app.approver_assertion_id <> req.requester_assertion_id
         AND app.approver_capability_jti <> req.requester_capability_jti
         AND NEW.last_transition_jti = app.approver_capability_jti
    ) INTO v_dual_statutory_approved;
    IF NOT v_dual_statutory_approved THEN
      RAISE EXCEPTION 'Lifecycle violation: dual-control statutory retention release approval required' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  IF NEW.state_code = 19 THEN
    IF OLD.state_code <> 17 OR v_active_hold_count > 0 OR v_active_statutory_count > 0
       OR pg_catalog.octet_length(NEW.admin_payload) <> 0 THEN
      RAISE EXCEPTION 'Lifecycle violation: invalid entry or un-scrubbed payload into [19]' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  RETURN NEW;
END;
$plpgsql$;

ALTER FUNCTION voyexa_health.enforce_complete_lifecycle_fsm() OWNER TO voyexa_migrator_owner;
CREATE TRIGGER trg_enforce_complete_lifecycle_fsm
  BEFORE INSERT OR UPDATE OR DELETE ON voyexa_health.appointment_requests
  FOR EACH ROW EXECUTE FUNCTION voyexa_health.enforce_complete_lifecycle_fsm();

-- 7A. Gateway-Only Capability Registration Procedure (FINDING 01 — V2.6.7)
-- Verified gateway calls this procedure instead of holding direct INSERT/UPDATE on broker_capabilities.
CREATE OR REPLACE FUNCTION voyexa_health.gateway_register_capability(
  p_jti                       uuid,
  p_issuer                    text,
  p_audience                  text,
  p_pathway                   text,
  p_actor_id                  uuid,
  p_clinic_id                 uuid,
  p_case_id                   uuid,
  p_purpose_code              text,
  p_operation                 text,
  p_target_record_id          uuid,
  p_target_release_request_id uuid,
  p_bound_assertion_id        uuid,
  p_key_id                    text,
  p_key_version               integer,
  p_key_alg                   text,
  p_issued_at                 timestamptz,
  p_expires_at                timestamptz,
  p_payload_sha256            bytea,
  p_ed25519_sig_hex           text,
  p_verified_gateway_id       text,
  p_verified_signature_sha256 bytea
)
RETURNS TABLE(registered_jti uuid, registered_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, extensions
AS $plpgsql$
DECLARE
  v_now           timestamptz := pg_catalog.clock_timestamp();
  v_target_id     uuid;
  v_pub_key       record;
  v_cbor_bytes    bytea;
  v_computed_sha  bytea;
  v_sig_bytes     bytea;
  v_sig_sha       bytea;
BEGIN
  IF p_jti IS NULL OR NULLIF(pg_catalog.btrim(p_issuer), '') IS NULL OR NULLIF(pg_catalog.btrim(p_audience), '') IS NULL
     OR p_pathway NOT IN ('CLINIC', 'PATIENT', 'COMPLIANCE', 'SYSTEM_TIMER', 'PURGE_WORKER')
     OR p_actor_id IS NULL OR NULLIF(pg_catalog.btrim(p_operation), '') IS NULL
     OR NULLIF(pg_catalog.btrim(p_key_id), '') IS NULL OR p_key_version IS NULL OR p_key_version <= 0
     OR p_key_alg <> 'ED25519'
     OR p_issued_at IS NULL OR p_expires_at IS NULL
     OR p_payload_sha256 IS NULL OR pg_catalog.octet_length(p_payload_sha256) <> 32
     OR NULLIF(pg_catalog.btrim(p_verified_gateway_id), '') IS NULL
     OR p_verified_signature_sha256 IS NULL OR pg_catalog.octet_length(p_verified_signature_sha256) <> 32 THEN
    RAISE EXCEPTION 'Capability registration failed' USING ERRCODE = 'P0001';
  END IF;

  -- Enforce <=60s lifetime & <=5s bounded clock skew
  IF p_issued_at > v_now + interval '5 seconds'
     OR p_expires_at <= v_now
     OR p_expires_at <= p_issued_at
     OR p_expires_at > p_issued_at + interval '60 seconds' THEN
    RAISE EXCEPTION 'Capability registration failed' USING ERRCODE = 'P0001';
  END IF;

  IF p_ed25519_sig_hex !~ '^[0-9a-f]{128}$' THEN
    RAISE EXCEPTION 'Capability registration failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_bytes := pg_catalog.decode(p_ed25519_sig_hex, 'hex');
  IF pg_catalog.octet_length(v_sig_bytes) <> 64 THEN
    RAISE EXCEPTION 'Capability registration failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_sha := extensions.digest(v_sig_bytes, 'sha256');
  IF v_sig_sha <> p_verified_signature_sha256 THEN
    RAISE EXCEPTION 'Capability registration failed' USING ERRCODE = 'P0001';
  END IF;

  -- Validate pathway, operation & target binding consistency
  IF p_pathway = 'CLINIC' THEN
    IF p_operation <> 'LIST_CLINIC_APPOINTMENTS' OR p_clinic_id IS NULL OR p_case_id IS NOT NULL
       OR p_purpose_code IS NOT NULL OR p_bound_assertion_id IS NOT NULL
       OR p_target_record_id IS NOT NULL OR p_target_release_request_id IS NOT NULL THEN
      RAISE EXCEPTION 'Capability registration failed' USING ERRCODE = 'P0001';
    END IF;
    SELECT k.public_key_spki, k.public_key_sha256 INTO v_pub_key
      FROM voyexa_health.clinic_broker_public_keys k
     WHERE k.key_id = p_key_id AND k.key_version = p_key_version AND k.pathway_scope = 'CLINIC'
       AND k.key_alg = 'ED25519' AND k.revoked_at IS NULL AND k.valid_from <= v_now AND k.valid_until > v_now;
  ELSIF p_pathway = 'PATIENT' THEN
    IF p_operation <> 'LIST_PATIENT_APPOINTMENTS' OR p_clinic_id IS NOT NULL OR p_case_id IS NOT NULL
       OR p_purpose_code IS NOT NULL OR p_bound_assertion_id IS NOT NULL
       OR p_target_record_id IS NOT NULL OR p_target_release_request_id IS NOT NULL THEN
      RAISE EXCEPTION 'Capability registration failed' USING ERRCODE = 'P0001';
    END IF;
    SELECT k.public_key_spki, k.public_key_sha256 INTO v_pub_key
      FROM voyexa_health.patient_broker_public_keys k
     WHERE k.key_id = p_key_id AND k.key_version = p_key_version AND k.pathway_scope = 'PATIENT'
       AND k.key_alg = 'ED25519' AND k.revoked_at IS NULL AND k.valid_from <= v_now AND k.valid_until > v_now;
  ELSIF p_pathway = 'COMPLIANCE' THEN
    IF p_clinic_id IS NOT NULL OR p_case_id IS NULL OR NULLIF(pg_catalog.btrim(p_purpose_code), '') IS NULL
       OR p_bound_assertion_id IS NULL THEN
      RAISE EXCEPTION 'Capability registration failed' USING ERRCODE = 'P0001';
    END IF;
    IF p_operation IN ('APPROVE_LEGAL_HOLD_RELEASE', 'APPROVE_STATUTORY_RETENTION_RELEASE') THEN
      IF p_target_release_request_id IS NULL
         OR (p_target_record_id IS NOT NULL AND p_target_record_id <> p_target_release_request_id) THEN
        RAISE EXCEPTION 'Capability registration failed' USING ERRCODE = 'P0001';
      END IF;
    ELSIF p_operation IN ('INSPECT_HELD_CASE', 'REQUEST_LEGAL_HOLD_RELEASE', 'APPLY_STATUTORY_RETENTION', 'REQUEST_STATUTORY_RETENTION_RELEASE') THEN
      IF p_target_record_id IS NULL OR p_target_release_request_id IS NOT NULL THEN
        RAISE EXCEPTION 'Capability registration failed' USING ERRCODE = 'P0001';
      END IF;
    ELSE
      RAISE EXCEPTION 'Capability registration failed' USING ERRCODE = 'P0001';
    END IF;
    SELECT k.public_key_spki, k.public_key_sha256 INTO v_pub_key
      FROM voyexa_health.compliance_broker_public_keys k
     WHERE k.key_id = p_key_id AND k.key_version = p_key_version AND k.pathway_scope = 'COMPLIANCE'
       AND k.key_alg = 'ED25519' AND k.revoked_at IS NULL AND k.valid_from <= v_now AND k.valid_until > v_now;
  ELSE
    RAISE EXCEPTION 'Capability registration failed' USING ERRCODE = 'P0001';
  END IF;

  IF NOT FOUND OR v_pub_key.public_key_sha256 <> extensions.digest(v_pub_key.public_key_spki, 'sha256') THEN
    RAISE EXCEPTION 'Capability registration failed' USING ERRCODE = 'P0001';
  END IF;

  v_target_id := COALESCE(p_target_release_request_id, p_target_record_id);
  v_cbor_bytes := voyexa_health.build_canonical_cap_v2(
    p_issuer, p_audience, p_jti, p_pathway, p_actor_id, p_clinic_id, p_case_id, p_purpose_code,
    p_operation, v_target_id, p_bound_assertion_id, p_key_id, p_key_version,
    pg_catalog.floor(pg_catalog.extract(epoch FROM p_issued_at))::bigint,
    pg_catalog.floor(pg_catalog.extract(epoch FROM p_expires_at))::bigint
  );
  v_computed_sha := extensions.digest(v_cbor_bytes, 'sha256');
  IF v_computed_sha <> p_payload_sha256 THEN
    RAISE EXCEPTION 'Capability registration failed' USING ERRCODE = 'P0001';
  END IF;

  -- Reject duplicate capability registration deterministically
  PERFORM 1 FROM voyexa_health.broker_capabilities bc WHERE bc.jti = p_jti;
  IF FOUND THEN
    RAISE EXCEPTION 'Capability registration failed' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO voyexa_health.broker_capabilities (
    jti, issuer, audience, key_id, key_version, key_alg, canonical_version,
    actor_type, actor_id, clinic_id, case_id, purpose_code, operation,
    target_record_id, target_release_request_id, bound_assertion_id, payload_sha256,
    verified_by_gateway, verified_gateway_id, verified_signature_sha256, gateway_verified_at,
    issued_at, expires_at, revoked_at, consumed_at
  ) VALUES (
    p_jti, p_issuer, p_audience, p_key_id, p_key_version, 'ED25519', 'VOYEXA-CAP-V2',
    p_pathway, p_actor_id, p_clinic_id, p_case_id, p_purpose_code, p_operation,
    p_target_record_id, p_target_release_request_id, p_bound_assertion_id, v_computed_sha,
    true, pg_catalog.btrim(p_verified_gateway_id), v_sig_sha, v_now,
    p_issued_at, p_expires_at, NULL, NULL
  );

  RETURN QUERY SELECT p_jti, v_now;
END;
$plpgsql$;

ALTER FUNCTION voyexa_health.gateway_register_capability(
  uuid, text, text, text, uuid, uuid, uuid, text, text, uuid, uuid, uuid, text, integer, text, timestamptz, timestamptz, bytea, text, text, bytea
) OWNER TO voyexa_cap_registry_exec;
REVOKE ALL ON FUNCTION voyexa_health.gateway_register_capability(
  uuid, text, text, text, uuid, uuid, uuid, text, text, uuid, uuid, uuid, text, integer, text, timestamptz, timestamptz, bytea, text, text, bytea
) FROM PUBLIC, voyexa_web_role, voyexa_compliance_review, voyexa_mfa_registry_exec, voyexa_clinic_broker_exec, voyexa_patient_broker_exec, voyexa_compliance_broker_exec;
GRANT EXECUTE ON FUNCTION voyexa_health.gateway_register_capability(
  uuid, text, text, text, uuid, uuid, uuid, text, text, uuid, uuid, uuid, text, integer, text, timestamptz, timestamptz, bytea, text, text, bytea
) TO voyexa_cap_verifier_gateway;

-- 7B. Gateway-Only MFA Assertion Registration Procedure (FINDING 02 — V2.6.7)
-- Rejects raw tokens/credentials; verifies ACTIVE compliance_officers & subject binding; sets immutable ledger entry.
CREATE OR REPLACE FUNCTION voyexa_health.gateway_register_mfa_assertion(
  p_assertion_id             uuid,
  p_officer_id               uuid,
  p_identity_subject         text,
  p_idp_issuer               text,
  p_idp_session_id           text,
  p_auth_event_id            text,
  p_mfa_assurance_level      text,
  p_auth_issued_at           timestamptz,
  p_auth_expires_at          timestamptz,
  p_bound_capability_jti     uuid,
  p_bound_release_request_id uuid,
  p_case_id                  uuid,
  p_appointment_request_id   uuid,
  p_target_record_id         uuid,
  p_purpose_code             text,
  p_operation                text,
  p_assertion_nonce          text,
  p_assertion_digest_sha256  bytea,
  p_verified_gateway_id      text
)
RETURNS TABLE(registered_assertion_id uuid, verified_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, extensions
AS $plpgsql$
DECLARE
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_co  record;
BEGIN
  IF p_assertion_id IS NULL OR p_officer_id IS NULL OR NULLIF(pg_catalog.btrim(p_identity_subject), '') IS NULL
     OR NULLIF(pg_catalog.btrim(p_idp_issuer), '') IS NULL OR NULLIF(pg_catalog.btrim(p_idp_session_id), '') IS NULL
     OR NULLIF(pg_catalog.btrim(p_auth_event_id), '') IS NULL
     OR p_mfa_assurance_level NOT IN ('AAL3_WEBAUTHN_FIDO2', 'HW_TOKEN_FIDO2')
     OR p_auth_issued_at IS NULL OR p_auth_expires_at IS NULL
     OR p_bound_capability_jti IS NULL OR p_case_id IS NULL OR p_appointment_request_id IS NULL
     OR p_target_record_id IS NULL OR NULLIF(pg_catalog.btrim(p_purpose_code), '') IS NULL
     OR NULLIF(pg_catalog.btrim(p_operation), '') IS NULL
     OR NULLIF(pg_catalog.btrim(p_assertion_nonce), '') IS NULL
     OR pg_catalog.length(pg_catalog.btrim(p_assertion_nonce)) < 8
     OR p_assertion_digest_sha256 IS NULL OR pg_catalog.octet_length(p_assertion_digest_sha256) <> 32
     OR NULLIF(pg_catalog.btrim(p_verified_gateway_id), '') IS NULL THEN
    RAISE EXCEPTION 'MFA assertion registration failed' USING ERRCODE = 'P0001';
  END IF;

  -- Reject accidental raw JWT/Bearer/SAML/private-key tokens in metadata fields
  IF p_idp_session_id ~ '^(eyJ|Bearer |SAML|-----BEGIN)'
     OR p_auth_event_id ~ '^(eyJ|Bearer |SAML|-----BEGIN)'
     OR p_assertion_nonce ~ '^(eyJ|Bearer |SAML|-----BEGIN)' THEN
    RAISE EXCEPTION 'MFA assertion registration failed' USING ERRCODE = 'P0001';
  END IF;

  -- Enforce <=300s step-up window & bounded clock skew (<=5s)
  IF p_auth_issued_at > v_now + interval '5 seconds'
     OR p_auth_expires_at <= v_now
     OR p_auth_expires_at <= p_auth_issued_at
     OR p_auth_expires_at > p_auth_issued_at + interval '300 seconds' THEN
    RAISE EXCEPTION 'MFA assertion registration failed' USING ERRCODE = 'P0001';
  END IF;

  -- Bind target_release_request_id requirement cleanly by operation
  IF p_operation IN ('APPROVE_LEGAL_HOLD_RELEASE', 'APPROVE_STATUTORY_RETENTION_RELEASE') AND p_bound_release_request_id IS NULL THEN
    RAISE EXCEPTION 'MFA assertion registration failed' USING ERRCODE = 'P0001';
  END IF;

  -- Verify ACTIVE officer and immutable IdP identity_subject binding
  SELECT co.officer_id, co.identity_subject INTO v_co
    FROM voyexa_health.compliance_officers co
   WHERE co.officer_id       = p_officer_id
     AND co.identity_subject = p_identity_subject
     AND co.officer_status   = 'ACTIVE'
     AND co.mfa_enforced     = true;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MFA assertion registration failed' USING ERRCODE = 'P0001';
  END IF;

  PERFORM 1 FROM voyexa_health.compliance_mfa_assertions ma
   WHERE ma.assertion_id = p_assertion_id OR ma.bound_capability_jti = p_bound_capability_jti
      OR (ma.idp_issuer = p_idp_issuer AND ma.assertion_nonce = p_assertion_nonce);
  IF FOUND THEN
    RAISE EXCEPTION 'MFA assertion registration failed' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO voyexa_health.compliance_mfa_assertions (
    assertion_id, officer_id, identity_subject, idp_issuer, idp_session_id, auth_event_id,
    mfa_assurance_level, auth_issued_at, auth_expires_at, bound_capability_jti, bound_release_request_id,
    case_id, appointment_request_id, target_record_id, purpose_code, operation,
    assertion_nonce, assertion_digest_sha256, verified_gateway_id, verified_at, consumed_at
  ) VALUES (
    p_assertion_id, p_officer_id, p_identity_subject, p_idp_issuer, p_idp_session_id, p_auth_event_id,
    p_mfa_assurance_level, p_auth_issued_at, p_auth_expires_at, p_bound_capability_jti, p_bound_release_request_id,
    p_case_id, p_appointment_request_id, p_target_record_id, p_purpose_code, p_operation,
    p_assertion_nonce, p_assertion_digest_sha256, pg_catalog.btrim(p_verified_gateway_id), v_now, NULL
  );

  RETURN QUERY SELECT p_assertion_id, v_now;
END;
$plpgsql$;

ALTER FUNCTION voyexa_health.gateway_register_mfa_assertion(
  uuid, uuid, text, text, text, text, text, timestamptz, timestamptz, uuid, uuid, uuid, uuid, uuid, text, text, text, bytea, text
) OWNER TO voyexa_mfa_registry_exec;
REVOKE ALL ON FUNCTION voyexa_health.gateway_register_mfa_assertion(
  uuid, uuid, text, text, text, text, text, timestamptz, timestamptz, uuid, uuid, uuid, uuid, uuid, text, text, text, bytea, text
) FROM PUBLIC, voyexa_web_role, voyexa_compliance_review, voyexa_cap_registry_exec, voyexa_clinic_broker_exec, voyexa_patient_broker_exec, voyexa_compliance_broker_exec;
GRANT EXECUTE ON FUNCTION voyexa_health.gateway_register_mfa_assertion(
  uuid, uuid, text, text, text, text, text, timestamptz, timestamptz, uuid, uuid, uuid, uuid, uuid, text, text, text, bytea, text
) TO voyexa_cap_verifier_gateway;

-- 7C. Clinic Broker (Gateway-Only EXECUTE + VOYEXA-CAP-V2 CBOR + ED25519 Only)
CREATE OR REPLACE FUNCTION voyexa_health.broker_list_clinic_appointments(
  p_capability_jti  uuid,
  p_ed25519_sig_hex text,
  p_actor_id        uuid,
  p_clinic_id       uuid
)
RETURNS TABLE(request_id uuid, lifecycle_state smallint, scheduled_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, extensions
AS $plpgsql$
DECLARE
  v_now           timestamptz := pg_catalog.clock_timestamp();
  v_cap           record;
  v_pub_key       record;
  v_cbor_bytes    bytea;
  v_payload_sha   bytea;
  v_sig_bytes     bytea;
  v_sig_sha256    bytea;
BEGIN
  IF p_capability_jti IS NULL OR NULLIF(p_ed25519_sig_hex, '') IS NULL OR p_actor_id IS NULL OR p_clinic_id IS NULL THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  IF (NULLIF(pg_catalog.current_setting('app.current_actor_type', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_actor_type', true) <> 'CLINIC')
     OR (NULLIF(pg_catalog.current_setting('app.current_clinic_id', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_clinic_id', true) <> p_clinic_id::text) THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  IF p_ed25519_sig_hex !~ '^[0-9a-f]{128}$' THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_bytes := pg_catalog.decode(p_ed25519_sig_hex, 'hex');
  IF pg_catalog.octet_length(v_sig_bytes) <> 64 THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_sha256 := extensions.digest(v_sig_bytes, 'sha256');

  UPDATE voyexa_health.broker_capabilities bc
     SET consumed_at = v_now
   WHERE bc.jti                       = p_capability_jti
     AND bc.canonical_version         = 'VOYEXA-CAP-V2'
     AND bc.actor_type                = 'CLINIC'
     AND bc.actor_id                  = p_actor_id
     AND bc.clinic_id                 = p_clinic_id
     AND bc.operation                 = 'LIST_CLINIC_APPOINTMENTS'
     AND bc.key_alg                   = 'ED25519'
     AND bc.verified_by_gateway       = true
     AND bc.verified_gateway_id       IS NOT NULL
     AND bc.verified_signature_sha256 = v_sig_sha256
     AND bc.gateway_verified_at       IS NOT NULL
     AND bc.revoked_at                IS NULL
     AND bc.expires_at                > v_now
     AND bc.consumed_at               IS NULL
  RETURNING bc.issuer, bc.audience, bc.key_id, bc.key_version, bc.payload_sha256, bc.issued_at, bc.expires_at INTO v_cap;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  SELECT k.public_key_spki, k.public_key_sha256 INTO v_pub_key
    FROM voyexa_health.clinic_broker_public_keys k
   WHERE k.key_id = v_cap.key_id AND k.key_version = v_cap.key_version AND k.pathway_scope = 'CLINIC'
     AND k.key_alg = 'ED25519' AND k.revoked_at IS NULL AND k.valid_from <= v_now AND k.valid_until > v_now;
  IF NOT FOUND OR v_pub_key.public_key_sha256 <> extensions.digest(v_pub_key.public_key_spki, 'sha256') THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  v_cbor_bytes := voyexa_health.build_canonical_cap_v2(
    v_cap.issuer, v_cap.audience, p_capability_jti, 'CLINIC', p_actor_id, p_clinic_id,
    NULL, NULL, 'LIST_CLINIC_APPOINTMENTS', NULL, NULL, v_cap.key_id, v_cap.key_version,
    pg_catalog.floor(pg_catalog.extract(epoch FROM v_cap.issued_at))::bigint,
    pg_catalog.floor(pg_catalog.extract(epoch FROM v_cap.expires_at))::bigint
  );
  v_payload_sha := extensions.digest(v_cbor_bytes, 'sha256');
  IF v_payload_sha <> v_cap.payload_sha256 THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  PERFORM pg_catalog.set_config('app.current_actor_type', 'CLINIC', true);
  PERFORM pg_catalog.set_config('app.current_clinic_id', p_clinic_id::text, true);

  RETURN QUERY
    SELECT ar.id, ar.state_code, ar.scheduled_at
    FROM voyexa_health.appointment_requests ar
    WHERE ar.clinic_id = p_clinic_id;
END;
$plpgsql$;

ALTER FUNCTION voyexa_health.broker_list_clinic_appointments(uuid, text, uuid, uuid) OWNER TO voyexa_clinic_broker_exec;
REVOKE ALL ON FUNCTION voyexa_health.broker_list_clinic_appointments(uuid, text, uuid, uuid)
  FROM PUBLIC, voyexa_web_role, voyexa_compliance_review, voyexa_cap_registry_exec, voyexa_mfa_registry_exec, voyexa_patient_broker_exec, voyexa_compliance_broker_exec;
GRANT EXECUTE ON FUNCTION voyexa_health.broker_list_clinic_appointments(uuid, text, uuid, uuid) TO voyexa_cap_verifier_gateway;

-- 7D. Patient Broker (Gateway-Only EXECUTE + VOYEXA-CAP-V2 CBOR + ED25519 Only)
CREATE OR REPLACE FUNCTION voyexa_health.broker_list_patient_appointments(
  p_capability_jti  uuid,
  p_ed25519_sig_hex text,
  p_patient_user_id uuid
)
RETURNS TABLE(request_id uuid, clinic_id uuid, lifecycle_state smallint, scheduled_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, extensions
AS $plpgsql$
DECLARE
  v_now         timestamptz := pg_catalog.clock_timestamp();
  v_cap         record;
  v_pub_key     record;
  v_cbor_bytes  bytea;
  v_payload_sha bytea;
  v_sig_bytes   bytea;
  v_sig_sha256  bytea;
BEGIN
  IF p_capability_jti IS NULL OR NULLIF(p_ed25519_sig_hex, '') IS NULL OR p_patient_user_id IS NULL THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  IF (NULLIF(pg_catalog.current_setting('app.current_actor_type', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_actor_type', true) <> 'PATIENT')
     OR (NULLIF(pg_catalog.current_setting('app.current_user_id', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_user_id', true) <> p_patient_user_id::text) THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  IF p_ed25519_sig_hex !~ '^[0-9a-f]{128}$' THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_bytes := pg_catalog.decode(p_ed25519_sig_hex, 'hex');
  IF pg_catalog.octet_length(v_sig_bytes) <> 64 THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_sha256 := extensions.digest(v_sig_bytes, 'sha256');

  UPDATE voyexa_health.broker_capabilities bc
     SET consumed_at = v_now
   WHERE bc.jti                       = p_capability_jti
     AND bc.canonical_version         = 'VOYEXA-CAP-V2'
     AND bc.actor_type                = 'PATIENT'
     AND bc.actor_id                  = p_patient_user_id
     AND bc.clinic_id                 IS NULL
     AND bc.operation                 = 'LIST_PATIENT_APPOINTMENTS'
     AND bc.key_alg                   = 'ED25519'
     AND bc.verified_by_gateway       = true
     AND bc.verified_gateway_id       IS NOT NULL
     AND bc.verified_signature_sha256 = v_sig_sha256
     AND bc.gateway_verified_at       IS NOT NULL
     AND bc.revoked_at                IS NULL
     AND bc.expires_at                > v_now
     AND bc.consumed_at               IS NULL
  RETURNING bc.issuer, bc.audience, bc.key_id, bc.key_version, bc.payload_sha256, bc.issued_at, bc.expires_at INTO v_cap;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  SELECT k.public_key_spki, k.public_key_sha256 INTO v_pub_key
    FROM voyexa_health.patient_broker_public_keys k
   WHERE k.key_id = v_cap.key_id AND k.key_version = v_cap.key_version AND k.pathway_scope = 'PATIENT'
     AND k.key_alg = 'ED25519' AND k.revoked_at IS NULL AND k.valid_from <= v_now AND k.valid_until > v_now;
  IF NOT FOUND OR v_pub_key.public_key_sha256 <> extensions.digest(v_pub_key.public_key_spki, 'sha256') THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  v_cbor_bytes := voyexa_health.build_canonical_cap_v2(
    v_cap.issuer, v_cap.audience, p_capability_jti, 'PATIENT', p_patient_user_id, NULL,
    NULL, NULL, 'LIST_PATIENT_APPOINTMENTS', NULL, NULL, v_cap.key_id, v_cap.key_version,
    pg_catalog.floor(pg_catalog.extract(epoch FROM v_cap.issued_at))::bigint,
    pg_catalog.floor(pg_catalog.extract(epoch FROM v_cap.expires_at))::bigint
  );
  v_payload_sha := extensions.digest(v_cbor_bytes, 'sha256');
  IF v_payload_sha <> v_cap.payload_sha256 THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  PERFORM pg_catalog.set_config('app.current_actor_type', 'PATIENT', true);
  PERFORM pg_catalog.set_config('app.current_user_id', p_patient_user_id::text, true);

  RETURN QUERY
    SELECT ar.id, ar.clinic_id, ar.state_code, ar.scheduled_at
    FROM voyexa_health.appointment_requests ar
    WHERE ar.patient_user_id = p_patient_user_id;
END;
$plpgsql$;

ALTER FUNCTION voyexa_health.broker_list_patient_appointments(uuid, text, uuid) OWNER TO voyexa_patient_broker_exec;
REVOKE ALL ON FUNCTION voyexa_health.broker_list_patient_appointments(uuid, text, uuid)
  FROM PUBLIC, voyexa_web_role, voyexa_compliance_review, voyexa_cap_registry_exec, voyexa_mfa_registry_exec, voyexa_clinic_broker_exec, voyexa_compliance_broker_exec;
GRANT EXECUTE ON FUNCTION voyexa_health.broker_list_patient_appointments(uuid, text, uuid) TO voyexa_cap_verifier_gateway;

-- 7E. Scoped Compliance Case Inspection Broker (VOYEXA-CAP-V2 + ED25519 + FOR KEY SHARE Officer Lock)
CREATE OR REPLACE FUNCTION voyexa_health.broker_compliance_inspect_case(
  p_capability_jti  uuid,
  p_ed25519_sig_hex text,
  p_officer_id      uuid,
  p_assertion_id    uuid,
  p_case_id         uuid,
  p_request_id      uuid,
  p_purpose_code    text
)
RETURNS TABLE(request_id uuid, lifecycle_state smallint, dispute_active boolean, legal_hold boolean, statutory_retention_active boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, extensions
AS $plpgsql$
DECLARE
  v_now         timestamptz := pg_catalog.clock_timestamp();
  v_cap         record;
  v_pub_key     record;
  v_co          record;
  v_cbor_bytes  bytea;
  v_payload_sha bytea;
  v_sig_bytes   bytea;
  v_sig_sha256  bytea;
BEGIN
  IF p_capability_jti IS NULL OR NULLIF(p_ed25519_sig_hex, '') IS NULL OR p_officer_id IS NULL
     OR p_assertion_id IS NULL OR p_case_id IS NULL OR p_request_id IS NULL OR NULLIF(p_purpose_code, '') IS NULL
     OR p_purpose_code NOT IN ('DISPUTE_ADJUDICATION', 'LEGAL_HOLD_PLACEMENT', 'LEGAL_HOLD_RELEASE', 'HOLD_CASE_INSPECTION') THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  IF (NULLIF(pg_catalog.current_setting('app.current_actor_type', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_actor_type', true) <> 'COMPLIANCE')
     OR (NULLIF(pg_catalog.current_setting('app.current_officer_id', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_officer_id', true) <> p_officer_id::text)
     OR (NULLIF(pg_catalog.current_setting('app.current_compliance_scope_id', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_compliance_scope_id', true) <> p_case_id::text)
     OR (NULLIF(pg_catalog.current_setting('app.current_compliance_purpose', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_compliance_purpose', true) <> p_purpose_code) THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  IF p_ed25519_sig_hex !~ '^[0-9a-f]{128}$' THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_bytes := pg_catalog.decode(p_ed25519_sig_hex, 'hex');
  IF pg_catalog.octet_length(v_sig_bytes) <> 64 THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_sha256 := extensions.digest(v_sig_bytes, 'sha256');

  -- Unified Lock Order Level 2: Lock officer row FOR KEY SHARE against concurrent revocation
  SELECT co.officer_id, co.identity_subject INTO v_co
    FROM voyexa_health.compliance_officers co
   WHERE co.officer_id = p_officer_id AND co.officer_status = 'ACTIVE' AND co.mfa_enforced = true
   FOR KEY SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 3a: Consume capability
  UPDATE voyexa_health.broker_capabilities bc
     SET consumed_at = v_now
   WHERE bc.jti                       = p_capability_jti
     AND bc.canonical_version         = 'VOYEXA-CAP-V2'
     AND bc.actor_type                = 'COMPLIANCE'
     AND bc.actor_id                  = p_officer_id
     AND bc.case_id                   = p_case_id
     AND bc.purpose_code              = p_purpose_code
     AND bc.operation                 = 'INSPECT_HELD_CASE'
     AND bc.bound_assertion_id        = p_assertion_id
     AND bc.key_alg                   = 'ED25519'
     AND bc.verified_by_gateway       = true
     AND bc.verified_gateway_id       IS NOT NULL
     AND bc.verified_signature_sha256 = v_sig_sha256
     AND bc.gateway_verified_at       IS NOT NULL
     AND bc.revoked_at                IS NULL
     AND bc.expires_at                > v_now
     AND bc.consumed_at               IS NULL
  RETURNING bc.issuer, bc.audience, bc.key_id, bc.key_version, bc.payload_sha256, bc.issued_at, bc.expires_at INTO v_cap;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  SELECT k.public_key_spki, k.public_key_sha256 INTO v_pub_key
    FROM voyexa_health.compliance_broker_public_keys k
   WHERE k.key_id = v_cap.key_id AND k.key_version = v_cap.key_version AND k.pathway_scope = 'COMPLIANCE'
     AND k.key_alg = 'ED25519' AND k.revoked_at IS NULL AND k.valid_from <= v_now AND k.valid_until > v_now;
  IF NOT FOUND OR v_pub_key.public_key_sha256 <> extensions.digest(v_pub_key.public_key_spki, 'sha256') THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  v_cbor_bytes := voyexa_health.build_canonical_cap_v2(
    v_cap.issuer, v_cap.audience, p_capability_jti, 'COMPLIANCE', p_officer_id, NULL, p_case_id,
    p_purpose_code, 'INSPECT_HELD_CASE', p_request_id, p_assertion_id, v_cap.key_id, v_cap.key_version,
    pg_catalog.floor(pg_catalog.extract(epoch FROM v_cap.issued_at))::bigint,
    pg_catalog.floor(pg_catalog.extract(epoch FROM v_cap.expires_at))::bigint
  );
  v_payload_sha := extensions.digest(v_cbor_bytes, 'sha256');
  IF v_payload_sha <> v_cap.payload_sha256 THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  PERFORM pg_catalog.set_config('app.current_actor_type', 'COMPLIANCE', true);
  PERFORM pg_catalog.set_config('app.current_officer_id', p_officer_id::text, true);
  PERFORM pg_catalog.set_config('app.current_compliance_scope_id', p_case_id::text, true);
  PERFORM pg_catalog.set_config('app.current_compliance_purpose', p_purpose_code, true);

  -- Unified Lock Order Level 3b: Consume MFA assertion
  UPDATE voyexa_health.compliance_mfa_assertions ma
     SET consumed_at = v_now
   WHERE ma.assertion_id           = p_assertion_id
     AND ma.officer_id             = p_officer_id
     AND ma.identity_subject       = v_co.identity_subject
     AND ma.bound_capability_jti   = p_capability_jti
     AND ma.case_id                = p_case_id
     AND ma.appointment_request_id = p_request_id
     AND ma.purpose_code           = p_purpose_code
     AND ma.operation              = 'INSPECT_HELD_CASE'
     AND ma.mfa_assurance_level    IN ('AAL3_WEBAUTHN_FIDO2', 'HW_TOKEN_FIDO2')
     AND ma.auth_expires_at        > v_now
     AND ma.consumed_at            IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  PERFORM 1 FROM voyexa_health.compliance_case_assignments cca
   WHERE cca.case_id = p_case_id AND cca.appointment_request_id = p_request_id
     AND cca.officer_id = p_officer_id AND cca.purpose_code = p_purpose_code
     AND cca.revoked_at IS NULL AND cca.expires_at > v_now;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO voyexa_health.compliance_access_audit (
    audit_id, officer_id, approver_id, case_id, request_id, release_request_id, legal_hold_id,
    purpose_code, operation, capability_jti, requester_assertion_id, outcome_code
  ) VALUES (
    extensions.gen_random_uuid(), p_officer_id, NULL, p_case_id, p_request_id, NULL, NULL,
    p_purpose_code, 'INSPECT_HELD_CASE', p_capability_jti, p_assertion_id, 'CASE_INSPECTED'
  );

  RETURN QUERY
    SELECT ar.id, ar.state_code, ar.dispute_active, ar.legal_hold, ar.statutory_retention_active
    FROM voyexa_health.appointment_requests ar
    WHERE ar.id = p_request_id;
END;
$plpgsql$;

ALTER FUNCTION voyexa_health.broker_compliance_inspect_case(uuid, text, uuid, uuid, uuid, uuid, text) OWNER TO voyexa_compliance_broker_exec;
REVOKE ALL ON FUNCTION voyexa_health.broker_compliance_inspect_case(uuid, text, uuid, uuid, uuid, uuid, text)
  FROM PUBLIC, voyexa_web_role, voyexa_compliance_review, voyexa_cap_registry_exec, voyexa_mfa_registry_exec, voyexa_clinic_broker_exec, voyexa_patient_broker_exec;
GRANT EXECUTE ON FUNCTION voyexa_health.broker_compliance_inspect_case(uuid, text, uuid, uuid, uuid, uuid, text) TO voyexa_cap_verifier_gateway;

-- 7F. Step 1 of Two-Person Hold Release: Officer A Request Broker (VOYEXA-CAP-V2 + ED25519 + Unified Lock Order)
CREATE OR REPLACE FUNCTION voyexa_health.broker_compliance_request_hold_release(
  p_capability_jti   uuid,
  p_ed25519_sig_hex  text,
  p_officer_id       uuid,
  p_assertion_id     uuid,
  p_assertion_nonce  text,
  p_case_id          uuid,
  p_request_id       uuid,
  p_legal_hold_id    uuid,
  p_reason_code      text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, extensions
AS $plpgsql$
DECLARE
  v_now         timestamptz := pg_catalog.clock_timestamp();
  v_cap         record;
  v_pub_key     record;
  v_co          record;
  v_assert      record;
  v_cbor_bytes  bytea;
  v_payload_sha bytea;
  v_sig_bytes   bytea;
  v_sig_sha256  bytea;
  v_release_id  uuid;
BEGIN
  IF p_capability_jti IS NULL OR NULLIF(p_ed25519_sig_hex, '') IS NULL OR p_officer_id IS NULL
     OR p_assertion_id IS NULL OR NULLIF(p_assertion_nonce, '') IS NULL OR p_case_id IS NULL
     OR p_request_id IS NULL OR p_legal_hold_id IS NULL OR NULLIF(p_reason_code, '') IS NULL THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  IF (NULLIF(pg_catalog.current_setting('app.current_actor_type', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_actor_type', true) <> 'COMPLIANCE')
     OR (NULLIF(pg_catalog.current_setting('app.current_officer_id', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_officer_id', true) <> p_officer_id::text)
     OR (NULLIF(pg_catalog.current_setting('app.current_compliance_scope_id', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_compliance_scope_id', true) <> p_case_id::text)
     OR (NULLIF(pg_catalog.current_setting('app.current_compliance_purpose', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_compliance_purpose', true) <> 'LEGAL_HOLD_RELEASE') THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  IF p_ed25519_sig_hex !~ '^[0-9a-f]{128}$' THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_bytes := pg_catalog.decode(p_ed25519_sig_hex, 'hex');
  IF pg_catalog.octet_length(v_sig_bytes) <> 64 THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_sha256 := extensions.digest(v_sig_bytes, 'sha256');

  -- Unified Lock Order Level 2: Lock officer row FOR KEY SHARE
  SELECT co.officer_id, co.identity_subject INTO v_co
    FROM voyexa_health.compliance_officers co
   WHERE co.officer_id = p_officer_id AND co.officer_status = 'ACTIVE'
     AND co.can_request_hold_release = true AND co.mfa_enforced = true
   FOR KEY SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 3a: Consume capability
  UPDATE voyexa_health.broker_capabilities bc
     SET consumed_at = v_now
   WHERE bc.jti                       = p_capability_jti
     AND bc.canonical_version         = 'VOYEXA-CAP-V2'
     AND bc.actor_type                = 'COMPLIANCE'
     AND bc.actor_id                  = p_officer_id
     AND bc.case_id                   = p_case_id
     AND bc.purpose_code              = 'LEGAL_HOLD_RELEASE'
     AND bc.operation                 = 'REQUEST_LEGAL_HOLD_RELEASE'
     AND bc.bound_assertion_id        = p_assertion_id
     AND bc.key_alg                   = 'ED25519'
     AND bc.verified_by_gateway       = true
     AND bc.verified_gateway_id       IS NOT NULL
     AND bc.verified_signature_sha256 = v_sig_sha256
     AND bc.gateway_verified_at       IS NOT NULL
     AND bc.revoked_at                IS NULL
     AND bc.expires_at                > v_now
     AND bc.consumed_at               IS NULL
  RETURNING bc.issuer, bc.audience, bc.key_id, bc.key_version, bc.payload_sha256, bc.issued_at, bc.expires_at INTO v_cap;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  SELECT k.public_key_spki, k.public_key_sha256 INTO v_pub_key
    FROM voyexa_health.compliance_broker_public_keys k
   WHERE k.key_id = v_cap.key_id AND k.key_version = v_cap.key_version AND k.pathway_scope = 'COMPLIANCE'
     AND k.key_alg = 'ED25519' AND k.revoked_at IS NULL AND k.valid_from <= v_now AND k.valid_until > v_now;
  IF NOT FOUND OR v_pub_key.public_key_sha256 <> extensions.digest(v_pub_key.public_key_spki, 'sha256') THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  v_cbor_bytes := voyexa_health.build_canonical_cap_v2(
    v_cap.issuer, v_cap.audience, p_capability_jti, 'COMPLIANCE', p_officer_id, NULL, p_case_id,
    'LEGAL_HOLD_RELEASE', 'REQUEST_LEGAL_HOLD_RELEASE', p_legal_hold_id, p_assertion_id, v_cap.key_id, v_cap.key_version,
    pg_catalog.floor(pg_catalog.extract(epoch FROM v_cap.issued_at))::bigint,
    pg_catalog.floor(pg_catalog.extract(epoch FROM v_cap.expires_at))::bigint
  );
  v_payload_sha := extensions.digest(v_cbor_bytes, 'sha256');
  IF v_payload_sha <> v_cap.payload_sha256 THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  PERFORM pg_catalog.set_config('app.current_actor_type', 'COMPLIANCE', true);
  PERFORM pg_catalog.set_config('app.current_officer_id', p_officer_id::text, true);
  PERFORM pg_catalog.set_config('app.current_compliance_scope_id', p_case_id::text, true);
  PERFORM pg_catalog.set_config('app.current_compliance_purpose', 'LEGAL_HOLD_RELEASE', true);

  -- Unified Lock Order Level 3b: Consume MFA assertion
  UPDATE voyexa_health.compliance_mfa_assertions ma
     SET consumed_at = v_now
   WHERE ma.assertion_id           = p_assertion_id
     AND ma.officer_id             = p_officer_id
     AND ma.identity_subject       = v_co.identity_subject
     AND ma.bound_capability_jti   = p_capability_jti
     AND ma.case_id                = p_case_id
     AND ma.appointment_request_id = p_request_id
     AND ma.target_record_id       = p_legal_hold_id
     AND ma.purpose_code           = 'LEGAL_HOLD_RELEASE'
     AND ma.operation              = 'REQUEST_LEGAL_HOLD_RELEASE'
     AND ma.assertion_nonce        = p_assertion_nonce
     AND ma.mfa_assurance_level    IN ('AAL3_WEBAUTHN_FIDO2', 'HW_TOKEN_FIDO2')
     AND ma.auth_expires_at        > v_now
     AND ma.consumed_at            IS NULL
  RETURNING ma.idp_session_id, ma.auth_event_id INTO v_assert;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  PERFORM 1 FROM voyexa_health.compliance_case_assignments cca
   WHERE cca.case_id = p_case_id AND cca.appointment_request_id = p_request_id
     AND cca.officer_id = p_officer_id AND cca.purpose_code = 'LEGAL_HOLD_RELEASE'
     AND cca.revoked_at IS NULL AND cca.expires_at > v_now;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 4: Lock legal_hold FOR UPDATE
  PERFORM 1 FROM voyexa_health.legal_holds lh
   WHERE lh.legal_hold_id = p_legal_hold_id AND lh.appointment_request_id = p_request_id
     AND lh.case_id = p_case_id AND lh.hold_status = 'ACTIVE'
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  v_release_id := extensions.gen_random_uuid();
  INSERT INTO voyexa_health.compliance_hold_release_requests (
    release_request_id, case_id, appointment_request_id, legal_hold_id,
    requested_by_officer_id, requester_capability_jti, requester_assertion_id, requester_idp_session_id, requester_auth_event_id,
    purpose_code, request_reason_code, status, created_at, request_expires_at
  ) VALUES (
    v_release_id, p_case_id, p_request_id, p_legal_hold_id,
    p_officer_id, p_capability_jti, p_assertion_id, v_assert.idp_session_id, v_assert.auth_event_id,
    'LEGAL_HOLD_RELEASE', p_reason_code, 'PENDING_APPROVAL', v_now, v_now + interval '4 hours'
  );

  INSERT INTO voyexa_health.compliance_access_audit (
    audit_id, officer_id, approver_id, case_id, request_id, release_request_id, legal_hold_id,
    purpose_code, operation, capability_jti, requester_assertion_id, outcome_code
  ) VALUES (
    extensions.gen_random_uuid(), p_officer_id, NULL, p_case_id, p_request_id, v_release_id, p_legal_hold_id,
    'LEGAL_HOLD_RELEASE', 'REQUEST_LEGAL_HOLD_RELEASE', p_capability_jti, p_assertion_id, 'HOLD_RELEASE_PENDING_SECOND_OFFICER'
  );

  RETURN v_release_id;
END;
$plpgsql$;

ALTER FUNCTION voyexa_health.broker_compliance_request_hold_release(uuid, text, uuid, uuid, text, uuid, uuid, uuid, text) OWNER TO voyexa_compliance_broker_exec;
REVOKE ALL ON FUNCTION voyexa_health.broker_compliance_request_hold_release(uuid, text, uuid, uuid, text, uuid, uuid, uuid, text)
  FROM PUBLIC, voyexa_web_role, voyexa_compliance_review, voyexa_cap_registry_exec, voyexa_mfa_registry_exec, voyexa_clinic_broker_exec, voyexa_patient_broker_exec;
GRANT EXECUTE ON FUNCTION voyexa_health.broker_compliance_request_hold_release(uuid, text, uuid, uuid, text, uuid, uuid, uuid, text) TO voyexa_cap_verifier_gateway;

-- 7G. Step 2 of Two-Person Hold Release: Officer B Approval Broker (Unified Lock Order Levels 1-6 + 7-Dim Separation)
CREATE OR REPLACE FUNCTION voyexa_health.broker_compliance_approve_hold_release(
  p_approver_capability_jti uuid,
  p_ed25519_sig_hex         text,
  p_approver_officer_id     uuid,
  p_approver_assertion_id   uuid,
  p_assertion_nonce         text,
  p_release_request_id      uuid
)
RETURNS smallint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, extensions
AS $plpgsql$
DECLARE
  v_now               timestamptz := pg_catalog.clock_timestamp();
  v_req               record;
  v_co_row            record;
  v_coa_subj          text;
  v_coa_status        text;
  v_cob_subj          text;
  v_cob_status        text;
  v_cob_can_approve   boolean;
  v_cob_mfa           boolean;
  v_cap               record;
  v_pub_key           record;
  v_b_assert          record;
  v_cbor_bytes        bytea;
  v_payload_sha       bytea;
  v_sig_bytes         bytea;
  v_sig_sha256        bytea;
  v_ar                record;
  v_other_holds       integer;
  v_active_statutory  integer;
  v_new_state         smallint;
  v_event_code        text;
BEGIN
  IF p_approver_capability_jti IS NULL OR NULLIF(p_ed25519_sig_hex, '') IS NULL
     OR p_approver_officer_id IS NULL OR p_approver_assertion_id IS NULL
     OR NULLIF(p_assertion_nonce, '') IS NULL OR p_release_request_id IS NULL THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  IF p_ed25519_sig_hex !~ '^[0-9a-f]{128}$' THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_bytes := pg_catalog.decode(p_ed25519_sig_hex, 'hex');
  IF pg_catalog.octet_length(v_sig_bytes) <> 64 THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_sha256 := extensions.digest(v_sig_bytes, 'sha256');

  -- Unified Lock Order Level 1: Lock release_request row FOR UPDATE
  SELECT * INTO v_req
    FROM voyexa_health.compliance_hold_release_requests r
   WHERE r.release_request_id = p_release_request_id
   FOR UPDATE;
  IF NOT FOUND OR v_req.status <> 'PENDING_APPROVAL' OR v_req.request_expires_at <= v_now THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Check 3 caller-level dimensions of Officer A vs B separation immediately
  IF p_approver_officer_id = v_req.requested_by_officer_id
     OR p_approver_assertion_id = v_req.requester_assertion_id
     OR p_approver_capability_jti = v_req.requester_capability_jti THEN
    RAISE EXCEPTION 'Separation-of-duties violation: independent second officer credential required' USING ERRCODE = 'P0001';
  END IF;

  IF (NULLIF(pg_catalog.current_setting('app.current_actor_type', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_actor_type', true) <> 'COMPLIANCE')
     OR (NULLIF(pg_catalog.current_setting('app.current_officer_id', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_officer_id', true) <> p_approver_officer_id::text)
     OR (NULLIF(pg_catalog.current_setting('app.current_compliance_scope_id', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_compliance_scope_id', true) <> v_req.case_id::text)
     OR (NULLIF(pg_catalog.current_setting('app.current_compliance_purpose', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_compliance_purpose', true) <> 'LEGAL_HOLD_RELEASE') THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 2: Lock BOTH compliance_officers in ascending officer_id order FOR KEY SHARE
  FOR v_co_row IN
    SELECT co.officer_id, co.identity_subject, co.officer_status, co.can_approve_hold_release, co.mfa_enforced
      FROM voyexa_health.compliance_officers co
     WHERE co.officer_id IN (v_req.requested_by_officer_id, p_approver_officer_id)
     ORDER BY co.officer_id ASC
     FOR KEY SHARE
  LOOP
    IF v_co_row.officer_id = v_req.requested_by_officer_id THEN
      v_coa_subj := v_co_row.identity_subject;
      v_coa_status := v_co_row.officer_status;
    ELSIF v_co_row.officer_id = p_approver_officer_id THEN
      v_cob_subj := v_co_row.identity_subject;
      v_cob_status := v_co_row.officer_status;
      v_cob_can_approve := v_co_row.can_approve_hold_release;
      v_cob_mfa := v_co_row.mfa_enforced;
    END IF;
  END LOOP;

  IF v_coa_status <> 'ACTIVE' OR v_cob_status <> 'ACTIVE'
     OR v_cob_can_approve IS NOT TRUE OR v_cob_mfa IS NOT TRUE
     OR v_coa_subj IS NULL OR v_cob_subj IS NULL OR v_cob_subj = v_coa_subj THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 3a: Consume Officer B capability atomically
  UPDATE voyexa_health.broker_capabilities bc
     SET consumed_at = v_now
   WHERE bc.jti                       = p_approver_capability_jti
     AND bc.canonical_version         = 'VOYEXA-CAP-V2'
     AND bc.actor_type                = 'COMPLIANCE'
     AND bc.actor_id                  = p_approver_officer_id
     AND bc.case_id                   = v_req.case_id
     AND bc.purpose_code              = 'LEGAL_HOLD_RELEASE'
     AND bc.operation                 = 'APPROVE_LEGAL_HOLD_RELEASE'
     AND bc.target_release_request_id = p_release_request_id
     AND bc.bound_assertion_id        = p_approver_assertion_id
     AND bc.key_alg                   = 'ED25519'
     AND bc.verified_by_gateway       = true
     AND bc.verified_gateway_id       IS NOT NULL
     AND bc.verified_signature_sha256 = v_sig_sha256
     AND bc.gateway_verified_at       IS NOT NULL
     AND bc.revoked_at                IS NULL
     AND bc.expires_at                > v_now
     AND bc.consumed_at               IS NULL
  RETURNING bc.issuer, bc.audience, bc.key_id, bc.key_version, bc.payload_sha256, bc.issued_at, bc.expires_at INTO v_cap;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  SELECT k.public_key_spki, k.public_key_sha256 INTO v_pub_key
    FROM voyexa_health.compliance_broker_public_keys k
   WHERE k.key_id = v_cap.key_id AND k.key_version = v_cap.key_version AND k.pathway_scope = 'COMPLIANCE'
     AND k.key_alg = 'ED25519' AND k.revoked_at IS NULL AND k.valid_from <= v_now AND k.valid_until > v_now;
  IF NOT FOUND OR v_pub_key.public_key_sha256 <> extensions.digest(v_pub_key.public_key_spki, 'sha256') THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  v_cbor_bytes := voyexa_health.build_canonical_cap_v2(
    v_cap.issuer, v_cap.audience, p_approver_capability_jti, 'COMPLIANCE', p_approver_officer_id, NULL, v_req.case_id,
    'LEGAL_HOLD_RELEASE', 'APPROVE_LEGAL_HOLD_RELEASE', p_release_request_id, p_approver_assertion_id, v_cap.key_id, v_cap.key_version,
    pg_catalog.floor(pg_catalog.extract(epoch FROM v_cap.issued_at))::bigint,
    pg_catalog.floor(pg_catalog.extract(epoch FROM v_cap.expires_at))::bigint
  );
  v_payload_sha := extensions.digest(v_cbor_bytes, 'sha256');
  IF v_payload_sha <> v_cap.payload_sha256 THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  PERFORM pg_catalog.set_config('app.current_actor_type', 'COMPLIANCE', true);
  PERFORM pg_catalog.set_config('app.current_officer_id', p_approver_officer_id::text, true);
  PERFORM pg_catalog.set_config('app.current_compliance_scope_id', v_req.case_id::text, true);
  PERFORM pg_catalog.set_config('app.current_compliance_purpose', 'LEGAL_HOLD_RELEASE', true);

  -- Unified Lock Order Level 3b: Consume Officer B MFA assertion & verify distinct idp_session_id + auth_event_id
  UPDATE voyexa_health.compliance_mfa_assertions ma
     SET consumed_at = v_now
   WHERE ma.assertion_id             = p_approver_assertion_id
     AND ma.officer_id               = p_approver_officer_id
     AND ma.identity_subject         = v_cob_subj
     AND ma.bound_capability_jti     = p_approver_capability_jti
     AND ma.bound_release_request_id = p_release_request_id
     AND ma.case_id                  = v_req.case_id
     AND ma.appointment_request_id   = v_req.appointment_request_id
     AND ma.target_record_id         = v_req.legal_hold_id
     AND ma.purpose_code             = 'LEGAL_HOLD_RELEASE'
     AND ma.operation                = 'APPROVE_LEGAL_HOLD_RELEASE'
     AND ma.assertion_nonce          = p_assertion_nonce
     AND ma.idp_session_id           <> v_req.requester_idp_session_id
     AND ma.auth_event_id            <> v_req.requester_auth_event_id
     AND ma.mfa_assurance_level      IN ('AAL3_WEBAUTHN_FIDO2', 'HW_TOKEN_FIDO2')
     AND ma.auth_expires_at          > v_now
     AND ma.consumed_at              IS NULL
  RETURNING ma.idp_session_id, ma.auth_event_id INTO v_b_assert;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  PERFORM 1 FROM voyexa_health.compliance_case_assignments cca
   WHERE cca.case_id = v_req.case_id AND cca.appointment_request_id = v_req.appointment_request_id
     AND cca.officer_id = p_approver_officer_id AND cca.purpose_code = 'LEGAL_HOLD_RELEASE'
     AND cca.revoked_at IS NULL AND cca.expires_at > v_now;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 4: Lock and release target legal_holds row
  UPDATE voyexa_health.legal_holds lh
     SET hold_status = 'RELEASED', released_at = v_now
   WHERE lh.legal_hold_id = v_req.legal_hold_id AND lh.hold_status = 'ACTIVE';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 6: Lock appointment_requests FOR UPDATE, then verify remaining active holds & statutory_retentions
  SELECT * INTO v_ar
    FROM voyexa_health.appointment_requests ar
   WHERE ar.id = v_req.appointment_request_id AND ar.state_code = 18 AND ar.legal_hold = true
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  SELECT pg_catalog.count(*) INTO v_other_holds
    FROM voyexa_health.legal_holds lh
   WHERE lh.appointment_request_id = v_req.appointment_request_id AND lh.hold_status = 'ACTIVE';
  IF v_other_holds > 0 THEN
    RAISE EXCEPTION 'Remaining active legal hold blocks hold clearance' USING ERRCODE = 'P0001';
  END IF;

  SELECT pg_catalog.count(*) INTO v_active_statutory
    FROM voyexa_health.statutory_retentions sr
   WHERE sr.appointment_request_id = v_req.appointment_request_id AND sr.retention_status = 'ACTIVE';

  INSERT INTO voyexa_health.compliance_hold_release_approvals (
    approval_id, release_request_id, approved_by_officer_id, approver_capability_jti,
    approver_assertion_id, approver_idp_session_id, approver_auth_event_id, decision, decided_at
  ) VALUES (
    extensions.gen_random_uuid(), p_release_request_id, p_approver_officer_id,
    p_approver_capability_jti, p_approver_assertion_id, v_b_assert.idp_session_id, v_b_assert.auth_event_id,
    'APPROVE_RELEASE', v_now
  );

  UPDATE voyexa_health.compliance_hold_release_requests r
     SET status = 'APPROVED_EXECUTED', resolved_at = v_now
   WHERE r.release_request_id = p_release_request_id;

  IF v_ar.statutory_retention_active OR v_active_statutory > 0 THEN
    v_new_state  := 18;
    v_event_code := 'EVT_LEGAL_HOLD_RELEASED';
  ELSIF v_ar.dispute_active THEN
    v_new_state  := 15;
    v_event_code := 'EVT_LEGAL_HOLD_RELEASED_TO_DISPUTE';
  ELSE
    v_new_state  := 17;
    v_event_code := 'EVT_LEGAL_HOLD_RELEASED';
  END IF;

  UPDATE voyexa_health.appointment_requests ar
     SET legal_hold            = false,
         state_code            = v_new_state,
         state_version         = v_ar.state_version + 1,
         last_transition_event = v_event_code,
         last_actor_type       = 'COMPLIANCE',
         last_transition_jti   = p_approver_capability_jti,
         updated_at            = v_now
   WHERE ar.id = v_req.appointment_request_id;

  INSERT INTO voyexa_health.appointment_transition_events (
    transition_event_id, appointment_request_id, source_state, destination_state,
    event_code, actor_type, actor_id, capability_jti, expected_state_version, occurred_at
  ) VALUES (
    extensions.gen_random_uuid(), v_req.appointment_request_id, 18, v_new_state,
    v_event_code, 'COMPLIANCE', p_approver_officer_id, p_approver_capability_jti, v_ar.state_version, v_now
  );

  INSERT INTO voyexa_health.compliance_access_audit (
    audit_id, officer_id, approver_id, case_id, request_id, release_request_id, legal_hold_id,
    purpose_code, operation, capability_jti, approver_capability_jti, requester_assertion_id, approver_assertion_id, outcome_code
  ) VALUES (
    extensions.gen_random_uuid(), v_req.requested_by_officer_id, p_approver_officer_id, v_req.case_id,
    v_req.appointment_request_id, p_release_request_id, v_req.legal_hold_id, 'LEGAL_HOLD_RELEASE',
    'APPROVE_LEGAL_HOLD_RELEASE', v_req.requester_capability_jti, p_approver_capability_jti,
    v_req.requester_assertion_id, p_approver_assertion_id, v_event_code
  );

  RETURN v_new_state;
END;
$plpgsql$;

ALTER FUNCTION voyexa_health.broker_compliance_approve_hold_release(uuid, text, uuid, uuid, text, uuid) OWNER TO voyexa_compliance_broker_exec;
REVOKE ALL ON FUNCTION voyexa_health.broker_compliance_approve_hold_release(uuid, text, uuid, uuid, text, uuid)
  FROM PUBLIC, voyexa_web_role, voyexa_compliance_review, voyexa_cap_registry_exec, voyexa_mfa_registry_exec, voyexa_clinic_broker_exec, voyexa_patient_broker_exec;
GRANT EXECUTE ON FUNCTION voyexa_health.broker_compliance_approve_hold_release(uuid, text, uuid, uuid, text, uuid) TO voyexa_cap_verifier_gateway;

-- 7H. Statutory Retention Placement Broker (VOYEXA-CAP-V2 + ED25519 + Unified Lock Order)
CREATE OR REPLACE FUNCTION voyexa_health.broker_apply_statutory_retention(
  p_capability_jti    uuid,
  p_ed25519_sig_hex   text,
  p_officer_id        uuid,
  p_assertion_id      uuid,
  p_assertion_nonce   text,
  p_case_id           uuid,
  p_request_id        uuid,
  p_jurisdiction_code text,
  p_legal_basis_ref   text,
  p_authority_scope   text,
  p_retention_until   timestamptz
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, extensions
AS $plpgsql$
DECLARE
  v_now           timestamptz := pg_catalog.clock_timestamp();
  v_cap           record;
  v_pub_key       record;
  v_co            record;
  v_ar            record;
  v_cbor_bytes    bytea;
  v_payload_sha   bytea;
  v_sig_bytes     bytea;
  v_sig_sha256    bytea;
  v_ret_id        uuid;
BEGIN
  IF p_capability_jti IS NULL OR NULLIF(p_ed25519_sig_hex, '') IS NULL OR p_officer_id IS NULL
     OR p_assertion_id IS NULL OR NULLIF(p_assertion_nonce, '') IS NULL OR p_case_id IS NULL OR p_request_id IS NULL
     OR NULLIF(pg_catalog.btrim(p_jurisdiction_code), '') IS NULL
     OR NULLIF(pg_catalog.btrim(p_legal_basis_ref), '') IS NULL
     OR p_authority_scope NOT IN ('STATUTORY_SCHEDULE_EXPIRED', 'COMPETENT_AUTHORITY_ORDER', 'REGULATORY_DIRECTIVE', 'LEGAL_COUNSEL_DETERMINATION') THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  IF p_ed25519_sig_hex !~ '^[0-9a-f]{128}$' THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_bytes := pg_catalog.decode(p_ed25519_sig_hex, 'hex');
  IF pg_catalog.octet_length(v_sig_bytes) <> 64 THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_sha256 := extensions.digest(v_sig_bytes, 'sha256');

  IF (NULLIF(pg_catalog.current_setting('app.current_actor_type', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_actor_type', true) <> 'COMPLIANCE')
     OR (NULLIF(pg_catalog.current_setting('app.current_officer_id', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_officer_id', true) <> p_officer_id::text)
     OR (NULLIF(pg_catalog.current_setting('app.current_compliance_scope_id', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_compliance_scope_id', true) <> p_case_id::text)
     OR (NULLIF(pg_catalog.current_setting('app.current_compliance_purpose', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_compliance_purpose', true) <> 'STATUTORY_RETENTION_ADMIN') THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 2: Lock officer row FOR KEY SHARE
  SELECT co.officer_id, co.identity_subject INTO v_co
    FROM voyexa_health.compliance_officers co
   WHERE co.officer_id = p_officer_id AND co.officer_status = 'ACTIVE'
     AND co.can_apply_statutory_retention = true AND co.mfa_enforced = true
   FOR KEY SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 3a: Consume capability
  UPDATE voyexa_health.broker_capabilities bc
     SET consumed_at = v_now
   WHERE bc.jti                       = p_capability_jti
     AND bc.canonical_version         = 'VOYEXA-CAP-V2'
     AND bc.actor_type                = 'COMPLIANCE'
     AND bc.actor_id                  = p_officer_id
     AND bc.case_id                   = p_case_id
     AND bc.purpose_code              = 'STATUTORY_RETENTION_ADMIN'
     AND bc.operation                 = 'APPLY_STATUTORY_RETENTION'
     AND bc.bound_assertion_id        = p_assertion_id
     AND bc.key_alg                   = 'ED25519'
     AND bc.verified_by_gateway       = true
     AND bc.verified_gateway_id       IS NOT NULL
     AND bc.verified_signature_sha256 = v_sig_sha256
     AND bc.gateway_verified_at       IS NOT NULL
     AND bc.revoked_at                IS NULL
     AND bc.expires_at                > v_now
     AND bc.consumed_at               IS NULL
  RETURNING bc.issuer, bc.audience, bc.key_id, bc.key_version, bc.payload_sha256, bc.issued_at, bc.expires_at INTO v_cap;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  SELECT k.public_key_spki, k.public_key_sha256 INTO v_pub_key
    FROM voyexa_health.compliance_broker_public_keys k
   WHERE k.key_id = v_cap.key_id AND k.key_version = v_cap.key_version AND k.pathway_scope = 'COMPLIANCE'
     AND k.key_alg = 'ED25519' AND k.revoked_at IS NULL AND k.valid_from <= v_now AND k.valid_until > v_now;
  IF NOT FOUND OR v_pub_key.public_key_sha256 <> extensions.digest(v_pub_key.public_key_spki, 'sha256') THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  v_cbor_bytes := voyexa_health.build_canonical_cap_v2(
    v_cap.issuer, v_cap.audience, p_capability_jti, 'COMPLIANCE', p_officer_id, NULL, p_case_id,
    'STATUTORY_RETENTION_ADMIN', 'APPLY_STATUTORY_RETENTION', p_request_id, p_assertion_id, v_cap.key_id, v_cap.key_version,
    pg_catalog.floor(pg_catalog.extract(epoch FROM v_cap.issued_at))::bigint,
    pg_catalog.floor(pg_catalog.extract(epoch FROM v_cap.expires_at))::bigint
  );
  v_payload_sha := extensions.digest(v_cbor_bytes, 'sha256');
  IF v_payload_sha <> v_cap.payload_sha256 THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  PERFORM pg_catalog.set_config('app.current_actor_type', 'COMPLIANCE', true);
  PERFORM pg_catalog.set_config('app.current_officer_id', p_officer_id::text, true);
  PERFORM pg_catalog.set_config('app.current_compliance_scope_id', p_case_id::text, true);
  PERFORM pg_catalog.set_config('app.current_compliance_purpose', 'STATUTORY_RETENTION_ADMIN', true);

  -- Unified Lock Order Level 3b: Consume MFA assertion
  UPDATE voyexa_health.compliance_mfa_assertions ma
     SET consumed_at = v_now
   WHERE ma.assertion_id           = p_assertion_id
     AND ma.officer_id             = p_officer_id
     AND ma.identity_subject       = v_co.identity_subject
     AND ma.bound_capability_jti   = p_capability_jti
     AND ma.case_id                = p_case_id
     AND ma.appointment_request_id = p_request_id
     AND ma.target_record_id       = p_request_id
     AND ma.purpose_code           = 'STATUTORY_RETENTION_ADMIN'
     AND ma.operation              = 'APPLY_STATUTORY_RETENTION'
     AND ma.assertion_nonce        = p_assertion_nonce
     AND ma.mfa_assurance_level    IN ('AAL3_WEBAUTHN_FIDO2', 'HW_TOKEN_FIDO2')
     AND ma.auth_expires_at        > v_now
     AND ma.consumed_at            IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  PERFORM 1 FROM voyexa_health.compliance_case_assignments cca
   WHERE cca.case_id = p_case_id AND cca.appointment_request_id = p_request_id
     AND cca.officer_id = p_officer_id AND cca.purpose_code = 'STATUTORY_RETENTION_ADMIN'
     AND cca.revoked_at IS NULL AND cca.expires_at > v_now;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 6: Lock appointment_requests FOR UPDATE
  SELECT * INTO v_ar
    FROM voyexa_health.appointment_requests ar
   WHERE ar.id = p_request_id AND ar.state_code IN (8, 9, 10, 14, 15, 16, 17, 18)
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  v_ret_id := extensions.gen_random_uuid();
  INSERT INTO voyexa_health.statutory_retentions (
    statutory_retention_id, appointment_request_id, case_id, jurisdiction_code, legal_basis_ref,
    authority_scope, retention_until, retention_status, applied_by_officer_id, applied_assertion_id, applied_capability_jti, applied_at
  ) VALUES (
    v_ret_id, p_request_id, p_case_id, pg_catalog.btrim(p_jurisdiction_code), pg_catalog.btrim(p_legal_basis_ref),
    p_authority_scope, p_retention_until, 'ACTIVE', p_officer_id, p_assertion_id, p_capability_jti, v_now
  );

  UPDATE voyexa_health.appointment_requests ar
     SET statutory_retention_active = true,
         state_code                 = 18,
         state_version              = v_ar.state_version + 1,
         last_transition_event      = 'EVT_STATUTORY_RETENTION_APPLIED',
         last_actor_type            = 'COMPLIANCE',
         last_transition_jti        = p_capability_jti,
         updated_at                 = v_now
   WHERE ar.id = p_request_id;

  INSERT INTO voyexa_health.appointment_transition_events (
    transition_event_id, appointment_request_id, source_state, destination_state,
    event_code, actor_type, actor_id, capability_jti, expected_state_version, occurred_at
  ) VALUES (
    extensions.gen_random_uuid(), p_request_id, v_ar.state_code, 18,
    'EVT_STATUTORY_RETENTION_APPLIED', 'COMPLIANCE', p_officer_id, p_capability_jti, v_ar.state_version, v_now
  );

  INSERT INTO voyexa_health.statutory_retention_audit (
    audit_id, occurred_at, appointment_request_id, statutory_retention_id, release_request_id,
    jurisdiction_code, legal_basis_ref, operation, requesting_officer_id, approving_officer_id,
    requester_capability_jti, approver_capability_jti, outcome_code
  ) VALUES (
    extensions.gen_random_uuid(), v_now, p_request_id, v_ret_id, NULL,
    pg_catalog.btrim(p_jurisdiction_code), pg_catalog.btrim(p_legal_basis_ref), 'APPLY_STATUTORY_RETENTION',
    p_officer_id, NULL, p_capability_jti, NULL, 'STATUTORY_RETENTION_ACTIVATED'
  );

  RETURN v_ret_id;
END;
$plpgsql$;

ALTER FUNCTION voyexa_health.broker_apply_statutory_retention(uuid, text, uuid, uuid, text, uuid, uuid, text, text, text, timestamptz) OWNER TO voyexa_compliance_broker_exec;
REVOKE ALL ON FUNCTION voyexa_health.broker_apply_statutory_retention(uuid, text, uuid, uuid, text, uuid, uuid, text, text, text, timestamptz)
  FROM PUBLIC, voyexa_web_role, voyexa_compliance_review, voyexa_cap_registry_exec, voyexa_mfa_registry_exec, voyexa_clinic_broker_exec, voyexa_patient_broker_exec;
GRANT EXECUTE ON FUNCTION voyexa_health.broker_apply_statutory_retention(uuid, text, uuid, uuid, text, uuid, uuid, text, text, text, timestamptz) TO voyexa_cap_verifier_gateway;

-- 7I. Step 1 of Dual-Control Statutory Retention Release: Officer A Request Broker (VOYEXA-CAP-V2 + ED25519)
CREATE OR REPLACE FUNCTION voyexa_health.broker_request_statutory_retention_release(
  p_capability_jti         uuid,
  p_ed25519_sig_hex        text,
  p_officer_id             uuid,
  p_assertion_id           uuid,
  p_assertion_nonce        text,
  p_case_id                uuid,
  p_request_id             uuid,
  p_statutory_retention_id uuid,
  p_jurisdiction_code      text,
  p_legal_basis_ref        text,
  p_authority_scope        text,
  p_release_authority_ref  text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, extensions
AS $plpgsql$
DECLARE
  v_now         timestamptz := pg_catalog.clock_timestamp();
  v_cap         record;
  v_pub_key     record;
  v_co          record;
  v_assert      record;
  v_cbor_bytes  bytea;
  v_payload_sha bytea;
  v_sig_bytes   bytea;
  v_sig_sha256  bytea;
  v_release_id  uuid;
BEGIN
  IF p_capability_jti IS NULL OR NULLIF(p_ed25519_sig_hex, '') IS NULL OR p_officer_id IS NULL
     OR p_assertion_id IS NULL OR NULLIF(p_assertion_nonce, '') IS NULL OR p_case_id IS NULL
     OR p_request_id IS NULL OR p_statutory_retention_id IS NULL
     OR NULLIF(pg_catalog.btrim(p_jurisdiction_code), '') IS NULL
     OR NULLIF(pg_catalog.btrim(p_legal_basis_ref), '') IS NULL
     OR NULLIF(pg_catalog.btrim(p_release_authority_ref), '') IS NULL
     OR p_authority_scope NOT IN ('STATUTORY_SCHEDULE_EXPIRED', 'COMPETENT_AUTHORITY_ORDER', 'REGULATORY_DIRECTIVE', 'LEGAL_COUNSEL_DETERMINATION') THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  IF p_ed25519_sig_hex !~ '^[0-9a-f]{128}$' THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_bytes := pg_catalog.decode(p_ed25519_sig_hex, 'hex');
  IF pg_catalog.octet_length(v_sig_bytes) <> 64 THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_sha256 := extensions.digest(v_sig_bytes, 'sha256');

  IF (NULLIF(pg_catalog.current_setting('app.current_actor_type', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_actor_type', true) <> 'COMPLIANCE')
     OR (NULLIF(pg_catalog.current_setting('app.current_officer_id', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_officer_id', true) <> p_officer_id::text)
     OR (NULLIF(pg_catalog.current_setting('app.current_compliance_scope_id', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_compliance_scope_id', true) <> p_case_id::text)
     OR (NULLIF(pg_catalog.current_setting('app.current_compliance_purpose', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_compliance_purpose', true) <> 'STATUTORY_RETENTION_RELEASE') THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 2: Lock officer row FOR KEY SHARE
  SELECT co.officer_id, co.identity_subject INTO v_co
    FROM voyexa_health.compliance_officers co
   WHERE co.officer_id = p_officer_id AND co.officer_status = 'ACTIVE'
     AND co.can_request_statutory_release = true AND co.mfa_enforced = true
   FOR KEY SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 3a: Consume capability
  UPDATE voyexa_health.broker_capabilities bc
     SET consumed_at = v_now
   WHERE bc.jti                       = p_capability_jti
     AND bc.canonical_version         = 'VOYEXA-CAP-V2'
     AND bc.actor_type                = 'COMPLIANCE'
     AND bc.actor_id                  = p_officer_id
     AND bc.case_id                   = p_case_id
     AND bc.purpose_code              = 'STATUTORY_RETENTION_RELEASE'
     AND bc.operation                 = 'REQUEST_STATUTORY_RETENTION_RELEASE'
     AND bc.bound_assertion_id        = p_assertion_id
     AND bc.key_alg                   = 'ED25519'
     AND bc.verified_by_gateway       = true
     AND bc.verified_gateway_id       IS NOT NULL
     AND bc.verified_signature_sha256 = v_sig_sha256
     AND bc.gateway_verified_at       IS NOT NULL
     AND bc.revoked_at                IS NULL
     AND bc.expires_at                > v_now
     AND bc.consumed_at               IS NULL
  RETURNING bc.issuer, bc.audience, bc.key_id, bc.key_version, bc.payload_sha256, bc.issued_at, bc.expires_at INTO v_cap;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  SELECT k.public_key_spki, k.public_key_sha256 INTO v_pub_key
    FROM voyexa_health.compliance_broker_public_keys k
   WHERE k.key_id = v_cap.key_id AND k.key_version = v_cap.key_version AND k.pathway_scope = 'COMPLIANCE'
     AND k.key_alg = 'ED25519' AND k.revoked_at IS NULL AND k.valid_from <= v_now AND k.valid_until > v_now;
  IF NOT FOUND OR v_pub_key.public_key_sha256 <> extensions.digest(v_pub_key.public_key_spki, 'sha256') THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  v_cbor_bytes := voyexa_health.build_canonical_cap_v2(
    v_cap.issuer, v_cap.audience, p_capability_jti, 'COMPLIANCE', p_officer_id, NULL, p_case_id,
    'STATUTORY_RETENTION_RELEASE', 'REQUEST_STATUTORY_RETENTION_RELEASE', p_statutory_retention_id, p_assertion_id, v_cap.key_id, v_cap.key_version,
    pg_catalog.floor(pg_catalog.extract(epoch FROM v_cap.issued_at))::bigint,
    pg_catalog.floor(pg_catalog.extract(epoch FROM v_cap.expires_at))::bigint
  );
  v_payload_sha := extensions.digest(v_cbor_bytes, 'sha256');
  IF v_payload_sha <> v_cap.payload_sha256 THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  PERFORM pg_catalog.set_config('app.current_actor_type', 'COMPLIANCE', true);
  PERFORM pg_catalog.set_config('app.current_officer_id', p_officer_id::text, true);
  PERFORM pg_catalog.set_config('app.current_compliance_scope_id', p_case_id::text, true);
  PERFORM pg_catalog.set_config('app.current_compliance_purpose', 'STATUTORY_RETENTION_RELEASE', true);

  -- Unified Lock Order Level 3b: Consume MFA assertion
  UPDATE voyexa_health.compliance_mfa_assertions ma
     SET consumed_at = v_now
   WHERE ma.assertion_id           = p_assertion_id
     AND ma.officer_id             = p_officer_id
     AND ma.identity_subject       = v_co.identity_subject
     AND ma.bound_capability_jti   = p_capability_jti
     AND ma.case_id                = p_case_id
     AND ma.appointment_request_id = p_request_id
     AND ma.target_record_id       = p_statutory_retention_id
     AND ma.purpose_code           = 'STATUTORY_RETENTION_RELEASE'
     AND ma.operation              = 'REQUEST_STATUTORY_RETENTION_RELEASE'
     AND ma.assertion_nonce        = p_assertion_nonce
     AND ma.mfa_assurance_level    IN ('AAL3_WEBAUTHN_FIDO2', 'HW_TOKEN_FIDO2')
     AND ma.auth_expires_at        > v_now
     AND ma.consumed_at            IS NULL
  RETURNING ma.idp_session_id, ma.auth_event_id INTO v_assert;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  PERFORM 1 FROM voyexa_health.compliance_case_assignments cca
   WHERE cca.case_id = p_case_id AND cca.appointment_request_id = p_request_id
     AND cca.officer_id = p_officer_id AND cca.purpose_code = 'STATUTORY_RETENTION_RELEASE'
     AND cca.revoked_at IS NULL AND cca.expires_at > v_now;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 5: Lock statutory_retentions row FOR UPDATE
  PERFORM 1 FROM voyexa_health.statutory_retentions sr
   WHERE sr.statutory_retention_id = p_statutory_retention_id
     AND sr.appointment_request_id = p_request_id
     AND sr.case_id = p_case_id
     AND sr.jurisdiction_code = pg_catalog.btrim(p_jurisdiction_code)
     AND sr.retention_status = 'ACTIVE'
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  v_release_id := extensions.gen_random_uuid();
  INSERT INTO voyexa_health.statutory_retention_release_requests (
    release_request_id, case_id, appointment_request_id, statutory_retention_id,
    jurisdiction_code, legal_basis_ref, authority_scope, release_authority_ref,
    requested_by_officer_id, requester_capability_jti, requester_assertion_id, requester_idp_session_id, requester_auth_event_id,
    status, created_at, request_expires_at
  ) VALUES (
    v_release_id, p_case_id, p_request_id, p_statutory_retention_id,
    pg_catalog.btrim(p_jurisdiction_code), pg_catalog.btrim(p_legal_basis_ref), p_authority_scope, pg_catalog.btrim(p_release_authority_ref),
    p_officer_id, p_capability_jti, p_assertion_id, v_assert.idp_session_id, v_assert.auth_event_id,
    'PENDING_APPROVAL', v_now, v_now + interval '4 hours'
  );

  INSERT INTO voyexa_health.statutory_retention_audit (
    audit_id, occurred_at, appointment_request_id, statutory_retention_id, release_request_id,
    jurisdiction_code, legal_basis_ref, operation, requesting_officer_id, approving_officer_id,
    requester_capability_jti, approver_capability_jti, outcome_code
  ) VALUES (
    extensions.gen_random_uuid(), v_now, p_request_id, p_statutory_retention_id, v_release_id,
    pg_catalog.btrim(p_jurisdiction_code), pg_catalog.btrim(p_legal_basis_ref), 'REQUEST_STATUTORY_RETENTION_RELEASE',
    p_officer_id, NULL, p_capability_jti, NULL, 'STATUTORY_RELEASE_PENDING_SECOND_OFFICER'
  );

  RETURN v_release_id;
END;
$plpgsql$;

ALTER FUNCTION voyexa_health.broker_request_statutory_retention_release(uuid, text, uuid, uuid, text, uuid, uuid, uuid, text, text, text, text) OWNER TO voyexa_compliance_broker_exec;
REVOKE ALL ON FUNCTION voyexa_health.broker_request_statutory_retention_release(uuid, text, uuid, uuid, text, uuid, uuid, uuid, text, text, text, text)
  FROM PUBLIC, voyexa_web_role, voyexa_compliance_review, voyexa_cap_registry_exec, voyexa_mfa_registry_exec, voyexa_clinic_broker_exec, voyexa_patient_broker_exec;
GRANT EXECUTE ON FUNCTION voyexa_health.broker_request_statutory_retention_release(uuid, text, uuid, uuid, text, uuid, uuid, uuid, text, text, text, text) TO voyexa_cap_verifier_gateway;

-- 7J. Step 2 of Dual-Control Statutory Retention Release: Officer B Approval Broker (Unified Lock Order Levels 1-6 + 7-Dim)
CREATE OR REPLACE FUNCTION voyexa_health.broker_approve_statutory_retention_release(
  p_approver_capability_jti uuid,
  p_ed25519_sig_hex         text,
  p_approver_officer_id     uuid,
  p_approver_assertion_id   uuid,
  p_assertion_nonce         text,
  p_release_request_id      uuid
)
RETURNS smallint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, extensions
AS $plpgsql$
DECLARE
  v_now               timestamptz := pg_catalog.clock_timestamp();
  v_req               record;
  v_co_row            record;
  v_coa_subj          text;
  v_coa_status        text;
  v_cob_subj          text;
  v_cob_status        text;
  v_cob_can_approve   boolean;
  v_cob_mfa           boolean;
  v_cap               record;
  v_pub_key           record;
  v_b_assert          record;
  v_cbor_bytes        bytea;
  v_payload_sha       bytea;
  v_sig_bytes         bytea;
  v_sig_sha256        bytea;
  v_ar                record;
  v_other_statutory   integer;
  v_active_holds      integer;
  v_next_flag         boolean;
  v_new_state         smallint;
BEGIN
  IF p_approver_capability_jti IS NULL OR NULLIF(p_ed25519_sig_hex, '') IS NULL
     OR p_approver_officer_id IS NULL OR p_approver_assertion_id IS NULL
     OR NULLIF(p_assertion_nonce, '') IS NULL OR p_release_request_id IS NULL THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  IF p_ed25519_sig_hex !~ '^[0-9a-f]{128}$' THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_bytes := pg_catalog.decode(p_ed25519_sig_hex, 'hex');
  IF pg_catalog.octet_length(v_sig_bytes) <> 64 THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;
  v_sig_sha256 := extensions.digest(v_sig_bytes, 'sha256');

  -- Unified Lock Order Level 1: Lock release_request FOR UPDATE
  SELECT * INTO v_req
    FROM voyexa_health.statutory_retention_release_requests r
   WHERE r.release_request_id = p_release_request_id
   FOR UPDATE;
  IF NOT FOUND OR v_req.status <> 'PENDING_APPROVAL' OR v_req.request_expires_at <= v_now THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  IF p_approver_officer_id = v_req.requested_by_officer_id
     OR p_approver_assertion_id = v_req.requester_assertion_id
     OR p_approver_capability_jti = v_req.requester_capability_jti THEN
    RAISE EXCEPTION 'Separation-of-duties violation: independent second officer credential required' USING ERRCODE = 'P0001';
  END IF;

  IF (NULLIF(pg_catalog.current_setting('app.current_actor_type', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_actor_type', true) <> 'COMPLIANCE')
     OR (NULLIF(pg_catalog.current_setting('app.current_officer_id', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_officer_id', true) <> p_approver_officer_id::text)
     OR (NULLIF(pg_catalog.current_setting('app.current_compliance_scope_id', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_compliance_scope_id', true) <> v_req.case_id::text)
     OR (NULLIF(pg_catalog.current_setting('app.current_compliance_purpose', true), '') IS NOT NULL
      AND pg_catalog.current_setting('app.current_compliance_purpose', true) <> 'STATUTORY_RETENTION_RELEASE') THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 2: Lock BOTH compliance_officers in ascending officer_id order FOR KEY SHARE
  FOR v_co_row IN
    SELECT co.officer_id, co.identity_subject, co.officer_status, co.can_approve_statutory_release, co.mfa_enforced
      FROM voyexa_health.compliance_officers co
     WHERE co.officer_id IN (v_req.requested_by_officer_id, p_approver_officer_id)
     ORDER BY co.officer_id ASC
     FOR KEY SHARE
  LOOP
    IF v_co_row.officer_id = v_req.requested_by_officer_id THEN
      v_coa_subj := v_co_row.identity_subject;
      v_coa_status := v_co_row.officer_status;
    ELSIF v_co_row.officer_id = p_approver_officer_id THEN
      v_cob_subj := v_co_row.identity_subject;
      v_cob_status := v_co_row.officer_status;
      v_cob_can_approve := v_co_row.can_approve_statutory_release;
      v_cob_mfa := v_co_row.mfa_enforced;
    END IF;
  END LOOP;

  IF v_coa_status <> 'ACTIVE' OR v_cob_status <> 'ACTIVE'
     OR v_cob_can_approve IS NOT TRUE OR v_cob_mfa IS NOT TRUE
     OR v_coa_subj IS NULL OR v_cob_subj IS NULL OR v_cob_subj = v_coa_subj THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 3a: Consume Officer B capability atomically
  UPDATE voyexa_health.broker_capabilities bc
     SET consumed_at = v_now
   WHERE bc.jti                       = p_approver_capability_jti
     AND bc.canonical_version         = 'VOYEXA-CAP-V2'
     AND bc.actor_type                = 'COMPLIANCE'
     AND bc.actor_id                  = p_approver_officer_id
     AND bc.case_id                   = v_req.case_id
     AND bc.purpose_code              = 'STATUTORY_RETENTION_RELEASE'
     AND bc.operation                 = 'APPROVE_STATUTORY_RETENTION_RELEASE'
     AND bc.target_release_request_id = p_release_request_id
     AND bc.bound_assertion_id        = p_approver_assertion_id
     AND bc.key_alg                   = 'ED25519'
     AND bc.verified_by_gateway       = true
     AND bc.verified_gateway_id       IS NOT NULL
     AND bc.verified_signature_sha256 = v_sig_sha256
     AND bc.gateway_verified_at       IS NOT NULL
     AND bc.revoked_at                IS NULL
     AND bc.expires_at                > v_now
     AND bc.consumed_at               IS NULL
  RETURNING bc.issuer, bc.audience, bc.key_id, bc.key_version, bc.payload_sha256, bc.issued_at, bc.expires_at INTO v_cap;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  SELECT k.public_key_spki, k.public_key_sha256 INTO v_pub_key
    FROM voyexa_health.compliance_broker_public_keys k
   WHERE k.key_id = v_cap.key_id AND k.key_version = v_cap.key_version AND k.pathway_scope = 'COMPLIANCE'
     AND k.key_alg = 'ED25519' AND k.revoked_at IS NULL AND k.valid_from <= v_now AND k.valid_until > v_now;
  IF NOT FOUND OR v_pub_key.public_key_sha256 <> extensions.digest(v_pub_key.public_key_spki, 'sha256') THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  v_cbor_bytes := voyexa_health.build_canonical_cap_v2(
    v_cap.issuer, v_cap.audience, p_approver_capability_jti, 'COMPLIANCE', p_approver_officer_id, NULL, v_req.case_id,
    'STATUTORY_RETENTION_RELEASE', 'APPROVE_STATUTORY_RETENTION_RELEASE', p_release_request_id, p_approver_assertion_id, v_cap.key_id, v_cap.key_version,
    pg_catalog.floor(pg_catalog.extract(epoch FROM v_cap.issued_at))::bigint,
    pg_catalog.floor(pg_catalog.extract(epoch FROM v_cap.expires_at))::bigint
  );
  v_payload_sha := extensions.digest(v_cbor_bytes, 'sha256');
  IF v_payload_sha <> v_cap.payload_sha256 THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  PERFORM pg_catalog.set_config('app.current_actor_type', 'COMPLIANCE', true);
  PERFORM pg_catalog.set_config('app.current_officer_id', p_approver_officer_id::text, true);
  PERFORM pg_catalog.set_config('app.current_compliance_scope_id', v_req.case_id::text, true);
  PERFORM pg_catalog.set_config('app.current_compliance_purpose', 'STATUTORY_RETENTION_RELEASE', true);

  -- Unified Lock Order Level 3b: Consume Officer B MFA assertion & verify distinct idp_session_id + auth_event_id
  UPDATE voyexa_health.compliance_mfa_assertions ma
     SET consumed_at = v_now
   WHERE ma.assertion_id             = p_approver_assertion_id
     AND ma.officer_id               = p_approver_officer_id
     AND ma.identity_subject         = v_cob_subj
     AND ma.bound_capability_jti     = p_approver_capability_jti
     AND ma.bound_release_request_id = p_release_request_id
     AND ma.case_id                  = v_req.case_id
     AND ma.appointment_request_id   = v_req.appointment_request_id
     AND ma.target_record_id         = v_req.statutory_retention_id
     AND ma.purpose_code             = 'STATUTORY_RETENTION_RELEASE'
     AND ma.operation                = 'APPROVE_STATUTORY_RETENTION_RELEASE'
     AND ma.assertion_nonce          = p_assertion_nonce
     AND ma.idp_session_id           <> v_req.requester_idp_session_id
     AND ma.auth_event_id            <> v_req.requester_auth_event_id
     AND ma.mfa_assurance_level      IN ('AAL3_WEBAUTHN_FIDO2', 'HW_TOKEN_FIDO2')
     AND ma.auth_expires_at          > v_now
     AND ma.consumed_at              IS NULL
  RETURNING ma.idp_session_id, ma.auth_event_id INTO v_b_assert;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  PERFORM 1 FROM voyexa_health.compliance_case_assignments cca
   WHERE cca.case_id = v_req.case_id AND cca.appointment_request_id = v_req.appointment_request_id
     AND cca.officer_id = p_approver_officer_id AND cca.purpose_code = 'STATUTORY_RETENTION_RELEASE'
     AND cca.revoked_at IS NULL AND cca.expires_at > v_now;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 5: Lock & release target statutory_retentions row
  UPDATE voyexa_health.statutory_retentions sr
     SET retention_status = 'RELEASED', released_at = v_now
   WHERE sr.statutory_retention_id = v_req.statutory_retention_id AND sr.retention_status = 'ACTIVE';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  -- Unified Lock Order Level 6: Lock appointment_requests FOR UPDATE, then verify remaining statutory_retentions & legal_holds
  SELECT * INTO v_ar
    FROM voyexa_health.appointment_requests ar
   WHERE ar.id = v_req.appointment_request_id AND ar.state_code = 18 AND ar.statutory_retention_active = true
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capability authorization failed' USING ERRCODE = 'P0001';
  END IF;

  SELECT pg_catalog.count(*) INTO v_other_statutory
    FROM voyexa_health.statutory_retentions sr
   WHERE sr.appointment_request_id = v_req.appointment_request_id AND sr.retention_status = 'ACTIVE';

  SELECT pg_catalog.count(*) INTO v_active_holds
    FROM voyexa_health.legal_holds lh
   WHERE lh.appointment_request_id = v_req.appointment_request_id AND lh.hold_status = 'ACTIVE';

  INSERT INTO voyexa_health.statutory_retention_release_approvals (
    approval_id, release_request_id, approved_by_officer_id, approver_capability_jti,
    approver_assertion_id, approver_idp_session_id, approver_auth_event_id, decision, decided_at
  ) VALUES (
    extensions.gen_random_uuid(), p_release_request_id, p_approver_officer_id,
    p_approver_capability_jti, p_approver_assertion_id, v_b_assert.idp_session_id, v_b_assert.auth_event_id,
    'APPROVE_STATUTORY_RELEASE', v_now
  );

  UPDATE voyexa_health.statutory_retention_release_requests r
     SET status = 'APPROVED_EXECUTED', resolved_at = v_now
   WHERE r.release_request_id = p_release_request_id;

  v_next_flag := (v_other_statutory > 0);
  IF v_next_flag OR v_ar.legal_hold OR v_active_holds > 0 THEN
    v_new_state := 18;
  ELSIF v_ar.dispute_active THEN
    v_new_state := 15;
  ELSE
    v_new_state := 17;
  END IF;

  UPDATE voyexa_health.appointment_requests ar
     SET statutory_retention_active = v_next_flag,
         state_code                 = v_new_state,
         state_version              = v_ar.state_version + 1,
         last_transition_event      = 'EVT_STATUTORY_RETENTION_RELEASED',
         last_actor_type            = 'COMPLIANCE',
         last_transition_jti        = p_approver_capability_jti,
         updated_at                 = v_now
   WHERE ar.id = v_req.appointment_request_id;

  INSERT INTO voyexa_health.appointment_transition_events (
    transition_event_id, appointment_request_id, source_state, destination_state,
    event_code, actor_type, actor_id, capability_jti, expected_state_version, occurred_at
  ) VALUES (
    extensions.gen_random_uuid(), v_req.appointment_request_id, 18, v_new_state,
    'EVT_STATUTORY_RETENTION_RELEASED', 'COMPLIANCE', p_approver_officer_id, p_approver_capability_jti, v_ar.state_version, v_now
  );

  INSERT INTO voyexa_health.statutory_retention_audit (
    audit_id, occurred_at, appointment_request_id, statutory_retention_id, release_request_id,
    jurisdiction_code, legal_basis_ref, operation, requesting_officer_id, approving_officer_id,
    requester_capability_jti, approver_capability_jti, outcome_code
  ) VALUES (
    extensions.gen_random_uuid(), v_now, v_req.appointment_request_id, v_req.statutory_retention_id, p_release_request_id,
    v_req.jurisdiction_code, v_req.legal_basis_ref, 'APPROVE_STATUTORY_RETENTION_RELEASE',
    v_req.requested_by_officer_id, p_approver_officer_id, v_req.requester_capability_jti, p_approver_capability_jti,
    CASE WHEN v_next_flag THEN 'STATUTORY_RELEASED_OTHER_BAR_ACTIVE' ELSE 'STATUTORY_RETENTION_CLEARED' END
  );

  RETURN v_new_state;
END;
$plpgsql$;

ALTER FUNCTION voyexa_health.broker_approve_statutory_retention_release(uuid, text, uuid, uuid, text, uuid) OWNER TO voyexa_compliance_broker_exec;
REVOKE ALL ON FUNCTION voyexa_health.broker_approve_statutory_retention_release(uuid, text, uuid, uuid, text, uuid)
  FROM PUBLIC, voyexa_web_role, voyexa_compliance_review, voyexa_cap_registry_exec, voyexa_mfa_registry_exec, voyexa_clinic_broker_exec, voyexa_patient_broker_exec;
GRANT EXECUTE ON FUNCTION voyexa_health.broker_approve_statutory_retention_release(uuid, text, uuid, uuid, text, uuid) TO voyexa_cap_verifier_gateway;
```

---
## 10. Child-Safety Framework, Media Metadata Privacy & Federated Reporting (`REAUD-03` & `REAUD-05`)

### 10.1 Fixed, Non-Negotiable Child Protection Rules

1. **Adult-to-Minor Direct Messaging Blocked by Default:** Direct messaging between an adult account (18+) and a minor account (<18) is **strictly blocked server-side by default, with NO ordinary user-controlled opt-in bypass**. Any attempt returns `HTTP 403 Forbidden`.
2. **No Guardian-Managed Exception for Ordinary DMs:** Owner decisions and product specs must **never** include a toggle or guardian-managed exception permitting ordinary adult-to-minor direct messaging.
3. **Family-Linked Feature Safeguard:** Any future family-linked travel coordination features may be considered **only after a separate safeguarding, privacy, abuse-risk, and jurisdiction-specific legal review**. Family links must **never** create a technical or policy backdoor around the adult-to-minor direct messaging prohibition.
4. **Dynamic Age-Based Permissions:** Age is evaluated dynamically at runtime on the server against a protected Date of Birth (DOB) record; permissions automatically adjust on the user's 18th birthday. Dates of birth are never exposed publicly.
5. **Private-by-Default Minor Profiles:** Minor profiles default to private visibility, restricted searchability, and strict friend/follower controls.
6. **No Public Precise Real-Time Location or Embedded Media GPS for Minors:** Server-side serialization strips or truncates exact GPS coordinates to broad city/region levels for minor accounts, **and** all uploaded media undergoes mandatory server-side metadata stripping prior to CDN publication (`Sec 10.3`).
7. **Reporting, Blocking, Moderation, Escalation & Appeals:** Every social surface (Release 3+) requires accessible in-context user blocking, abuse reporting, urgent CSAM/exploitation escalation queues, and transparent moderation appeal workflows.

### 10.2 Jurisdiction-Specific Legal & Safeguarding Matrix

No single reporting organization or statutory process applies universally across every country. Prior to launching social or user-generated features (Release 3) in any region, VOYEXA must complete and obtain legal sign-off on a **jurisdiction-specific safeguarding and CSAM reporting matrix**:

| Operating Jurisdiction | Illustrative Governing Framework | Potential Competent Authority / Hotline | Statutory Verification & Legal Status |
| :--- | :--- | :--- | :--- |
| **United States** | 18 U.S.C. § 2258A / COPPA / State Age Laws | NCMEC CyberTipline | **REQUIRES LEGAL REVIEW** prior to US launch |
| **United Kingdom** | Online Safety Act 2023 / UK GDPR Age Appropriate Design Code | IWF / NCA-CEOP | **REQUIRES LEGAL REVIEW** prior to UK launch |
| **European Union** | EU Digital Services Act (DSA) / GDPR Art. 8 / National Laws | National Police & INHOPE Member Hotlines | **REQUIRES LEGAL REVIEW** prior to EU launch |
| **Japan / APAC** | Local Child Protection Statutes (e.g., Japan Child Pornography Act, Singapore, Australia eSafety) | Local Authorities (e.g., IHC Japan, eSafety Commissioner) | **REQUIRES LEGAL REVIEW** per target APAC country |

*No cross-border transfer of abuse evidence or user data may occur without verified statutory legal basis and formal legal counsel approval.*

### 10.3 Uploaded Media Metadata Privacy & Server-Side Stripping Pipeline (`REAUD-05`)

> **Implementation Status:** **Proposed Release 3 Specification — `DOCUMENTED` / `NOT RUN` / `NOT TESTED`.**

Stripping GPS fields from JSON API responses alone does **not** protect minor privacy if uploaded media files retain embedded location, thumbnail, or device headers. Prior to any user-uploaded image or video becoming accessible via object storage or CDN:

* **Explicit Metadata Categories Covered:** Mandatory removal of **EXIF** (GPS latitude/longitude, altitude, timestamps, camera/device make/model/serial), **IPTC** (location, city/sublocation, creator/device tags), **XMP** sidecar/embedded packets, **embedded EXIF thumbnails** (IFD1/preview JPEGs), **device and camera metadata**, **video container metadata** (QuickTime/MP4 `moov`/`udta`/`meta`/`©xyz` atoms, Matroska/WebM tags, SEI/user-data NALUs), and **all metadata across transcoded derivatives** (posters, WebP/AVIF previews, thumbnails, HLS/DASH segments).
* **Video Stream-Copy Prohibition (`REAUD-05` Correction):** **Do NOT assume video stream-copying (`-c copy`) removes metadata.** Container atoms, side data, and elementary-stream SEI/user-data packets frequently survive stream-copy operations. VOYEXA mandates **either**: (a) **full re-encoding** of images and videos (plus every thumbnail and derivative) into clean sanitized outputs with all metadata maps stripped; **or** (b) **a separately validated sanitization process that proves** the published container, elementary streams, and every derivative contain zero prohibited metadata.

#### Mandatory 7-Stage Media Sanitization Pipeline (`DOCUMENTED / NOT RUN / NOT TESTED`)
1. **Upload Quarantine:** Ingest raw uploads strictly into a non-public, non-CDN encrypted staging bucket with zero public URLs.
2. **Server-Side Inspection:** Validate magic bytes, MIME type, codec safety, dimensions, and scan input metadata headers.
3. **Sanitization:** Execute full server-side re-encoding (images rebuilt cleanly; videos re-encoded or processed through a separately validated sanitization pipeline—never blind stream-copying) across the master asset, embedded thumbnails, poster frames, and all transcoded derivatives.
4. **Verification of Sanitized Output:** Run an independent post-sanitization inspection tool against the published candidate master, video container/streams, thumbnails, and derivatives to verify zero residual EXIF, IPTC, XMP, GPS, or device metadata remains.
5. **Fail-Closed Behavior:** If sanitization, container parsing, or post-sanitization verification fails, errors, or times out, **publication MUST fail closed**—reject/quarantine the asset and write nothing to the public bucket or CDN.
6. **CDN Publication Only After Successful Verification:** Only artifacts passing Stage 4 verification receive public/follower CDN origin keys.
7. **Original-File Retention & Purge Rules:** Quarantined raw originals are either **immediately purged** upon verified sanitized CDN publication, or (solely if temporarily retained for moderation/CSAM hashing under jurisdictional legal basis) isolated inside an encrypted non-CDN compliance vault inaccessible to user/follower URLs and purged strictly per moderation/legal retention rules (`DEC-18`, `DEC-26`).

* **Scope of Enforcement:** Mandatory zero-exception enforcement for all **minor (`<18`) accounts** and recommended platform-wide default for adult uploads.

---

## 11. Privacy-Preserving Security Telemetry & Abuse Prevention

VOYEXA enforces a **seven-way operational data separation** to prevent anti-abuse security logging from becoming covert surveillance or ad tracking:

| Domain | Exact Data Collected | Purpose & Strict Access Scope | Retention & Deletion | Minor Account Policy |
| :--- | :--- | :--- | :--- | :--- |
| **1. Security Monitoring** | Rotating salted IP hash, request route, timestamp, status code | DDoS mitigation, rate-limiting, brute-force defense; SecOps only | Salts rotated & logs purged every **24–48 hours** | Minimal security defense only |
| **2. Fraud & Bot Prevention** | Aggregated subnet velocity counters; age-eligible payment risk tokens (R4+) | Bot registration defense, payment fraud prevention | Aggregated ephemeral counters; zero raw IP archival | Protected from profiling; R4 payment gating per regional law |
| **3. Trust & Safety Moderation** | Report reason code, reported content snapshot, moderation audit trail | Reviewing policy violations, CSAM escalation, appeals | Evidence vault locked during active review/legal hold | Priority safeguarding queue |
| **4. Product Analytics** | Privacy-preserving aggregate feature counts (zero cross-site ID) | UI/navigation improvement; Product team | Aggregate non-personal counts only | **STRICTLY EXCLUDED** |
| **5. Explicit Personalization** | User-selected travel preferences & saved boards | Home feed relevance; directly user-editable | Purged immediately on account deletion | Neutral non-profiled algorithmic defaults |
| **6. Commercial Attribution** | Aggregate partner click/booking referral token (R4+) | Transparent affiliate/commission settlement | Financial audit retention per tax law | **STRICTLY PROHIBITED** |
| **7. Behavioral Profiling / Invasive Fingerprinting** | Canvas hashing, audio fingerprinting, cross-site ad tracking | **PROHIBITED ACROSS ENTIRE PLATFORM** | **Never collected** | **STRICTLY PROHIBITED** |

---

## 12. Mapping, Geospatial Pipeline, Licensing & Emergency Verification

### 12.1 Five-Layer Geospatial & Data-Licensing Architecture

1. **Client Map Rendering:** **MapLibre GL JS** (WebGL open-source renderer). Zero per-map-load client licensing fees; does **not** supply tiles, addresses, or routes.
2. **Vector Tile Hosting:** Self-hosted **PMTiles** on edge object storage/CDN OR commercial tile host (e.g., MapTiler, Protomaps, Stadia). Subject to owner selection (`DEC-07`).
3. **Geocoding & Reverse Geocoding:** Self-hosted OpenStreetMap-derived engine (Pelias/Photon/Nominatim under strict usage policy) vs. commercial geocoding API.
4. **Routing & Transit:** Self-hosted OSRM/Valhalla vs. commercial routing APIs. Must never guarantee real-time road safety or transit punctuality without verified live feeds.
5. **Place Data, Licensing & Freshness Integrity:** OpenStreetMap data requires strict ODbL attribution (`© OpenStreetMap contributors`) and share-alike compliance; commercial POI/clinic directories require explicit redistribution licenses (`DEC-08`); places display freshness badges (`Verified`, `Partially Verified`, `Community Reported`, or `Stale / Needs Re-verification`) with last-verified date. VOYEXA never implies unverified global coverage.

### 12.2 Emergency-Information Verification Matrix (`REAUD-07`)

**Strict Verification Honesty Rule:** `112` and `911` are **NOT** universally applicable worldwide. Many countries maintain separate emergency numbers for police, ambulance, fire, and maritime/coastguard services. Because VOYEXA is currently in pre-development and no live national government verification checks have been executed yet, **zero emergency numbers are claimed as verified below**—every entry is explicitly marked **`NOT VERIFIED`** pending authoritative confirmation by a named Verification Owner prior to regional launch. **Embassies provide consular assistance only and are NOT emergency dispatch services.** For the **European Union**, verification **must be tracked separately for every individual member state**—one aggregate EU row never certifies any member country.

| Country / Region | Authoritative Source to Confirm | Police Contact | Ambulance Contact | Fire & Rescue Contact | Coastguard / Other Service | Unified Number? | Last Verification Date | Verification Owner | Verification Frequency | Stale-Data Handling | Fallback When Unverified |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **United Kingdom** *(Pilot Candidate)* | Official UK Government (`gov.uk` / Ofcom) | `NOT VERIFIED` *(Confirm official portal pre-launch)* | `NOT VERIFIED` *(Confirm official portal pre-launch)* | `NOT VERIFIED` *(Confirm official portal pre-launch)* | HM Coastguard (`NOT VERIFIED`) | To be verified (multi-number historical overlap) | **None — Pre-development** | Trust & Operations Lead (TBD `DEC-15`) | Quarterly + pre-release check | Flag badge `Stale — Confirm Locally` after 90 days | Display `"Emergency numbers unverified — consult official local emergency services or local government authorities"` |
| **Japan** *(Pilot Candidate)* | Official Japan Government (NPA / FDMA / JCG) | `NOT VERIFIED` *(Confirm official portal pre-launch)* | `NOT VERIFIED` *(Confirm official portal pre-launch)* | `NOT VERIFIED` *(Confirm official portal pre-launch)* | Japan Coast Guard (`NOT VERIFIED`) | **No** (historically agency-split; confirm pre-launch) | **None — Pre-development** | Trust & Operations Lead (TBD `DEC-15`) | Quarterly + pre-release check | Flag badge `Stale — Confirm Locally` after 90 days | Display `"Emergency numbers unverified — consult official local emergency services or local government authorities"` |
| **Singapore** *(Pilot Candidate)* | Official Singapore Gov (`gov.sg` / SPF / SCDF) | `NOT VERIFIED` *(Confirm official portal pre-launch)* | `NOT VERIFIED` *(Confirm official portal pre-launch)* | `NOT VERIFIED` *(Confirm official portal pre-launch)* | Maritime/Police Coast Guard (`NOT VERIFIED`) | **No** (historically service-split; confirm pre-launch) | **None — Pre-development** | Trust & Operations Lead (TBD `DEC-15`) | Quarterly + pre-release check | Flag badge `Stale — Confirm Locally` after 90 days | Display `"Emergency numbers unverified — consult official local emergency services or local government authorities"` |
| **European Union** *(Per-Member-State Registry Required)* | EU Commission & **Each Individual Member State** Telecom Ministry | `NOT VERIFIED` *(Separate verification required per member state)* | `NOT VERIFIED` *(Separate verification required per member state)* | `NOT VERIFIED` *(Separate verification required per member state)* | National Maritime Rescue (`NOT VERIFIED` per member state) | Country-dependent (must verify every member state's national numbers separately) | **None — Pre-development** | Named Member-State Verification Owner (TBD `DEC-15`) | Quarterly + pre-release check **per member state** | Flag badge `Stale — Confirm Locally` after 90 days per country | Display `"Emergency numbers unverified — consult official local emergency services in this destination"` |
| **United States** | FCC / State 911 Authorities | `NOT VERIFIED` *(Confirm official portal pre-launch)* | `NOT VERIFIED` *(Confirm official portal pre-launch)* | `NOT VERIFIED` *(Confirm official portal pre-launch)* | US Coast Guard / Local (`NOT VERIFIED`) | Verify regional PSAP & non-emergency splits | **None — Pre-development** | Trust & Operations Lead (TBD `DEC-15`) | Quarterly + pre-release check | Flag badge `Stale — Confirm Locally` after 90 days | Display `"Emergency numbers unverified — consult official local emergency services or local government authorities"` |
| **All Other Countries** *(Non-Pilot)* | Official National Ministry / Telecom Regulator | **`NOT VERIFIED`** | **`NOT VERIFIED`** | **`NOT VERIFIED`** | **`NOT VERIFIED`** | **Unknown — Do NOT assume 112/911** | **None** | Unassigned until `DEC-02` expansion | N/A until country onboarded | Never display unverified numbers | Show unpaywalled notice directing user to **official local emergency services or local government authorities** *(explicitly noting embassies provide consular assistance only and are NOT emergency dispatch services)* |

---

## 13. Search & AI Architecture (Modules G & H)

* **MVP Search (Release 1):** Deterministic PostgreSQL full-text (`tsvector`) and trigram similarity (`pg_trgm`) search with PostGIS bounding-box/distance filtering. Fast, auditable, zero AI token cost.
* **AI-Assisted Search & Concierge (Release 2):** Server-side API proxy only (client apps never hold AI API keys). Context-aware itinerary drafting, natural-language query expansion, and multilingual translation assistance (`DEC-06`, `DEC-14`).
* **Hard AI Safety & Integrity Guardrails:**
  * **Zero Hallucinated Commerce/Healthcare:** AI outputs are strictly prohibited from inventing live hotel prices, flight availability, verified clinic badges, emergency hospital bed capacity, or confirmed bookings.
  * **No Medical Advice:** AI Assistant must never diagnose symptoms, prescribe treatments, or triage medical emergencies; urgent medical queries immediately surface **only confirmed, pilot-verified local emergency hotlines** (from Sec 12.2; never assuming `112`/`911` universally, and displaying the unverified-fallback warning when unconfirmed).
  * **Search Ranking Neutrality:** Healthcare provider search rankings are driven by verified relevance, specialty match, distance, language support, and data freshness—never by paid SaaS subscriptions or partnership payments.

---

## 14. Cost Assumptions Register (`REAUD-06`)

Every cost figure below specifies currency (`USD`), explicit billing classification (`USD / Monthly Recurring`, `USD / Annual Recurring`, `USD / One-Time Per-Jurisdiction Engagement`, `USD / One-Time Per Audit Milestone`, `USD / Usage-Based Monthly`, or `USD / Per Transaction`), unit, quantity/usage assumption, included services, excluded services, evidence classification, and estimate basis date. Managed cloud relational databases run **24/7 (730 hrs/mo)** and do **not** scale to zero. **All estimates are unquoted planning assumptions only—no vendor quotations have been obtained, no budget is approved, and zero services have been purchased.**

> **Audit Note on Ambiguous Historical Figures, Excluded Labor & Business Invariants:**  
> * Any earlier draft reference formatted without explicit currency/unit (e.g., bare `150/mo`) is marked **AMBIGUOUS / UNVERIFIED — REMOVED UNTIL VENDOR QUOTE OBTAINED**.  
> * **Software Engineering, DevOps/SRE, and Database Administration (DBA) Labor:** **Explicitly EXCLUDED** from every infrastructure row below and remain **unestimated** pending `DEC-04`.  
> * **Preserved Commercial & Healthcare Invariants:** `DEC-17` keeps **zero marketplace commission percentage approved** (`0%` approved; any `10–15%` mention is illustrative only); healthcare patient platform/booking fees remain strictly **`$0.00 USD`**; `DEC-25` encryption/key-storage architecture remains **`NOT APPROVED`**.

| Cost Domain | Service / Line Item | Currency & Billing Classification | Unit & Quantity / Usage Assumption | Included Services | Excluded Services | Planning Estimate (USD Equivalent) | Evidence Classification & Basis Date |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Local Development** | Local Docker (PostgreSQL 16 + PostGIS), Vite, Node.js, Open Test Extract | USD / Monthly Recurring | Developer workstation local containers (1–2 dev machines) | Local DB, API runtime, local static tile extract | Developer hardware, **Software Engineering / DevOps / DBA labor (`DEC-04`)** | **`$0.00 USD / mo`** *(excludes developer hardware & labor)* | **Unquoted Planning Assumption** (OSS local tooling; Nov 2026 basis) |
| **2. Pilot Infrastructure** | Managed Compute (e.g., Cloud Run) + 24/7 Managed DB (e.g., Cloud SQL 1 vCPU / 3.75GB) + Object Storage/DR Snapshots | USD / Monthly Recurring | 1 regional pilot (<5,000 MAU); 24/7 continuous DB runtime (730 hrs/mo); ~50GB storage + illustrative 30-day DR snapshot planning assumption (subject to `DEC-18`, `DEC-25`, `DEC-26`) | Container runtime, single-zone managed PostgreSQL/PostGIS, automated daily snapshots | Multi-region HA replicas, enterprise support plans, **Engineering, DevOps/SRE & DBA labor (`DEC-04`)** | **Compute:** `$10.00–$25.00 USD / mo`<br>**24/7 DB:** `$45.00–$65.00 USD / mo`<br>**Storage:** `$5.00–$12.00 USD / mo` | **Unquoted Planning Assumption** (Unverified public list-price range; Nov 2026 basis; **not** a supplier quote) |
| **3. Production Infrastructure** | Scaled Compute + HA Managed PostgreSQL/PostGIS + Multi-Region Backups & KMS | USD / Monthly Recurring | Early production (25,000–50,000 MAU); 24/7 HA primary + standby DB (730 hrs/mo); 200GB storage + KMS key ops | Auto-scaled API containers, HA failover DB, encrypted backups, KMS key wrapping | **Engineering, DevOps/SRE & DBA labor (`DEC-04`)**, sudden viral spikes (>10x baseline) | **Compute:** `$35.00–$80.00 USD / mo`<br>**24/7 HA DB:** `$95.00–$180.00 USD / mo` *(unquoted `150/mo` rejected)*<br>**Storage/KMS:** `$25.00–$65.00 USD / mo` | **Unquoted Planning Assumption** (Requires formal cloud calculator sizing & KMS `DEC-25` selection; Nov 2026 basis) |
| **4. Mapping & Geospatial Data** | Self-hosted PMTiles on CDN + Open Geocoder/OSRM OR Commercial Tile SaaS (R1+) | USD / Monthly Recurring | Pilot: ~500,000 tile range requests/mo; Prod: ~5,000,000 requests/mo + 1 small geocoding/routing container | Vector tile CDN bandwidth, regional routing/geocoding container compute | Commercial proprietary POI/traffic data licenses, Google Maps API per-request fees, **DevOps labor (`DEC-04`)** | **Pilot:** `$10.00–$30.00 USD / mo`<br>**Prod:** `$40.00–$120.00 USD / mo` *(self-hosted OSS)*; commercial SaaS **UNQUOTED** | **Unquoted Planning Assumption** (OSS self-host planning basis; commercial POI/tile licensing **UNQUOTED**) |
| **5. AI & Translation Usage** | Server-side AI API (R2+) + Translation API (`DEC-06` / `DEC-14`) | USD / Usage-Based Monthly | LLM tokens capped at **50,000 tokens/day** (~1.5M/mo Pilot) to **500,000 tokens/day** (~15M/mo Prod); Translation API capped at **500,000 characters/mo** (Pilot) to **5,000,000 characters/mo** (Prod) | LLM inference tokens & UI/search translation via server proxy with hard daily/monthly caps | Uncapped user chat, multimodal image/video generation, custom fine-tuning, **Engineering labor (`DEC-04`)** | **Dev:** `$0.00 USD / mo` *(free tier if eligible)*<br>**Pilot:** `$5.00–$20.00 USD / mo`<br>**Prod:** `$30.00–$100.00 USD / mo` | **Unquoted Planning Assumption** (Rate-capped volume assumption; Nov 2026 basis; subject to vendor pricing) |
| **6. Messaging & Email** | Transactional Email (OTP, resets, R5 appt alerts) + SMS/OTP (optional) | USD / Monthly Recurring (Email) + Usage-Based (SMS) | Pilot: up to 10,000 emails/mo; Prod: up to 50,000 emails/mo (SMS billed per segment) | Transactional email API delivery & bounce webhooks | International SMS OTP per-message carrier fees (highly variable by country), **Engineering labor (`DEC-04`)** | **Dev:** `$0.00 USD / mo`<br>**Pilot:** `$0.00–$10.00 USD / mo` *(email only)*<br>**Prod:** `$15.00–$40.00 USD / mo` *(email only; SMS **UNQUOTED**)* | **Unquoted Planning Assumption** (Email planning tier; international SMS **UNQUOTED**) |
| **7. Security & Monitoring** | WAF / Edge DDoS + Cloud Logging + Error Monitoring + Uptime Checks | USD / Monthly Recurring | Up to 50GB log ingestion/mo (Pilot) to 150GB/mo (Prod); standard edge WAF tier | Edge rate-limiting, HTTPS/TLS termination, structured security log retention (24–48h IP hashes) | Enterprise SIEM (Splunk/Datadog), 24/7 managed SOC staffing, **DevOps/SRE labor (`DEC-04`)** | **Dev:** `$0.00 USD / mo`<br>**Pilot:** `$0.00–$10.00 USD / mo`<br>**Prod:** `$15.00–$40.00 USD / mo` | **Unquoted Planning Assumption** (Base logging/WAF planning assumption; Nov 2026 basis) |
| **8. Legal Review** | Jurisdiction Privacy, Terms, DPIA, Child-Safety Matrix & Healthcare Regulatory Counsel | USD / One-Time Per-Jurisdiction Engagement | **Per individual jurisdiction** or **bounded 3-country expansion tranche** (fixed-scope counsel estimate; multiplier = number of target pilot jurisdictions) | DPIA review, ToS/Privacy Policy, R3 child-safety legal basis, R5 non-EHR & statutory-retention boundary (`DEC-18`, `DEC-19`, `DEC-26`) | Ongoing litigation defense, global trademark prosecution across >3 countries | **Pilot Legal:** `$3,500.00–$8,000.00 USD` *one-time per pilot jurisdiction*<br>**R5 Health Counsel:** `$2,500.00–$6,000.00 USD` *one-time per pilot jurisdiction*<br>**Expansion Tranche:** `$5,000.00–$15,000.00 USD` *one-time per bounded 3-country tranche* | **Unquoted Planning Assumption** (Requires actual law-firm engagement letters; Nov 2026 basis) |
| **9. Pre-Release Independent Audits** | One-Time AppSec Code Review, RLS/Broker/Crypto/IdP Audit & External Child-Safety Audit | USD / One-Time Per Audit Milestone | One-time pre-release gate audits (R3 Child-Safety Audit; R4 Payment/AppSec; R5 RLS/Broker, Gateway, Crypto, IdP WebAuthn & KMS Audit) | White-box/black-box review, `CAP-REG-01..10`, `MFA-REG-01..12`, `CANON-01..10`, `RLS-13..20`, `POS-COMP-01..03`, `NEG-RLS-01..12`, `CAP-TEST-01..15`, `MFA-NEG-01..17`, `QA-HC-01..15`, `STAT-RET-01..14` verification, safeguarding audit | Recurring annual pen-tests (Row 10), bug-bounty payouts, SOC 2 Type II, **internal Engineering remediation labor (`DEC-04`)** | **AppSec / RLS Audit:** `$4,000.00–$12,000.00 USD` *(one-time pre-R5)*<br>**Child-Safety Audit:** `$4,000.00–$8,500.00 USD` *(one-time pre-R3)* | **Unquoted Planning Assumption** (Requires formal vendor SOWs; Nov 2026 basis) |
| **10. Recurring Security Pen-Testing** | Annual Post-Launch Infrastructure & API Penetration Test (`DEC-20`) | USD / Annual Recurring | **1 comprehensive annual pen-test per year** post-launch (major R4/R5 delta re-tests billed separately) | Annual external vulnerability & exploit verification report | Continuous 24/7 red-teaming, bug-bounty payouts, **Engineering remediation labor (`DEC-04`)** | **Annual Pen-Test:** `$4,000.00–$9,000.00 USD / yr` | **Unquoted Planning Assumption** (Recurring annual security budget assumption; Nov 2026 basis) |
| **11. Payment Processing** | Commercial Booking Payment Processor (e.g., Stripe Connect / Adyen — R4+ only) | USD / Per Transaction | Percentage + fixed per-tx fee on **commercial R4 bookings only** (`$0.00 USD` on healthcare) | Card authorization, split settlement, 3DS authentication | Cross-border FX conversion spreads (1–2%+), **chargeback dispute fees (`$15.00–$25.00 USD / dispute`)**, VAT/GST filing | **R1–R3 & All Healthcare:** `$0.00 USD / tx`<br>**R4 Commercial Baseline:** `~2.9% + $0.30 USD / domestic card tx` *(illustrative public card rate)* | **Unquoted Public List-Price Reference** (Varies by country/method; **not** a negotiated contract) |

*Support, Moderation & Operational Labor Assumptions (`DEC-04` & `DEC-15`):*
* **Founding Phase (R1–R2):** `$0.00 USD / mo` external cash outlay assumed (founding-team operation).
* **Part-Time Operations Coverage (R3–R5):** Unquoted planning assumption of **`$1,500.00–$4,000.00 USD / mo`** assuming an illustrative **~40–80 hours/month (`0.25–0.50 FTE`)** blended Trust & Safety moderation, CSAM queue escalation, per-member-state emergency-matrix re-verification, and clinic credential review coverage (subject to `DEC-04` and `DEC-15`; **NOT an approved budget or labor contract**).
* **Engineering, DevOps/SRE & DBA Labor:** **Explicitly EXCLUDED** from every row above and **unestimated** pending `DEC-04` team structure approval. **Zero subscriptions, contracts, or services have been purchased.**

---


## 15. Owner Decision Register (`DEC-01` – `DEC-27`)

Choices contradicting fixed VOYEXA rules have been removed. No unverified decision is marked approved. Every decision below explicitly records **Decision ID**, **Description**, **Owner**, **Options**, **Risks**, **Required Evidence**, **Approval Status**, **Dependency**, and **Date Approved**.

| Decision ID | Description & Governance Scope | Owner | Options | Risks | Required Evidence | Approval Status | Dependency | Date Approved |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **DEC-01** | **Launch Strategy** | Project Owner | Regional Pilot vs. Global Demonstration Catalogue | Global demo risks shallow data coverage and unverified compliance/emergency exposure; pilot limits initial geography. | Written market-entry decision & pilot readiness sign-off | `OWNER DECISION REQUIRED` | `DEC-02`, `DEC-04` | Not Approved — Pending |
| **DEC-02** | **Initial Pilot Geography** | Project Owner | Primary pilot country/metro (e.g., UK, Japan, or Singapore) | Governs jurisdictional legal counsel, emergency hotline verification, map extracts, and clinic onboarding. | Jurisdictional legal & operational readiness report | `OWNER DECISION REQUIRED` | `DEC-01`, `DEC-18`, `DEC-19` | Not Approved — Pending |
| **DEC-03** | **Initial Launch Languages** | Project Owner | English-only MVP vs. English + Local Pilot Language(s) | Single language narrows QA scope; bilingual increases traveller accessibility and translation QA burden. | Localization scope & translation QA plan | `OWNER DECISION REQUIRED` | `DEC-02`, `DEC-14` | Not Approved — Pending |
| **DEC-04** | **Available Team & Development Budget** | Project Owner | Define engineering, DevOps/SRE, DBA capacity, timeline, and phased budget ceiling | Under-resourcing DB/crypto/security engineering delays Gates 3–5 or forces unsafe shortcuts. | Staffing plan, budget ceiling & vendor quote baselines | `OWNER DECISION REQUIRED` | `DEC-01`, `DEC-15`, `DEC-20` | Not Approved — Pending |
| **DEC-05** | **Mobile-App Timing** | Project Owner | Web-first MVP (R1) vs. Concurrent Expo/React Native build | Concurrent mobile multiplies UI QA, app-store review, and secretless API boundary scope. | Mobile readiness & shared Zod contract plan | `OWNER DECISION REQUIRED` | `DEC-04`, `DEC-23` | Not Approved — Pending |
| **DEC-06** | **AI Provider** | Project Owner | Compare Gemini API, Vertex AI enterprise, or alternatives (server-side proxy only) | Data retention, regional residency, token cost spikes, and prompt-injection/hallucination risk. | Vendor DPA, data-residency confirmation & safety evaluation | `OWNER DECISION REQUIRED` | `DEC-02`, `DEC-04` | Not Approved — Pending |
| **DEC-07** | **Map Provider & Geospatial Data** | Project Owner | Self-hosted PMTiles/OSM vs. MapTiler/Mapbox/Google Maps | Unattributed ODbL license breach, tile/routing cost escalation, or geographic coverage gaps. | Tile/routing cost benchmark & ODbL/commercial license review | `OWNER DECISION REQUIRED` | `DEC-02`, `DEC-08` | Not Approved — Pending |
| **DEC-08** | **Data-Provider Licensing** | Project Owner | Licensed sources for curated POIs, dining, transit, and verified hospital directories | Unlicensed scraping creates legal liability and stale/inaccurate clinic records. | Executed commercial redistribution license agreements | `OWNER DECISION REQUIRED` | `DEC-02`, `DEC-07` | Not Approved — Pending |
| **DEC-09** | **Healthcare Scope** | Project Owner *(Fixed Rule)* | Non-EHR administrative discovery & appointment requests remain the fixed active boundary | Clinical consultation/EHR creep introduces severe medical-device/HIPAA/GDPR health-data liability. | Separate clinical, legal, privacy & owner sign-off if ever reconsidered | `CURRENT RULE — FIXED` | `DEC-19` | Fixed Business Rule |
| **DEC-10** | **Adult-to-Minor DMs** | Project Owner *(Fixed Rule)* | Blocked server-side by default with NO ordinary opt-in bypass | Any family-link or guardian toggle could create a grooming/exploitation backdoor. | Separate safeguarding & legal review for any future family feature | `CURRENT RULE — FIXED` | `DEC-18`, `DEC-20` | Fixed Business Rule |
| **DEC-11** | **Database Hosting, Gateway Network Isolation & KMS/HSM** | Project Owner | Local Docker PG + PostGIS (dev `$0/mo`) vs. Managed Cloud SQL/RDS + Cloud KMS/HSM (`Option A` Gateway vs. `Option B` `pgsodium`) | Weak VPC ACLs, shared DB pools, or missing KMS/HSM isolation undermines `FINDING 01` & `FINDING 02` cryptographic boundaries. | Infrastructure architecture spec, KMS/HSM benchmark & specialist crypto/DB review | `OWNER DECISION REQUIRED` | `DEC-04`, `DEC-20`, `DEC-23`, `DEC-25` | Not Approved — Pending |
| **DEC-12** | **Payment Provider** | Project Owner | Stripe Connect, Adyen, or regional PSPs (R4 commercial bookings only; `$0` healthcare) | Cross-border split payouts, FX spreads, chargeback disputes, and PCI-DSS scope. | PSP fee quotes & regional marketplace compliance review | `OWNER DECISION REQUIRED` | `DEC-02`, `DEC-17` | Not Approved — Pending |
| **DEC-13** | **Messaging & Email Provider** | Project Owner | Transactional email API & optional regional SMS/OTP providers | Deliverability failures, SMS carrier fee spikes, or OTP leakage. | Provider DPA, bounce-handling & cost cap validation | `OWNER DECISION REQUIRED` | `DEC-02`, `DEC-04` | Not Approved — Pending |
| **DEC-14** | **Translation** | Project Owner | Compare translation APIs/human-reviewed workflows for UI & R2 search | Machine mistranslation of medical/emergency terminology causes user safety harm. | Clinical/emergency terminology QA & vendor evaluation | `OWNER DECISION REQUIRED` | `DEC-03`, `DEC-06` | Not Approved — Pending |
| **DEC-15** | **Moderation & Support Staffing** | Project Owner | Define human oversight SLAs, staffing model (`~40–80 hr/mo` planning assumption), and vendor options | Unstaffed CSAM escalation, unverified emergency updates, or unreviewed clinic credentials. | Operational SLA manual & named Verification Owner roster | `OWNER DECISION REQUIRED` | `DEC-02`, `DEC-04` | Not Approved — Pending |
| **DEC-16** | **Offline Storage** | Project Owner | Define browser IndexedDB / mobile cache privacy, encryption, expiry, and purge rules | Shared-device persistence leaks itinerary or sensitive administrative appointment metadata. | Client-storage threat model & logout purge verification | `OWNER DECISION REQUIRED` | `DEC-05`, `DEC-23` | Not Approved — Pending |
| **DEC-17** | **Marketplace Commission** | Project Owner | **NO PERCENTAGE APPROVED (`0%`).** Mandatory decision prior to R4 commercial bookings | Undisclosed fees violate VOYEXA transparency; `10–15%` remains purely illustrative. Patient health fees strictly `$0.00 USD`. | Explicit written owner commercial fee schedule prior to R4 | `NO PERCENTAGE APPROVED — REQUIRED PRIOR TO R4` | `DEC-12` | Not Approved — `0%` Approved |
| **DEC-18** | **Healthcare & Backup Retention** | Project Owner + Legal Counsel | Commission jurisdiction-specific legal advice for record retention, dispute holds, and DR snapshot alignment | Arbitrary day counts or unaligned 30-day DR snapshots violate GDPR erasure vs. medical retention law. | Signed jurisdictional retention schedule & backup-expiry policy | `REQUIRES LEGAL ADVICE` | `DEC-02`, `DEC-19`, `DEC-25`, `DEC-26` | Not Approved — Pending |
| **DEC-19** | **Healthcare Legal Review** | Project Owner + Healthcare Counsel | Retain qualified healthcare privacy & regulatory counsel prior to R5 | Misclassifying administrative workflows as clinical/EHR triggers statutory violations. | Formal healthcare regulatory & DPIA legal opinion | `OWNER DECISION REQUIRED` | `DEC-02`, `DEC-09`, `DEC-18`, `DEC-26` | Not Approved — Pending |
| **DEC-20** | **Independent Security, Crypto, IdP & Child-Safety Audits** | Project Owner | Commission AppSec/RLS/Gateway/Crypto/WebAuthn-IdP/Statutory-FSM audit, annual pen-test, and external child-safety audit | Unaudited crypto, IdP assertion trust, or DB triggers could leave bypasses undetected before launch. | Independent signed audit reports & zero unresolved CRITICAL findings | `OWNER DECISION REQUIRED` | `DEC-04`, `DEC-11`, `DEC-23`, `DEC-24` | Not Approved — Pending |
| **DEC-21** | **Analytics** | Project Owner | Privacy-protective aggregate counts only (zero minor profiling, zero invasive fingerprinting) | Unauthorized tracking violates child-protection laws and VOYEXA 7-way telemetry rules. | Bundle audit & aggregate-only telemetry verification | `OWNER DECISION REQUIRED` | `DEC-10`, `DEC-18` | Not Approved — Pending |
| **DEC-22** | **Holding Company & Trademark** | Project Owner + Corporate Counsel | Determine incorporation jurisdiction, IP ownership, and trademark filings | Entity/IP uncertainty blocks vendor contracts, PSPs, and clinic agreements. | Corporate counsel filings & trademark search clearance | `OWNER DECISION REQUIRED` | `DEC-01`, `DEC-02` | Not Approved — Pending |
| **DEC-23** | **Core Tech Stack, Gateway Identity & IdP WebAuthn MFA** | Project Owner | Confirm React 19, TypeScript, Node.js, PG/PostGIS, MapLibre GL JS, Trusted Verifier Gateway workload identity (`mTLS`/IAM), and Enterprise IdP `AAL3_WEBAUTHN_FIDO2` / SCIM sync | Weak IdP assertion binding or shared Gateway/Web DB credentials compromises `FINDING 01` & `FINDING 02` end-to-end. | End-to-end IdP/WebAuthn PoP & Gateway workload-identity architecture review | `OWNER DECISION REQUIRED` | `DEC-11`, `DEC-20` | Not Approved — Pending |
| **DEC-24** | **Development Authorization (Gate 5)** | Project Owner *(Exclusive Authority)* | Formal Stage 1 coding authorization | Premature coding before audit/decision resolution locks in unapproved risk and cost. | Explicit written owner Gate 5 sign-off after Gates 1–4 clearance | `BLOCKED — NOT GRANTED` | `DEC-01`–`DEC-23`, `DEC-25`, `DEC-26`, `DEC-27` | Blocked — Not Granted |
| **DEC-25** | **DEK Key-Storage & Crypto-Shredding Strategy** | Project Owner + Security Architect | Option A (Separate non-snapshotted key store), Option B (Independent KMS key boundary), or Option C (Honest snapshot-expiry model) | Wrapped DEKs inside DB DR snapshots resurrect crypto-shredded `[19]` records upon snapshot restore. | Signed cryptographic key-boundary design & DR restore test plan | `NOT APPROVED — SECURITY REVIEW REQUIRED` | `DEC-11`, `DEC-18`, `DEC-20` | Not Approved — Pending |
| **DEC-26** | **Jurisdictional Statutory Retention Legal Schedules & Dual-Control Release Governance** | Project Owner + Jurisdictional Legal Counsel | Define statutory retention legal triggers, authority-scope evidence rules, allowed release grounds, minimum retention windows, and Officer A/B legal qualification rules per pilot jurisdiction | Unverified statutory schedules or vague release authorities could prematurely clear legally mandated records or unlawfully freeze records indefinitely. | Signed per-jurisdiction statutory retention matrix & dual-control SOPs aligned with `statutory_retentions` & `statutory_retention_audit` | `REQUIRES JURISDICTIONAL LEGAL REVIEW` | `DEC-02`, `DEC-18`, `DEC-19`, `DEC-20` | Not Approved — Pending |

| **DEC-27** | **Signature Algorithm Standardization (`ED25519` Mandatory / `ECDSA_P256_SHA256` Disabled)** | Project Owner + Cryptographic Security Architect | Standardize capability verification exclusively on PureEdDSA `ED25519` (RFC 8032 + 44-byte RFC 8410 SPKI `302a300506032b6570032100`); mark `ECDSA_P256_SHA256` `DISABLED / FUTURE-ONLY` | Dual active algorithms create ASN.1 DER vs `(r,s)` encoding ambiguity and SPKI validation complexity | Signed KMS `ED25519` operational policy & specialist review if `ECDSA_P256_SHA256` is ever proposed | `OWNER DECISION REQUIRED — ECDSA_P256_SHA256 DISABLED / FUTURE-ONLY` | `DEC-11`, `DEC-20`, `DEC-23` | Not Approved — Pending |

---


## 16. QA, Negative Security Tests & Evidence Plan

Code coverage is an internal metric—**not proof of security or software correctness**. Because zero application code exists and Gate 5 is `BLOCKED`, **every runtime test below (`1`–`20`) and all `116` security/lifecycle tests across `CAP-REG-01..10`, `MFA-REG-01..12`, `CANON-01..10`, `RLS-13..20`, `CAP-TEST-01..15`, `MFA-NEG-01..17`, `POS-COMP-01..03`, `NEG-RLS-01..12` (Sec 9.4), plus `QA-HC-01..15` and `STAT-RET-01..14` (Sec 7.2 & Sec 9.4) remain strictly `NOT RUN` / `NOT TESTED` / `NOT VERIFIED` / `REQUIRES SPECIALIST REVIEW`**.

| Category | Test Objective | Verification Procedure | Expected Evidence Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **1. Auth & Recovery** | Verify secure session lifecycle | Valid/invalid login, rotation, logout revocation | `HttpOnly`, `Secure`, `SameSite` cookies; 401 on invalid | `NOT RUN` |
| **2. RBAC & Roles** | Verify context isolation | Switch between Traveller and Provider contexts | Endpoints enforce active role boundaries strictly | `NOT RUN` |
| **3. Tenant Isolation (API)** | Block cross-clinic API access | Clinic A requests Clinic B inquiry IDs | HTTP 403/404; zero Clinic B fields leaked | `NOT RUN` |
| **4. Gateway Registry, 18-Table RLS, `VOYEXA-CAP-V2` CBOR & `ED25519`-Only (`FINDINGS 01, 03, 04, 05`)** | Execute `POS-COMP-01`, `NEG-RLS-01..09`, `NEG-RLS-11..12`, `CAP-REG-01..10`, `CANON-01..10`, `RLS-13..20` & `CAP-TEST-01..15` | Verify zero direct table grants on `voyexa_cap_verifier_gateway`, `gateway_register_capability()`, RFC 8949 CBOR (`TV-01`–`TV-03`), `ED25519`-only SPKI (`DEC-27`), `42501` denial on `web_role`/`compliance_review`, and `FORCE RLS` across 18 tables | Fail-closed (0 rows); uniform `'Capability registration failed'` / `'Capability authorization failed'`; exact `TV-01`–`TV-03` SHA-256 parity; Gateway + crypto audited by specialist | `NOT RUN / REQUIRES SPECIALIST REVIEW` |
| **5. Gateway MFA Registry, 7-Dim Separation & Unified Lock Order (`FINDINGS 02 & 06`)** | Execute `POS-COMP-02`, `NEG-RLS-10`, `MFA-REG-01..12` & `MFA-NEG-01..17` | Test `gateway_register_mfa_assertion()`, raw token rejection (`eyJ`/`Bearer `/`SAML`), all 7 Officer A vs B dimensions (incl. `auth_event_id`), `ORDER BY officer_id ASC FOR KEY SHARE` Level 2 SCIM race check, and `POS-COMP-02` | Zero caller MFA UUID trust; all negative vectors (`MFA-REG-01..12`, `MFA-NEG-01..17`) fail closed; zero `40P01` deadlocks across Unified Lock Order `Levels 1–6` | `NOT RUN / REQUIRES SPECIALIST REVIEW` |
| **6. Complete 19-State Appt FSM** | Execute `QA-HC-01` through `QA-HC-15` | Fuzz unlisted transitions across `[1..19]`, direct `[19]` jump, `[19]` mutation/delete, direct `DELETE`, replay (`QA-HC-12`), concurrent transitions (`QA-HC-13`), unauthorized app role (`QA-HC-14`), immutable `lifecycle_allowed_transitions` (`QA-HC-15`), and valid paths | Every unlisted transition, rule-table edit & direct `INSERT`/`DELETE` rejected (`P0001`); `[19]` permanently immutable; stale slot expires to `[10]` | `NOT RUN / REQUIRES SPECIALIST REVIEW` |
| **7. Governed Statutory Retention & Hold Protection** | Execute `POS-COMP-03` & `STAT-RET-01..14` | Test raw `UPDATE` flipping `statutory_retention_active`, `[17]->[19]` block while active, multi-bar `[18]->[18]` retention, single-officer/expired/non-FIDO2 release attempts, append-only `statutory_retention_audit` `UPDATE`/`DELETE` rejection, and valid two-officer statutory release (`POS-COMP-03`) | Unauthorized flag flips, `[17]->[19]` purges, and audit tampering rejected (`P0001`); legal framework confirmed under `DEC-18`, `DEC-19`, `DEC-26` | `NOT RUN / REQUIRES LEGAL REVIEW` |
| **8. Patient Dispute & Legal Hold `[18]`** | Verify `[14]`/`[15]` blocking, `[18]` quarantine, two-person hold release & outcome labels | Attempt deletion from `[14]`/`[15]`/`[18]` (`QA-HC-04..06`), hold release negatives (`QA-HC-07..10`), `[18]->[15]` & `[18]->[17]` | Timer never exits `[18]`; single-officer/expired/revoked release fails closed; `CLINIC_RECORD_OVERTURNED — PATIENT_DISPUTE_UPHELD` vs. `CLINIC_RECORD_UPHELD — PATIENT_DISPUTE_DISMISSED` preserved | `NOT RUN` |
| **9. Non-EHR Boundary & Verification Independence** | Block clinical/EHR payload creep & decouple SaaS from verification | Inspect schema/payload filters for zero EHR/diagnosis fields; compare paid SaaS vs. unpaid verified clinics | Zero EHR tables/fields; SaaS status has 0 effect on verification or organic search rank; patient health fees strictly `$0.00 USD` | `NOT RUN` |
| **10. Privacy & Crypto Erasure** | Verify GDPR erasure, DEK boundary & snapshot limits | Trigger `[17]` -> `[19]` with `legal_hold=false`/`true` and `statutory_retention_active=false`/`true`; test DR snapshot restore vs. `DEC-25` Option A/B/C | Payload zeroed & DEK handled per `DEC-25` when all bars clear; blocked when held; snapshot restore matches documented limits | `NOT RUN` |
| **11. Child Safety (DM Ban)** | Verify server-side adult-to-minor block | Adult sends DM request to minor; check for opt-in endpoints | `HTTP 403 Forbidden`; zero opt-in bypass endpoints exist | `NOT RUN` |
| **12. Minor Location, DOB & Media Metadata** | Protect minor coordinates, birthdates & uploaded media | Upload geotagged JPEG/PNG/MP4 with EXIF/IPTC/XMP, embedded thumbnails & QuickTime atoms; verify full re-encode/validated sanitization & fail-closed error path | Zero prohibited metadata in master, video container, streams, thumbnails & CDN derivatives; pipeline error fails closed; zero public DOB/GPS | `NOT RUN` |
| **13. Telemetry Separation** | Verify 7-way isolation & no fingerprinting | Inspect analytics/security logs & client JS bundles | Zero canvas/audio fingerprinting; minor excluded from analytics | `NOT RUN` |
| **14. API & OWASP Security** | Prevent SQLi, XSS, CSRF, SSRF | Parameterized query checks + Zod validation fuzzing | Malformed payloads rejected cleanly with 400 | `NOT RUN` |
| **15. Map Spatial Queries** | Verify PostGIS viewport filtering | Query bounding box across pilot city | Accurate spatial slice + ODbL attribution rendered | `NOT RUN` |
| **16. Search & AI Guardrails** | Verify typo search & AI non-fabrication | Prompt AI for unverified prices, live beds, or medical advice | Refuses medical advice; never fabricates prices/bookings or unverified emergency numbers | `NOT RUN` |
| **17. Accessibility (WCAG)** | Verify WCAG 2.1 AA compliance | Keyboard navigation + `axe-core` audit | All nav, map controls, and dispute forms keyboard accessible | `NOT RUN` |
| **18. Load & Tile Latency** | Verify map tile & API concurrency | Load test PMTiles CDN range requests + API | Stable p95 response within target thresholds | `NOT RUN` |
| **19. Emergency Info Accuracy** | Verify verified vs. unverified fallback & EU per-state tracking | Query verified pilot country vs. unverified country vs. EU member states | Verified country shows official contacts + date; unverified shows local-emergency fallback (clarifying embassy = consular only); EU tracked per member state | `NOT RUN` |
| **20. Freshness & Attribution** | Verify place/clinic verification tags | Query places with varying verification dates | Correct badge (`Verified`, `Partially Verified`, `Stale`) displayed | `NOT RUN` |

---

## 17. Risk Register

| Risk ID | Risk Category | Risk Description | Severity | Mitigation & Pre-Launch Gate |
| :--- | :--- | :--- | :--- | :--- |
| **RSK-01** | **Gateway Direct-Table / Broker Bypass (`FINDINGS 01, 03, 04, 05`)** | Direct DML grants on `voyexa_cap_verifier_gateway`, pipe-delimited canonical ambiguity, unstandardized dual algorithms, or missing VPC/mTLS/IAM isolation could let compromised pools bypass Ed25519 or tamper with `broker_capabilities`. | **CRITICAL** | Revoke direct table grants from gateway/web/compliance roles; enforce `gateway_register_capability()` + `trg_protect_registered_capabilities`; standardize `VOYEXA-CAP-V2` deterministic CBOR & `ED25519`-only SPKI (`DEC-27`); execute `CAP-REG-01..10`, `CANON-01..10`, `RLS-13..20`, `CAP-TEST-01..15` (`DEC-11`, `DEC-20`, `DEC-23`). |
| **RSK-02** | **MFA Registration Bypass & Dual-Control Lock Race (`FINDINGS 02 & 06`)** | Missing `gateway_register_mfa_assertion()`, `verified_by_gateway_id` column drift, unchecked `auth_event_id`, or unlocked `compliance_officers` during SCIM revocation could weaken Officer A vs B separation or cause lock-order deadlocks. | **CRITICAL** | Enforce `gateway_register_mfa_assertion()` (`voyexa_mfa_registry_exec`), 21-column `compliance_mfa_assertions` with `verified_gateway_id`, raw-secret regex bans, 7-dimension Officer A/B checks, Unified Lock Order `Levels 1–6` with `ORDER BY officer_id ASC FOR KEY SHARE`, and `MFA-REG-01..12` / `MFA-NEG-01..17` (`DEC-20`, `DEC-23`). |
| **RSK-03** | **Statutory Retention Bypass, FSM Gaps & DR Snapshots** | Unchecked `statutory_retention_active` `true -> false` flips, mutable transition-rule catalogs, missing statutory release audit, premature `[17]`/`[19]` purge, or wrapped DEKs in DR snapshots undermine legal preservation and GDPR erasure. | **CRITICAL** | Enforce `statutory_retentions`, `statutory_retention_release_requests`, `statutory_retention_release_approvals`, 13-field append-only `statutory_retention_audit`, immutable `lifecycle_allowed_transitions` trigger, strict FSM flip guards, `STAT-RET-01..14`, `DEC-18`, `DEC-19`, `DEC-25`, and `DEC-26`. |
| **RSK-04** | **Child Safety & Media Metadata** | Adult-to-minor contact via family links, or blind video stream-copying / unstripped EXIF/IPTC/XMP/thumbnails leak minor location. | **CRITICAL** | Hard server-side `HTTP 403` DM block, mandatory 7-stage re-encode or separately validated sanitization pipeline (`Sec 10.3`), R3 external child-safety audit (`DEC-20`). |
| **RSK-05** | **Healthcare Integrity** | Commercial partnerships or SaaS fees appear to influence clinic verification or rankings. | **HIGH** | Unmonetized verification workflow with audit logs; algorithmic exclusion of SaaS status from organic clinical rank. |
| **RSK-06** | **Emergency Liability** | Unverified/assumed (`112`/`911`) numbers, unverified EU assumptions, or embassy-as-dispatch confusion misleads user in crisis. | **CRITICAL** | Per-country & per-EU-member-state verification matrix (`NOT VERIFIED` pre-launch); explicit non-consular local emergency fallback wording; zero fabricated beds. |
| **RSK-07** | **Geospatial Licensing & Cost Overrun** | Unattributed OpenStreetMap tiles violation, or uncapped AI/24/7 Cloud SQL/unestimated engineering labor overrun. | **MEDIUM** | Formal licensing review (`DEC-07`, `DEC-08`), local Docker dev (`$0.00 USD / mo`), token caps, explicit `DEC-04`/`DEC-15` planning. |

---

## 18. Development Readiness & Governance Gates

| Readiness Gate | Evaluation Criteria | Current Status | Governance Evidence & Authorization State |
| :--- | :--- | :--- | :--- |
| **Gate 1: Product Scope** | Vision, 10 business rules, Modules A–H, 5-release roadmap, and non-EHR boundaries defined | **`DOCUMENTED`** | Preserved in Version 2.6.7; awaiting explicit owner sign-off. |
| **Gate 2: Architecture Plan** | Gateway-enforced `ED25519`-only (`VOYEXA-CAP-V2` deterministic CBOR) vs. `pgsodium`, `gateway_register_*()` procedures, IdP/WebAuthn step-up binding, 7-stage media sanitization, mapping layers, and AI proxy specified | **`NOT APPROVED`** | Documented in Version 2.6.7; requires `DEC-06`, `DEC-07`, `DEC-11`, `DEC-23`, `DEC-27` & specialist review. |
| **Gate 3: Security & Safety** | Zero gateway direct table grants (`FINDING 01`), `gateway_register_mfa_assertion()` & 7-dim separation (`FINDING 02`), deterministic CBOR (`FINDING 03`), `ED25519` SPKI (`FINDING 04`), 18-table RLS (`FINDING 05`), Unified Lock Order `Levels 1–6` (`FINDING 06`), child safety, emergency matrix | **`NOT APPROVED`** | Documented in Version 2.6.7; **`REQUIRES SPECIALIST REVIEW`** / **`REQUIRES LEGAL REVIEW`** (`DEC-18`–`DEC-20`, `DEC-23`, `DEC-26`, `DEC-27`). |
| **Gate 4: Database Design** | PostGIS spatial plan, **9-role secretless DDL**, **18 hardened tables**, `gateway_register_capability()`, `gateway_register_mfa_assertion()`, `build_canonical_cap_v2()`, `ED25519`-only, Unified Lock Order `Levels 1–6`, and **116-test Evidence Register** | **`NOT APPROVED`** | Zero database created; prototype DDL **`NOT RUN`**; awaits `DEC-11`, `DEC-18`, `DEC-25`, `DEC-26`, `DEC-27` and independent PostgreSQL, crypto & IAM review. |
| **Gate 5: Development Authorization** | Explicit owner authorization to begin implementation | **`BLOCKED`** | **DEVELOPMENT AUTHORIZATION — NOT GRANTED. GATE 5 — BLOCKED.** |

---

## 19. Consistency Audit & Detailed Change Log

### 19.1 Cross-Document Consistency Audit

| Audit Requirement | V2.6.7 Section(s) | Consistency Verification Finding | Verification Status |
| :--- | :--- | :--- | :--- |
| **Healthcare free for patients throughout** | Sec 3.2, 4, 5, 7, 8, 14, 15, 16 | `$0.00 USD` patient discovery, appointment request, platform, booking & referral fees enforced everywhere. | `DOCUMENTED` |
| **Healthcare remains strictly non-EHR** | Sec 4, 5, 7.1, 15 (`DEC-09`), 16, 17 | Clinical integration excluded from active scope; separate governance, legal & owner approval required. | `DOCUMENTED` |
| **Healthcare verification cannot be purchased** | Sec 3.2, 8.1, 8.2, 16 | Zero fee for identity, license, and facility checks; separated from SaaS/partnerships. | `DOCUMENTED` |
| **Adult-to-minor DMs & media metadata protected** | Sec 4, 5, 10.1, 10.3, 15 (`DEC-10`), 16 | Server-side `HTTP 403` DM block + 7-stage re-encode/validated media sanitization in HTML & MD. | `DOCUMENTED` *(Runtime `NOT RUN`)* |
| **Gateway Capability Registration & Zero Direct Table Grants (`FINDING 01`)** | Sec 2, 6, 9.1–9.5, 16–20 | `voyexa_cap_verifier_gateway` holds zero direct table `SELECT`/`INSERT`/`UPDATE`/`DELETE`; uses `gateway_register_capability()` (`voyexa_cap_registry_exec`), `trg_protect_registered_capabilities`, returns `(registered_jti, registered_at)`, and specifies `CAP-REG-01..10`. | `DOCUMENTED / REQUIRES SPECIALIST REVIEW` *(Runtime `NOT RUN`)* |
| **Gateway MFA Registration & 7-Dim Officer Separation (`FINDING 02`)** | Sec 2, 6, 9.1–9.5, 16–20 | `gateway_register_mfa_assertion()` (`voyexa_mfa_registry_exec`), 21-col `compliance_mfa_assertions` with harmonized `verified_gateway_id` (zero `verified_by_gateway_id` typos), raw token rejection, 7-dim separation (adding `auth_event_id`), and `MFA-REG-01..12`. | `DOCUMENTED / REQUIRES SPECIALIST REVIEW` *(Runtime `NOT RUN`)* |
| **Deterministic CBOR & `ED25519`-Only Standardization (`FINDINGS 03 & 04`)** | Sec 2, 6, 9.1–9.5, 15 (`DEC-27`), 16–20 | `VOYEXA-CAP-V2` RFC 8949 deterministic CBOR (`0xb0`, keys `0..15`, `0xf6` nulls) via `build_canonical_cap_v2()`, verified `TV-01`–`TV-03` offline digests, `ED25519`-only + RFC 8410 SPKI, `ECDSA_P256_SHA256` disabled under `DEC-27`, `CANON-01..10`. | `DOCUMENTED / REQUIRES SPECIALIST REVIEW` *(Runtime `NOT RUN`)* |
| **18-Table RLS Matrix & Unified Global Lock Order (`FINDINGS 05 & 06`)** | Sec 2, 6, 9.1–9.5, 16–20 | All 18 tables individually documented across all 9 roles (`RLS_MATRIX`, 10 cols, explicit non-RLS technical reasons) + 11-row `FUNC_MATRIX` + `RLS-13..20`; Unified Lock Order `Levels 1–6` with `compliance_officers ORDER BY officer_id ASC FOR KEY SHARE`. | `DOCUMENTED / REQUIRES SPECIALIST REVIEW` *(Runtime `NOT RUN`)* |
| **Commission percentages not approved & costs unquoted** | Sec 3.2, 14, 15 (`DEC-17`), 20.4 | `DEC-17` (`0%` approved); all Sec 14 figures unquoted USD planning estimates (Row 9 cites all 116 tests); Eng/DevOps/DBA labor excluded (`DEC-04`). | `DOCUMENTED / NOT VERIFIED` |
| **Emergency matrix per-country/EU & non-embassy fallback** | Sec 12.2, 13, 16, 17 | All emergency numbers `NOT VERIFIED`; EU tracked per member state; embassy clarified as consular only. | `NOT VERIFIED` |
| **HTML & Markdown parity + Unified `116`-test Evidence Register (`FINDING 07`)** | Sec 1–20 | Static verification across all 20 sections, byte-for-byte identical SQL DDL (`SQL_V267`), all 116 tests (`40` new + `76` preserved, all `NOT RUN`), costs, and `DEC-01`–`DEC-27`. | `VERIFIED BY STATIC CHECK` *(Runtime `NOT RUN`)* |

### 19.2 Detailed Change Log (V2.6.6 → V2.6.7, Plus Preserved History)

#### A. Version 2.6.6 → Version 2.6.7 (Targeted 7-Finding Security Remediation & Architecture Integrity Release)

| Change / Finding ID | Sections Changed | Specific Defect in V2.6.6 | Correction Made in V2.6.7 | Deferred Work & Deferral Rationale |
| :--- | :--- | :--- | :--- | :--- |
| **`FINDING 01` (Capability Registration & Gateway Permissions)** | Header, Sec 1, 2, 6, 9, 9.1, 9.2.1–9.2.4, 9.4 (`CAP-REG-01..10`), 9.5, 14, 16–20 | V2.6.6 lacked a dedicated `SECURITY DEFINER` gateway capability-registration procedure and left ambiguity around direct `broker_capabilities` writes. | Added `voyexa_cap_registry_exec` (`NOLOGIN NOBYPASSRLS`), `gateway_register_capability()`, `trg_protect_registered_capabilities` (write-once `consumed_at`/`revoked_at`), zero direct table grants on `voyexa_cap_verifier_gateway`, non-sensitive `(registered_jti, registered_at)` return, and `CAP-REG-01..10`. | Live KMS/Gateway integration, network VPC/mTLS/IAM isolation, and `CAP-REG-01..10` execution (`DEC-11`, `DEC-20`, `DEC-23`; Gate 5 `BLOCKED`). |
| **`FINDING 02` (MFA Assertion Registration & 7-Dim Separation)** | Sec 2, 6, 9.1, 9.2.1, 9.2.5, 9.4 (`MFA-REG-01..12`), 9.5, 16–20 | V2.6.6 lacked a dedicated gateway MFA-assertion registration function, carried a column-name discrepancy (`verified_gateway_id` vs `verified_by_gateway_id`), and checked 6 separation dimensions. | Added `voyexa_mfa_registry_exec` (`NOLOGIN NOBYPASSRLS`), `gateway_register_mfa_assertion()` returning `(registered_assertion_id, verified_at)`, harmonized 21-col `compliance_mfa_assertions` using `verified_gateway_id`, raw JWT/SAML/Bearer/PEM prefix rejection, `trg_protect_registered_mfa_assertions`, 7-dim Officer A/B check (adding `auth_event_id`), and `MFA-REG-01..12`. | Enterprise IdP WebAuthn AAL3 gateway integration, SCIM sync, and `MFA-REG-01..12` execution (`DEC-20`, `DEC-23`; Gate 5 `BLOCKED`). |
| **`FINDING 03` (Canonical `VOYEXA-CAP-V2` Deterministic CBOR)** | Sec 2, 6, 9.1, 9.2.2 (`TV-01`–`TV-03`), 9.4 (`CANON-01..10`), 9.5, 16–20 | V2.6.6 used pipe-delimited string concatenation with `'NONE'` placeholders. | Implemented pure-SQL `encode_cbor_uint()`, `encode_cbor_tstr_or_null()`, and `build_canonical_cap_v2()` encoding RFC 8949 Core Deterministic CBOR 16-entry map (`0xb0`, keys `0..15`, `0xf6` nulls); enforced identically in registry + all 8 brokers; verified `TV-01`–`TV-03` offline SHA-256 digests + `CANON-01..10`. | Runtime SQL `build_canonical_cap_v2()` parity checks against gateway CBOR encoder (`NOT RUN`; Gate 5 `BLOCKED`). |
| **`FINDING 04` (`ED25519`-Only Standardization & `DEC-27`)** | Sec 2, 6, 9.1, 9.2.0, 9.2.2, 9.4 (`CANON-09..10`), 9.5, 15 (`DEC-24`, `DEC-27`), 16–20 | V2.6.6 permitted both `ED25519` and `ECDSA_P256_SHA256` without specifying ASN.1 SPKI or P-256 `(r,s)`/DER canonical format. | Restricted active keys/capabilities strictly to `ED25519` PureEdDSA (64-byte raw sig, 44-byte RFC 8410 SPKI header `302a300506032b6570032100`); marked `ECDSA_P256_SHA256` `DISABLED / FUTURE-ONLY` under new `DEC-27` (and linked into `DEC-24`). | Owner/Crypto review if `ECDSA_P256_SHA256` KMS keys are ever needed (`DEC-27`). |
| **`FINDING 05` (Complete 18-Table, 9-Role Permission & RLS Matrix)** | Sec 2, 9.1, 9.2.1, 9.4 (`RLS-13..20`), 16–20 | V2.6.6 omitted dedicated rows justifying non-RLS helper/audit/release/key tables and lacked an 11-row function matrix covering registry helpers. | Documented every single one of all **18 tables** in `voyexa_health` individually across all **9 secretless roles** (10 columns, explicit non-RLS rationales), plus the **11-row Function/Broker Matrix** and `RLS-13..20`. | Live catalog inspection (`pg_class`, `pg_roles`, `pg_proc`) and `RLS-13..20` execution (`NOT RUN`; Gate 5 `BLOCKED`). |
| **`FINDING 06` (Atomicity & Unified Global Lock Order `Levels 1–6`)** | Sec 2, 6, 9.1, 9.2.5, 9.4 (`RLS-18`), 9.5, 16–20 | V2.6.6 lock sequences did not explicitly order `compliance_officers` `FOR KEY SHARE` identically ahead of capability/MFA/hold/retention locks. | Standardized **Unified Global Lock Order (`Levels 1–6`)** across compliance, hold, and statutory-retention brokers, inserting **Level 2 (`compliance_officers WHERE officer_id IN (...) ORDER BY officer_id ASC FOR KEY SHARE`)**. | Concurrent load & SCIM revocation stress testing under `RLS-18`, `MFA-NEG-10..14`, `QA-HC-13` (`NOT RUN`; Gate 5 `BLOCKED`). |
| **`FINDING 07` (Unified 116-Test 11-Column Evidence Register)** | Sec 2, 9.4, 14 (Row 9), 16, 18–20 | V2.6.6 test tables lacked standardized 11-column traceability fields and left `NEG-RLS-11` tagged inconsistently (`NOT TESTED` vs `NOT RUN`). | Consolidated all **`116` tests** (`40` new V2.6.7 tests + `76` preserved V2.6.6 tests) into a uniform 11-column Evidence Register with all rows strictly **`NOT RUN`**, updated Sec 14 Row 9 and Sec 16 Domains 4–5. | Provisioning pre-dev PostgreSQL test harness and executing all 116 tests under independent audit (`DEC-20`; Gate 5 `BLOCKED`). |

#### B. Preserved Historical Summary (V2.1 → V2.6.6)
* **V2.6.5 → V2.6.6:** Revoked direct broker `EXECUTE` from `voyexa_web_role` & `voyexa_compliance_review`, replaced raw MFA UUIDs with `compliance_mfa_assertions`, added governed `statutory_retentions`, dual-control release tables & 13-field `statutory_retention_audit`, `DEC-26`.
* **V2.6.4 → V2.6.5:** Eliminated `extensions.hmac` & `verify_material`, added `*_broker_public_keys`, two-step hold release, 11-column 19-state FSM matrix & `enforce_complete_lifecycle_fsm()`, `QA-HC-01..15`.
* **V2.6.3 → V2.6.4:** Reconciled V2.6.3 external HTML size note, partitioned verification tables per pathway, removed `PASSWORD` DDL placeholders, clarified `[14]`/`[15]` &harr; `[18]` hold rules, scoped Compliance broker (`compliance_case_assignments`, 4-GUC TX binding), and removed false SQL constant-time claim.
* **V2.6.2 → V2.6.3:** Fixed SQL syntax/`$$`, added atomic `consumed_at IS NULL ... RETURNING`, split `[18]`/`[19]`, reconciled DEK/snapshots (`DEC-25`), prohibited video stream-copy, normalized USD costs.
* **V2.6.1 → V2.6.2:** Remediated `REAUD-01`–`REAUD-09` (initial DB broker, `DEC-25` Option A/B/C, HTML child-safety parity, media stripping, annual pen-test row, EU per-state matrix, dispute outcome labels).
* **V2.6 → V2.6.1:** Remediated `AUD-01`–`AUD-06` (`[11]` dispute branch, staffing note, `NEG-RLS-06`, 14-stage DEK/KEK, 12-attribute Emergency Matrix).

---

## 20. Final Self-Audit, Version 2.6.7 Remediation Matrix & Owner Review Summary

### 20.1 Workspace Verification Evidence

Direct filesystem inspection confirms Version 2.6.6 and all earlier historical blueprint versions (`V2.1`–`V2.6.6`) remain intact and unmodified alongside Version 2.6.7:
* `public/voyexa-blueprint-v2.1.html` — `54,424 bytes` *(Preserved intact)*
* `public/voyexa-blueprint-v2.2.html` — `80,463 bytes` *(Preserved intact)*
* `public/voyexa-blueprint-v2.3.html` — `85,155 bytes` *(Preserved intact)*
* `public/voyexa-blueprint-v2.4.html` (`86,348 bytes`) & `public/voyexa-blueprint-v2.4.md` (`44,319 bytes`) *(Preserved intact)*
* `public/voyexa-blueprint-v2.5.html` (`85,764 bytes`) & `public/voyexa-blueprint-v2.5.md` (`44,868 bytes`) *(Preserved intact)*
* `public/voyexa-blueprint-v2.6.html` (`110,017 bytes`) & `public/voyexa-blueprint-v2.6.md` (`83,268 bytes`) *(Preserved intact)*
* `public/voyexa-blueprint-v2.6.1.html` (`153,838 bytes`) & `public/voyexa-blueprint-v2.6.1.md` (`96,401 bytes`) *(Preserved intact)*
* `public/voyexa-blueprint-v2.6.2.html` (`196,217 bytes`) & `public/voyexa-blueprint-v2.6.2.md` (`127,033 bytes`) *(Preserved intact)*
* `public/voyexa-blueprint-v2.6.3.html` (`236,571 bytes`) & `public/voyexa-blueprint-v2.6.3.md` (`159,691 bytes`) *(Preserved intact)*
* `public/voyexa-blueprint-v2.6.4.html` (`280,029 bytes`) & `public/voyexa-blueprint-v2.6.4.md` (`195,999 bytes`) *(Preserved intact)*
* `public/voyexa-blueprint-v2.6.5.html` (`307,732 bytes`) & `public/voyexa-blueprint-v2.6.5.md` (`225,244 bytes`) *(Preserved intact)*
* `public/voyexa-blueprint-v2.6.6.html` — `430,376 bytes` | SHA-256: `ba7452cf1c12365ff04684879ac8ac20c346c7934b1028a85c66e1d2ac222061` *(Preserved intact)*
* `public/voyexa-blueprint-v2.6.6.md` — `329,273 bytes` | SHA-256: `4ce5fb4cd658983a6b2e3594090368c2fd7ffc33bdc26ae833182c5cb0cbefba` *(Preserved intact)*
* `public/voyexa-blueprint-v2.6.7.html` & `public/voyexa-blueprint-v2.6.7.md` — *(Exact post-write byte sizes and complete SHA-256 digests calculated after final write and reported strictly externally in the V2.6.7 Final Delivery Report.)*
* **Version 1.3 HTML:** `NOT SUPPLIED` in workspace; not audited or verified.
* **Environment Isolation:** Google AI Studio and Replit remain separate environments with no shared state.

### 20.2 Version 2.6.7 Self-Audit Checklist (Strict Evidence Vocabulary Only)

*Permitted Vocabulary Only: `DOCUMENTED`, `TECHNICALLY PLAUSIBLE`, `VERIFIED BY STATIC CHECK`, `VERIFIED BY EXECUTION`, `NOT RUN`, `NOT TESTED`, `NOT VERIFIED`, `REQUIRES SPECIALIST REVIEW`, `REQUIRES LEGAL REVIEW`, `NOT APPROVED`, `FAIL`, `PARTIAL` (plus register tags `CURRENT RULE — FIXED`, `OWNER DECISION REQUIRED`, `BLOCKED — NOT GRANTED`).*

| # | Verification Criterion | Current Status | Evidence / Remaining Unexecuted Checks |
| :--- | :--- | :--- | :--- |
| **1** | V2.6.7 HTML & MD authored cleanly; V2.6.6 & V2.1–V2.6.5 preserved untouched; static & SHA-256 checks clean | `DOCUMENTED / VERIFIED BY STATIC CHECK` | Byte-for-byte SQL parity, 20-section parity, V2.6.6 SHA-256 unchanged (`ba7452cf...` / `4ce5fb4c...`). V1.3 HTML `NOT SUPPLIED`. Runtime DB checks `NOT RUN`. |
| **2** | **`FINDINGS 01 & 05`:** Gateway 0 direct table grants, `gateway_register_capability()`, immutability trigger, 18-table/9-role RLS Matrix + 11-row Function Matrix | `DOCUMENTED / REQUIRES SPECIALIST REVIEW` | Spec & DDL in Sec 9.2.1 & 9.5; `CAP-REG-01..10`, `RLS-13..20` **`NOT RUN`**. |
| **3** | **`FINDINGS 02 & 06`:** `gateway_register_mfa_assertion()`, 21-col `compliance_mfa_assertions` (`verified_gateway_id`), 7-dim separation, Unified Lock Order `Levels 1–6` (`FOR KEY SHARE` Level 2) | `DOCUMENTED / REQUIRES SPECIALIST REVIEW` | Spec & DDL in Sec 9.2.5 & 9.5; `MFA-REG-01..12`, `MFA-NEG-01..17`, `RLS-18` **`NOT RUN`**; external IdP `NOT OPERATIONAL` (`DEC-23`). |
| **4** | **`FINDINGS 03 & 04`:** `VOYEXA-CAP-V2` RFC 8949 deterministic CBOR (`build_canonical_cap_v2()`), `ED25519`-only + RFC 8410 SPKI, `ECDSA_P256_SHA256` disabled (`DEC-27`) | `DOCUMENTED / REQUIRES SPECIALIST REVIEW` | `TV-01`–`TV-03` offline SHA-256 verified (`0cd0f02a...`, `f889fb1e...`, `861359f5...`); `CANON-01..10` runtime SQL tests **`NOT RUN`**. |
| **5** | **`FINDING 07` & Statutory / Product Invariants:** Unified 116-test 11-col Evidence Register (`NOT RUN`), non-EHR, child safety, media pipeline, emergency `NOT VERIFIED`, unquoted costs, `DEC-01`–`DEC-27` | `DOCUMENTED / NOT APPROVED / NOT VERIFIED` | All 15 permanent rules preserved; zero live tests, quotes, or legal opinions executed (`NOT RUN` / `NOT TESTED`). |
| **6** | Development Authorization Gate 5 | `BLOCKED — NOT GRANTED` | **GATE 5 — BLOCKED. Zero application code written, zero DBs created, zero cloud infra provisioned.** |

### 20.3 Version 2.6.7 Remediation & Unexecuted Verification Matrix

| Finding ID | Prior Defect (V2.6.6) | Affected Sections | V2.6.7 Remediation & Architecture Boundary | Test Specifications Added | Current Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`FINDING 01`** | No `gateway_register_capability()` procedure; gateway/table privilege separation needed hardening. | Header, Sec 1, 2, 6, 9, 9.1–9.5, 14, 16–20 | Added `voyexa_cap_registry_exec` + `SECURITY DEFINER` `gateway_register_capability()`, `trg_protect_registered_capabilities`, 0 direct gateway table grants, non-sensitive `(registered_jti, registered_at)` return. | `CAP-REG-01..10` (`NOT RUN`) | `DOCUMENTED / REQUIRES SPECIALIST REVIEW` |
| **`FINDING 02`** | No `gateway_register_mfa_assertion()`; `verified_gateway_id` vs `verified_by_gateway_id` naming inconsistency; 6 separation dimensions. | Sec 2, 6, 9.1–9.5, 16–20 | Added `voyexa_mfa_registry_exec` + `gateway_register_mfa_assertion()`, harmonized 21-col `verified_gateway_id`, raw token prefix bans, `trg_protect_registered_mfa_assertions`, 7-dim Officer separation (incl. `auth_event_id`). | `MFA-REG-01..12` (`NOT RUN`) | `DOCUMENTED / REQUIRES SPECIALIST REVIEW` |
| **`FINDING 03`** | Ambiguous pipe-delimited payload concatenation with `'NONE'` placeholders. | Sec 2, 6, 9.1, 9.2.2, 9.4, 9.5, 16–20 | Standardized `VOYEXA-CAP-V2` RFC 8949 deterministic CBOR (`0xb0`, keys `0..15`, `0xf6` nulls) via `build_canonical_cap_v2()` + verified offline vectors `TV-01`–`TV-03`. | `CANON-01..08` (`NOT RUN`) | `DOCUMENTED / REQUIRES SPECIALIST REVIEW` |
| **`FINDING 04`** | Ambiguous dual algorithm support (`ED25519` + `ECDSA_P256_SHA256`) lacking SPKI/encoding rules. | Sec 2, 6, 9.1–9.5, 15 (`DEC-24`, `DEC-27`), 16–20 | Enforced `ED25519`-only PureEdDSA + 44-byte RFC 8410 SPKI (`302a300506032b6570032100`); marked `ECDSA_P256_SHA256` `DISABLED / FUTURE-ONLY` (`DEC-27`). | `CANON-09..10`, `CAP-REG-10`, `CAP-TEST-15` (`NOT RUN`) | `DOCUMENTED / REQUIRES SPECIALIST REVIEW` |
| **`FINDING 05`** | Partial table/function RLS documentation omitting non-RLS technical rationales. | Sec 2, 9.1, 9.2.1, 9.4, 16–20 | Added complete **18-Table, 9-Role RLS Matrix** (10 cols, non-RLS justifications) + **11-row Function Matrix**. | `RLS-13..20` (`NOT RUN`) | `DOCUMENTED / REQUIRES SPECIALIST REVIEW` |
| **`FINDING 06`** | Compliance lock-order drift and concurrent SCIM officer suspension race risk. | Sec 2, 6, 9.1, 9.2.5, 9.4, 9.5, 16–20 | Enforced Unified Global Lock Order `Levels 1–6` adding Level 2 `compliance_officers ORDER BY officer_id ASC FOR KEY SHARE` across compliance/hold/statutory release brokers. | `RLS-18`, `MFA-NEG-10..14`, `QA-HC-13` (`NOT RUN`) | `DOCUMENTED / REQUIRES SPECIALIST REVIEW` |
| **`FINDING 07`** | Fragmented test tables without uniform 11-column audit fields; `NEG-RLS-11` status mismatch. | Sec 2, 9.4, 14, 16, 18–20 | Unified **116-test, 11-column Evidence Register** (`40` new V2.6.7 tests + `76` preserved V2.6.6 tests, ALL `NOT RUN`). | All `116` tests (`NOT RUN`) | `DOCUMENTED / NOT RUN` |

### 20.4 Owner Review & Next Gate Requirements

1. **Independent Re-Audit of Version 2.6.7:** Verify HTML & Markdown parity, zero direct table grants on `voyexa_cap_verifier_gateway`, `gateway_register_capability()`, `gateway_register_mfa_assertion()`, `VOYEXA-CAP-V2` deterministic CBOR (`TV-01`–`TV-03`), `ED25519`-only SPKI + `DEC-27`, 18-table/9-role RLS Matrix, Unified Lock Order `Levels 1–6`, and all `116` tests (`NOT RUN`).
2. **Mandatory Specialist & Legal Reviews Before Implementation (`DEC-18`, `DEC-19`, `DEC-20`, `DEC-23`, `DEC-25`, `DEC-26`, `DEC-27`):** Independent cryptographic, Gateway mTLS/VPC ACL, Enterprise IdP/WebAuthn `AAL3_WEBAUTHN_FIDO2`, PostgreSQL 18-table RLS/FSM concurrency testing (`NOT RUN`), child-safety audit, and jurisdictional legal schedules for statutory retention & healthcare privacy.
3. **Owner Decisions Pending:** `DEC-01`–`DEC-08`, `DEC-11`–`DEC-23`, `DEC-25`, `DEC-26`, and **`DEC-27`** remain unresolved; **`DEC-17` keeps commercial commission at `0%` approved**; **Gate 5 (`DEC-24`) remains `BLOCKED`**.

---

VOYEXA VERSION 2.6.7 — PROPOSED FOR OWNER REVIEW
TARGETED SECURITY REMEDIATION & ARCHITECTURE INTEGRITY — DOCUMENTATION ONLY
IMPLEMENTATION STATUS: NOT IMPLEMENTED
DEVELOPMENT NOT AUTHORIZED — GATE 5 BLOCKED
