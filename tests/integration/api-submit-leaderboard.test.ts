import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import submitHandler from '../../api/submit';
import leaderboardHandler from '../../api/leaderboard';

describe('Edge Serverless Handler: /api/submit', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    process.env.VITE_SUPABASE_URL = 'https://mock.supabase.co';
    process.env.VITE_SUPABASE_ANON_KEY = 'mock-anon-key';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-key';
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('should reject non-POST requests with 405', async () => {
    const req = new Request('https://ubit-results-28.vercel.app/api/submit', {
      method: 'GET',
    });
    const res = await submitHandler(req);
    expect(res.status).toBe(405);
  });

  it('should reject unauthenticated submissions with 401', async () => {
    const req = new Request('https://ubit-results-28.vercel.app/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test Student', cgpa: 4.0 }),
    });
    const res = await submitHandler(req);
    expect(res.status).toBe(401);
  });

  it('should reject missing name with 400 when authenticated', async () => {
    globalThis.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes('/auth/v1/user')) {
        return Promise.resolve(new Response(JSON.stringify({ id: 'user-1' }), { status: 200 }));
      }
      return Promise.resolve(new Response('Not found', { status: 404 }));
    });

    const req = new Request('https://ubit-results-28.vercel.app/api/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer valid-token',
      },
      body: JSON.stringify({ name: '' }),
    });
    const res = await submitHandler(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe('Name is required');
  });

  it('should compute CGPA server-side from student_results, ignore spoofed cgpa, and omit ip_address', async () => {
    let capturedPayload: any = null;
    let capturedUrl = '';

    globalThis.fetch = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (url.includes('/auth/v1/user')) {
        return Promise.resolve(new Response(JSON.stringify({ id: 'user-1' }), { status: 200 }));
      }
      if (url.includes('/rest/v1/profiles')) {
        return Promise.resolve(new Response(JSON.stringify([{ seat_no: 'B24110006087', is_verified: true, is_admin: false }]), { status: 200 }));
      }
      if (url.includes('/rest/v1/student_results')) {
        return Promise.resolve(new Response(JSON.stringify([{
          seat_no: 'B24110006087',
          cs351: 85, // 4.0 * 4 = 16.0
          cs353: 80, // 3.8 * 3 = 11.4
        }]), { status: 200 }));
      }
      if (url.includes('/rest/v1/leaderboard')) {
        capturedUrl = url;
        capturedPayload = JSON.parse(String(init?.body || '{}'));
        return Promise.resolve(new Response(null, { status: 201 }));
      }
      return Promise.resolve(new Response('Not found', { status: 404 }));
    });

    const req = new Request('https://ubit-results-28.vercel.app/api/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer valid-token',
        'x-forwarded-for': '192.168.1.50',
      },
      body: JSON.stringify({
        name: 'Muhammad Asad Khan',
        cgpa: 4.0, // spoofed — must be ignored!
      }),
    });

    const res = await submitHandler(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.cgpa).toBe(3.914); // (16.0 + 11.4) / 7 = 3.91428...
    expect(capturedUrl).toContain('on_conflict=seat_no');
    expect(capturedPayload).toEqual({
      name: 'Muhammad Asad Khan',
      seat_no: 'B24110006087',
      cgpa: 3.914,
      gpa1: 3.91,
      gpa2: null,
      gpa3: null,
      gpa4: null,
    });
    expect(capturedPayload).not.toHaveProperty('ip_address');
  });

  it('should select explicit public columns without ip_address in /api/leaderboard', async () => {
    let fetchedUrl = '';
    globalThis.fetch = vi.fn().mockImplementation((url: string) => {
      fetchedUrl = url;
      return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }));
    });

    const req = new Request('https://ubit-results-28.vercel.app/api/leaderboard', { method: 'GET' });
    const res = await leaderboardHandler(req);
    expect(res.status).toBe(200);
    expect(fetchedUrl).not.toContain('select=*');
    expect(fetchedUrl).not.toContain('ip_address');
  });
});
