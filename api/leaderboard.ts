export const config = {
  runtime: 'edge',
};

const PUBLIC_LEADERBOARD_COLUMNS = 'id,name,cgpa,gpa1,gpa2,gpa3,gpa4,seat_no,created_at';

export default async function handler(req: Request) {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  if (req.method !== 'GET') {
    return new Response('Method not allowed', { status: 405 });
  }

  const supabaseUrl = (globalThis as any).process?.env?.VITE_SUPABASE_URL ?? '';
  const supabaseKey = (globalThis as any).process?.env?.VITE_SUPABASE_ANON_KEY ?? '';
  const rawServiceKey = (globalThis as any).process?.env?.SUPABASE_SERVICE_ROLE_KEY;
  if (!rawServiceKey) {
    console.warn('[api/leaderboard] SUPABASE_SERVICE_ROLE_KEY missing; falling back to anon key.');
  }
  const readKey = rawServiceKey || supabaseKey;

  try {
    // Select explicit public columns ONLY — never return ip_address or private fields
    const res = await fetch(
      `${supabaseUrl}/rest/v1/leaderboard?select=${PUBLIC_LEADERBOARD_COLUMNS}&order=cgpa.desc.nullslast`,
      {
        headers: {
          'apikey': readKey,
          'Authorization': `Bearer ${readKey}`,
        },
      }
    );

    if (!res.ok) {
      throw new Error('Failed to fetch from Supabase');
    }

    const data = await res.json();

    return new Response(JSON.stringify(data), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 's-maxage=60, stale-while-revalidate=300',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }
}
