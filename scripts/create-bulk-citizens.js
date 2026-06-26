'use strict';

const fs   = require('fs');
const path = require('path');

const env = process.env.ENV ?? 'stag';
require('dotenv').config({ path: path.join(__dirname, '..', `.env.${env}`) });

const INTERNAL_API  = 'https://internal-services.stag.tribox.me/national-service/v1/api';
const OTP_CODE      = process.env.OTP_CODE;
const X_API_KEY     = process.env.X_API_KEY;
const RECAPTCHA     = process.env.RECAPTCHA_TOKEN;
const BULK_START    = parseInt(process.env.BULK_CITIZEN_START ?? '1',  10);
const BULK_COUNT    = parseInt(process.env.BULK_CITIZEN_COUNT ?? '10', 10);

// Location IDs captured from stag during manual enrollment (Kinshasa province/city)
const PROVINCE_ID        = '371a6d6f-fb5c-514e-a1fa-551b91cdc4b8';
const CITY_ID            = '5d6a237a-9184-5ea8-8121-e5a7969d696e';
const ORIGIN_COMMUNE_ID  = 'e73b7657-b6c8-56bd-b822-058f0790aa85';
const CURRENT_COMMUNE_ID = 'c7334b6e-be73-558b-8007-7177cc00e98e';

const OUTPUT_FILE = path.join(__dirname, '..', 'test-data', 'bulkCitizenAccounts.json');
const PHOTO_PATH  = path.join(__dirname, '..', 'test-data', 'assets', 'lux.jpg');

const COMMON_HEADERS = {
    'Accept':                     'application/json, text/plain, */*',
    'x-api-key':                  X_API_KEY,
    'recaptcha-token':            RECAPTCHA,
    'ngrok-skip-browser-warning': 'true',
    'Access-Control-Allow-Origin':'*',
    'allowRetry':                 'true',
};

async function post(url, extraHeaders, body) {
    const res  = await fetch(url, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', ...COMMON_HEADERS, ...extraHeaders },
        body:    JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
}

async function postMultipart(url, token, formData) {
    const res = await fetch(url, {
        method:  'POST',
        // No Content-Type — let fetch set it with the multipart boundary automatically
        headers: { ...COMMON_HEADERS, Authorization: `Bearer ${token}` },
        body:    formData,
    });
    const data        = await res.json().catch(() => ({}));
    const enrollToken = res.headers.get('x-enroll-token')
        ?? data?.data?.token
        ?? data?.data?.enrollToken
        ?? data?.data?.sessionToken;
    return { ok: res.ok, status: res.status, data, enrollToken };
}

// The operator login endpoint is not a public API — it's protected by recaptcha and bound
// to the browser session. Instead, we reuse the token saved by Playwright's global-setup,
// which runs automatically when you execute any npm test:* script.
function getOperatorToken() {
    const authFile = path.join(__dirname, '..', 'playwright', '.auth', `user-${env}.json`);

    if (!fs.existsSync(authFile)) {
        console.error(
            `\nNo Playwright auth session found at:\n  ${authFile}\n\n` +
            `Create one first by running any test suite:\n` +
            `  npm run test:access:${env}\n`
        );
        process.exit(1);
    }

    const session    = JSON.parse(fs.readFileSync(authFile, 'utf8'));
    const origin     = session.origins?.find(o => o.origin?.includes('drc-admin'));
    const tokenEntry = origin?.localStorage?.find(e => e.name === 'token');

    if (!tokenEntry?.value) {
        console.error(`No token in auth session. Re-run:\n  npm run test:access:${env}`);
        process.exit(1);
    }

    try {
        const b64     = tokenEntry.value.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(Buffer.from(b64, 'base64').toString());
        const secsLeft = Math.floor((payload.exp * 1000 - Date.now()) / 1000);
        if (secsLeft < 30) {
            console.error(`Token expired ${-secsLeft}s ago. Refresh with:\n  npm run test:access:${env}`);
            process.exit(1);
        }
        console.log(`Using operator token (expires in ${secsLeft}s)\n`);
    } catch (_) { /* proceed if JWT parse fails */ }

    return tokenEntry.value;
}

async function enrollCitizen(token, index) {
    const pad   = String(index).padStart(3, '0');
    const phone = String(43100000 + index);   // 43100001, 43100002, … (8-digit, phoneCode 243)
    const email = `autocitizen${pad}@yopmail.com`;
    const auth  = { Authorization: `Bearer ${token}` };

    // 1. check-unique
    const unique = await post(`${INTERNAL_API}/users/check-unique`, auth, {
        phoneCode: '243', phone, email,
    });
    if (!unique.ok) {
        return { email, phone, success: false, step: 'check-unique', error: `${unique.status}: ${JSON.stringify(unique.data)}` };
    }

    // 2. request phone OTP
    const reqPhone = await post(`${INTERNAL_API}/users/enrollment/request-verify-phone`, auth, {
        phone, phoneCode: '243',
    });
    if (!reqPhone.ok) {
        return { email, phone, success: false, step: 'request-verify-phone', error: `${reqPhone.status}: ${JSON.stringify(reqPhone.data)}` };
    }

    // 3. verify phone → phoneToken
    const verPhone = await post(`${INTERNAL_API}/users/enrollment/verify-phone`, auth, {
        phone, otp: OTP_CODE, phoneCode: '243',
    });
    if (!verPhone.ok) {
        return { email, phone, success: false, step: 'verify-phone', error: `${verPhone.status}: ${JSON.stringify(verPhone.data)}` };
    }
    const phoneToken = verPhone.data?.data?.phoneToken;
    if (!phoneToken) {
        return { email, phone, success: false, step: 'verify-phone', error: `No phoneToken in: ${JSON.stringify(verPhone.data)}` };
    }

    // 4. request email OTP
    const reqEmail = await post(`${INTERNAL_API}/users/enrollment/request-verify-email`, auth, { email });
    if (!reqEmail.ok) {
        return { email, phone, success: false, step: 'request-verify-email', error: `${reqEmail.status}: ${JSON.stringify(reqEmail.data)}` };
    }

    // 5. verify email → emailToken
    const verEmail = await post(`${INTERNAL_API}/users/enrollment/verify-email`, auth, {
        email, otp: OTP_CODE,
    });
    if (!verEmail.ok) {
        return { email, phone, success: false, step: 'verify-email', error: `${verEmail.status}: ${JSON.stringify(verEmail.data)}` };
    }
    const emailToken = verEmail.data?.data?.emailToken;
    if (!emailToken) {
        return { email, phone, success: false, step: 'verify-email', error: `No emailToken in: ${JSON.stringify(verEmail.data)}` };
    }

    // 6. manual/init — multipart with all citizen data + photo
    const form = new FormData();
    form.append('firstName',         `AutoCitizen${pad}`);
    form.append('lastName',          'AutoTest');
    form.append('gender',            'FEMALE');
    form.append('phone',             phone);
    form.append('phoneCode',         '243');
    form.append('email',             email);
    form.append('provinceId',        PROVINCE_ID);
    form.append('cityId',            CITY_ID);
    form.append('communeId',         ORIGIN_COMMUNE_ID);
    form.append('currentProvinceId', PROVINCE_ID);
    form.append('currentCityId',     CITY_ID);
    form.append('currentCommuneId',  CURRENT_COMMUNE_ID);
    form.append('currentAddress',    `${index} Rue AutoTest`);
    form.append('dayOfBirth',        '01');
    form.append('monthOfBirth',      '01');
    form.append('yearOfBirth',       '2000');
    form.append('addDocTypes[]',     'passport');
    const photoBlob = new Blob([fs.readFileSync(PHOTO_PATH)], { type: 'image/jpeg' });
    form.append('image', photoBlob, 'photo.jpg');

    const init = await postMultipart(`${INTERNAL_API}/users/manual/init`, token, form);
    if (!init.ok) {
        return { email, phone, success: false, step: 'manual-init', error: `${init.status}: ${JSON.stringify(init.data)}` };
    }
    if (!init.enrollToken) {
        return { email, phone, success: false, step: 'manual-init', error: `No enroll token found. Full response: ${JSON.stringify(init.data)}` };
    }

    // 7. manual/submit
    const submit = await post(
        `${INTERNAL_API}/users/manual/submit`,
        { ...auth, 'x-enroll-token': init.enrollToken },
        { emailToken, phoneToken },
    );
    if (!submit.ok) {
        return { email, phone, success: false, step: 'manual-submit', error: `${submit.status}: ${JSON.stringify(submit.data)}` };
    }

    return { email, phone, firstName: `AutoCitizen${pad}`, lastName: 'AutoTest', success: true };
}

async function main() {
    if (!fs.existsSync(PHOTO_PATH)) {
        throw new Error(`Photo not found: ${PHOTO_PATH}`);
    }

    const token   = getOperatorToken();
    const results = [];

    for (let i = BULK_START; i <= BULK_COUNT; i++) {
        const pad = String(i).padStart(3, '0');
        process.stdout.write(`[${pad}/${BULK_COUNT}] autocitizen${pad}@yopmail.com ... `);
        const result = await enrollCitizen(token, i);
        results.push(result);
        if (result.success) {
            console.log('✓');
        } else {
            console.log(`✗  [${result.step}] ${result.error}`);
        }
    }

    const succeeded = results.filter(r => r.success);
    const failed    = results.filter(r => !r.success);

    console.log(`\nDone: ${succeeded.length} enrolled, ${failed.length} failed.`);

    let existing = [];
    if (fs.existsSync(OUTPUT_FILE)) {
        existing = JSON.parse(fs.readFileSync(OUTPUT_FILE, 'utf8'));
    }
    const merged = [...existing];
    for (const r of results) {
        const idx = merged.findIndex(e => e.email === r.email);
        if (idx >= 0) merged[idx] = r; else merged.push(r);
    }
    merged.sort((a, b) => a.email.localeCompare(b.email));

    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(merged, null, 2));
    console.log(`Saved to ${OUTPUT_FILE} (total: ${merged.length} records)`);

    if (failed.length) {
        console.log('\nFailed:');
        failed.forEach(f => console.log(`  ${f.email} [${f.step}]: ${f.error}`));
        process.exit(1);
    }
}

main().catch(err => {
    console.error('Fatal:', err.message);
    process.exit(1);
});
