import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { HandlerContext, HandlerEvent, HandlerResponse } from '@netlify/functions';
import { handler } from '../netlify/functions/api';
import app from '../server';

const ROOT = process.cwd();

function buildMockNetlifyEvent(eventPath: string, queryStringParameters: Record<string, string> = {}): HandlerEvent {
  return {
    rawUrl: `https://voyexa-foundation.netlify.app${eventPath}`,
    rawQuery: new URLSearchParams(queryStringParameters).toString(),
    path: eventPath,
    httpMethod: 'GET',
    headers: {
      host: 'voyexa-foundation.netlify.app',
      accept: 'application/json',
    },
    multiValueHeaders: {
      host: ['voyexa-foundation.netlify.app'],
      accept: ['application/json'],
    },
    queryStringParameters,
    multiValueQueryStringParameters: {},
    body: null,
    isBase64Encoded: false,
  };
}

const mockContext = {} as HandlerContext;

test('Netlify Function adapter exports Express app without listening and handles /api/* and /.netlify/functions/api/* paths', async () => {
  assert.equal(typeof app, 'function', 'server.ts must default-export the Express app');
  assert.equal(typeof handler, 'function', 'netlify/functions/api.ts must export a serverless handler');

  // Verify JSON 404 catch-all on unknown route via original /api/* path
  const unknownOriginal = (await handler(
    buildMockNetlifyEvent('/api/nonexistent-netlify-check'),
    mockContext
  )) as HandlerResponse;
  assert.ok(unknownOriginal && typeof unknownOriginal === 'object');
  assert.equal(unknownOriginal.statusCode, 404);
  const parsedOrig = JSON.parse(String(unknownOriginal.body || '{}')) as { error?: string };
  assert.equal(parsedOrig.error, 'API route not found');

  // Verify JSON 404 catch-all via rewritten /.netlify/functions/api/* path
  const unknownRewritten = (await handler(
    buildMockNetlifyEvent('/.netlify/functions/api/nonexistent-netlify-check'),
    mockContext
  )) as HandlerResponse;
  assert.ok(unknownRewritten && typeof unknownRewritten === 'object');
  assert.equal(unknownRewritten.statusCode, 404);
  const parsedRewritten = JSON.parse(String(unknownRewritten.body || '{}')) as { error?: string };
  assert.equal(parsedRewritten.error, 'API route not found');

  // Verify Play Store reviews route responds 200 JSON through the Netlify rewritten path
  const reviewsRes = (await handler(
    buildMockNetlifyEvent('/.netlify/functions/api/play-store/reviews'),
    mockContext
  )) as HandlerResponse;
  assert.ok(reviewsRes && typeof reviewsRes === 'object');
  assert.equal(reviewsRes.statusCode, 200);
  const reviewsBody = JSON.parse(String(reviewsRes.body || '{}')) as { reviews?: unknown[] };
  assert.ok(Array.isArray(reviewsBody.reviews), 'Expected JSON reviews array from Netlify adapter');
});

test('netlify.toml configures build, functions bundler, /api/* redirect, and keeps GEMINI_API_KEY server-only', () => {
  const toml = fs.readFileSync(path.join(ROOT, 'netlify.toml'), 'utf8');
  assert.ok(toml.includes('command = "npm install --legacy-peer-deps && npm run build"'));
  assert.ok(toml.includes('publish = "dist"'));
  assert.ok(toml.includes('external_node_modules = ["express"]'));
  assert.ok(toml.includes('node_bundler = "esbuild"'));
  assert.ok(toml.includes('from = "/api/*"'));
  assert.ok(toml.includes('to = "/.netlify/functions/api/:splat"'));
  assert.ok(toml.includes('status = 200'));
  assert.ok(toml.includes('force = true'));

  const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8');
  assert.ok(serverSrc.includes('process.env.GEMINI_API_KEY'));
  assert.ok(serverSrc.includes('export default app;'));

  // Confirm zero client-side references to GEMINI_API_KEY in src/ or vite.config.ts
  const viteSrc = fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf8');
  assert.ok(!viteSrc.includes('GEMINI_API_KEY'), 'vite.config.ts must never expose GEMINI_API_KEY');

  const checkDirForKey = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        checkDirForKey(full);
      } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
        const content = fs.readFileSync(full, 'utf8');
        assert.ok(
          !content.includes('GEMINI_API_KEY'),
          `Client file ${full} must never reference GEMINI_API_KEY`
        );
      }
    }
  };
  checkDirForKey(path.join(ROOT, 'src'));
});
