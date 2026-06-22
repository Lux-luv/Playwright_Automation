# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Playwright + TypeScript E2E automation suite for the RDC Organization portal, using the Page Object Model (POM) pattern. Tests run against two environments: `stag` and `uat`.

## Commands

### Run full test suite
```bash
npm run test:stag
npm run test:uat
```

### Run a specific feature suite
```bash
npm run test:enrollcitizen:stag
npm run test:login:uat
# Pattern: test:<feature>:<env>
# Features: login, forgotpw, querycitizen, enrollcitizen, enrollcitizen:bulk
```

### Run a single test by name (bypasses npm script, deletes stale auth first)
```bash
npm run detect-location && rm -rf playwright/.auth/user-stag.json && ENV=stag npx playwright test src/tests/enrollCitizen.spec.ts --project=chromium --grep "test name here" --workers=1
```

### Open latest HTML report
```bash
npm run report
```

### Bulk account utilities (stag only)
```bash
npm run create:bulk:accounts
npm run activate:bulk:accounts
```

## Architecture

### Auth & Session
`global-setup.ts` runs once before all tests. It logs in via `LoginPage` + `OtpPage`, then saves the browser storage state to `playwright/.auth/user-{env}.json`. All tests reuse this session via `storageState` in `playwright.config.ts`. The auth file is deleted and recreated at the start of each `npm run test:*` script — if running `npx playwright test` directly, delete it manually first or it may be stale.

### Environment Config
Each environment has its own `.env.stag` / `.env.uat`. Values are exposed through `src/utils/utils.ts` (`BASE_URL`, `OTP_CODE`, `EMAIL`, etc.). The `ENV=stag` prefix selects which dotenv file to load.

### Geolocation
`scripts/detect-location.js` runs before each test suite, calls an IP geolocation API, maps the detected city to a known station's coordinates, and writes `.geo.json`. `playwright.config.ts` reads `.geo.json` to set browser geolocation, falling back to Ho Chi Minh City (10.77, 106.70).

### Test Tags
- `@stag` — skipped when running UAT suite (`--grep-invert '@uat'`)
- `@uat` — skipped when running stag suite (`--grep-invert '@stag'`)
- `@bulk` — only runs via the bulk-specific npm scripts

### Enroll Citizen — 4-step wizard flow
The enroll citizen form is a 4-step wizard. The `submit()` method in `EnrollCitizenPage` handles the full sequence:
1. Scroll to top → click **Submit** (step 1 → step 2 "Review Submission")
2. Wait for "Review Submission" heading → click **Submit** (step 2 → step 3 "Review Verification Source Conflict")
3. Click **Proceed** → wait for Submit enabled → click **Submit** (step 3 → step 4 success)

### Supporting Document Modal
The modal flow in `addSupportingDocument()`: open modal → select document type → click Upload (file chooser) → `setFiles()` → click **Confirm** (closes file preview popup) → wait for modal to close. There is no Submit button inside the modal.

### OTP Inputs
Both `fillOtp()` and `enterWrongOtp()` wait for the first OTP input to be visible before filling characters one-by-one by index (`Please enter OTP character N`). After a correct OTP, both methods wait for `.ant-modal-wrap` to be hidden before returning.

## Key Files

| Path | Purpose |
|------|---------|
| `src/pages/enrollCitizenPage.ts` | Most complex page object — enroll citizen wizard |
| `src/tests/global-setup.ts` | Pre-suite login, session save, geolocation setup |
| `playwright.config.ts` | Projects, auth paths, reporters, geolocation |
| `src/config/routes.ts` | All URL route constants |
| `src/utils/utils.ts` | Env var exports used across tests and pages |
| `test-data/enrollCitizen.data.ts` | `generateEnrollCitizenData()` — randomises phone/email/address to avoid duplicates |
