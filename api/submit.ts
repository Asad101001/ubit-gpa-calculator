export const config = {
  runtime: 'edge',
};

// Mirror of src/lib/utils.ts grading scale — server-side source of truth for leaderboard
const getGradePoint = (marks: number): number => {
  if (marks >= 85) return 4.0;
  if (marks >= 80) return 3.8;
  if (marks >= 75) return 3.4;
  if (marks >= 71) return 3.0;
  if (marks >= 68) return 2.8;
  if (marks >= 64) return 2.4;
  if (marks >= 61) return 2.0;
  if (marks >= 57) return 1.8;
  if (marks === 56) return 1.4;
  if (marks === 55) return 1.3;
  if (marks === 54) return 1.2;
  if (marks === 53) return 1.1;
  if (marks >= 50) return 1.0;
  return 0.0;
};

const SEM_COURSES: Record<number, { id: string; credits: number }[]> = {
  1: [
    { id: 'cs351', credits: 4 },
    { id: 'cs353', credits: 3 },
    { id: 'cs355', credits: 3 },
    { id: 'cs357', credits: 3 },
    { id: 'cs359', credits: 3 },
    { id: 'cs361', credits: 2 },
  ],
  2: [
    { id: 'cs352', credits: 4 },
    { id: 'cs354', credits: 3 },
    { id: 'cs356', credits: 3 },
    { id: 'cs358', credits: 3 },
    { id: 'cs360', credits: 3 },
    { id: 'cs362', credits: 2 },
  ],
  3: [
    { id: 'cs451', credits: 4 },
    { id: 'cs453', credits: 3 },
    { id: 'cs455', credits: 3 },
    { id: 'cs457', credits: 3 },
    { id: 'cs459', credits: 3 },
    { id: 'cs461', credits: 2 },
  ],
  4: [
    { id: 'cs452', credits: 4 },
    { id: 'cs454', credits: 3 },
    { id: 'cs456', credits: 3 },
    { id: 'cs458', credits: 3 },
    { id: 'cs460', credits: 3 },
    { id: 'cs462', credits: 2 },
  ],
};

function parseMark(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '' || typeof raw === 'boolean') return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
}

function computeGpaFromRow(row: Record<string, any>) {
  const semGpas: Record<number, number | null> = {};
  let totalQp = 0;
  let totalCredits = 0;

  for (const [semStr, courses] of Object.entries(SEM_COURSES)) {
    const sem = Number(semStr);
    let semQp = 0;
    let semCredits = 0;

    for (const c of courses) {
      const m = parseMark(row[c.id]);
      if (m !== null) {
        semQp += getGradePoint(m) * c.credits;
        semCredits += c.credits;
      }
    }

    semGpas[sem] = semCredits > 0 ? Number((semQp / semCredits).toFixed(2)) : null;
    totalQp += semQp;
    totalCredits += semCredits;
  }

  return {
    cgpa: totalCredits > 0 ? Number((totalQp / totalCredits).toFixed(3)) : null,
    gpa1: semGpas[1],
    gpa2: semGpas[2],
    gpa3: semGpas[3],
    gpa4: semGpas[4],
  };
}

const CORS_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
};

export default async function handler(req: Request) {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const supabaseUrl = (globalThis as any).process?.env?.VITE_SUPABASE_URL ?? '';
  const supabaseKey = (globalThis as any).process?.env?.VITE_SUPABASE_ANON_KEY ?? '';
  const rawServiceKey = (globalThis as any).process?.env?.SUPABASE_SERVICE_ROLE_KEY;
  if (!rawServiceKey) {
    console.warn('[api/submit] SUPABASE_SERVICE_ROLE_KEY missing; falling back to anon key.');
  }
  const serviceKey = rawServiceKey || supabaseKey;

  try {
    // ── 1. Require authenticated session ────────────────────────────────────
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
      return new Response(JSON.stringify({ error: 'Sign in with your account to submit to the leaderboard.' }), {
        status: 401,
        headers: CORS_HEADERS,
      });
    }

    const token = authHeader.slice(7).trim();
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${token}` },
    });

    if (!userRes.ok) {
      return new Response(JSON.stringify({ error: 'Invalid or expired session.' }), {
        status: 401,
        headers: CORS_HEADERS,
      });
    }

    const user = await userRes.json();

    // ── 2. Validate display name ────────────────────────────────────────────
    const body = await req.json();
    const { name } = body || {};

    if (!name || typeof name !== 'string') {
      return new Response(JSON.stringify({ error: 'Name is required' }), {
        status: 400,
        headers: CORS_HEADERS,
      });
    }
    const cleanName = name.trim();
    if (cleanName.length < 2 || cleanName.length > 50) {
      return new Response(JSON.stringify({ error: 'Name must be 2–50 characters' }), {
        status: 400,
        headers: CORS_HEADERS,
      });
    }
    if (!/^[a-zA-Z\s.\-']+$/.test(cleanName)) {
      return new Response(JSON.stringify({ error: 'Name can only contain letters, spaces, dots, hyphens' }), {
        status: 400,
        headers: CORS_HEADERS,
      });
    }

    // ── 3. Verify linked seat number on the user's profile ──────────────────
    const profileRes = await fetch(
      `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=seat_no,is_verified,is_admin`,
      { headers: { 'apikey': serviceKey, 'Authorization': `Bearer ${serviceKey}` } }
    );

    if (!profileRes.ok) {
      return new Response(JSON.stringify({ error: 'Failed to load profile' }), {
        status: 500,
        headers: CORS_HEADERS,
      });
    }

    const profiles = await profileRes.json();
    const profile = profiles?.[0];
    if (!profile?.is_verified && !profile?.is_admin) {
      return new Response(JSON.stringify({ error: 'Your account must be verified by an admin before submitting to the leaderboard.' }), {
        status: 403,
        headers: CORS_HEADERS,
      });
    }
    const seatNo = profile?.seat_no
      ? String(profile.seat_no).toUpperCase().trim()
      : null;

    if (!seatNo) {
      return new Response(JSON.stringify({ error: 'Link your seat number in your profile before submitting to the leaderboard.' }), {
        status: 403,
        headers: CORS_HEADERS,
      });
    }

    // ── 4. Compute CGPA server-side from student_results (prevents spoofing) ─
    const resultsRes = await fetch(
      `${supabaseUrl}/rest/v1/student_results?seat_no=eq.${encodeURIComponent(seatNo)}&select=*`,
      { headers: { 'apikey': serviceKey, 'Authorization': `Bearer ${serviceKey}` } }
    );

    if (!resultsRes.ok) {
      return new Response(JSON.stringify({ error: 'Failed to verify results from database' }), {
        status: 500,
        headers: CORS_HEADERS,
      });
    }

    const resultRows = await resultsRes.json();
    if (!Array.isArray(resultRows) || resultRows.length === 0) {
      return new Response(JSON.stringify({ error: 'No results record found for your seat number.' }), {
        status: 404,
        headers: CORS_HEADERS,
      });
    }

    const computed = computeGpaFromRow(resultRows[0]);
    if (computed.cgpa === null || computed.cgpa <= 0) {
      return new Response(JSON.stringify({ error: 'No graded subjects available to compute CGPA.' }), {
        status: 400,
        headers: CORS_HEADERS,
      });
    }

    // Never store ip_address in leaderboard; upsert strictly by seat_no
    const payload = {
      name: cleanName,
      seat_no: seatNo,
      cgpa: computed.cgpa,
      gpa1: computed.gpa1,
      gpa2: computed.gpa2,
      gpa3: computed.gpa3,
      gpa4: computed.gpa4,
    };

    const res = await fetch(`${supabaseUrl}/rest/v1/leaderboard?on_conflict=seat_no`, {
      method: 'POST',
      headers: {
        'apikey': serviceKey,
        'Authorization': `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Supabase Error: ${errorText}`);
    }

    return new Response(JSON.stringify({ success: true, cgpa: computed.cgpa }), {
      status: 200,
      headers: CORS_HEADERS,
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: CORS_HEADERS,
    });
  }
}
