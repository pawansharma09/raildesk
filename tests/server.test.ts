import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { verifyProCodeValue } from '../api/_lib/security.js';
import {
  callGeminiWithFallback,
  FALLBACK_MODEL,
  PRIMARY_MODEL,
} from '../api/_lib/gemini.js';
import verifyCodeHandler from '../api/verify-code.js';
import chatHandler from '../api/chat.js';
import generateHandler from '../api/generate.js';

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null as unknown,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(data: unknown) {
      res.body = data;
      return res;
    },
  };
  return res;
}

describe('Pro Access Code server verification', () => {
  const originalCodes = process.env.PRO_ACCESS_CODES;
  const originalApiKey = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    process.env.PRO_ACCESS_CODES = 'RAIL2026, CLERKPRO1, OFFICEVIP';
    process.env.GEMINI_API_KEY = 'test-gemini-key';
  });

  afterEach(() => {
    process.env.PRO_ACCESS_CODES = originalCodes;
    process.env.GEMINI_API_KEY = originalApiKey;
    vi.restoreAllMocks();
  });

  it('accepts valid comma-separated codes case-insensitively and rejects bad codes', () => {
    expect(verifyProCodeValue('rail2026').valid).toBe(true);
    expect(verifyProCodeValue(' CLERKPRO1 ').valid).toBe(true);
    expect(verifyProCodeValue('WRONG123').valid).toBe(false);
    expect(verifyProCodeValue('').valid).toBe(false);
  });

  it('verifies codes cleanly through /api/verify-code', async () => {
    const okRes = createMockRes();
    await verifyCodeHandler(
      { method: 'POST', body: { code: 'rail2026' }, headers: {} } as never,
      okRes as never
    );
    expect(okRes.statusCode).toBe(200);
    expect((okRes.body as { valid: boolean }).valid).toBe(true);

    const badRes = createMockRes();
    await verifyCodeHandler(
      { method: 'POST', body: { code: 'INVALID' }, headers: {} } as never,
      badRes as never
    );
    expect(badRes.statusCode).toBe(401);
    expect((badRes.body as { valid: boolean }).valid).toBe(false);
  });

  it('falls back from gemini-4-hydrogen to gemini-3.5-flash-lite on 429 rate limit', async () => {
    const calledUrls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        calledUrls.push(String(url));
        if (String(url).includes(PRIMARY_MODEL)) {
          return new Response(
            JSON.stringify({ error: { status: 'RESOURCE_EXHAUSTED', message: 'Rate limit' } }),
            { status: 429 }
          );
        }
        return new Response(
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: 'Fallback Railway draft ready.' }] } }],
          }),
          { status: 200 }
        );
      })
    );

    const result = await callGeminiWithFallback({
      systemInstruction: 'Test system',
      contents: [{ role: 'user', parts: [{ text: 'Draft note' }] }],
    });

    expect(calledUrls).toHaveLength(2);
    expect(calledUrls[0]).toContain(PRIMARY_MODEL);
    expect(calledUrls[1]).toContain(FALLBACK_MODEL);
    expect(result.usedFallback).toBe(true);
    expect(result.text).toBe('Fallback Railway draft ready.');
  });

  it('handles /api/chat and /api/generate requests with Pro header cleanly', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: 'Prepared office reply.' }] } }],
          }),
          { status: 200 }
        )
      )
    );

    const chatRes = createMockRes();
    await chatHandler(
      {
        method: 'POST',
        headers: { 'x-pro-access-code': 'OFFICEVIP' },
        body: {
          messages: [{ role: 'user', content: 'Draft a polite reminder memo' }],
          officeProfile: { divisionZone: 'Western Railway' },
        },
      } as never,
      chatRes as never
    );

    expect(chatRes.statusCode).toBe(200);
    expect((chatRes.body as { isPro: boolean; reply: string }).isPro).toBe(true);
    expect((chatRes.body as { reply: string }).reply).toBe('Prepared office reply.');

    const genRes = createMockRes();
    await generateHandler(
      {
        method: 'POST',
        headers: {},
        body: {
          mode: 'translate',
          payload: { text: 'Submitted for perusal', direction: 'en-to-hi' },
        },
      } as never,
      genRes as never
    );

    expect(genRes.statusCode).toBe(200);
    expect((genRes.body as { ok: boolean; isPro: boolean }).ok).toBe(true);
    expect((genRes.body as { isPro: boolean }).isPro).toBe(false);
  });
});
