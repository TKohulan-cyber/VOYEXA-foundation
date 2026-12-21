import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { HandlerContext, HandlerEvent, HandlerResponse } from '@netlify/functions';
import { handler } from '../netlify/functions/api';
import { buildOfflineCompanionFallback, generateAiText } from '../server';

const ROOT = process.cwd();

const EXPECTED_FREE_MODELS = [
  'z-ai/glm-5.3:free',
  'nvidia/nemotron-3.5-lightning:free',
  'google/gemma-4-26b-a4b-it:free',
  'nvidia/nemotron-3.5-super-vl:free',
  'openrouter/free',
];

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

test('generateAiText sends a single OpenRouter native fallback request with :free models only and AbortController signal', async () => {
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
        model: 'nvidia/nemotron-3.5-lightning:free',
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
    assert.equal(res1.model, 'nvidia/nemotron-3.5-lightning:free');
    assert.ok(res1.text.includes('Kyoto temples'));
    assert.equal(capturedCalls.length, 1, 'Must issue exactly ONE HTTP request using OpenRouter native fallback');
    assert.equal(capturedCalls[0].url, 'https://openrouter.ai/api/v1/chat/completions');
    assert.equal(capturedCalls[0].headers.Authorization, 'Bearer sk-or-v1-test-openrouter-key');
    assert.equal(capturedCalls[0].headers['Content-Type'], 'application/json');
    assert.equal(capturedCalls[0].hasSignal, true, 'Must attach AbortController signal for strict 8s timeout');
    assert.equal(capturedCalls[0].body.model, 'z-ai/glm-5.3:free');
    assert.equal(capturedCalls[0].body.route, 'fallback');
    assert.deepEqual(capturedCalls[0].body.models, EXPECTED_FREE_MODELS);
    assert.deepEqual(capturedCalls[0].body.messages, [
      { role: 'system', content: 'System rules here' },
      { role: 'user', content: 'Best morning tip for Kyoto?' },
    ]);

    // Case 2: GEMINI_API_KEY starting with sk-or- routes through OpenRouter
    delete process.env.OPENROUTER_API_KEY;
    process.env.GEMINI_API_KEY = 'sk-or-v1-fallback-in-gemini-env';

    const res2 = await generateAiText('System rules 2', 'Hello Ella');
    assert.equal(res2.provider, 'openrouter');
    assert.equal(capturedCalls.length, 2);
    assert.equal(capturedCalls[1].headers.Authorization, 'Bearer sk-or-v1-fallback-in-gemini-env');
    assert.equal(capturedCalls[1].body.route, 'fallback');
  } finally {
    globalThis.fetch = origFetch;
    if (prevOpenRouter === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = prevOpenRouter;
    if (prevGemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevGemini;
  }
});

test('/api/ai/chat serves deterministic offline fallback for matched intents and HTTP 503 for unmatched prompts when OpenRouter fails', async () => {
  const prevOpenRouter = process.env.OPENROUTER_API_KEY;
  const origFetch = globalThis.fetch;
  let fetchCount = 0;

  globalThis.fetch = (async () => {
    fetchCount++;
    const err = new Error('OpenRouter request timed out after 8000ms');
    err.name = 'AbortError';
    throw err;
  }) as typeof fetch;

  try {
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-timeout-test';

    // Matched intent: Kyoto itinerary
    const kyotoRes = (await handler(
      buildPostEvent('/api/ai/chat', { message: 'Suggest a 3-day budget cultural walk in Kyoto' }),
      mockContext
    )) as HandlerResponse;
    assert.equal(kyotoRes.statusCode, 200);
    assert.equal(fetchCount, 1, 'Only one native fallback request should be made before falling back offline');
    const kyotoJson = JSON.parse(String(kyotoRes.body || '{}')) as {
      reply?: string;
      source?: string;
      offlineFallback?: boolean;
      intent?: string;
    };
    assert.equal(kyotoJson.source, 'AI Suggestion (Offline Reference)');
    assert.equal(kyotoJson.offlineFallback, true);
    assert.equal(kyotoJson.intent, 'kyoto-itinerary');
    assert.ok(kyotoJson.reply?.includes('Day 1:'));
    assert.ok(kyotoJson.reply?.toLowerCase().includes('no live prices'));
    assert.ok(kyotoJson.reply?.toLowerCase().includes('medical advice'));

    // Verify all 5 offline fallback intents exist with guardrails
    assert.equal(buildOfflineCompanionFallback('High-altitude packing list for Cusco')?.intent, 'cusco-packing');
    assert.equal(buildOfflineCompanionFallback('Ella hidden gems local tips')?.intent, 'ella-hidden-gems');
    assert.equal(buildOfflineCompanionFallback('Kyoto temple etiquette and tipping')?.intent, 'etiquette-tipping');
    assert.equal(buildOfflineCompanionFallback('Multi-currency budget tips for travel')?.intent, 'budget-tips');

    // Unmatched intent returns friendly JSON HTTP 503
    const unmatchedRes = (await handler(
      buildPostEvent('/api/ai/chat', { message: 'Tell me about astronomy observatories in Chile' }),
      mockContext
    )) as HandlerResponse;
    assert.equal(unmatchedRes.statusCode, 503);
    const unmatchedJson = JSON.parse(String(unmatchedRes.body || '{}')) as {
      error?: string;
      details?: string;
    };
    assert.equal(unmatchedJson.error, 'VOYEXA AI is temporarily unavailable. Please try again.');
    assert.equal(unmatchedJson.details, undefined);
  } finally {
    globalThis.fetch = origFetch;
    if (prevOpenRouter === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = prevOpenRouter;
  }
});

test('All AI endpoints (/api/ai/chat, /api/ai/itinerary, /api/ai/image-search) work end-to-end via OpenRouter native fallback', async () => {
  const prevOpenRouter = process.env.OPENROUTER_API_KEY;
  const origFetch = globalThis.fetch;

  let nextMockContent = 'AI Suggestion: Explore Gion respectfully.';

  globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
    const reqBody = JSON.parse(String(init?.body ?? '{}')) as {
      model?: string;
      models?: string[];
      route?: string;
      messages?: Array<{ role: string; content: unknown }>;
    };
    assert.equal(reqBody.route, 'fallback');
    assert.deepEqual(reqBody.models, EXPECTED_FREE_MODELS);

    const userMsg = reqBody.messages?.[1]?.content;
    if (Array.isArray(userMsg)) {
      const imgPart = userMsg.find(
        (p) => typeof p === 'object' && p !== null && (p as { type?: string }).type === 'image_url'
      );
      assert.ok(imgPart, 'Multimodal OpenRouter request must include image_url content part');
    }

    return new Response(
      JSON.stringify({
        model: reqBody.model || 'z-ai/glm-5.3:free',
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
    assert.equal(chatJson.model, 'z-ai/glm-5.3:free');
    assert.ok(chatJson.reply?.includes('Kiyomizu-dera'));

    // 2. /api/ai/itinerary (fenced JSON cleanup)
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

    // 3. /api/ai/image-search (multimodal OpenRouter)
    nextMockContent = JSON.stringify({
      summary: 'Red torii gates along a forested hillside path',
      primaryQuery: 'Kyoto temple',
      keywords: ['temple', 'torii', 'Kyoto'],
      matchedDestinations: ['Kyoto'],
    });
    const imgRes = (await handler(
      buildPostEvent('/api/ai/image-search', {
        imageDataUrl:
          'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2m8AAAAASUVORK5CYII=',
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

test('OPENROUTER_API_KEY stays strictly server-side, dead free models are removed, and every fallback entry is free', () => {
  const envExample = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8');
  assert.ok(envExample.includes('OPENROUTER_API_KEY='));

  const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8');
  for (const model of EXPECTED_FREE_MODELS) {
    assert.ok(model.endsWith(':free') || model === 'openrouter/free', `Model must be free: ${model}`);
    assert.ok(serverSrc.includes(model), `server.ts must include ${model}`);
  }
  assert.ok(!serverSrc.includes('qwen/qwen3.6-plus:free'));
  assert.ok(!serverSrc.includes('openai/gpt-oss-120b:free'));
  assert.ok(!serverSrc.includes('google/gemini-3.8-flash:free'));
  assert.ok(serverSrc.includes('OPENROUTER_TIMEOUT_MS = 8_000'));
  assert.ok(serverSrc.includes("route: 'fallback'"));
  assert.ok(serverSrc.includes('new AbortController()'));

  const viteCfg = fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf8');
  assert.ok(!viteCfg.includes('OPENROUTER_API_KEY'));

  const scanClientDir = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) scanClientDir(full);
      else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8');
        assert.ok(
          !text.includes('OPENROUTER_API_KEY'),
          `Client file ${full} must not reference OPENROUTER_API_KEY`
        );
      }
    }
  };
  scanClientDir(path.join(ROOT, 'src'));
});
