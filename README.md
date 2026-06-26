# RDC Organization Automation — Documentation

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [Project Structure](#2-project-structure)
3. [Setup & Installation](#3-setup--installation)
4. [Environment Variables](#4-environment-variables)
5. [Configuration — `playwright.config.ts`](#5-configuration--playwrightconfigts)
6. [Source Files](#6-source-files)
   - [config/routes.ts](#61-configroutests)
   - [utils/utils.ts](#62-utilsutilsts)
   - [models/types/user.ts](#63-modelstypesuserts)
   - [test-data/login.data.ts](#64-test-datalogindata.ts)
   - [test-data/forgotPassword.data.ts](#65-test-dataforgotpassworddatats)
   - [pages/loginPage.ts](#66-pagesloginpagets)
   - [pages/otpPage.ts](#67-pagesotppagets)
   - [pages/forgotPasswordPage.ts](#68-pagesforgotpasswordpagets)
   - [tests/global-setup.ts](#69-testsglobal-setupts)
   - [tests/login.spec.ts](#610-testsloginspects)
   - [tests/forgotPassword.spec.ts](#611-testsforgotpasswordspects)
   - [pages/queryCitizenPage.ts](#612-pagesquerycitizenpagets)
   - [tests/queryCitizen.spec.ts](#613-testsquerycitizenpects)
   - [pages/enrollCitizenPage.ts](#614-pagesenrollcitizenpagets)
   - [tests/enrollCitizen.spec.ts](#615-testsenrollcitizenpects)
   - [test-data/enrollCitizen.data.ts](#616-test-dataenrollcitizendatats)
7. [Running Tests](#7-running-tests)
8. [Auth Session Flow](#8-auth-session-flow)
9. [Bug Tracking Pattern](#9-bug-tracking-pattern)
10. [Changelog](#10-changelog)

---

## 1. Project Overview

This project is an end-to-end test automation suite for the **RDC Organization** web application. It is built with:

- **Playwright** — browser automation framework
- **TypeScript** — strongly typed language
- **Page Object Model (POM)** — separates page interactions from test logic

The suite covers authentication flows including org code selection, email/password login, and OTP verification. Tests run against **stag** and **uat** environments independently.

---

## 2. Project Structure

```
my-ts-project/
├── playwright/
│   └── .auth/
│       ├── user-stag.json          # Saved stag auth session (auto-generated, gitignored)
│       └── user-uat.json           # Saved UAT auth session (auto-generated, gitignored)
├── src/
│   ├── config/
│   │   └── routes.ts               # App route constants
│   ├── models/
│   │   └── types/
│   │       └── user.ts             # TypeScript interfaces
│   ├── pages/
│   │   ├── loginPage.ts            # Page Object: Login page
│   │   ├── otpPage.ts              # Page Object: OTP page
│   │   ├── forgotPasswordPage.ts   # Page Object: Forgot Password page
│   │   └── queryCitizenPage.ts     # Page Object: Query Citizen page
│   ├── tests/
│   │   ├── global-setup.ts         # One-time login before test suite
│   │   ├── login.spec.ts           # Login test cases
│   │   ├── forgotPassword.spec.ts  # Forgot Password test cases
│   │   └── queryCitizen.spec.ts    # Query Citizen test cases
│   └── utils/
│       └── utils.ts                # Environment variable helpers
├── test-data/
│   ├── login.data.ts               # Test input data for login tests
│   └── forgotPassword.data.ts      # Test input data for forgot password tests
├── .env.stag                        # Stag credentials (gitignored)
├── .env.uat                         # UAT credentials (gitignored)
├── package.json
├── playwright.config.ts             # Playwright configuration
├── tsconfig.json                    # TypeScript compiler configuration
└── README.md                        # This file
```

---

## 3. Setup & Installation

**Prerequisites:** Node.js >= 18, npm

```bash
# Install dependencies
npm install

# Install Playwright browsers
npx playwright install
```

Create `.env.stag` and `.env.uat` at the project root and fill in credentials (see [Section 4](#4-environment-variables)). **Never commit these files.**

---

## 4. Environment Variables

Each environment has its own file: `.env.stag` and `.env.uat`.

| Variable          | Description                                          | Example                            |
|-------------------|------------------------------------------------------|------------------------------------|
| `BASE_URL`        | Base URL of the application                          | `https://drc-admin.stag.tribox.me` |
| `ORG_CODE`        | Organisation code for login and forgot password      | `MYORG001`                         |
| `EMAIL`           | Login email / registered email for forgot password   | `user@yopmail.com`                 |
| `PASSWORD`        | Login password                                       | `MyPassword123@`                   |
| `OTP_CODE`        | 6-digit OTP code for 2FA                             | `111111`                           |
| `EMPLOYEE_ID`     | Employee ID for forgot password form                 | `QUY806938250001`                  |
| `RECAPTCHA_TOKEN` | Cloudflare Turnstile bypass token (dev/stag only)    | `abcde`                            |

The active env file is selected at runtime via `ENV=stag` or `ENV=uat`. Defaults to `stag` if `ENV` is not set.

---

## 5. Configuration — `playwright.config.ts`

| Option           | Value                               | Notes                                              |
|------------------|-------------------------------------|----------------------------------------------------|
| `testDir`        | `./src/tests`                       | All test files live here                           |
| `globalSetup`    | `./src/tests/global-setup`          | Runs once before the entire suite                  |
| `fullyParallel`  | `true`                              | Tests run in parallel by default                   |
| `retries`        | `2` on CI, `0` locally              |                                                    |
| `reporter`       | `list` + `html`                     | `list` prints results to terminal; `html` generates the report |
| `headless`       | `false`                             | Browser is visible during test runs                |
| `storageState`   | `playwright/.auth/user-{env}.json`  | All tests reuse the session saved by global-setup  |
| `screenshot`     | `on`                                | Screenshots captured for every test                |
| `video`          | `on`                                | Video recorded for every test                      |
| `trace`          | `on-first-retry`                    | Trace captured on first retry                      |
| **Projects**     | `chromium`, `firefox`               | Tests run on both browsers                         |

**Report folder naming:** `playwright-report/{name}-{env}-{timestamp}/` — each run produces its own folder, preventing overwrite.

**Geolocation:** Read from `.geo.json` at project root (auto-generated by `scripts/detect-location.js` before each run). Falls back to Bến Thành station coords `(10.77, 106.70)` if the file is missing.

---

## 6. Source Files

### 6.0 `scripts/detect-location.js`

Runs automatically before every test command via `npm run detect-location`. Detects the current machine's city using IP geolocation, maps it to the exact station coordinates registered in the system, and writes them to `.geo.json`.

Both `playwright.config.ts` and `global-setup.ts` read `.geo.json` at startup so all browser contexts use the correct location.

#### Station coordinate mapping

| City (IP-detected) | Station | Latitude | Longitude |
|--------------------|---------|----------|-----------|
| Ho Chi Minh City | Bến Thành | 10.77 | 106.70 |
| Phan Rang / Ninh Thuận | Ninh Chử | 11.598 | 109.017 |

> **Why exact coords?** The app validates that the browser's reported location is within the station's configured radius. IP geolocation alone is not precise enough — mapping by city ensures the coordinates always fall within range.

> **Adding a new station:** add an entry to `STATION_COORDS` in `scripts/detect-location.js` with the city name (as returned by ipwho.is) and the station's exact coordinates from the admin portal.

---

### 6.1 `config/routes.ts`

Centralises all app route paths so they are not scattered across page objects.

```ts
export const ROUTES = {
  login:        '/login-operator',
  queryCitizen: '/query-citizen',
} as const;
```

---

### 6.2 `utils/utils.ts`

Exports environment variables as named constants.

```ts
export const BASE_URL  = process.env.BASE_URL  || '';
export const ORG_CODE  = process.env.ORG_CODE  || '';
export const EMAIL     = process.env.EMAIL     || '';
export const PASSWORD  = process.env.PASSWORD  || '';
export const OTP_CODE  = process.env.OTP_CODE  || '';
```

---

### 6.3 `models/types/user.ts`

Defines TypeScript interfaces for user credentials.

```ts
export interface UserCredentials {
    orgCode:  string;
    email:    string;
    password: string;
    otpCode:  string;   // mandatory — use '' for negative test cases that don't reach OTP
}

export interface ForgotPasswordCredentials {
    orgCode:    string;
    employeeId: string;
    email:      string;
}
```

---

### 6.4 `test-data/login.data.ts`

Centralises all test input data for login tests. Credentials are pulled from env vars at runtime so the same data file works across environments.

| Export           | Description                                        |
|------------------|----------------------------------------------------|
| `validAdmin`     | Valid credentials for happy path tests             |
| `invalidAdmin`   | Valid org code + unregistered email                |
| `loginTestData`  | All negative test input values, grouped by field   |

**`loginTestData` fields:**

| Field                | Org Code | Email                    | Password       | Notes                     |
|----------------------|----------|--------------------------|----------------|---------------------------|
| `wrongOrgCode`       | invalid  | —                        | —              | Invalid org code          |
| `emptyEmail`         | valid    | `""`                     | valid          | Empty email field         |
| `invalidEmailFormat` | valid    | `"notanemail"`           | valid          | Invalid email format      |
| `unregisteredEmail`  | valid    | `"notfound@example.com"` | valid          | Non-existent account      |
| `emptyPassword`      | valid    | valid                    | `""`           | Empty password field      |
| `wrongPassword`      | valid    | valid                    | `"WrongPass1@"`| Incorrect password        |
| `bothEmpty`          | valid    | `""`                     | `""`           | Both fields empty         |

---

### 6.5 `test-data/forgotPassword.data.ts`

Centralises all test input data for forgot password tests. Credentials are pulled from env vars at runtime.

| Export                  | Description                                              |
|-------------------------|----------------------------------------------------------|
| `validForgotPassword`   | Valid credentials for the happy path test                |
| `forgotPasswordTestData`| All negative test input values, grouped by field         |

**`forgotPasswordTestData` fields:**

| Field                | Org Code | Employee ID | Email                    | Notes                          |
|----------------------|----------|-------------|--------------------------|--------------------------------|
| `wrongOrgCode`       | invalid  | valid       | valid                    | Invalid org code               |
| `wrongEmployeeId`    | valid    | invalid     | valid                    | Invalid employee ID            |
| `emptyOrgCode`       | `""`     | valid       | valid                    | Empty org code                 |
| `emptyEmployeeId`    | valid    | `""`        | valid                    | Empty employee ID              |
| `emptyEmail`         | valid    | valid       | `""`                     | Empty email field              |
| `invalidEmailFormat` | valid    | valid       | `"notanemail"`           | Invalid email format           |
| `unregisteredEmail`  | valid    | valid       | `"notfound@example.com"` | Email not registered in system |

---

### 6.6 `pages/loginPage.ts`

Page Object for the Login page.

#### Locators

| Property             | Description                                      |
|----------------------|--------------------------------------------------|
| `orgCodeInputSel`    | Organisation code text input                     |
| `stationSelectSel`   | Station combobox (appears after org code entry)  |
| `stationOptionSel`   | First option in the station dropdown             |
| `emailInputSel`      | Email input field                                |
| `passwordInputSel`   | Password input field                             |
| `loginBtnSel`        | Log In button                                    |
| `errorMessageSel`    | Inline field validation errors                   |
| `dialogSel`          | Server-side error popup                          |
| `dialogMessageSel`   | Error message text inside the dialog             |
| `dialogOkBtnSel`     | Confirm button inside the error dialog           |
| `notificationSel`    | Ant Design notification/toast for server errors  |

> **Error types:**
> - **Inline errors** (`errorMessageSel`) — client-side validation (empty fields, bad format)
> - **Dialog errors** (`dialogSel`) — server responses (wrong password, unregistered email)

#### Methods

| Method | Description |
|--------|-------------|
| `goLoginPage()` | Navigates to `BASE_URL + ROUTES.login` |
| `submitCredentials(orgCode, email, password)` | Fills org code, selects station, fills email + password, clicks Log In |
| `getErrorMessage()` | Returns text of first inline validation error, or `null` |

---

### 6.7 `pages/otpPage.ts`

Page Object for the OTP verification page.

#### Locators

| Property          | Description                                          |
|-------------------|------------------------------------------------------|
| `otpInputSel`     | Individual OTP digit inputs (`input[placeholder="-"]`) |
| `continueBtnSel`  | Continue / Submit button                             |
| `dialogSel`       | Error popup (e.g. wrong OTP)                         |
| `dialogMessageSel`| Error message text inside the dialog                 |
| `dialogOkBtnSel`  | Confirm button inside the dialog                     |
| `resendOtpSel`    | Re-send OTP link — visible when timer reaches 00:00  |

#### Methods

| Method | Description |
|--------|-------------|
| `waitForOtpPage()` | Waits for OTP inputs to be visible |
| `inputOTP(otpCode)` | Fills each digit input individually; throws if length mismatch |
| `submitOTP()` | Clicks the Continue button |

---

### 6.8 `pages/forgotPasswordPage.ts`

Page Object for the Forgot Password page.

#### Locators

| Property               | Description                                               |
|------------------------|-----------------------------------------------------------|
| `orgCodeInputSel`      | Organisation code input                                   |
| `employeeIdInputSel`   | Employee ID input                                         |
| `emailInputSel`        | Registered email input                                    |
| `submitBtnSel`         | Submit button                                             |
| `confirmResetBtnSel`   | Confirm Reset button (appears in confirmation dialog)     |
| `dialogOkBtnSel`       | Okay button inside the success/error dialog               |
| `dialogSel`            | Error dialog (server-side validation failures)            |
| `errorMessageSel`      | Inline field validation error (`.ant-form-item-explain-error`) |
| `requestSubmittedSel`  | "Request Submitted" success message                       |
| `backBtnSel`           | Back button — returns to login page                       |

#### Methods

| Method | Description |
|--------|-------------|
| `submitForgotPassword(orgCode, employeeId, email)` | Fills all three fields and clicks Submit with `{ force: true }` — bypasses disabled state when required fields are empty |

---

### 6.9 `tests/global-setup.ts`

Runs **once before the entire test suite**. Logs in and saves the authenticated session to `playwright/.auth/user-{env}.json`. All subsequent tests load this session via `storageState`, skipping the login step entirely.

If the auth file already exists the setup is skipped (session reuse). Delete the file to force a fresh login.

#### Backend error reporting

When login fails, the error thrown includes a diagnostic summary visible directly in the HTML report:

```
Page URL: https://drc-admin.stag.tribox.me/login-operator
API errors:
  [503] POST https://drc-admin.stag.tribox.me/api/auth/login
Console errors:
  Cannot read properties of undefined (reading 'token')
Original error: page.waitForURL: Timeout 30000ms exceeded.
```

Captured automatically:
- **API errors** — all responses with HTTP status ≥ 400 and failed requests (`net::ERR_CONNECTION_REFUSED`, etc.)
- **Console errors** — browser-side JS errors logged during the login flow
- **Page URL** — the URL at the moment of failure (useful to confirm if the page was stuck on login or redirected elsewhere)

#### Screenshot on failure

When login fails, a full-page screenshot is saved to `login-failure.png` at the project root — useful for seeing exactly what state the form was in (e.g. which station was selected, what error appeared).

#### Anti-detection measures

```ts
Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
delete window.cdc_adoQpoasnfa76pfcZLmcfl_Array;
delete window.cdc_adoQpoasnfa76pfcZLmcfl_Promise;
delete window.cdc_adoQpoasnfa76pfcZLmcfl_Symbol;
```

---

### 6.10 `tests/login.spec.ts`

All test cases for the login flow, grouped by category.

Uses `test.use({ storageState: { cookies: [], origins: [] } })` to clear the saved session so every login test goes through the real login form.

#### Test cases (9 active)

| Group | Test Case | Expected Result |
|-------|-----------|-----------------|
| **Happy Path** | Authenticated app loads after login | "Log Out" sidebar link visible (uses saved session) |
| **Org Code Validation** | Invalid org code | Inline error visible |
| **Email Validation** | Empty email | Inline error visible |
| **Email Validation** | Invalid email format | Inline error visible |
| **Email Validation** | Unregistered email | Error dialog visible |
| **Password Validation** | Empty password | Inline error visible |
| **Password Validation** | Wrong password | Inline error visible |
| **Password Validation** | Both email and password empty | Inline error visible |
| **OTP Validation** | Wrong OTP | Error dialog visible |

> **Pending:** OTP timeout + resend test is currently commented out — takes 65s to run, enable when needed.

---

### 6.11 `tests/forgotPassword.spec.ts`

All test cases for the forgot password flow, grouped by category.

Uses `test.use({ storageState: { cookies: [], origins: [] } })` to clear the saved session so every test goes through the real form.

> **Note:** These tests write an empty auth file before running so `global-setup` skips login entirely — no pre-login needed. Runs with `--workers=2`.

#### Test cases (9 active)

| Group | Test Case | Expected Result |
|-------|-----------|-----------------|
| **Happy Path** | Valid org code, employee ID and email | Okay dialog visible → login page |
| **Org Code Validation** | Invalid org code | Error dialog visible |
| **Org Code Validation** | Empty org code | Form blocked — Confirm Reset not shown |
| **Employee ID Validation** | Invalid employee ID | Error dialog visible |
| **Employee ID Validation** | Empty employee ID | Form blocked — Confirm Reset not shown |
| **Email Validation** | Empty email | Inline error visible |
| **Email Validation** | Invalid email format | Inline error visible |
| **Email Validation** | Unregistered email | Error dialog visible after Confirm Reset |
| **Navigation** | Back button clicked | Redirected to login page |

---

### 6.12 `pages/queryCitizenPage.ts`

Page Object for the Query Citizen page (Population Registry). Currently a skeleton — locators and methods will be added when happy path test cases are implemented.

---

### 6.13 `tests/queryCitizen.spec.ts`

Test cases for the Query Citizen feature, grouped by category. Uses the saved session from global-setup — no login needed per test.

#### Test cases (1 active)

| Group | Test Case | Expected Result |
|-------|-----------|-----------------|
| **Access** | Account has permission to access Query Citizen after login | No 403 responses detected on page load |

> **Note:** Happy path (search by National ID / Electoral ID) will be added once the access gate test passes and codegen is completed.

---

### 6.14 `pages/enrollCitizenPage.ts`

Page Object for the Enroll Citizen page. Covers photo upload, personal info, OTP verification, origin/current address, supporting documents, and the full submission flow.

#### Locators

| Property | Description |
|----------|-------------|
| `populationRegistryMenuSel` | "Population Registry" sidebar menu item |
| `enrollCitizenMenuItemSel` | "Enroll Citizen" submenu link |
| `uploadPhotoBtnSel` | "Upload Photo" button |
| `firstNameInputSel` | First Name text input |
| `lastNameInputSel` | Last Name text input |
| `dobInputSel` | Date of Birth text input |
| `todayBtnSel` | "Today" shortcut in the date picker |
| `genderDisplaySel` | Visible `<span title="MALE">` that opens the Gender dropdown |
| `maleOptionSel` | MALE option inside the Gender dropdown |
| `femaleOptionSel` | FEMALE option inside the Gender dropdown |
| `phoneInputSel` | Phone Number text input |
| `phoneVerifyBtnSel` | First "Verify" button (phone) — `.first()` while both Verify buttons are visible |
| `emailInputSel` | Email text input |
| `emailVerifyBtnSel` | "Verify" button for email — also `.first()` after phone button disappears |
| `confirmBtnSel` | Shared "Confirm" button used in OTP modal and supporting document dialog |
| `originProvinceSel` | Origin Province combobox (`#create-user_provinceId`) |
| `provinceSearchSel` | Search textbox inside the Province dropdown |
| `originCitySel` | Origin City combobox (`#create-user_cityId`) |
| `originCommuneSel` | Origin Commune combobox (`#create-user_communeId`) |
| `currentAddressInputSel` | Current Address text input |
| `currentProvinceSel` | Current Province combobox (`#create-user_currentProvinceId`) |
| `currentCitySel` | Current City combobox (`#create-user_currentCityId`) |
| `currentCommuneSel` | Current Commune combobox (`#create-user_currentCommuneId`) |
| `addSupportingDocBtnSel` | "Upload Supporting Documents" button |
| `uploadDocBtnSel` | "Upload" button inside the supporting document dialog |
| `nextBtnSel` | "Next" button — used in validation tests to trigger form errors |
| `submitBtnSel` | Main form Submit button (top-right header, always visible) |
| `cancelBtnSel` | "Cancel" button |
| `proceedBtnSel` | "Proceed" button in the step 3 confirmation |
| `okayBtnSel` | "Okay" button |
| `formErrorSel` | `.ant-form-item-explain-error` — inline field validation errors |
| `messageErrSel` | `.ant-message-error` — global toast error (e.g. wrong OTP) |

#### Methods

| Method | Description |
|--------|-------------|
| `navigateToEnrollCitizen()` | Clicks Population Registry menu then Enroll Citizen submenu |
| `uploadPhoto(filePath)` | Opens file chooser via button click and sets the photo file |
| `fillPersonalInfo(firstName, lastName, gender, phone)` | Fills name, picks today's DOB, selects gender from dropdown, fills phone |
| `fillOtp(otpCode)` | Fills each OTP digit individually then clicks Confirm; waits for modal to fully close |
| `enterWrongOtp(wrongOtp)` | Fills OTP inputs and clicks Confirm but does NOT wait for modal close — used in negative OTP tests |
| `verifyPhone(otpCode)` | Clicks the phone Verify button then calls `fillOtp` |
| `fillAndVerifyEmail(email, otpCode)` | Fills email, clicks Verify, then calls `fillOtp` |
| `fillOriginAddress(province, provinceSearch, city, commune)` | Selects Province (with search), City, Commune |
| `fillCurrentAddress(address, province, provinceSearch, city)` | Fills address text, selects Province (type-to-search), City; picks Commune via keyboard `ArrowDown` + `Enter` |
| `addSupportingDocument(docType, filePath)` | Opens modal, selects doc type, uploads file, clicks Confirm to close preview, waits for modal to close |
| `submit()` | 4-step wizard: scroll to top → Submit (step 1→2) → wait for "Review Submission" → Submit (step 2→3) → Proceed → Submit (step 3→4 success) |

> **Note:** The Commune virtual-scroll dropdown for Current Address is navigated with keyboard (`ArrowDown` + `Enter`) because the first visible option can become detached during Ant Design virtual scroll rendering.

> **Supporting document modal:** The modal has only Document Type + Upload + Confirm. There is no Submit button inside the modal — Confirm closes the file preview popup, then the modal closes automatically.

---

### 6.15 `tests/enrollCitizen.spec.ts`

Test cases for the Enroll Citizen feature. Uses the saved session from global-setup. Geolocation is overridden per spec to Ninh Chử coordinates (`11.598, 109.017`) — required for post-login app access.

> **Note:** Run with `--workers=1` (enforced in npm scripts). Multiple parallel workers overwhelm the server/machine with simultaneous navigations on this long-running spec.

#### Test cases (9 active)

| Group | Test Case | Expected Result |
|-------|-----------|-----------------|
| **Access** | Account has permission to access Enroll Citizen after login | No 403 responses detected on page load |
| **Happy Path** | Successfully enroll a new citizen (random data each run) | URL stays on enroll citizen route after submission |
| **Required Fields** | Submit empty form | Inline validation error visible (uses `submitBtnSel`) |
| **Required Fields** | Submit without first name | Inline validation error visible (uses `submitBtnSel`) |
| **Required Fields** | Submit without last name | Inline validation error visible (uses `submitBtnSel`) |
| **OTP** | Enter wrong OTP when verifying phone | Error toast visible, OTP modal stays open |
| **OTP** | Enter wrong OTP when verifying email | Error toast visible, OTP modal stays open |
| **Field Format** | Phone field with non-numeric characters | Inline validation error visible after blur |
| **Field Format** | Email field with invalid format | Inline validation error visible after blur |

> **Note:** Happy path uses `test.slow()` (3× default timeout). Format validation tests use `.blur()` instead of clicking Verify — the Verify button is hidden when the field value is invalid.

---

### 6.16 `test-data/enrollCitizen.data.ts`

Exports a generator function and invalid data constants for enroll citizen tests.

#### `generateEnrollCitizenData()`

Returns a fresh object each call with randomised `firstName`, `lastName`, `phone`, `email`, and `originAddress` — prevents duplicate-registration errors across runs. Fixed fields (province, city, commune, doc type) stay static since they must match values available in the dropdown.

| Field | Type | Description |
|-------|------|-------------|
| `photoPath` | static | `test-data/assets/lux.jpg` |
| `firstName` | random | `Test` + timestamp-based uid |
| `lastName` | random | `Citizen` + timestamp-based uid |
| `gender` | static | `FEMALE` |
| `phone` | random | 8-digit numeric string |
| `email` | random | `user{uid}@yopmail.com` |
| `originProvince` | static | `Kinshasa` |
| `originProvinceSearch` | static | `kin` |
| `originCity` | static | `KINSHASA` |
| `originCommune` | static | `BANDALUNGWA` |
| `currentAddress` | random | 1–999 numeric string |
| `currentProvince` | static | `Bas-Uele` |
| `currentProvinceSearch` | static | `bas` |
| `currentCity` | static | `AKETI` |
| `docType` | static | `Passport` |
| `docPath` | static | `test-data/assets/lux.jpg` |

#### `invalidEnrollData`

| Field | Value | Used in |
|-------|-------|---------|
| `phone.invalidFormat` | `abcde@@` | Invalid phone format test |
| `email.invalidFormat` | `notanemail` | Invalid email format test |
| `wrongOtp` | `999999` | Wrong OTP tests (phone & email) |

> **Note:** `lux.jpg` is listed in `.gitignore` (`*.jpg`) and will not be committed. Place it in `test-data/assets/` before running the enroll tests.

---

## 7. Running Tests

```bash
# Run all login tests on stag
npm run test:login:stag

# Run all login tests on UAT
npm run test:login:uat

# Run all forgot password tests on stag
npm run test:forgotpw:stag

# Run all forgot password tests on UAT
npm run test:forgotpw:uat

# Run Query Citizen tests on stag
npm run test:querycitizen:stag

# Run Query Citizen tests on UAT
npm run test:querycitizen:uat

# Run Enroll Citizen tests on stag
npm run test:enrollcitizen:stag

# Run Enroll Citizen tests on UAT
npm run test:enrollcitizen:uat

# Run full suite on stag
npm run test:stag

# Run full suite on UAT
npm run test:uat

# Open the latest HTML report
npm run report
```

> **Report:** Opens automatically after tests finish. Port conflict is handled automatically — no manual fix needed.

> **Refresh auth session:** Delete `playwright/.auth/user-{env}.json` to force a new login on the next run.

**Tag filtering:** Tests tagged `@stag` run only on stag; `@uat` only on UAT. The npm scripts handle this automatically via `--grep-invert`.

---

## 8. Auth Session Flow

```
[global-setup.ts]
      │
      ▼
  Check if user-{env}.json exists
  ├─ Yes → skip (session reuse)
  └─ No  → launch Chrome
           → login with ORG_CODE / EMAIL / PASSWORD / OTP_CODE
           → save storageState → playwright/.auth/user-{env}.json
      │
      ▼
[All test files]
  Load session from user-{env}.json
  (no login needed per test)

[login.spec.ts — exception]
  Clears session via test.use({ storageState: ... })
  Every test hits the real login form
```

---

## 9. Bug Tracking Pattern

Known bugs are tracked directly in the test file using `test.fail()` and a `[BUG]` prefix so they do not block CI while still being monitored.

```ts
test('[BUG] Should do X — currently broken', async () => {
    test.fail(); // remove when fixed
    // ... test steps ...
    await expect(page).toSomeAssertion();
});
```

| State | Playwright result | Meaning |
|-------|-------------------|---------|
| Bug still present (assertion fails) | **Passed** | Expected failure — bug confirmed |
| Bug fixed (assertion passes) | **Failed** | `test.fail()` must be removed |

When a bug is fixed: remove `test.fail()` and the `[BUG]` prefix — the test becomes a permanent **regression guard**.

---

## 10. Changelog

| Date       | File(s) Changed                              | Description                                                                         |
|------------|----------------------------------------------|-------------------------------------------------------------------------------------|
| 2026-05-06 | `scripts/detect-location.js`                 | New script: auto-detect city via IP, map to exact station coords, write `.geo.json` |
| 2026-05-06 | `playwright.config.ts`                       | Geolocation now read from `.geo.json` instead of hardcoded coords                   |
| 2026-05-06 | `src/tests/global-setup.ts`                  | Geolocation from `.geo.json`; screenshot saved to `login-failure.png` on failure    |
| 2026-05-06 | `src/tests/enrollCitizen.spec.ts`            | Removed hardcoded geolocation override — inherits from config                       |
| 2026-05-06 | `package.json`                               | Added `detect-location` script; prepended to all test scripts                       |
| 2026-05-06 | `.gitignore`                                 | Added `.geo.json` (auto-generated, not committed)                                   |
| 2026-04-29 | `src/tests/enrollCitizen.spec.ts`            | Added 7 negative test cases (required fields, OTP, field format); 9/9 passing       |
| 2026-04-29 | `src/pages/enrollCitizenPage.ts`             | Added `formErrorSel`, `messageErrSel`, `enterWrongOtp()` for negative tests         |
| 2026-04-29 | `test-data/enrollCitizen.data.ts`            | Replaced static data with `generateEnrollCitizenData()` (random per run); added `invalidEnrollData` |
| 2026-04-29 | `package.json`                               | Added `--workers=1` to enrollcitizen scripts; added `@playwright/test` devDep to fix module conflict |
| 2026-04-29 | `README.md`                                  | Updated sections 6.14–6.16 and changelog for new test cases and data generator     |
| 2026-04-28 | `src/pages/enrollCitizenPage.ts`             | New page object: full Enroll Citizen flow (photo, personal info, OTP, addresses, supporting doc, submit) |
| 2026-04-28 | `src/tests/enrollCitizen.spec.ts`            | New spec: access gate + happy path (2/2 passing); `test.slow()` + geolocation override |
| 2026-04-28 | `test-data/enrollCitizen.data.ts`            | New data file: `validEnrollCitizen` with all fields for happy path enrollment       |
| 2026-04-28 | `test-data/assets/lux.jpg`                   | Added test photo asset (gitignored via `*.jpg`)                                     |
| 2026-04-28 | `src/config/routes.ts`                       | Added `enrollCitizen: '/citizen/register'` route                                    |
| 2026-04-28 | `playwright.config.ts`                       | Updated default geolocation to Ninh Chử (`11.598, 109.017`)                        |
| 2026-04-28 | `src/tests/global-setup.ts`                  | Updated geolocation to Ninh Chử (`11.598, 109.017`) to match playwright.config      |
| 2026-04-28 | `package.json`                               | Added `test:enrollcitizen:stag` and `test:enrollcitizen:uat` scripts                |
| 2026-04-28 | `README.md`                                  | Added sections 6.14–6.16 for Enroll Citizen files; 2026-04-28 changelog entries    |
| 2026-04-21 | `package.json`                               | Renamed project to `rdc-organization-testing`                                       |
| 2026-04-17 | `src/tests/queryCitizen.spec.ts`             | New spec: permission gate test — fails if 403 detected after login                  |
| 2026-04-17 | `src/pages/queryCitizenPage.ts`              | New page object skeleton for Query Citizen page                                     |
| 2026-04-17 | `src/config/routes.ts`                       | Fixed `queryCitizen` route from `/query-citizen` to `/citizen/query-citizen`        |
| 2026-04-17 | `package.json`                               | Added `test:querycitizen:stag` and `test:querycitizen:uat` scripts                  |
| 2026-04-17 | `src/tests/login.spec.ts`                    | Stabilized suite — session-based happy path, `test.slow()` for OTP, `@stag` tag    |
| 2026-04-17 | `src/pages/loginPage.ts`                     | Added `force: true` to station option click to bypass Ant Design animation          |
| 2026-04-17 | `playwright.config.ts`                       | Disabled Firefox — Cloudflare Turnstile blocks page load                            |
| 2026-04-17 | `package.json`                               | Delete auth session before each run so global-setup always refreshes                |
| 2026-04-16 | `src/tests/forgotPassword.spec.ts`           | Added 9 test cases: happy path, org code, employee ID, email validation, navigation |
| 2026-04-16 | `src/pages/forgotPasswordPage.ts`            | New page object for Forgot Password page with all locators and `submitForgotPassword` method |
| 2026-04-16 | `test-data/forgotPassword.data.ts`           | New data file: `validForgotPassword` + 7 negative test data entries                 |
| 2026-04-16 | `src/models/types/user.ts`                   | Added `ForgotPasswordCredentials` interface; made `otpCode` mandatory               |
| 2026-04-16 | `playwright.config.ts`                       | Added `extraHTTPHeaders` for Cloudflare Turnstile bypass (`RECAPTCHA_TOKEN`)        |
| 2026-04-16 | `.env.stag`, `.env.uat`                      | Added `EMPLOYEE_ID`; added `RECAPTCHA_TOKEN` to stag                                |
| 2026-04-16 | `package.json`                               | Added `test:forgotpw:stag` and `test:forgotpw:uat` scripts                          |
| 2026-04-16 | `tsconfig.json`                              | Added TypeScript config; added `@types/node` for Node globals (`process`, `fs`)     |
| 2026-04-16 | `playwright.config.ts`                       | Added `list` reporter for terminal pass/fail output alongside `html` reporter       |
| 2026-04-16 | `package.json`                               | HTML report auto-opens after test run; port conflict handled automatically          |
| 2026-04-16 | `README.md`                                  | Updated title to RDC Organization; synced all sections with current state           |
| 2026-04-15 | `login.spec.ts`                              | Added OTP timeout + resend test case (currently commented out — 65s run time)       |
| 2026-04-15 | `login.spec.ts`                              | Promoted `[BUG] 403` test to regression guard after bug was fixed on stag           |
| 2026-04-15 | `otpPage.ts`                                 | Added `resendOtpSel` locator for Re-send OTP link                                   |
| 2026-04-15 | `.gitignore`                                 | Added `bug-evidence/`, `*.png`, `.env.*` rules                                      |
| 2026-04-15 | `login.spec.ts`                              | Added `[BUG]` test for post-login 403 redirect with `test.fail()` + evidence capture|
| 2026-04-15 | `src/config/routes.ts`                       | Added routes config file                                                            |
| 2026-04-15 | `src/pages/otpPage.ts`                       | Extracted OTP interactions into dedicated page object                               |
| 2026-04-15 | `test-data/login.data.ts`                    | Replaced `test-data.ts` with per-feature data file; added `orgCode` field          |
| 2026-04-15 | `playwright.config.ts`                       | Per-env auth file, per-env/name/timestamp report folder, `screenshot`+`video` on   |
| 2026-04-15 | `package.json`                               | Added `test:stag`, `test:uat`, `test:login:stag`, `test:login:uat`, `report` scripts|
| 2026-04-15 | `.env.stag`, `.env.uat`                      | Switched from single `.env` to per-environment files                                |
| 2026-04-14 | `loginPage.ts`                               | Added `orgCodeInputSel`, `stationSelectSel`, `stationOptionSel`, `submitCredentials`|
| 2026-04-14 | `loginPage.ts`                               | Added `dialogSel`, `dialogMessageSel`, `dialogOkBtnSel`, `notificationSel`          |
| 2026-04-14 | `global-setup.ts`                            | Added `addInitScript` to hide webdriver automation signals                          |
| 2026-04-14 | `login.spec.ts`                              | Expanded to 8 test cases across 4 groups                                            |
