export const config = {
  runtime: 'edge',
};

// Official Section A Roster (75 enrolled students)
const SECTION_A_SEATS = new Set([
  'B24110006001', 'B24110006002', 'B24110006005', 'B24110006007', 'B24110006009',
  'B24110006010', 'B24110006014', 'B24110006015', 'B24110006018', 'B24110006019',
  'B24110006022', 'B24110006023', 'B24110006024', 'B24110006026', 'B24110006027',
  'B24110006030', 'B24110006031', 'B24110006034', 'B24110006037', 'B24110006038',
  'B24110006039', 'B24110006043', 'B24110006044', 'B24110006050', 'B24110006051',
  'B24110006054', 'B24110006055', 'B24110006058', 'B24110006059', 'B24110006063',
  'B24110006066', 'B24110006067', 'B24110006070', 'B24110006071', 'B24110006074',
  'B24110006078', 'B24110006079', 'B24110006082', 'B24110006083', 'B24110006086',
  'B24110006087', 'B24110006090', 'B24110006091', 'B24110006094', 'B24110006098',
  'B24110006099', 'B24110006102', 'B24110006106', 'B24110006107', 'B24110006108',
  'B24110006111', 'B24110006114', 'B24110006115', 'B24110006119', 'B24110006122',
  'B24110006123', 'B24110006125', 'B24110006126', 'B24110006130', 'B24110006131',
  'B24110006134', 'B24110006135', 'B24110006138', 'B24110006139', 'B24110006142',
  'B24110006143', 'B24110006146', 'B24110006147', 'B24110006151', 'B24110006154',
  'B24110006155', 'B24110006158', 'B24110006159', 'B24110006162', 'B24110006166'
]);

const SUBJECT_COLUMNS = [
  'cs351', 'cs353', 'cs355', 'cs357', 'cs359', 'cs361',
  'cs352', 'cs354', 'cs356', 'cs358', 'cs360', 'cs362',
  'cs451', 'cs453', 'cs455', 'cs457', 'cs459', 'cs461',
  'cs452', 'cs454', 'cs456', 'cs458', 'cs460', 'cs462',
];

function stripMarks(row: Record<string, any>) {
  const masked: Record<string, any> = {
    seat_no: row.seat_no,
    name: row.name,
    is_hidden: true,
  };
  for (const col of SUBJECT_COLUMNS) {
    if (col in row) {
      masked[col] = null;
    }
  }
  return masked;
}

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
  // Service role key is required under strict RLS so hidden marks are never queried directly by clients
  const rawServiceKey = (globalThis as any).process?.env?.SUPABASE_SERVICE_ROLE_KEY;
  if (!rawServiceKey) {
    console.warn('[api/results] SUPABASE_SERVICE_ROLE_KEY missing; falling back to anon key.');
  }
  const serviceKey = rawServiceKey || supabaseKey;

  try {
    // Optionally identify authenticated caller so an owner or admin can view their own hidden marks
    let callerSeatNo: string | null = null;
    let callerIsAdmin = false;
    let callerIsVerified = false;
    const authHeader = req.headers.get('authorization');

    if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
      const token = authHeader.slice(7).trim();
      const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${token}`,
        },
      }).catch(() => null);

      if (userRes && userRes.ok) {
        const user = await userRes.json().catch(() => null);
        if (user?.id) {
          const callerProfileRes = await fetch(
            `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=seat_no,is_admin,is_verified`,
            {
              headers: {
                'apikey': serviceKey,
                'Authorization': `Bearer ${serviceKey}`,
              },
            }
          ).catch(() => null);

          if (callerProfileRes && callerProfileRes.ok) {
            const callerProfiles = await callerProfileRes.json().catch(() => []);
            if (callerProfiles?.[0]) {
              callerSeatNo = callerProfiles[0].seat_no
                ? String(callerProfiles[0].seat_no).toUpperCase().trim()
                : null;
              callerIsAdmin = !!callerProfiles[0].is_admin;
              callerIsVerified = !!callerProfiles[0].is_verified;
            }
          }
        }
      }
    }

    const [resultsRes, profilesRes] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/student_results?select=*`, {
        headers: {
          'apikey': serviceKey,
          'Authorization': `Bearer ${serviceKey}`,
        },
      }),
      fetch(`${supabaseUrl}/rest/v1/profiles?select=seat_no,show_results_publicly`, {
        headers: {
          'apikey': serviceKey,
          'Authorization': `Bearer ${serviceKey}`,
        },
      }).catch(() => null),
    ]);

    if (!resultsRes.ok) {
      throw new Error('Failed to fetch results from database');
    }
    // Fail closed: if privacy visibility preferences cannot be read, do NOT serve potentially leaked marks
    if (!profilesRes || !profilesRes.ok) {
      throw new Error('Failed to verify privacy settings');
    }

    const data = await resultsRes.json();
    const profileVisibilityMap = new Map<string, boolean>();
    const allProfiles = await profilesRes.json();
    if (!Array.isArray(allProfiles)) {
      throw new Error('Invalid privacy settings payload');
    }
    allProfiles.forEach((p: any) => {
      if (p.seat_no) {
        profileVisibilityMap.set(
          String(p.seat_no).toUpperCase().trim(),
          !!p.show_results_publicly
        );
      }
    });

    // Filter strictly to Section A roster and STRIP marks server-side when hidden
    const sectionAData = data
      .filter((row: any) => {
        const seatNo = row.seat_no ? String(row.seat_no).toUpperCase().trim() : '';
        return SECTION_A_SEATS.has(seatNo);
      })
      .map((row: any) => {
        const seatNo = row.seat_no ? String(row.seat_no).toUpperCase().trim() : '';
        let isHidden = !!row.is_hidden;
        if (seatNo && profileVisibilityMap.has(seatNo)) {
          isHidden = !profileVisibilityMap.get(seatNo);
        }

        // Require verified account for owner access to hidden marks (admins always allowed)
        const isAuthorized = callerIsAdmin || (callerIsVerified && callerSeatNo !== null && callerSeatNo === seatNo);

        if (isHidden && !isAuthorized) {
          return stripMarks(row);
        }
        return { ...row, is_hidden: isHidden };
      });

    const isPersonalized = callerIsAdmin || callerSeatNo !== null;

    return new Response(JSON.stringify(sectionAData), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        // Never cache authenticated/personalized responses on a shared CDN
        'Cache-Control': isPersonalized
          ? 'private, no-store'
          : 'public, s-maxage=30, stale-while-revalidate=60',
        'Vary': 'Authorization',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
      },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message || 'Server error' }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }
}
