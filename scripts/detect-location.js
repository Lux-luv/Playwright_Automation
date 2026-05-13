const https = require('https');
const http  = require('http');
const fs    = require('fs');
const path  = require('path');

const GEO_FILE = path.join(__dirname, '..', '.geo.json');

// Exact station coordinates — must match the system's configured station location
const STATION_COORDS = {
    'Ho Chi Minh City': { lat: 10.77,  lon: 106.70  }, // Bến Thành
    'Phan Rang':        { lat: 11.598, lon: 109.017 }, // Ninh Chử
    'Ninh Thuan':       { lat: 11.598, lon: 109.017 }, // Ninh Chử
    'Ninh Thuận':       { lat: 11.598, lon: 109.017 }, // Ninh Chử
};

const DEFAULT = { lat: 10.77, lon: 106.70 }; // Bến Thành

function writeGeo(geo, label) {
    fs.writeFileSync(GEO_FILE, JSON.stringify(geo));
    console.log(`[location] ${label} → lat: ${geo.lat}, lon: ${geo.lon}`);
}

function resolveCoords(city, country) {
    for (const [key, coords] of Object.entries(STATION_COORDS)) {
        if (city && city.includes(key)) return { coords, label: `${city}, ${country} → station ${key}` };
    }
    console.warn(`[location] No station mapping for "${city}" — using default (Bến Thành)`);
    return { coords: DEFAULT, label: `${city}, ${country} → fallback Bến Thành` };
}

function fetchJson(url, cb) {
    const mod = url.startsWith('https') ? https : http;
    const req = mod.get(url, { timeout: 4000 }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
            try { cb(null, JSON.parse(data)); }
            catch { cb(new Error('parse error')); }
        });
    });
    req.on('error', cb);
    req.on('timeout', () => { req.destroy(); cb(new Error('timeout')); });
}

fetchJson('https://ipwho.is/', (err, data) => {
    if (!err && data && data.city) {
        const { coords, label } = resolveCoords(data.city, data.country);
        return writeGeo(coords, label);
    }

    fetchJson('http://ip-api.com/json/', (err2, data2) => {
        if (!err2 && data2 && data2.city) {
            const { coords, label } = resolveCoords(data2.city, data2.country);
            return writeGeo(coords, label);
        }
        writeGeo(DEFAULT, 'fallback (all providers failed) → Bến Thành');
    });
});
