// scripts/dump-db.cjs
// Run with: npm run db:dump
// Safely dumps public student_results to public/fallback-results.json
// with hidden students' marks stripped (uses SUPABASE_SERVICE_ROLE_KEY if present).

const https = require('https');
const fs = require('fs');
const path = require('path');

let supabaseUrl = '';
let supabaseAnonKey = '';
let supabaseServiceKey = '';

try {
  const envFile = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf-8');
  envFile.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const [key, ...val] = trimmed.split('=');
    const value = val.join('=').trim().replace(/^["']|["']$/g, '').trim();
    const k = key?.trim();
    if (k === 'VITE_SUPABASE_URL') supabaseUrl = value;
    if (k === 'VITE_SUPABASE_ANON_KEY') supabaseAnonKey = value;
    if (k === 'SUPABASE_SERVICE_ROLE_KEY') supabaseServiceKey = value;
  });
} catch (e) {
  console.error('Could not read .env file:', e.message);
  process.exit(1);
}

const authKey = supabaseServiceKey || supabaseAnonKey;
if (!supabaseUrl || !authKey) {
  console.error('Missing VITE_SUPABASE_URL or Supabase key in .env');
  process.exit(1);
}

if (!supabaseServiceKey) {
  console.warn('Warning: SUPABASE_SERVICE_ROLE_KEY not set in .env; RLS may block reading student_results or profiles.');
}

const ALL_SUBJECT_KEYS = [
  'cs351', 'cs353', 'cs355', 'cs357', 'cs359', 'cs361',
  'cs352', 'cs354', 'cs356', 'cs358', 'cs360', 'cs362',
  'cs451', 'cs453', 'cs455', 'cs457', 'cs459', 'cs461',
  'cs452', 'cs454', 'cs456', 'cs458', 'cs460', 'cs462',
];
const NORMALIZE_KEYS = [
  'cs362',
  'cs451', 'cs453', 'cs455', 'cs457', 'cs459', 'cs461',
  'cs452', 'cs454', 'cs456', 'cs458', 'cs460', 'cs462',
];

function fetchJson(endpoint) {
  return new Promise((resolve, reject) => {
    const url = new URL(`${supabaseUrl}${endpoint}`);
    const req = https.request(
      {
        hostname: url.hostname,
        path: url.pathname + url.search,
        headers: {
          'apikey': authKey,
          'Authorization': `Bearer ${authKey}`,
        },
      },
      (res) => {
        let data = '';
        res.on('data', chunk => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            if (res.statusCode < 200 || res.statusCode >= 300) {
              return reject(new Error(`HTTP ${res.statusCode} on ${endpoint}: ${data.slice(0, 200)}`));
            }
            resolve(parsed);
          } catch (e) {
            reject(new Error(`Failed to parse JSON from ${endpoint}: ${e.message}`));
          }
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

(async () => {
  try {
    console.log(`Fetching from ${supabaseUrl}...`);
    const [results, profiles] = await Promise.all([
      fetchJson('/rest/v1/student_results?select=*'),
      fetchJson('/rest/v1/profiles?select=seat_no,show_results_publicly').catch(() => []),
    ]);

    if (!Array.isArray(results)) {
      throw new Error('Unexpected response format for student_results');
    }

    const visibilityMap = new Map();
    if (Array.isArray(profiles)) {
      profiles.forEach(p => {
        if (p.seat_no) {
          visibilityMap.set(String(p.seat_no).toUpperCase().trim(), !!p.show_results_publicly);
        }
      });
    }

    let hiddenCount = 0;
    const sanitized = results.map(row => {
      const seatNo = row.seat_no ? String(row.seat_no).toUpperCase().trim() : '';
      let isHidden = !!row.is_hidden;
      if (seatNo && visibilityMap.has(seatNo)) {
        isHidden = !visibilityMap.get(seatNo);
      }

      if (isHidden) {
        hiddenCount++;
        const masked = { seat_no: row.seat_no, name: row.name, is_hidden: true };
        ALL_SUBJECT_KEYS.forEach(k => {
          masked[k] = null;
        });
        return masked;
      }

      const item = { ...row, is_hidden: false };
      NORMALIZE_KEYS.forEach(k => {
        if (item[k] === undefined || item[k] === null || String(item[k]).trim() === '') {
          item[k] = 'Results Unannounced';
        }
      });
      return item;
    });

    sanitized.sort((a, b) => (a.seat_no || '').localeCompare(b.seat_no || ''));

    const outputPath = path.join(__dirname, '..', 'public', 'fallback-results.json');
    fs.writeFileSync(outputPath, JSON.stringify(sanitized, null, 2));
    console.log(`Dumped ${sanitized.length} records (${hiddenCount} masked) to public/fallback-results.json`);
  } catch (e) {
    console.error('Dump failed:', e.message);
    process.exit(1);
  }
})();
