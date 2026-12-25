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
    const { show_results_publicly } = body;

    if (typeof show_results_publicly !== 'boolean') {
      return new Response(JSON.stringify({ error: 'show_results_publicly boolean required' }), {
        status: 400,
        headers: CORS_HEADERS,
      });
    }

    const profileAuthKey = serviceKey || supabaseKey;
    const profileRes = await fetch(
      `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=seat_no`,
      {
        headers: {
          'apikey': profileAuthKey,
          'Authorization': `Bearer ${profileAuthKey}`,
        },
      }
    );
    const profileRows = profileRes.ok ? await profileRes.json() : [];
    const seatNo = profileRows?.[0]?.seat_no;

    const updateProfileRes = await fetch(
      `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}`,
      {
        method: 'PATCH',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal',
        },
        body: JSON.stringify({ show_results_publicly }),
      }
    );

    if (!updateProfileRes.ok) {
      const errText = await updateProfileRes.text();
      throw new Error(`Database error updating profile: ${errText}`);
    }

    if (seatNo && serviceKey) {
      const updateResultsRes = await fetch(
        `${supabaseUrl}/rest/v1/student_results?seat_no=eq.${encodeURIComponent(seatNo)}`,
        {
          method: 'PATCH',
          headers: {
            'apikey': serviceKey,
            'Authorization': `Bearer ${serviceKey}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal',
          },
          body: JSON.stringify({ is_hidden: !show_results_publicly }),
        }
      );
      if (!updateResultsRes.ok) {
        console.warn('Could not sync student_results.is_hidden:', await updateResultsRes.text());
      }

      // Remove public leaderboard entry when hiding results
      if (!show_results_publicly) {
        const delLbRes = await fetch(
          `${supabaseUrl}/rest/v1/leaderboard?seat_no=eq.${encodeURIComponent(seatNo)}`,
          {
            method: 'DELETE',
            headers: {
              'apikey': serviceKey,
              'Authorization': `Bearer ${serviceKey}`,
              'Prefer': 'return=minimal',
            },
          }
        );
        if (!delLbRes.ok) {
          console.warn('Could not remove leaderboard row on hide:', await delLbRes.text());
        }
      }
    }

    return new Response(JSON.stringify({ success: true, show_results_publicly }), {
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
