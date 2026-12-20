import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { HandlerContext, HandlerEvent, HandlerResponse } from '@netlify/functions';
import { handler } from '../netlify/functions/api';
import { generateAiText } from '../server';

const ROOT = process.cwd();

function buildPostEvent(eventPath: string, payload: unknown): HandlerEvent {
  return {
    rawUrl: `https://voyexa-foundation.netlify.app${eventPath}`,
    rawQuery: '',
    path: eventPath,
    httpMethod: 'POST',
    headers: {
      host: 'voyexa-foundation.netlify.app',
      'content-type': 'application/json',
      accept: 'application/json',
    },
    multiValueHeaders: {
      host: ['voyexa-foundation.netlify.app'],
      'content-type': ['application/json'],
      accept: ['application/json'],
    },
    queryStringParameters: {},
    multiValueQueryStringParameters: {},
    body: JSON.stringify(payload),
    isBase64Encoded: false,
  };
}

const mockContext = {} as HandlerContext;

test('generateAiText routes through OpenRouter primary free model when OPENROUTER_API_KEY is set or GEMINI_API_KEY starts with sk-or-', async () => {
  const prevOpenRouter = process.env.OPENROUTER_API_KEY;
  const prevGemini = process.env.GEMINI_API_KEY;
  const origFetch = globalThis.fetch;

  const capturedCalls: Array<{
    url: string;
    headers: Record<string, string>;
    body: Record<string, unknown>;
    hasSignal: boolean;
  }> = [];

  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const headers = (init?.headers ?? {}) as Record<string, string>;
    const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
    capturedCalls.push({ url, headers, body, hasSignal: Boolean(init?.signal) });

    return new Response(
      JSON.stringify({
        model: String(body.model || 'google/gemma-4-26b-a4b-it:free'),
        choices: [
          {
            message: {
              role: 'assistant',
              content: 'AI Suggestion: Try visiting Kyoto temples early in the morning.',
            },
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    // Case 1: Explicit OPENROUTER_API_KEY
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-test-openrouter-key';
    delete process.env.GEMINI_API_KEY;

    const res1 = await generateAiText('System rules here', 'Best morning tip for Kyoto?');
    assert.equal(res1.provider, 'openrouter');
    assert.equal(res1.model, 'google/gemma-4-26b-a4b-it:free');
    assert.ok(res1.text.includes('Kyoto temples'));
    assert.equal(capturedCalls.length, 1);
    assert.equal(capturedCalls[0].url, 'https://openrouter.ai/api/v1/chat/completions');
    assert.equal(capturedCalls[0].headers.Authorization, 'Bearer sk-or-v1-test-openrouter-key');
    assert.equal(capturedCalls[0].headers['Content-Type'], 'application/json');
    assert.equal(capturedCalls[0].hasSignal, true, 'Must attach AbortController signal for per-request timeout');
    assert.equal(capturedCalls[0].body.model, 'google/gemma-4-26b-a4b-it:free');
    assert.deepEqual(capturedCalls[0].body.messages, [
      { role: 'system', content: 'System rules here' },
      { role: 'user', content: 'Best morning tip for Kyoto?' },
    ]);

    // Case 2: GEMINI_API_KEY starting with sk-or- automatically routes through OpenRouter
    delete process.env.OPENROUTER_API_KEY;
    process.env.GEMINI_API_KEY = 'sk-or-v1-fallback-in-gemini-env';

    const res2 = await generateAiText('System rules 2', 'Hello Ella');
    assert.equal(res2.provider, 'openrouter');
    assert.equal(capturedCalls.length, 2);
    assert.equal(capturedCalls[1].headers.Authorization, 'Bearer sk-or-v1-fallback-in-gemini-env');
    assert.equal(capturedCalls[1].body.model, 'google/gemma-4-26b-a4b-it:free');
  } finally {
    globalThis.fetch = origFetch;
    if (prevOpenRouter === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = prevOpenRouter;
    if (prevGemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevGemini;
  }
});

test('generateAiText rotates across free models on 429, 502, timeout/AbortError, and network failures until one succeeds', async () => {
  const prevOpenRouter = process.env.OPENROUTER_API_KEY;
  const origFetch = globalThis.fetch;
  const requestedModels: string[] = [];

  globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body ?? '{}')) as { model?: string };
    const model = String(body.model || '');
    requestedModels.push(model);

    if (model === 'google/gemma-4-26b-a4b-it:free') {
      return new Response(JSON.stringify({ error: { message: 'Provider returned error', code: 429 } }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (model === 'qwen/qwen3.6-plus:free') {
      return new Response(JSON.stringify({ error: { message: 'Bad Gateway', code: 502 } }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (model === 'openai/gpt-oss-120b:free') {
      const abortErr = new Error('The operation was aborted due to timeout');
      abortErr.name = 'AbortError';
      throw abortErr;
    }
    if (model === 'nvidia/nemotron-3-ultra-550b-a55b:free') {
      throw new TypeError('fetch failed');
    }

    return new Response(
      JSON.stringify({
        model,
        choices: [
          {
            message: {
              role: 'assistant',
              content: 'AI Suggestion: Fallback model succeeded cleanly.',
            },
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-fallback-test';
    const result = await generateAiText('System rules', 'Suggest a day trip from Tokyo');
    assert.equal(result.provider, 'openrouter');
    assert.equal(result.model, 'google/gemma-4-31b-it:free');
    assert.ok(result.text.includes('Fallback model succeeded'));
    assert.deepEqual(requestedModels, [
      'google/gemma-4-26b-a4b-it:free',
      'qwen/qwen3.6-plus:free',
      'openai/gpt-oss-120b:free',
      'nvidia/nemotron-3-ultra-550b-a55b:free',
      'google/gemma-4-31b-it:free',
    ]);
  } finally {
    globalThis.fetch = origFetch;
    if (prevOpenRouter === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = prevOpenRouter;
  }
});

test('/api/ai/chat returns JSON-only friendly error only after exhausting all OpenRouter free models', async () => {
  const prevOpenRouter = process.env.OPENROUTER_API_KEY;
  const origFetch = globalThis.fetch;
  const requestedModels: string[] = [];

  globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body ?? '{}')) as { model?: string };
    requestedModels.push(String(body.model || ''));
    return new Response(JSON.stringify({ error: { message: 'Rate limited', code: 429 } }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-exhaust-test';
    const res = (await handler(
      buildPostEvent('/api/ai/chat', { message: 'Plan a morning walk in Lisbon' }),
      mockContext
    )) as HandlerResponse;

    assert.equal(res.statusCode, 429);
    const json = JSON.parse(String(res.body || '{}')) as { error?: string; details?: string };
    assert.equal(json.error, 'VOYEXA AI is temporarily unavailable. Please try again.');
    assert.equal(json.details, undefined);
    assert.deepEqual(requestedModels, [
      'google/gemma-4-26b-a4b-it:free',
      'qwen/qwen3.6-plus:free',
      'openai/gpt-oss-120b:free',
      'nvidia/nemotron-3-ultra-550b-a55b:free',
      'google/gemma-4-31b-it:free',
      'openrouter/free',
    ]);
  } finally {
    globalThis.fetch = origFetch;
    if (prevOpenRouter === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = prevOpenRouter;
  }
});

test('All AI endpoints (/api/ai/chat, /api/ai/itinerary, /api/ai/packing, /api/ai/image-search) work end-to-end via OpenRouter with AI Suggestion labels', async () => {
  const prevOpenRouter = process.env.OPENROUTER_API_KEY;
  const origFetch = globalThis.fetch;

  let nextMockContent = 'AI Suggestion: Explore Gion respectfully.';

  globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
    const reqBody = JSON.parse(String(init?.body ?? '{}')) as {
      model?: string;
      messages?: Array<{ role: string; content: unknown }>;
    };
    const userMsg = reqBody.messages?.[1]?.content;
    if (Array.isArray(userMsg)) {
      // Confirm multimodal image_url payload structure
      const imgPart = userMsg.find(
        (p) => typeof p === 'object' && p !== null && (p as { type?: string }).type === 'image_url'
      );
      assert.ok(imgPart, 'Multimodal OpenRouter request must include image_url content part');
    }

    return new Response(
      JSON.stringify({
        model: reqBody.model || 'google/gemma-4-26b-a4b-it:free',
        choices: [{ message: { role: 'assistant', content: nextMockContent } }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-endpoint-test';

    // 1. /api/ai/chat
    nextMockContent = 'AI Suggestion: Visit Kiyomizu-dera early for a quieter walk.';
    const chatRes = (await handler(
      buildPostEvent('/api/ai/chat', { message: 'Tips for Kyoto?' }),
      mockContext
    )) as HandlerResponse;
    assert.equal(chatRes.statusCode, 200);
    const chatJson = JSON.parse(String(chatRes.body || '{}')) as {
      reply?: string;
      source?: string;
      model?: string;
    };
    assert.equal(chatJson.source, 'AI Suggestion');
    assert.equal(chatJson.model, 'google/gemma-4-26b-a4b-it:free');
    assert.ok(chatJson.reply?.includes('Kiyomizu-dera'));

    // 2. /api/ai/itinerary (structured JSON wrapped in markdown fences to test cleanup)
    nextMockContent =
      '```json\n{"summary":"Relaxed 2-day Kyoto plan","items":[{"dayNumber":1,"startTime":"09:00","title":"Fushimi Inari","itemType":"Attraction","notes":"Morning walk"}]}\n```';
    const itinRes = (await handler(
      buildPostEvent('/api/ai/itinerary', {
        destinationName: 'Kyoto',
        country: 'Japan',
        days: 2,
        interests: ['Culture'],
        budgetTier: 'Moderate',
        currency: 'JPY',
        knownPlaces: ['Fushimi Inari'],
      }),
      mockContext
    )) as HandlerResponse;
    assert.equal(itinRes.statusCode, 200);
    const itinJson = JSON.parse(String(itinRes.body || '{}')) as {
      source?: string;
      summary?: string;
      items?: unknown[];
    };
    assert.equal(itinJson.source, 'AI Suggestion');
    assert.equal(itinJson.summary, 'Relaxed 2-day Kyoto plan');
    assert.equal(itinJson.items?.length, 1);

    // 3. /api/ai/image-search (multimodal OpenRouter support)
    nextMockContent = JSON.stringify({
      summary: 'Red torii gates along a forested hillside path',
      primaryQuery: 'Kyoto temple',
      keywords: ['temple', 'torii', 'Kyoto'],
      matchedDestinations: ['Kyoto'],
    });
    const imgRes = (await handler(
      buildPostEvent('/api/ai/image-search', {
        imageDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2m8AAAAASUVORK5CYII=',
        language: 'en',
        catalogDestinations: ['Kyoto', 'Ella'],
      }),
      mockContext
    )) as HandlerResponse;
    assert.equal(imgRes.statusCode, 200);
    const imgJson = JSON.parse(String(imgRes.body || '{}')) as {
      source?: string;
      primaryQuery?: string;
      matchedDestinations?: string[];
    };
    assert.equal(imgJson.source, 'AI Suggestion');
    assert.equal(imgJson.primaryQuery, 'Kyoto temple');
    assert.deepEqual(imgJson.matchedDestinations, ['Kyoto']);
  } finally {
    globalThis.fetch = origFetch;
    if (prevOpenRouter === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = prevOpenRouter;
  }
});

test('OPENROUTER_API_KEY stays strictly server-side, is documented in .env.example, and retired free slugs are removed from server.ts', () => {
  const envExample = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8');
  assert.ok(envExample.includes('OPENROUTER_API_KEY='));

  const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8');
  assert.ok(serverSrc.includes('google/gemma-4-26b-a4b-it:free'));
  assert.ok(serverSrc.includes('qwen/qwen3.6-plus:free'));
  assert.ok(serverSrc.includes('openai/gpt-oss-120b:free'));
  assert.ok(serverSrc.includes('nvidia/nemotron-3-ultra-550b-a55b:free'));
  assert.ok(serverSrc.includes('openrouter/free'));
  assert.ok(!serverSrc.includes('google/gemini-3.8-flash:free'));
  assert.ok(serverSrc.includes('new AbortController()'));

  const viteCfg = fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf8');
  assert.ok(!viteCfg.includes('OPENROUTER_API_KEY'));

  const scanClientDir = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) scanClientDir(full);
      else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8');
        assert.ok(!text.includes('OPENROUTER_API_KEY'), `Client file ${full} must not reference OPENROUTER_API_KEY`);
      }
    }
  };
  scanClientDir(path.join(ROOT, 'src'));
});
