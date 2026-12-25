import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import resultsHandler from '../../api/results';

describe('Edge Serverless Handler: /api/results', () => {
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

  it('should reject non-GET requests with 405 Method Not Allowed', async () => {
    const req = new Request('https://ubit-results-28.vercel.app/api/results', {
      method: 'POST',
    });
    const res = await resultsHandler(req);
    expect(res.status).toBe(405);
  });

  it('should strip marks server-side for private accounts on anonymous requests', async () => {
    const mockResults = [
      { seat_no: 'B24110006001', name: 'Public Student', cs351: 85 },
      { seat_no: 'B24110006087', name: 'Private Student', cs351: 75 },
    ];

    const mockHiddenProfiles = [
      { seat_no: 'B24110006087', show_results_publicly: false },
    ];

    globalThis.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes('/rest/v1/student_results')) {
        return Promise.resolve(new Response(JSON.stringify(mockResults), { status: 200 }));
      }
      if (url.includes('/rest/v1/profiles')) {
        return Promise.resolve(new Response(JSON.stringify(mockHiddenProfiles), { status: 200 }));
      }
      return Promise.resolve(new Response('Not found', { status: 404 }));
    });

    const req = new Request('https://ubit-results-28.vercel.app/api/results', {
      method: 'GET',
    });

    const res = await resultsHandler(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('s-maxage');
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');

    const data = await res.json();
    expect(data).toHaveLength(2);

    const publicStudent = data.find((s: any) => s.seat_no === 'B24110006001');
    const privateStudent = data.find((s: any) => s.seat_no === 'B24110006087');

    expect(publicStudent.is_hidden).toBe(false);
    expect(publicStudent.cs351).toBe(85);
    expect(privateStudent.is_hidden).toBe(true);
    expect(privateStudent.cs351).toBeNull();
  });

  it('should return unmasked marks for the authenticated owner with private no-store cache header', async () => {
    const mockResults = [
      { seat_no: 'B24110006087', name: 'Private Student', cs351: 75 },
    ];

    globalThis.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes('/auth/v1/user')) {
        return Promise.resolve(new Response(JSON.stringify({ id: 'owner-id' }), { status: 200 }));
      }
      if (url.includes('/rest/v1/profiles?id=eq.owner-id')) {
        return Promise.resolve(new Response(JSON.stringify([{ seat_no: 'B24110006087', is_admin: false, is_verified: true }]), { status: 200 }));
      }
      if (url.includes('/rest/v1/profiles?select=seat_no,show_results_publicly')) {
        return Promise.resolve(new Response(JSON.stringify([{ seat_no: 'B24110006087', show_results_publicly: false }]), { status: 200 }));
      }
      if (url.includes('/rest/v1/student_results')) {
        return Promise.resolve(new Response(JSON.stringify(mockResults), { status: 200 }));
      }
      return Promise.resolve(new Response('Not found', { status: 404 }));
    });

    const req = new Request('https://ubit-results-28.vercel.app/api/results', {
      method: 'GET',
      headers: { Authorization: 'Bearer owner-token' },
    });

    const res = await resultsHandler(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('private, no-store');

    const data = await res.json();
    expect(data[0].is_hidden).toBe(true);
    expect(data[0].cs351).toBe(75);
  });

  it('should override stale student_results.is_hidden when profile has show_results_publicly: true', async () => {
    const mockResults = [
      { seat_no: 'B24110006087', name: 'Asad', cs351: 74, is_hidden: true },
    ];

    const mockProfiles = [
      { seat_no: 'B24110006087', show_results_publicly: true },
    ];

    globalThis.fetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes('/rest/v1/student_results')) {
        return Promise.resolve(new Response(JSON.stringify(mockResults), { status: 200 }));
      }
      if (url.includes('/rest/v1/profiles')) {
        return Promise.resolve(new Response(JSON.stringify(mockProfiles), { status: 200 }));
      }
      return Promise.resolve(new Response('Not found', { status: 404 }));
    });

    const req = new Request('https://ubit-results-28.vercel.app/api/results', { method: 'GET' });
    const res = await resultsHandler(req);
    const data = await res.json();

    expect(data[0].is_hidden).toBe(false);
    expect(data[0].cs351).toBe(74);
  });
});
