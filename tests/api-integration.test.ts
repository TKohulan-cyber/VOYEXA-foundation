import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const BASE_URL = process.env.VOYEXA_TEST_URL || 'http://127.0.0.1:3000';

describe('VOYEXA Live Server Security & API Integration Tests', () => {
  it('serves the VOYEXA PWA HTML shell with HTTP 200', async () => {
    const res = await fetch(`${BASE_URL}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('VOYEXA'));
  });

  it('blocks Adult (18+) -> Minor (<18) direct messaging with HTTP 403 and zero bypass', async () => {
    const res = await fetch(`${BASE_URL}/api/safety/check-message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderDob: '1990-04-12',
        recipientDobs: ['2012-08-20'],
        contextType: 'direct',
      }),
    });
    assert.equal(res.status, 403);
    const body = (await res.json()) as { allowed: boolean; code: string };
    assert.equal(body.allowed, false);
    assert.equal(body.code, 'CHILD_SAFETY_ADULT_MINOR_BLOCKED');
  });

  it('blocks Minor (<18) -> Adult (18+) direct messaging with HTTP 403', async () => {
    const res = await fetch(`${BASE_URL}/api/safety/check-message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderDob: '2013-02-14',
        recipientDobs: ['1988-11-01'],
        contextType: 'direct',
      }),
    });
    assert.equal(res.status, 403);
    const body = (await res.json()) as { allowed: boolean; code: string };
    assert.equal(body.allowed, false);
    assert.equal(body.code, 'CHILD_SAFETY_ADULT_MINOR_BLOCKED');
  });

  it('blocks mixed Adult + Minor group messaging with HTTP 403 (no group bypass)', async () => {
    const res = await fetch(`${BASE_URL}/api/safety/check-message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderDob: '1992-07-07',
        recipientDobs: ['1994-03-19', '2011-10-05'],
        contextType: 'group',
      }),
    });
    assert.equal(res.status, 403);
    const body = (await res.json()) as { allowed: boolean; code: string };
    assert.equal(body.allowed, false);
    assert.equal(body.code, 'CHILD_SAFETY_ADULT_MINOR_BLOCKED');
  });

  it('permits Adult -> Adult and Minor -> Minor peer messaging with HTTP 200', async () => {
    const adultRes = await fetch(`${BASE_URL}/api/safety/check-message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderDob: '1991-05-10',
        recipientDobs: ['1989-09-22'],
        contextType: 'provider',
      }),
    });
    assert.equal(adultRes.status, 200);
    const adultBody = (await adultRes.json()) as { allowed: boolean; code: string };
    assert.equal(adultBody.allowed, true);
    assert.equal(adultBody.code, 'SAFETY_VERIFIED');

    const minorPeerRes = await fetch(`${BASE_URL}/api/safety/check-message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderDob: '2012-03-01',
        recipientDobs: ['2011-08-15'],
        contextType: 'group',
      }),
    });
    assert.equal(minorPeerRes.status, 200);
    const minorPeerBody = (await minorPeerRes.json()) as { allowed: boolean };
    assert.equal(minorPeerBody.allowed, true);
  });

  it('fails closed (HTTP 400) on malformed safety, weather, geocode, route, and image-search inputs', async () => {
    const badSafety = await fetch(`${BASE_URL}/api/safety/check-message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ senderDob: 'invalid', recipientDobs: [], contextType: 'direct' }),
    });
    assert.equal(badSafety.status, 400);

    const badWeather = await fetch(`${BASE_URL}/api/weather?lat=999&lon=0`);
    assert.equal(badWeather.status, 400);

    const badGeocode = await fetch(`${BASE_URL}/api/map/geocode?q=a`);
    assert.equal(badGeocode.status, 400);

    const badRoute = await fetch(`${BASE_URL}/api/map/route?coords=bad_coords`);
    assert.equal(badRoute.status, 400);

    const badImage = await fetch(`${BASE_URL}/api/ai/image-search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageDataUrl: 'data:text/html;base64,PHNjcmlwdD48L3NjcmlwdD4=',
        catalogDestinations: ['Kyoto'],
      }),
    });
    assert.equal(badImage.status, 400);
  });

  it('returns valid OpenStreetMap route metrics (live OSRM or honest straight-line fallback)', async () => {
    const res = await fetch(
      `${BASE_URL}/api/map/route?coords=135.7727,34.9671;135.7649,35.005&profile=walking`
    );
    assert.equal(res.status, 200);
    const data = (await res.json()) as {
      distanceKm: number;
      durationMin: number;
      coordinates: Array<[number, number]>;
      source: string;
    };
    assert.ok(data.distanceKm > 0);
    assert.ok(data.durationMin >= 1);
    assert.ok(Array.isArray(data.coordinates) && data.coordinates.length >= 2);
    assert.ok(data.source.length > 0);
  });

  it('never returns HTML for /api/* routes (404 JSON catch-all, malformed JSON 400, and /api/ai/chat JSON guarantee)', async () => {
    const missingGet = await fetch(`${BASE_URL}/api/nonexistent-route`);
    assert.equal(missingGet.status, 404);
    assert.ok((missingGet.headers.get('content-type') || '').includes('application/json'));
    const missingGetBody = (await missingGet.json()) as { error: string };
    assert.equal(missingGetBody.error, 'API route not found');

    const missingPost = await fetch(`${BASE_URL}/api/ai/unknown-endpoint`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'test' }),
    });
    assert.equal(missingPost.status, 404);
    assert.ok((missingPost.headers.get('content-type') || '').includes('application/json'));

    const malformedJson = await fetch(`${BASE_URL}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    });
    assert.equal(malformedJson.status, 400);
    assert.ok((malformedJson.headers.get('content-type') || '').includes('application/json'));
    const malformedBody = (await malformedJson.json()) as { error: string };
    assert.ok(malformedBody.error.length > 0);

    const aiChat = await fetch(`${BASE_URL}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Suggest a 3-day budget cultural walk in Kyoto',
        history: [
          { role: 'user', text: 'Tell me about Kyoto' },
          { role: 'assistant', text: 'Kyoto travel guidance. '.repeat(120) },
        ],
      }),
    });
    assert.notEqual(aiChat.status, 400);
    assert.ok((aiChat.headers.get('content-type') || '').includes('application/json'));
    const aiBody = (await aiChat.json()) as {
      reply?: string;
      source?: string;
      model?: string;
      error?: string;
      details?: string;
    };
    if (aiChat.ok) {
      assert.ok(
        aiBody.source === 'AI Suggestion' ||
          aiBody.source === 'AI Suggestion (Offline Reference)',
        `Unexpected AI source: ${aiBody.source}`
      );
      assert.ok(
        aiBody.model === 'gemini-3.1-flash-lite' ||
          aiBody.model === 'gemini-3.8-flash' ||
          aiBody.model === 'google/gemma-4-31b-it:free' ||
          aiBody.model === 'openrouter/free' ||
          aiBody.model === 'voyexa-offline-reference' ||
          (typeof aiBody.model === 'string' && aiBody.model.endsWith(':free'))
      );
      assert.ok(typeof aiBody.reply === 'string' && aiBody.reply.length > 0);
    } else {
      assert.ok([429, 500, 503].includes(aiChat.status));
      assert.equal(aiBody.error, 'VOYEXA AI is temporarily unavailable. Please try again.');
      assert.equal(aiBody.details, undefined);
    }
  });

  it('enforces server-side HTTP 403 child-safety middleware on /api/messages/direct and /api/messages/group with zero bypass', async () => {
    const directAttempt = await fetch(`${BASE_URL}/api/messages/direct`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderDob: '1990-01-15',
        recipientDob: '2012-06-20',
        bypassChildSafety: true,
        optInOverride: true,
      }),
    });
    assert.equal(directAttempt.status, 403);
    const directBody = (await directAttempt.json()) as { allowed: boolean; code: string };
    assert.equal(directBody.allowed, false);
    assert.equal(directBody.code, 'CHILD_SAFETY_ADULT_MINOR_BLOCKED');

    const groupAttempt = await fetch(`${BASE_URL}/api/messages/group`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderDob: '1989-05-12',
        recipientDobs: ['1993-09-01', '2011-04-18'],
        familyOverride: true,
      }),
    });
    assert.equal(groupAttempt.status, 403);
    const groupBody = (await groupAttempt.json()) as { allowed: boolean; code: string };
    assert.equal(groupBody.allowed, false);
    assert.equal(groupBody.code, 'CHILD_SAFETY_ADULT_MINOR_BLOCKED');

    const adultPeerDirect = await fetch(`${BASE_URL}/api/messages/direct`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderDob: '1990-01-15',
        recipientDob: '1992-08-03',
      }),
    });
    assert.equal(adultPeerDirect.status, 200);
    const adultPeerBody = (await adultPeerDirect.json()) as { allowed: boolean; code: string };
    assert.equal(adultPeerBody.allowed, true);
    assert.equal(adultPeerBody.code, 'SAFETY_VERIFIED');
  });

  it('validates and serves Stage 3E POST /api/ai/packing as JSON with AI Suggestion & disclaimer', async () => {
    const badPacking = await fetch(`${BASE_URL}/api/ai/packing`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        destinationName: '',
        departureDate: 'not-a-date',
        returnDate: '2026-12-11',
      }),
    });
    assert.equal(badPacking.status, 400);
    assert.ok((badPacking.headers.get('content-type') || '').includes('application/json'));

    const validPacking = await fetch(`${BASE_URL}/api/ai/packing`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        destinationName: 'Kyoto',
        country: 'Japan',
        departureDate: '2026-12-08',
        returnDate: '2026-12-11',
        days: 4,
        purpose: 'Leisure',
        travellers: 2,
        interests: ['History & Culture', 'Food'],
        weather: {
          temperatureC: 11,
          conditionLabel: 'Crisp & Partly Cloudy',
          windKmh: 12,
        },
      }),
    });
    assert.notEqual(validPacking.status, 400);
    assert.notEqual(validPacking.status, 404);
    assert.ok((validPacking.headers.get('content-type') || '').includes('application/json'));

    const packingBody = (await validPacking.json()) as {
      source?: string;
      model?: string;
      disclaimer?: string;
      items?: Array<{ category: string; name: string; quantity: number }>;
      error?: string;
      details?: string;
    };

    if (validPacking.ok) {
      assert.equal(packingBody.source, 'AI Suggestion');
      assert.ok(
        packingBody.model === 'gemini-3.1-flash-lite' ||
          packingBody.model === 'gemini-3.8-flash' ||
          packingBody.model === 'google/gemma-4-31b-it:free' ||
          packingBody.model === 'openrouter/free' ||
          (typeof packingBody.model === 'string' && packingBody.model.endsWith(':free'))
      );
      assert.ok(typeof packingBody.disclaimer === 'string' && packingBody.disclaimer.length > 20);
      assert.ok(Array.isArray(packingBody.items) && packingBody.items.length >= 4);
      const validCategories = new Set(['Clothing', 'Gear', 'Documents', 'Toiletries', 'Essentials']);
      for (const item of packingBody.items) {
        assert.ok(validCategories.has(item.category), `Unexpected category: ${item.category}`);
        assert.ok(typeof item.name === 'string' && item.name.length > 0);
        assert.ok(typeof item.quantity === 'number' && item.quantity >= 1);
      }
    } else {
      assert.ok([429, 500, 503].includes(validPacking.status));
      assert.equal(
        packingBody.error,
        'VOYEXA AI packing assistant is temporarily unavailable. Please try again.'
      );
      assert.equal(packingBody.details, undefined);
    }
  });
});

