const https = require('https');
const http  = require('http');
const fs    = require('fs');
const path  = require('path');

const GEO_FILE = path.join(__dirname, '..', '.geo.json');
const FALLBACK = { lat: 10.773, lon: 106.698 };

function writeGeo(geo, label) {
    fs.writeFileSync(GEO_FILE, JSON.stringify(geo));
    console.log(`[location] ${label} → lat: ${geo.lat}, lon: ${geo.lon}`);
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

// Try ipwho.is first, fallback to ip-api.com
fetchJson('https://ipwho.is/', (err, data) => {
    if (!err && data && data.latitude && data.longitude) {
        return writeGeo(
            { lat: data.latitude, lon: data.longitude },
            `${data.city}, ${data.country}`
        );
    }

    // Fallback: ip-api.com (HTTP only on free tier)
    fetchJson('http://ip-api.com/json/', (err2, data2) => {
        if (!err2 && data2 && data2.lat && data2.lon) {
            return writeGeo(
                { lat: data2.lat, lon: data2.lon },
                `${data2.city}, ${data2.country}`
            );
        }
        writeGeo(FALLBACK, 'fallback (all providers failed)');
    });
});
