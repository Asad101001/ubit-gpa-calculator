export const config = {
  runtime: 'edge',
};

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
  const serviceKey = (globalThis as any).process?.env?.SUPABASE_SERVICE_ROLE_KEY ?? '';

  try {
    // ── Authentication ───────────────────────────────────────────────────────
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Authentication required' }), {
        status: 401,
        headers: CORS_HEADERS,
      });
    }

    const token = authHeader.replace('Bearer ', '').trim();
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { 'apikey': supabaseKey, 'Authorization': `Bearer ${token}` },
    });

    if (!userRes.ok) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 401,
        headers: CORS_HEADERS,
      });
    }

    const user = await userRes.json();
    const body = await req.json();

    // ── Profile lookup via SERVICE KEY (bypass RLS for reliable reads) ───────
    const profileAuthKey = serviceKey || supabaseKey;
    const profileRes = await fetch(
      `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=*`,
      {
        headers: {
          'apikey': profileAuthKey,
          'Authorization': `Bearer ${profileAuthKey}`,
        },
      }
    );

    if (!profileRes.ok) {
      return new Response(JSON.stringify({ error: 'Failed to fetch profile' }), {
        status: 500,
        headers: CORS_HEADERS,
      });
    }

    const profiles = await profileRes.json();
    if (!profiles || profiles.length === 0) {
      return new Response(JSON.stringify({ error: 'Profile not found' }), {
        status: 404,
        headers: CORS_HEADERS,
      });
    }

    const profile = profiles[0];
    const { seat_no, subject_id, marks, marks_payload } = body || {};

    if (!seat_no) {
      return new Response(JSON.stringify({ error: 'Missing seat_no parameter' }), {
        status: 400,
        headers: CORS_HEADERS,
      });
    }

    // ── Authorization: admin OR verified owner may edit ──────────────────────
    const cleanSeatNo = String(seat_no).toUpperCase().trim();
    const isOwner = !!profile.seat_no && profile.seat_no.toUpperCase().trim() === cleanSeatNo;
    const isVerified = !!profile.is_verified;
    const isAdmin = !!profile.is_admin;

    if (!isOwner && !isAdmin) {
      return new Response(JSON.stringify({ error: 'You can only edit marks for your own seat number.' }), {
        status: 403,
        headers: CORS_HEADERS,
      });
    }

    if (!isAdmin && !isVerified) {
      return new Response(JSON.stringify({ error: 'Your seat number must be verified by an admin before editing marks.' }), {
        status: 403,
        headers: CORS_HEADERS,
      });
    }

    // ── Valid subject IDs (Semesters 1 to 4) ─────────────────────────────────
    const validSubjects = [
      'cs351', 'cs353', 'cs355', 'cs357', 'cs359', 'cs361',
      'cs352', 'cs354', 'cs356', 'cs358', 'cs360', 'cs362',
      'cs451', 'cs453', 'cs455', 'cs457', 'cs459', 'cs461',
      'cs452', 'cs454', 'cs456', 'cs458', 'cs460', 'cs462',
    ];

    const patchPayload: Record<string, any> = {};

    const normalizeSubjectKey = (raw: string): string =>
      raw.toLowerCase().replace(/-/g, '');

    const parseMarkValue = (v: any): number | null => {
      if (v === '' || v === null || v === undefined ||
          v === 'Results Unannounced' || v === 'Marks Missing') {
        return null;
      }
      const num = Number(v);
      if (isNaN(num) || num < 0 || num > 100) return undefined as any;
      return num;
    };

    if (marks_payload && typeof marks_payload === 'object') {
      for (const [k, v] of Object.entries(marks_payload)) {
        const cleanKey = normalizeSubjectKey(k);
        if (!validSubjects.includes(cleanKey)) continue;
        const parsed = parseMarkValue(v);
        if (parsed === undefined) continue;
        patchPayload[cleanKey] = parsed;
      }
    } else if (subject_id) {
      const cleanKey = normalizeSubjectKey(String(subject_id));
      if (!validSubjects.includes(cleanKey)) {
        return new Response(JSON.stringify({ error: `Invalid subject: ${subject_id}` }), {
          status: 400,
          headers: CORS_HEADERS,
        });
      }
      const parsed = parseMarkValue(marks);
      if (parsed === undefined) {
        return new Response(JSON.stringify({ error: 'Mark must be between 0 and 100, or empty to clear' }), {
          status: 400,
          headers: CORS_HEADERS,
        });
      }
      patchPayload[cleanKey] = parsed;
    } else {
      return new Response(JSON.stringify({ error: 'Missing subject_id or marks_payload' }), {
        status: 400,
        headers: CORS_HEADERS,
      });
    }

    if (Object.keys(patchPayload).length === 0) {
      return new Response(JSON.stringify({ success: true, updated: {}, message: 'No valid fields to update' }), {
        status: 200,
        headers: CORS_HEADERS,
      });
    }

    // ── Update via service key ───────────────────────────────────────────────
    const updateAuthKey = serviceKey || supabaseKey;
    const updateRes = await fetch(
      `${supabaseUrl}/rest/v1/student_results?seat_no=eq.${encodeURIComponent(cleanSeatNo)}`,
      {
        method: 'PATCH',
        headers: {
          'apikey': updateAuthKey,
          'Authorization': `Bearer ${updateAuthKey}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal',
        },
        body: JSON.stringify(patchPayload),
      }
    );

    if (!updateRes.ok) {
      const errText = await updateRes.text();
      throw new Error(`Database error: ${errText}`);
    }

    // ── Best-effort audit log (non-fatal if table not yet created) ──────────
    if (serviceKey) {
      await fetch(`${supabaseUrl}/rest/v1/mark_audit_log`, {
        method: 'POST',
        headers: {
          'apikey': serviceKey,
          'Authorization': `Bearer ${serviceKey}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal',
        },
        body: JSON.stringify({
          actor_id: user.id,
          actor_email: user.email ?? profile.email ?? null,
          is_admin_action: isAdmin,
          target_seat_no: cleanSeatNo,
          changes: patchPayload,
        }),
      }).catch(() => null);
    }

    return new Response(JSON.stringify({ success: true, updated: patchPayload }), {
      status: 200,
      headers: CORS_HEADERS,
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || 'Server error' }), {
      status: 500,
      headers: CORS_HEADERS,
    });
  }
}
