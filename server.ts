import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';

const __filename =
  typeof import.meta !== 'undefined' && import.meta.url
    ? fileURLToPath(import.meta.url)
    : path.resolve(process.cwd(), 'server.ts');
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_PRIMARY_MODEL = 'gemini-3.1-flash-lite';
const GEMINI_FALLBACK_MODEL = 'gemini-3.8-flash';
const GEMINI_MODELS = [GEMINI_PRIMARY_MODEL, GEMINI_FALLBACK_MODEL] as const;
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_TIMEOUT_MS = 8_000;
const OPENROUTER_PRIMARY_MODEL = 'z-ai/glm-5.3:free';
const OPENROUTER_FREE_MODELS = [
  'z-ai/glm-5.3:free',
  'nvidia/nemotron-3.5-lightning:free',
  'google/gemma-4-26b-a4b-it:free',
  'nvidia/nemotron-3.5-super-vl:free',
  'openrouter/free',
] as const;
const app = express();

app.set('trust proxy', 1);

// Normalize Netlify Function proxy paths (/.netlify/functions/api/* -> /api/*)
app.use((req: Request, _res: Response, next: NextFunction) => {
  if (req.url === '/.netlify/functions/api' || req.url.startsWith('/.netlify/functions/api/')) {
    req.url = req.url.replace(/^\/\.netlify\/functions\/api/, '/api') || '/api';
  }
  next();
});

app.use(express.json({ limit: '5mb' }));

function getOpenRouterApiKey(): string | null {
  const explicitKey = process.env.OPENROUTER_API_KEY?.trim();
  if (explicitKey && explicitKey !== 'MY_OPENROUTER_API_KEY') {
    return explicitKey;
  }
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey && geminiKey.startsWith('sk-or-')) {
    return geminiKey;
  }
  return null;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.startsWith('sk-or-')) {
    if (!getOpenRouterApiKey()) {
      console.error(
        'AI Config Error: Neither OPENROUTER_API_KEY nor a valid GEMINI_API_KEY is set in server environment variables.'
      );
    }
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function hasAiProviderConfigured(): boolean {
  return Boolean(getOpenRouterApiKey() || getAiClient());
}

function getSafeGeminiErrorMessage(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : String(error);
  let redacted = raw.replace(/sk-or-[A-Za-z0-9_-]+/g, '[REDACTED]');
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey && geminiKey.length > 6) {
    redacted = redacted.split(geminiKey).join('[REDACTED]');
  }
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (openRouterKey && openRouterKey.length > 6) {
    redacted = redacted.split(openRouterKey).join('[REDACTED]');
  }
  return redacted.slice(0, 500) || 'Unknown AI API error';
}

function getGeminiHttpStatus(error: unknown, details: string): number {
  const errObj = error as { status?: number };
  if (errObj?.status === 429 || details.includes('RESOURCE_EXHAUSTED') || details.includes('429')) {
    return 429;
  }
  if (errObj?.status === 503 || details.includes('UNAVAILABLE') || details.includes('503')) {
    return 503;
  }
  return 500;
}

async function generateGeminiWithFallback(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
): Promise<{ response: Awaited<ReturnType<GoogleGenAI['models']['generateContent']>>; model: string }> {
  let lastError: unknown;
  for (const model of GEMINI_MODELS) {
    try {
      const response = await ai.models.generateContent({ ...params, model });
      return { response, model };
    } catch (error: unknown) {
      lastError = error;
      const details = getSafeGeminiErrorMessage(error);
      console.error(`Gemini API Error (model=${model}):`, details);
      const isRetryable =
        details.includes('UNAVAILABLE') ||
        details.includes('503') ||
        details.includes('RESOURCE_EXHAUSTED') ||
        details.includes('429') ||
        details.includes('NOT_FOUND');
      if (!isRetryable) {
        throw error;
      }
    }
  }
  throw lastError;
}

export interface GenerateAiTextOptions {
  responseMimeType?: string;
  responseSchema?: unknown;
  jsonSchemaHint?: string;
  image?: {
    mimeType: string;
    base64Data: string;
  };
}

interface OpenRouterCompletionResponse {
  model?: string;
  choices?: Array<{
    message?: {
      content?: string | Array<{ type?: string; text?: string }>;
    };
  }>;
  error?: {
    message?: string;
    code?: number | string;
  };
}

function extractOpenRouterMessageText(content: unknown): string {
  if (typeof content === 'string') {
    return content;
  }
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part === 'object' && 'text' in part && typeof part.text === 'string') {
          return part.text;
        }
        return '';
      })
      .filter(Boolean)
      .join('\n');
  }
  return '';
}

function parseAiJsonOutput<T = Record<string, unknown>>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error('AI returned non-JSON output.');
  }
}

async function callOpenRouterChat(
  apiKey: string,
  systemInstruction: string,
  userPrompt: string,
  options: GenerateAiTextOptions = {}
): Promise<{ text: string; model: string }> {
  const wantsJson = options.responseMimeType === 'application/json';
  const effectiveSystemInstruction = wantsJson
    ? `${systemInstruction}\n\n${
        options.jsonSchemaHint ? `${options.jsonSchemaHint}\n` : ''
      }Return ONLY a single valid JSON object with no markdown code fences or extra commentary.`
    : systemInstruction;

  const userContent = options.image
    ? [
        { type: 'text', text: userPrompt },
        {
          type: 'image_url',
          image_url: {
            url: `data:${options.image.mimeType};base64,${options.image.base64Data}`,
          },
        },
      ]
    : userPrompt;

  const messages = [
    { role: 'system', content: effectiveSystemInstruction },
    { role: 'user', content: userContent },
  ];

  const controller = new AbortController();
  const startedAt = Date.now();
  const timeoutHandle = setTimeout(() => {
    controller.abort(
      new Error(`OpenRouter request timed out after ${OPENROUTER_TIMEOUT_MS}ms`)
    );
  }, OPENROUTER_TIMEOUT_MS);

  const executeSingleFallbackRequest = async (includeResponseFormat: boolean) => {
    const body: Record<string, unknown> = {
      model: OPENROUTER_PRIMARY_MODEL,
      models: [...OPENROUTER_FREE_MODELS],
      route: 'fallback',
      messages,
    };
    if (includeResponseFormat) {
      body.response_format = { type: 'json_object' };
    }

    const res = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.APP_URL?.trim() || 'https://voyexa-foundation.netlify.app',
        'X-Title': 'VOYEXA',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const rawBody = await res.text();
    let parsed: OpenRouterCompletionResponse | null = null;
    try {
      parsed = JSON.parse(rawBody) as OpenRouterCompletionResponse;
    } catch {
      parsed = null;
    }

    return { res, rawBody, parsed };
  };

  try {
    let attempt = await executeSingleFallbackRequest(wantsJson);
    const elapsedMs = Date.now() - startedAt;
    if (
      !attempt.res.ok &&
      wantsJson &&
      attempt.res.status === 400 &&
      elapsedMs < OPENROUTER_TIMEOUT_MS - 1_000
    ) {
      attempt = await executeSingleFallbackRequest(false);
    }

    if (!attempt.res.ok) {
      const errMsg =
        attempt.parsed?.error?.message ||
        attempt.rawBody.slice(0, 300) ||
        `OpenRouter HTTP ${attempt.res.status}`;
      const err = new Error(`OpenRouter API Error (${attempt.res.status}): ${errMsg}`) as Error & {
        status?: number;
      };
      err.status = attempt.res.status;
      console.error('OpenRouter native fallback error:', getSafeGeminiErrorMessage(err));
      throw err;
    }

    const content = extractOpenRouterMessageText(attempt.parsed?.choices?.[0]?.message?.content);
    if (!content.trim()) {
      throw new Error('OpenRouter returned an empty response.');
    }

    return {
      text: content,
      model: attempt.parsed?.model || OPENROUTER_PRIMARY_MODEL,
    };
  } catch (error: unknown) {
    const errObj = error as { name?: string };
    const isTimeout = errObj?.name === 'AbortError' || errObj?.name === 'TimeoutError';
    console.error(
      `OpenRouter ${isTimeout ? 'timeout' : 'error'}:`,
      getSafeGeminiErrorMessage(error)
    );
    throw error;
  } finally {
    clearTimeout(timeoutHandle);
  }
}

export async function generateAiText(
  systemInstruction: string,
  userPrompt: string,
  options: GenerateAiTextOptions = {}
): Promise<{ text: string; model: string; provider: 'openrouter' | 'gemini' }> {
  const openRouterKey = getOpenRouterApiKey();
  if (openRouterKey) {
    const result = await callOpenRouterChat(openRouterKey, systemInstruction, userPrompt, options);
    return { ...result, provider: 'openrouter' };
  }

  const ai = getAiClient();
  if (!ai) {
    const err = new Error('No server-side AI provider key is configured.') as Error & {
      status?: number;
    };
    err.status = 503;
    throw err;
  }

  const contents = options.image
    ? [
        {
          inlineData: {
            mimeType: options.image.mimeType,
            data: options.image.base64Data,
          },
        },
        { text: userPrompt },
      ]
    : userPrompt;

  const config: Record<string, unknown> = {
    systemInstruction,
  };
  if (options.responseMimeType) {
    config.responseMimeType = options.responseMimeType;
  }
  if (options.responseSchema) {
    config.responseSchema = options.responseSchema;
  }

  const { response, model } = await generateGeminiWithFallback(ai, {
    contents,
    config,
  });

  return {
    text: response.text ?? '',
    model,
    provider: 'gemini',
  };
}

function calculateAgeYears(dobIso: string): number | null {
  const parsed = new Date(dobIso);
  if (Number.isNaN(parsed.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - parsed.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - parsed.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < parsed.getUTCDate())) {
    age -= 1;
  }
  return age;
}

// 1. Server-Side Child-Safety Messaging Middleware (Permanent Rule #7 / DEC-10)
// Enforced on every direct and group messaging route with ZERO client-side bypass or opt-in override.
const SafetyCheckSchema = z.object({
  senderDob: z.string().min(4),
  recipientDob: z.string().min(4).optional(),
  recipientDobs: z.array(z.string().min(4)).min(1).optional(),
  participantDobs: z.array(z.string().min(4)).min(1).optional(),
  contextType: z.enum(['direct', 'group', 'provider']).optional(),
});

interface SafetyVerifiedLocals {
  senderAge: number;
  senderIsMinor: boolean;
  contextType: 'direct' | 'group' | 'provider';
}

function enforceChildSafetyMessaging(req: Request, res: Response, next: NextFunction): void {
  const parsed = SafetyCheckSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      allowed: false,
      code: 'INVALID_SAFETY_PAYLOAD',
      error: 'Valid participant dates of birth are required for server-side safety validation.',
      message: 'Valid participant dates of birth are required for server-side safety validation.',
    });
    return;
  }

  const recipientList = [
    ...(parsed.data.recipientDob ? [parsed.data.recipientDob] : []),
    ...(parsed.data.recipientDobs ?? []),
    ...(parsed.data.participantDobs ?? []),
  ];

  if (recipientList.length === 0) {
    res.status(400).json({
      allowed: false,
      code: 'MISSING_RECIPIENT_DOB',
      error: 'At least one recipient date of birth is required for server-side safety validation.',
      message: 'At least one recipient date of birth is required for server-side safety validation.',
    });
    return;
  }

  const senderAge = calculateAgeYears(parsed.data.senderDob);
  if (senderAge === null || senderAge < 0 || senderAge > 130) {
    res.status(400).json({
      allowed: false,
      code: 'INVALID_SENDER_DOB',
      error: 'A valid date of birth is required before messaging.',
      message: 'A valid date of birth is required before messaging.',
    });
    return;
  }

  const senderIsMinor = senderAge < 18;
  for (const recipientDob of recipientList) {
    const recAge = calculateAgeYears(recipientDob);
    if (recAge === null || recAge < 0 || recAge > 130) {
      res.status(400).json({
        allowed: false,
        code: 'INVALID_RECIPIENT_DOB',
        error: 'Participant age verification failed.',
        message: 'Participant age verification failed.',
      });
      return;
    }

    const recipientIsMinor = recAge < 18;
    // Permanent VOYEXA Rule #7: Adult (18+) <-> Minor (<18) direct or group messaging
    // is permanently blocked server-side with ZERO client-side bypass or opt-in overrides.
    if (senderIsMinor !== recipientIsMinor) {
      res.status(403).json({
        allowed: false,
        code: 'CHILD_SAFETY_ADULT_MINOR_BLOCKED',
        error:
          'Forbidden: Messaging between adult (18+) and minor (<18) accounts is permanently blocked server-side under VOYEXA child-safety policy with no opt-in bypass.',
        message:
          'Messaging between adult (18+) and minor (<18) accounts is permanently blocked server-side under VOYEXA child-safety policy with no opt-in bypass.',
      });
      return;
    }
  }

  res.locals.childSafety = {
    senderAge,
    senderIsMinor,
    contextType: parsed.data.contextType ?? 'direct',
  } satisfies SafetyVerifiedLocals;

  next();
}

app.post('/api/safety/check-message', enforceChildSafetyMessaging, (_req, res) => {
  const safety = res.locals.childSafety as SafetyVerifiedLocals;
  res.json({
    allowed: true,
    code: 'SAFETY_VERIFIED',
    senderIsMinor: safety.senderIsMinor,
  });
});

// Direct & Group Messaging Endpoints guarded by mandatory HTTP 403 child-safety middleware
app.post('/api/messages/direct', enforceChildSafetyMessaging, (_req, res) => {
  const safety = res.locals.childSafety as SafetyVerifiedLocals;
  res.json({
    allowed: true,
    code: 'SAFETY_VERIFIED',
    channel: 'direct',
    senderIsMinor: safety.senderIsMinor,
  });
});

app.post('/api/messages/group', enforceChildSafetyMessaging, (_req, res) => {
  const safety = res.locals.childSafety as SafetyVerifiedLocals;
  res.json({
    allowed: true,
    code: 'SAFETY_VERIFIED',
    channel: 'group',
    senderIsMinor: safety.senderIsMinor,
  });
});

// 1b. Stage 4L Global Missions Board — Mandatory Server-Side HTTP 403 Child-Safety Enforcement
const MISSION_RATE_LIMIT_WINDOW_MS = 60_000;
const MISSION_RATE_LIMIT_MAX = 30;
const missionRateLimitMap = new Map<string, number[]>();

function isMissionRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const timestamps = (missionRateLimitMap.get(ipKey) ?? []).filter(
    (t) => now - t < MISSION_RATE_LIMIT_WINDOW_MS
  );
  if (timestamps.length >= MISSION_RATE_LIMIT_MAX) {
    missionRateLimitMap.set(ipKey, timestamps);
    return true;
  }
  timestamps.push(now);
  missionRateLimitMap.set(ipKey, timestamps);
  return false;
}

const MissionCreateSafetySchema = z.object({
  title: z.string().min(4).max(100),
  description: z.string().min(10).max(500),
  destinationId: z.string().min(1).max(80),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  personaType: z.enum([
    'Hiking buddy',
    'Coffee chat',
    'Translation help',
    'Museum walk',
    'Food market tour',
    'Coworking sprint',
  ]),
  visibility: z.enum(['Public', 'Connection-Only']),
  audienceScope: z.enum(['adult_only', 'minor_only']),
  creatorDob: z.string().min(8).max(32),
});

app.post('/api/missions/validate-create', (req, res) => {
  const ipKey = req.ip || req.socket.remoteAddress || 'unknown';
  if (isMissionRateLimited(ipKey)) {
    res.status(429).json({
      allowed: false,
      code: 'RATE_LIMITED',
      error: 'Too many mission requests. Please wait a minute before trying again.',
    });
    return;
  }

  const parsed = MissionCreateSafetySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      allowed: false,
      code: 'INVALID_MISSION_PAYLOAD',
      error: 'Invalid mission details. Check title, description, destination, date, and date of birth.',
      message: 'Invalid mission details. Check title, description, destination, date, and date of birth.',
    });
    return;
  }

  const creatorAge = calculateAgeYears(parsed.data.creatorDob);
  if (creatorAge === null || creatorAge < 0 || creatorAge > 130) {
    res.status(400).json({
      allowed: false,
      code: 'INVALID_CREATOR_DOB',
      error: 'A valid creator date of birth is required.',
      message: 'A valid creator date of birth is required.',
    });
    return;
  }

  const creatorIsMinor = creatorAge < 18;
  // Permanent VOYEXA Rule #7: Minors (<18) may ONLY create minor_only missions; adults (18+) may NEVER create minor_only missions.
  if (creatorIsMinor && parsed.data.audienceScope !== 'minor_only') {
    res.status(403).json({
      allowed: false,
      code: 'CHILD_SAFETY_MINOR_ONLY_REQUIRED',
      error:
        'Forbidden: Minor (<18) accounts can only create Minor-Only missions under VOYEXA child-safety policy.',
      message:
        'Minor (<18) accounts can only create Minor-Only missions under VOYEXA child-safety policy.',
    });
    return;
  }

  if (!creatorIsMinor && parsed.data.audienceScope === 'minor_only') {
    res.status(403).json({
      allowed: false,
      code: 'CHILD_SAFETY_ADULT_MINOR_MISSION_BLOCKED',
      error:
        'Forbidden: Adult (18+) accounts cannot create Minor-Only missions under VOYEXA child-safety policy.',
      message:
        'Adult (18+) accounts cannot create Minor-Only missions under VOYEXA child-safety policy.',
    });
    return;
  }

  res.json({
    allowed: true,
    code: 'MISSION_SAFETY_VERIFIED',
    creatorIsMinor,
    audienceScope: parsed.data.audienceScope,
    message: 'Mission creation passed server-side child-safety verification.',
  });
});

const MissionJoinSafetySchema = z.object({
  missionId: z.string().min(1).max(120),
  creatorDob: z.string().min(8).max(32),
  requesterDob: z.string().min(8).max(32),
  audienceScope: z.enum(['adult_only', 'minor_only']),
});

app.post('/api/missions/validate-join', (req, res) => {
  const ipKey = req.ip || req.socket.remoteAddress || 'unknown';
  if (isMissionRateLimited(ipKey)) {
    res.status(429).json({
      allowed: false,
      code: 'RATE_LIMITED',
      error: 'Too many mission join requests. Please wait a minute before trying again.',
    });
    return;
  }

  const parsed = MissionJoinSafetySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      allowed: false,
      code: 'INVALID_MISSION_JOIN',
      error: 'Valid mission ID, audience scope, and participant dates of birth are required.',
      message: 'Valid mission ID, audience scope, and participant dates of birth are required.',
    });
    return;
  }

  const creatorAge = calculateAgeYears(parsed.data.creatorDob);
  const requesterAge = calculateAgeYears(parsed.data.requesterDob);
  if (
    creatorAge === null ||
    creatorAge < 0 ||
    creatorAge > 130 ||
    requesterAge === null ||
    requesterAge < 0 ||
    requesterAge > 130
  ) {
    res.status(400).json({
      allowed: false,
      code: 'INVALID_PARTICIPANT_DOB',
      error: 'Participant age verification failed.',
      message: 'Participant age verification failed.',
    });
    return;
  }

  const creatorIsMinor = creatorAge < 18;
  const requesterIsMinor = requesterAge < 18;

  // Permanent VOYEXA Rule #7: Adult-to-minor mission matching is permanently blocked server-side (HTTP 403) with zero opt-in bypass.
  if (creatorIsMinor !== requesterIsMinor) {
    res.status(403).json({
      allowed: false,
      code: 'CHILD_SAFETY_ADULT_MINOR_MISSION_BLOCKED',
      error:
        'Forbidden: Adult-to-minor mission matching is permanently blocked server-side under VOYEXA child-safety policy with no opt-in bypass.',
      message:
        'Adult-to-minor mission matching is permanently blocked server-side under VOYEXA child-safety policy with no opt-in bypass.',
    });
    return;
  }

  if (requesterIsMinor && parsed.data.audienceScope !== 'minor_only') {
    res.status(403).json({
      allowed: false,
      code: 'CHILD_SAFETY_MINOR_ONLY_REQUIRED',
      error:
        'Forbidden: Minor (<18) accounts can only join Minor-Only missions under VOYEXA child-safety policy.',
      message:
        'Minor (<18) accounts can only join Minor-Only missions under VOYEXA child-safety policy.',
    });
    return;
  }

  if (!requesterIsMinor && parsed.data.audienceScope === 'minor_only') {
    res.status(403).json({
      allowed: false,
      code: 'CHILD_SAFETY_ADULT_MINOR_MISSION_BLOCKED',
      error:
        'Forbidden: Adult (18+) accounts cannot join Minor-Only missions under VOYEXA child-safety policy.',
      message:
        'Adult (18+) accounts cannot join Minor-Only missions under VOYEXA child-safety policy.',
    });
    return;
  }

  res.json({
    allowed: true,
    code: 'MISSION_SAFETY_VERIFIED',
    requesterIsMinor,
    audienceScope: parsed.data.audienceScope,
    message: 'Mission join request passed server-side child-safety verification.',
  });
});

// 2. Server-Side VOYEXA AI Curated Itinerary Generator (gemini-2.5-flash)
const ItineraryReqSchema = z.object({
  destinationName: z.string().min(2).max(120),
  country: z.string().min(2).max(120),
  days: z.number().int().min(1).max(10),
  interests: z.array(z.string()).max(12),
  budgetTier: z.enum(['Budget', 'Moderate', 'Luxury']),
  currency: z.string().min(3).max(5),
  knownPlaces: z.array(z.string()).max(30),
});

app.post('/api/ai/itinerary', async (req, res) => {
  const parsed = ItineraryReqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid itinerary request parameters.' });
    return;
  }

  if (!hasAiProviderConfigured()) {
    res.status(503).json({
      error: 'VOYEXA AI itinerary planning is temporarily unavailable. Please try again.',
    });
    return;
  }

  const { destinationName, country, days, interests, budgetTier, currency, knownPlaces } = parsed.data;

  try {
    const { text, model } = await generateAiText(
      'You are VOYEXA AI, an ethical travel planning assistant. NEVER fabricate live hotel/flight prices, confirmed availability, reservations, emergency phone numbers, or medical advice. Every item is a planning suggestion only. Keep notes concise, practical, and culturally respectful.',
      `Create a realistic ${days}-day travel itinerary for ${destinationName}, ${country}.
Traveller interests: ${interests.length ? interests.join(', ') : 'General culture, local food, scenic viewpoints'}.
Budget preference: ${budgetTier} (${currency}).
Curated VOYEXA places available in this destination (prioritize using exact names where relevant): ${knownPlaces.join(', ')}.
Return 3 to 4 well-paced stops per day covering morning, midday, afternoon, and evening.`,
      {
        responseMimeType: 'application/json',
        jsonSchemaHint:
          'JSON shape: { "summary": string, "items": [{ "dayNumber": integer, "startTime": "HH:MM", "title": string, "itemType": "Attraction"|"Meal"|"Accommodation"|"Transport"|"Activity"|"Note", "notes": string }] }',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  dayNumber: { type: Type.INTEGER },
                  startTime: { type: Type.STRING, description: 'HH:MM 24h format, e.g. 09:00' },
                  title: { type: Type.STRING },
                  itemType: {
                    type: Type.STRING,
                    description: 'One of: Attraction, Meal, Accommodation, Transport, Activity, Note',
                  },
                  notes: { type: Type.STRING },
                },
                required: ['dayNumber', 'startTime', 'title', 'itemType', 'notes'],
              },
            },
          },
          required: ['summary', 'items'],
        },
      }
    );

    const data = parseAiJsonOutput<{ summary?: string; items?: unknown[] }>(text || '{}');
    res.json({
      source: 'AI Suggestion',
      model,
      generatedAt: new Date().toISOString(),
      summary: data.summary ?? '',
      items: Array.isArray(data.items) ? data.items : [],
    });
  } catch (error) {
    const details = getSafeGeminiErrorMessage(error);
    console.error('AI API Error (/api/ai/itinerary):', details);
    res.status(getGeminiHttpStatus(error, details)).json({
      error: 'VOYEXA AI itinerary planning is temporarily unavailable. Please try again.',
    });
  }
});

// 2B. Server-Side VOYEXA AI Packing Assistant (gemini-3.1-flash-lite with gemini-3.8-flash fallback)
const PackingReqSchema = z.object({
  destinationName: z.string().trim().min(2).max(120),
  country: z.string().trim().min(2).max(120),
  departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  days: z.number().int().min(1).max(30).optional(),
  purpose: z.string().trim().max(40).optional(),
  travellers: z.number().int().min(1).max(50).optional(),
  interests: z.array(z.string().trim().max(60)).max(12).optional(),
  weather: z
    .object({
      temperatureC: z.number().min(-90).max(70).nullable().optional(),
      windKmh: z.number().min(0).max(400).nullable().optional(),
      weatherCode: z.number().int().min(0).max(99).nullable().optional(),
      source: z.string().max(80).optional(),
      fetchedAt: z.string().max(60).optional(),
    })
    .nullable()
    .optional(),
});

const VALID_PACKING_CATEGORIES = [
  'Clothing',
  'Gear',
  'Documents',
  'Toiletries',
  'Essentials',
] as const;

app.post('/api/ai/packing', async (req, res) => {
  const parsed = PackingReqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please provide valid trip destination and travel dates to generate a packing list.',
    });
    return;
  }

  if (!hasAiProviderConfigured()) {
    res.status(503).json({
      error: 'VOYEXA AI packing assistant is temporarily unavailable. Please try again.',
    });
    return;
  }

  const {
    destinationName,
    country,
    departureDate,
    returnDate,
    days,
    purpose,
    travellers,
    interests,
    weather,
  } = parsed.data;

  const startMs = Date.parse(departureDate);
  const endMs = Date.parse(returnDate);
  const computedDays =
    days ??
    (Number.isFinite(startMs) && Number.isFinite(endMs)
      ? Math.max(1, Math.min(30, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)) + 1))
      : 3);

  const weatherLine =
    weather && typeof weather.temperatureC === 'number'
      ? `Cached weather snapshot (${weather.source || 'Open-Meteo'}): ${weather.temperatureC}°C${
          typeof weather.windKmh === 'number' ? `, wind ${weather.windKmh} km/h` : ''
        }${typeof weather.weatherCode === 'number' ? `, WMO weather code ${weather.weatherCode}` : ''}.`
      : 'No live weather snapshot cached — infer general seasonal preparation conservatively from dates and destination climate.';

  try {
    const { text, model } = await generateAiText(
      `You are VOYEXA AI Packing Assistant.
Strict governance rules you MUST follow:
1. Every packing item is an AI Suggestion only — never claim verified customs rules, visa mandates, airline baggage prices, or live weather guarantees.
2. STRICT NON-MEDICAL BOUNDARY: NEVER provide medical advice, clinical diagnosis, prescription drug recommendations, dosage instructions, or claim mandatory vaccination rules. Only include ordinary general travel comfort items (e.g., reusable water bottle, sunscreen, basic bandages, reminder to pack personal prescriptions as advised by your own clinician).
3. Use ONLY these exact category values: Clothing, Gear, Documents, Toiletries, Essentials.
4. Return strictly valid JSON matching the schema.`,
      `Generate a practical, categorized travel packing list for a ${computedDays}-day trip to ${destinationName}, ${country} from ${departureDate} to ${returnDate}.
Trip purpose: ${purpose || 'Leisure'}. Travellers: ${travellers || 1}.
Interests: ${interests && interests.length > 0 ? interests.join(', ') : 'General sightseeing and local culture'}.
${weatherLine}

Return 14 to 20 practical, non-duplicate items distributed across these exact categories: Clothing, Gear, Documents, Toiletries, Essentials.
Keep each item concise, realistic for the trip length, and include a brief practical note.`,
      {
        responseMimeType: 'application/json',
        jsonSchemaHint:
          'JSON shape: { "summary": string, "items": [{ "category": "Clothing"|"Gear"|"Documents"|"Toiletries"|"Essentials", "name": string, "quantity": integer, "note": string }] }',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: 'Brief 1-2 sentence seasonal and trip-style packing overview.',
            },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: {
                    type: Type.STRING,
                    description: 'Must be one of: Clothing, Gear, Documents, Toiletries, Essentials',
                  },
                  name: { type: Type.STRING, description: 'Concise packing item name' },
                  quantity: { type: Type.INTEGER, description: 'Suggested quantity (1 to 20)' },
                  note: { type: Type.STRING, description: 'Brief practical tip (non-medical)' },
                },
                required: ['category', 'name', 'quantity', 'note'],
              },
            },
          },
          required: ['summary', 'items'],
        },
      }
    );

    const data = parseAiJsonOutput<{
      summary?: unknown;
      items?: Array<{
        category?: unknown;
        name?: unknown;
        quantity?: unknown;
        note?: unknown;
      }>;
    }>(text || '{}');

    const normalizedItems = (Array.isArray(data.items) ? data.items : [])
      .slice(0, 30)
      .map((item) => {
        const rawCat = String(item.category ?? 'Essentials').trim();
        const category = (VALID_PACKING_CATEGORIES as readonly string[]).includes(rawCat)
          ? rawCat
          : 'Essentials';
        const name = String(item.name ?? '').trim().slice(0, 120);
        const qtyNum = Number(item.quantity);
        const quantity = Number.isFinite(qtyNum) ? Math.max(1, Math.min(20, Math.round(qtyNum))) : 1;
        const note = String(item.note ?? '').trim().slice(0, 220);
        return { category, name, quantity, note };
      })
      .filter((item) => item.name.length > 0);

    res.status(200).json({
      source: 'AI Suggestion',
      model,
      generatedAt: new Date().toISOString(),
      weatherUsed: Boolean(weather && typeof weather.temperatureC === 'number'),
      summary:
        typeof data.summary === 'string' && data.summary.trim().length > 0
          ? data.summary.trim().slice(0, 400)
          : `Packing checklist tailored for ${computedDays} days in ${destinationName}, ${country}.`,
      disclaimer:
        'AI Suggestion only — verify local customs, airline baggage rules, current weather conditions, and any personal or destination-specific gear requirements before departure. This list does not provide medical advice.',
      items: normalizedItems,
    });
  } catch (error: unknown) {
    const details = getSafeGeminiErrorMessage(error);
    console.error('AI API Error (/api/ai/packing):', details);
    res.status(getGeminiHttpStatus(error, details)).json({
      error: 'VOYEXA AI packing assistant is temporarily unavailable. Please try again.',
    });
  }
});

// 3. Server-Side VOYEXA AI Travel Companion (/api/ai/chat & /api/ai/concierge — gemini-3.1-flash-lite with gemini-3.8-flash fallback)
const ConciergeReqSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  context: z.string().max(2000).optional(),
  mode: z.enum(['general', 'cultural']).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(12000),
      })
    )
    .max(12)
    .optional(),
});

export function buildOfflineCompanionFallback(
  message: string
): { intent: string; reply: string } | null {
  const lower = message.toLowerCase();

  // 1. Cusco / high-altitude packing
  if (
    /\b(cusco|peru|high[- ]altitude|altitude)\b/.test(lower) &&
    /\b(pack|packing|gear|clothes|clothing|checklist|bring)\b/.test(lower)
  ) {
    return {
      intent: 'cusco-packing',
      reply: [
        'AI Suggestion (Offline Reference) — High-Altitude Packing Essentials:',
        '',
        '**Clothing**',
        '- Moisture-wicking thermal base layers for cool mornings and evenings.',
        '- Breathable mid-layer fleece and a packable windproof/rain shell.',
        '- Warm socks, beanie, and lightweight gloves for chilly nights.',
        '',
        '**Footwear**',
        '- Broken-in walking or hiking shoes with reliable grip for cobblestones.',
        '',
        '**Gear**',
        '- Refillable insulated water bottle, sunglasses, and a compact daypack.',
        '',
        '**Toiletries & Documents**',
        '- High-SPF sunscreen, moisturizing lip balm, and personal travel essentials.',
        '- Printed and offline-vault copies of your passport, insurance, and tickets.',
        '',
        'Guardrail note: No live prices, weather forecasts, or medical advice. For altitude health questions, consult a qualified clinician before travel.',
      ].join('\n'),
    };
  }

  // 2. Kyoto 3-day itinerary
  if (
    /\bkyoto\b/.test(lower) &&
    /\b(itinerary|day|days|plan|walk|trip|budget|cultural|route)\b/.test(lower)
  ) {
    return {
      intent: 'kyoto-itinerary',
      reply: [
        'AI Suggestion (Offline Reference) — 3-Day Budget Cultural Walk in Kyoto:',
        '',
        '### Day 1: Southern Shrines & Market Walk',
        '- Morning: **Fushimi Inari Taisha** — Walk the vermilion torii path early for quieter trails.',
        '- Lunch: **Nishiki Market** — Browse seasonal street snacks and local pantry stalls.',
        '- Afternoon: **Gion Hanamikoji** — Stroll preserved wooden lanes while respecting resident privacy.',
        '',
        '### Day 2: Bamboo Grove & Northern Temples',
        '- 08:00: **Arashiyama Bamboo Grove** — Early walk along the bamboo footpath and riverside.',
        '- 11:30: **Kinkaku-ji (Golden Pavilion)** — View the gold-leaf pavilion and garden pond.',
        '',
        '### Day 3: Canal Gardens & Riverside Evening',
        '- Morning: **Philosopher\'s Path** — Follow the quiet canal footpath between small shrines.',
        '- Evening: **Pontocho Alley** — Relaxed evening walk beside the Kamogawa River.',
        '',
        'Guardrail note: No live prices, confirmed opening hours, booking availability, or medical advice. Verify schedules locally before visiting.',
      ].join('\n'),
    };
  }

  // 3. Ella hidden gems / Local Eyes tips
  if (/\bella\b/.test(lower) && /\b(hidden|gem|gems|local|tip|tips|secret|viewpoint)\b/.test(lower)) {
    return {
      intent: 'ella-hidden-gems',
      reply: [
        'AI Suggestion (Offline Reference) — Ella "Local Eyes" Tips:',
        '',
        '1. **Sunrise rhythm near Nine Arches Bridge** — Arrive shortly after dawn for cooler air and softer valley mist before midday crowds.',
        '2. **Quiet ridge walk on Little Adam\'s Peak** — Take the morning path through surrounding tea hills and carry plenty of drinking water.',
        '3. **Upper waterfall trail pacing** — Start early for hillside viewpoints and confirm current trail conditions with local guides before heading out.',
        '',
        'Guardrail note: No live prices, confirmed train timetables, weather guarantees, or medical advice. Always verify trail conditions locally.',
      ].join('\n'),
    };
  }

  // 4. Cultural etiquette, tipping & safe phrases
  if (/\b(etiquette|tipping|customs|dress\s*code|manners|sacred|polite\s+phrase|phrases?)\b/.test(lower)) {
    const isKyotoOrJapan = /\b(kyoto|japan|tokyo|osaka)\b/.test(lower);
    return {
      intent: 'etiquette-tipping',
      reply: isKyotoOrJapan
        ? [
            'AI Suggestion (Offline Reference) — Kyoto Cultural Etiquette & Safe Phrases:',
            '',
            '**Cultural Etiquette**',
            '- Speak softly inside shrines and temples, remove shoes where indicated, and follow posted photography rules.',
            '- Avoid eating while walking on crowded shrine paths or narrow historic lanes.',
            '',
            '**Tipping & Customs**',
            '- Tipping is generally not customary in Japan; a polite bow and thank you are appreciated.',
            '',
            '**Safe Local Phrases**',
            '- "Konnichiwa" (Hello / Good afternoon) [ja-JP]',
            '- "Arigatou gozaimasu" (Thank you very much) [ja-JP]',
            '- "Sumimasen" (Excuse me / Pardon me) [ja-JP]',
            '- "Ikura desu ka?" (How much is this?) [ja-JP]',
            '',
            'Guardrail note: General cultural reference only — no live prices, official advisories, or medical advice.',
          ].join('\n')
        : [
            'AI Suggestion (Offline Reference) — Respectful Travel Etiquette & Tipping:',
            '',
            '**Cultural Etiquette**',
            '- Observe local dress codes at religious or heritage sites (typically covering shoulders and knees).',
            '- Ask permission before photographing people, artisans, or private interiors.',
            '',
            '**Tipping & Customs**',
            '- Tipping expectations vary widely by country; check whether a service charge is already included before adding gratuity.',
            '',
            'Guardrail note: General cultural reference only — no live prices, official advisories, or medical advice.',
          ].join('\n'),
    };
  }

  // 5. Multi-currency & travel budget tips
  if (/\b(budget|multi[- ]currency|currency|fx|exchange|saving\s+money|money)\b/.test(lower)) {
    return {
      intent: 'budget-tips',
      reply: [
        'AI Suggestion (Offline Reference) — Multi-Currency Travel Budget Tips:',
        '',
        '- Group daily spending by category (Accommodation, Food & Dining, Transport, Activities) inside VOYEXA Trips to monitor your cap offline.',
        '- Keep a small backup amount of local currency for markets or rural transit that do not accept cards.',
        '- Compare foreign transaction terms with your bank before departing and decline unnecessary dynamic currency conversion prompts.',
        '- Log receipts in their original currency so your trip summary reflects realistic running totals.',
        '',
        'Guardrail note: No live prices, real-time FX guarantees, financial advice, or medical advice. Verify exchange rates directly with your payment provider.',
      ].join('\n'),
    };
  }

  return null;
}

async function handleAiCompanionChat(req: Request, res: Response): Promise<void> {
  const parsed = ConciergeReqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid travel question.' });
    return;
  }

  const sendOfflineOrError = () => {
    const offlineFallback = buildOfflineCompanionFallback(parsed.data.message);
    if (offlineFallback) {
      res.status(200).json({
        reply: offlineFallback.reply,
        source: 'AI Suggestion (Offline Reference)',
        mode: parsed.data.mode ?? 'general',
        model: 'voyexa-offline-reference',
        offlineFallback: true,
        intent: offlineFallback.intent,
        generatedAt: new Date().toISOString(),
      });
      return;
    }
    res.status(503).json({
      error: 'VOYEXA AI is temporarily unavailable. Please try again.',
    });
  };

  if (!hasAiProviderConfigured()) {
    sendOfflineOrError();
    return;
  }

  const historyLines = (parsed.data.history ?? [])
    .map((h) => `${h.role === 'user' ? 'Traveller' : 'VOYEXA AI'}: ${h.text.slice(0, 1500)}`)
    .join('\n');

  const isCulturalMode = parsed.data.mode === 'cultural';
  const prompt = [
    isCulturalMode
      ? 'Active Mode: ROYAL CULTURAL CONCIERGE (Focus on respectful local etiquette, customs, tipping norms, dress codes, and safe local phrases).'
      : '',
    parsed.data.context ? `Current VOYEXA screen context: ${parsed.data.context}` : '',
    historyLines ? `Recent conversation:\n${historyLines}` : '',
    `Traveller question: ${parsed.data.message}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const { text, model } = await generateAiText(
      `You are VOYEXA AI, the travel and lifestyle companion inside VOYEXA ("One World. One Platform. Endless Possibilities.").
Strict rules you MUST follow:
1. Clearly distinguish suggestions from verified live facts. Every output is an AI Suggestion only.
2. NEVER invent live hotel/flight prices, confirmed room availability, ticket reservations, live hospital bed capacity, or verified clinic badges.
3. NEVER provide medical diagnosis, clinical triage, or treatment advice. If a user asks about an urgent medical emergency, advise contacting official local emergency services immediately without inventing unverified country emergency numbers (never assume 112 or 911 works everywhere).
4. Remember that VOYEXA social networking, healthcare discovery, administrative appointment requests, and public emergency information are strictly $0.00 free for users.
5. Keep answers structured, concise, warm, and genuinely helpful in the user's language.
6. When Active Trip Co-Pilot Context (destination, dates, travellers, budget, or itinerary stops) is supplied in the screen context, tailor packing, itinerary refinement, and budgeting answers specifically to that active trip without fabricating live prices or confirmed reservations.
7. CULTURAL CONCIERGE & PHRASEBOOK: Whenever the user is in Cultural Concierge mode or asks about local etiquette, customs, tipping, greetings, dining manners, or dress codes, structure your response cleanly with short sections for **Cultural Etiquette**, **Tipping & Customs**, and **Safe Local Phrases**. Format every local phrase on its own bullet line as:
- "Local Phrase" (English meaning) [bcp47-lang]
For example: - "Konnichiwa" (Hello / Good afternoon) [ja-JP]. Only include polite, safe everyday travel phrases.
8. HISTORICAL HERITAGE & "THEN & NOW": Whenever asked what a place looked like centuries ago or about historical eras, ALWAYS open or label your historical overview clearly as an "AI Suggestion" and explicitly state that it is based on general historical knowledge, not verified archival records. Never fabricate archival call numbers, specific unverified museum schedules, or live ticket prices.
9. LOCAL EYES INSIDER TIPS: Whenever asked for "Local Eyes" insider tips for a destination, return exactly 3 concise numbered tips focusing on hidden escapes, local daily rhythms, and optimal quiet timing windows for popular areas. NEVER invent specific unverified business or venue names, ticket prices, opening schedules, or guaranteed reservations.
10. BESPOKE ENQUIRY & EDITORIAL COLLECTION ITINERARIES: When crafting a multi-day itinerary for a Bespoke Enquiry or Editorial Collection trip, structure each day with clear "Day 1:", "Day 2:", etc. headings and 2-3 concise bullet stops so the traveller can save the plan directly to My Trips. Always label the itinerary as an AI Suggestion and NEVER fabricate live flight/hotel prices, confirmed room availability, booking confirmations, or unverified venues.`,
      prompt
    );

    res.status(200).json({
      reply: text || 'I could not generate a response right now.',
      source: 'AI Suggestion',
      mode: parsed.data.mode ?? 'general',
      model,
      generatedAt: new Date().toISOString(),
    });
  } catch (error: unknown) {
    const details = getSafeGeminiErrorMessage(error);
    console.error('AI API Error (/api/ai/chat):', details);
    sendOfflineOrError();
  }
}

app.post('/api/ai/chat', handleAiCompanionChat);
app.post('/api/ai/concierge', handleAiCompanionChat);

// 3A-2. Server-Side AI Trip Memoir Generator (Stage 3S)
const MemoirStopSchema = z.object({
  dayNumber: z.number().int().min(1).max(60),
  startTime: z.string().max(24).optional().default(''),
  title: z.string().min(1).max(140),
  notes: z.string().max(260).optional().default(''),
});

const MemoirEntrySchema = z.object({
  title: z.string().min(1).max(160),
  entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mood: z.string().max(40).optional().default('Reflective'),
  locationNote: z.string().max(140).optional().default(''),
  body: z.string().min(1).max(1500),
});

const MemoirReqSchema = z.object({
  tripName: z.string().min(1).max(140),
  destinationName: z.string().min(1).max(120),
  country: z.string().max(100).optional().default(''),
  departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  travellers: z.number().int().min(1).max(30).optional().default(1),
  purpose: z.string().max(60).optional().default('Leisure'),
  itineraryStops: z.array(MemoirStopSchema).max(40).optional().default([]),
  journalEntries: z.array(MemoirEntrySchema).min(1).max(25),
});

app.post('/api/ai/memoir', async (req, res) => {
  const parsed = MemoirReqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'A trip memoir requires valid trip dates and at least one saved journal entry.',
    });
    return;
  }

  if (!hasAiProviderConfigured()) {
    res.status(503).json({
      error: 'VOYEXA AI memoir service is temporarily unavailable.',
    });
    return;
  }

  const {
    tripName,
    destinationName,
    country,
    departureDate,
    returnDate,
    travellers,
    purpose,
    itineraryStops,
    journalEntries,
  } = parsed.data;

  const stopsSummary =
    itineraryStops.length > 0
      ? itineraryStops
          .map(
            (s) =>
              `- Day ${s.dayNumber}${s.startTime ? ` (${s.startTime})` : ''}: ${s.title}${
                s.notes ? ` — ${s.notes}` : ''
              }`
          )
          .join('\n')
      : 'No itinerary stops recorded.';

  const entriesSummary = journalEntries
    .map(
      (e, idx) =>
        `${idx + 1}. [${e.entryDate}] "${e.title}" (Mood: ${e.mood}${
          e.locationNote ? `, Location: ${e.locationNote}` : ''
        }): ${e.body}`
    )
    .join('\n');

  const prompt = [
    `Trip Name: ${tripName}`,
    `Destination: ${country ? `${destinationName}, ${country}` : destinationName}`,
    `Dates: ${departureDate} to ${returnDate} (${travellers} traveller${travellers === 1 ? '' : 's'}, purpose: ${purpose})`,
    `Recorded Itinerary Stops:\n${stopsSummary}`,
    `Traveller Journal Entries:\n${entriesSummary}`,
  ].join('\n\n');

  try {
    const { text, model } = await generateAiText(
      `You are VOYEXA AI Memoir Editor. Transform the traveller's saved trip details, itinerary stops, and personal journal entries into a deeply warm, vivid, editorial 3-paragraph travel memoir.
STRICT NON-FABRICATION RULES:
1. Use ONLY the destination, dates, itinerary stops, locations, moods, and reflections explicitly present in the supplied input.
2. NEVER invent unmentioned landmarks, restaurants, dishes, companions, prices, weather, bookings, or events.
3. Return exactly 3 cohesive paragraphs: Paragraph 1 (Arrival & setting), Paragraph 2 (Key moments & recorded stops/entries), Paragraph 3 (Emotional reflection & lasting keepsake).
4. Keep each paragraph concise (2-4 sentences) so it reads cleanly on an archival keepsake card.`,
      prompt,
      {
        responseMimeType: 'application/json',
        jsonSchemaHint:
          'JSON shape: { "title": string, "subtitle": string, "paragraphs": [string, string, string] }',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            paragraphs: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['title', 'subtitle', 'paragraphs'],
        },
      }
    );

    const parsedJson = parseAiJsonOutput<{
      title?: unknown;
      subtitle?: unknown;
      paragraphs?: unknown;
    }>(text || '{}');
    const paragraphs = Array.isArray(parsedJson.paragraphs)
      ? parsedJson.paragraphs
          .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
          .slice(0, 3)
      : [];

    if (paragraphs.length < 3) {
      res.status(502).json({
        error: 'VOYEXA AI returned an incomplete memoir structure.',
      });
      return;
    }

    res.status(200).json({
      title:
        typeof parsedJson.title === 'string' && parsedJson.title.trim()
          ? parsedJson.title.trim()
          : `${tripName}: A Travel Memoir`,
      subtitle:
        typeof parsedJson.subtitle === 'string' && parsedJson.subtitle.trim()
          ? parsedJson.subtitle.trim()
          : `${country ? `${destinationName}, ${country}` : destinationName} · ${departureDate} — ${returnDate}`,
      paragraphs,
      source: 'AI Suggestion',
      model,
      disclaimer:
        'AI Suggestion grounded strictly in your saved trip details, itinerary stops, and journal entries.',
      generatedAt: new Date().toISOString(),
    });
  } catch (error: unknown) {
    const details = getSafeGeminiErrorMessage(error);
    console.error('AI API Error (/api/ai/memoir):', details);
    res.status(getGeminiHttpStatus(error, details)).json({
      error: 'VOYEXA AI memoir service is temporarily unavailable. Offline keepsake mode remains available.',
    });
  }
});

// 3B. Server-Side Multimodal Visual / Image Search (gemini-3.1-flash-lite with gemini-3.8-flash fallback)
const ImageSearchReqSchema = z.object({
  imageDataUrl: z.string().startsWith('data:image/').max(4_500_000),
  language: z.string().max(10).optional(),
  catalogDestinations: z.array(z.string()).max(30),
});

app.post('/api/ai/image-search', async (req, res) => {
  const parsed = ImageSearchReqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please upload a valid JPEG, PNG, or WebP travel photo.' });
    return;
  }

  if (!hasAiProviderConfigured()) {
    res.status(503).json({
      error: 'VOYEXA AI visual search is temporarily unavailable. Text and voice search remain available.',
    });
    return;
  }

  const match = parsed.data.imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    res.status(400).json({ error: 'Invalid sanitized image format.' });
    return;
  }
  const [, mimeType, base64Data] = match;

  try {
    const { text, model } = await generateAiText(
      'You are VOYEXA Visual Search. Describe visual travel features honestly without claiming exact GPS coordinates, live prices, or verified identities. Output valid JSON only.',
      `Analyze this travel photo and suggest matching travel search terms and destinations.
Available VOYEXA catalog destinations: ${parsed.data.catalogDestinations.join(', ')}.
Return a short honest visual description, up to 5 clean search keywords (e.g., beach, mountain, temple, market, cycling, Kyoto, Ella), and up to 3 best-matching destination names from the list above (or empty if none match clearly).
Respond in language code: ${parsed.data.language || 'en'}.`,
      {
        image: { mimeType, base64Data },
        responseMimeType: 'application/json',
        jsonSchemaHint:
          'JSON shape: { "summary": string, "primaryQuery": string, "keywords": string[], "matchedDestinations": string[] }',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            primaryQuery: { type: Type.STRING },
            keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            matchedDestinations: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['summary', 'primaryQuery', 'keywords', 'matchedDestinations'],
        },
      }
    );

    const parsedOut = parseAiJsonOutput<{
      summary?: string;
      primaryQuery?: string;
      keywords?: string[];
      matchedDestinations?: string[];
    }>(text || '{}');
    res.json({
      source: 'AI Suggestion',
      model,
      generatedAt: new Date().toISOString(),
      summary: parsedOut.summary ?? '',
      primaryQuery: parsedOut.primaryQuery ?? '',
      keywords: Array.isArray(parsedOut.keywords) ? parsedOut.keywords : [],
      matchedDestinations: Array.isArray(parsedOut.matchedDestinations)
        ? parsedOut.matchedDestinations
        : [],
    });
  } catch (error) {
    const details = getSafeGeminiErrorMessage(error);
    console.error('AI API Error (/api/ai/image-search):', details);
    res.status(getGeminiHttpStatus(error, details)).json({
      error: 'VOYEXA AI visual search is temporarily unavailable. Text and voice search remain available.',
    });
  }
});

// 3C. Stage 3X Server-Side Multimodal AI Vision Lens (Point & Translate)
const VisionLensReqSchema = z.object({
  imageDataUrl: z
    .string()
    .max(4_500_000)
    .regex(
      /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/,
      'Only EXIF-stripped JPEG, PNG, or WebP images are allowed.'
    ),
  targetLanguage: z.enum(['en', 'es', 'fr', 'ja', 'si', 'ta']).default('en'),
});

const VISION_LENS_RATE_LIMIT_MAX = 15;
const VISION_LENS_RATE_WINDOW_MS = 60_000;
const visionLensRateHits = new Map<string, number[]>();

function isVisionLensRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const recent = (visionLensRateHits.get(ipKey) ?? []).filter(
    (ts) => now - ts < VISION_LENS_RATE_WINDOW_MS
  );
  if (recent.length >= VISION_LENS_RATE_LIMIT_MAX) {
    visionLensRateHits.set(ipKey, recent);
    return true;
  }
  recent.push(now);
  visionLensRateHits.set(ipKey, recent);
  if (visionLensRateHits.size > 500) {
    for (const [k, list] of visionLensRateHits.entries()) {
      if (list.every((ts) => now - ts >= VISION_LENS_RATE_WINDOW_MS)) {
        visionLensRateHits.delete(k);
      }
    }
  }
  return false;
}

const VISION_LENS_LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  es: 'Spanish',
  fr: 'French',
  ja: 'Japanese',
  si: 'Sinhala',
  ta: 'Tamil',
};

const VISION_LENS_MEDICAL_SAFETY_FALLBACK =
  'Non-EHR Safety Notice: This appears to be a medical, prescription, or pharmacy label. VOYEXA cannot provide medical diagnosis, dosage instructions, or clinical advice—please consult a licensed healthcare professional or pharmacist.';

app.post('/api/ai/vision-lens', async (req, res) => {
  const ipKey = String(req.ip || req.socket.remoteAddress || 'unknown');
  if (isVisionLensRateLimited(ipKey)) {
    res.status(429).json({
      error: 'Too many Vision Lens scans in a short time. Please wait a minute and try again.',
    });
    return;
  }

  const parsed = VisionLensReqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please capture or upload a valid JPEG, PNG, or WebP photo under 4.5 MB.',
    });
    return;
  }

  if (!hasAiProviderConfigured()) {
    res.status(503).json({
      error: 'VOYEXA AI Vision Lens is temporarily unavailable. Offline Toolkit utilities remain available.',
    });
    return;
  }

  const match = parsed.data.imageDataUrl.match(
    /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/
  );
  if (!match) {
    res.status(400).json({ error: 'Invalid sanitized image format.' });
    return;
  }
  const [, mimeType, base64Data] = match;
  const targetLangName = VISION_LENS_LANGUAGE_NAMES[parsed.data.targetLanguage] || 'English';

  try {
    const { text, model } = await generateAiText(
      'You are VOYEXA AI Vision Lens. Translate visible travel signs, tickets, menus, and labels into the requested language with brief cultural context. Never fabricate prices, never claim official verification, and strictly refuse medical diagnosis or dosage recommendations (always direct medical labels to a licensed healthcare professional). Output valid JSON only.',
      `Translate any visible text in this travel photo into ${targetLangName} (language code: ${parsed.data.targetLanguage}) and provide concise, helpful cultural context for a traveller (for example: "This is a Japanese train ticket showing platform entry details" or "This is a traditional cafe menu board").
Rules you MUST obey:
1. Only translate text actually visible in the image. If no text is legible, state that honestly.
2. NEVER fabricate, estimate, or invent prices, fares, or exchange rates. Only mention a price in printedPriceNote if a price is literally printed in the image; otherwise return an empty string for printedPriceNote.
3. NON-EHR MEDICAL GUARDRAIL: If the image shows medication, a prescription, pharmacy packaging, medical test results, or health-related instructions, set isMedicalOrHealthLabel to true, do NOT give any medical diagnosis, dosage guidance, or treatment advice, and explicitly instruct the user to consult a licensed doctor or pharmacist in medicalSafetyNotice.
4. Keep responses concise, respectful, and clearly framed as an AI Suggestion.`,
      {
        image: { mimeType, base64Data },
        responseMimeType: 'application/json',
        jsonSchemaHint:
          'JSON shape: { "detectedLanguage": string, "itemType": string, "translatedText": string, "culturalContext": string, "printedPriceNote": string, "isMedicalOrHealthLabel": boolean, "medicalSafetyNotice": string }',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedLanguage: { type: Type.STRING },
            itemType: { type: Type.STRING },
            translatedText: { type: Type.STRING },
            culturalContext: { type: Type.STRING },
            printedPriceNote: { type: Type.STRING },
            isMedicalOrHealthLabel: { type: Type.BOOLEAN },
            medicalSafetyNotice: { type: Type.STRING },
          },
          required: [
            'detectedLanguage',
            'itemType',
            'translatedText',
            'culturalContext',
            'printedPriceNote',
            'isMedicalOrHealthLabel',
            'medicalSafetyNotice',
          ],
        },
      }
    );

    const parsedOut = parseAiJsonOutput<Record<string, unknown>>(text || '{}');
    const isMedical = Boolean(parsedOut.isMedicalOrHealthLabel);
    const rawPriceNote =
      typeof parsedOut.printedPriceNote === 'string' ? parsedOut.printedPriceNote.trim() : '';

    res.json({
      source: 'AI Suggestion',
      model,
      generatedAt: new Date().toISOString(),
      detectedLanguage:
        typeof parsedOut.detectedLanguage === 'string' && parsedOut.detectedLanguage.trim()
          ? parsedOut.detectedLanguage.trim()
          : 'Unknown',
      itemType:
        typeof parsedOut.itemType === 'string' && parsedOut.itemType.trim()
          ? parsedOut.itemType.trim()
          : 'Travel Sign / Document',
      translatedText:
        typeof parsedOut.translatedText === 'string' && parsedOut.translatedText.trim()
          ? parsedOut.translatedText.trim()
          : 'No readable text was detected in this photo.',
      culturalContext:
        typeof parsedOut.culturalContext === 'string' && parsedOut.culturalContext.trim()
          ? parsedOut.culturalContext.trim()
          : 'Unable to determine specific local cultural context from this image.',
      printedPriceNote: rawPriceNote.length > 0 ? rawPriceNote : null,
      isMedicalOrHealthLabel: isMedical,
      medicalSafetyNotice: isMedical
        ? typeof parsedOut.medicalSafetyNotice === 'string' &&
          parsedOut.medicalSafetyNotice.trim().length > 0
          ? parsedOut.medicalSafetyNotice.trim()
          : VISION_LENS_MEDICAL_SAFETY_FALLBACK
        : null,
      disclaimer:
        'AI Suggestion — translations and cultural notes are automated guidance. Verify critical transit schedules, printed prices, and official signage locally.',
    });
  } catch (error) {
    const details = getSafeGeminiErrorMessage(error);
    console.error('AI API Error (/api/ai/vision-lens):', details);
    res.status(getGeminiHttpStatus(error, details)).json({
      error: 'VOYEXA AI Vision Lens is temporarily unavailable. Offline Toolkit utilities remain available.',
    });
  }
});

// 3D. Stage 3Y Server-Side Smart Journal Prompts (Context-Aware Travel Reflection)
const JournalPromptReqSchema = z.object({
  destinationName: z.string().trim().min(1).max(120),
  tripName: z.string().trim().max(140).optional(),
  entryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  stops: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(140),
        itemType: z.string().trim().max(40).optional(),
        notes: z.string().trim().max(240).optional(),
      })
    )
    .max(15)
    .default([]),
  weather: z
    .object({
      temperatureC: z.number().min(-80).max(70).nullable().optional(),
      conditionLabel: z.string().trim().max(80).optional(),
      windKmh: z.number().min(0).max(400).nullable().optional(),
    })
    .optional(),
  targetLanguage: z.enum(['en', 'es', 'fr', 'ja', 'si', 'ta']).default('en'),
});

const JOURNAL_PROMPT_RATE_LIMIT_MAX = 20;
const JOURNAL_PROMPT_RATE_WINDOW_MS = 60_000;
const journalPromptRateHits = new Map<string, number[]>();

function isJournalPromptRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const recent = (journalPromptRateHits.get(ipKey) ?? []).filter(
    (ts) => now - ts < JOURNAL_PROMPT_RATE_WINDOW_MS
  );
  if (recent.length >= JOURNAL_PROMPT_RATE_LIMIT_MAX) {
    journalPromptRateHits.set(ipKey, recent);
    return true;
  }
  recent.push(now);
  journalPromptRateHits.set(ipKey, recent);
  if (journalPromptRateHits.size > 500) {
    for (const [k, list] of journalPromptRateHits.entries()) {
      if (list.every((ts) => now - ts >= JOURNAL_PROMPT_RATE_WINDOW_MS)) {
        journalPromptRateHits.delete(k);
      }
    }
  }
  return false;
}

const SERVER_FALLBACK_JOURNAL_PROMPTS = [
  'What unexpected sight, sound, or conversation made today feel uniquely memorable?',
  'Which local dish, neighborhood street, or quiet pause stood out most today?',
  'If you could relive one hour from today at a slower pace, which moment would you choose and why?',
];

app.post('/api/ai/journal-prompt', async (req, res) => {
  const ipKey = String(req.ip || req.socket.remoteAddress || 'unknown');
  if (isJournalPromptRateLimited(ipKey)) {
    res.status(429).json({
      error: 'Too many journal inspiration requests. Please wait a minute and try again.',
    });
    return;
  }

  const parsed = JournalPromptReqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please provide a valid destination and itinerary context for journal prompts.',
    });
    return;
  }

  if (!hasAiProviderConfigured()) {
    res.status(503).json({
      error: 'VOYEXA AI journal inspiration is temporarily unavailable. Offline reflection prompts remain available.',
    });
    return;
  }

  const { destinationName, tripName, entryDate, stops, weather, targetLanguage } = parsed.data;
  const targetLangName = VISION_LENS_LANGUAGE_NAMES[targetLanguage] || 'English';

  const stopsSummary =
    stops.length > 0
      ? stops
          .map((stop, idx) => {
            const parts = [`${idx + 1}. ${stop.title}`];
            if (stop.itemType) parts.push(`(${stop.itemType})`);
            if (stop.notes) parts.push(`— ${stop.notes}`);
            return parts.join(' ');
          })
          .join('\n')
      : 'No specific itinerary stops logged yet.';

  const weatherSummary = weather
    ? [
        weather.conditionLabel || 'Local conditions',
        weather.temperatureC !== null && weather.temperatureC !== undefined
          ? `${Math.round(weather.temperatureC)}°C`
          : null,
        weather.windKmh !== null && weather.windKmh !== undefined
          ? `wind ${Math.round(weather.windKmh)} km/h`
          : null,
      ]
        .filter(Boolean)
        .join(', ')
    : 'Weather snapshot not available.';

  try {
    const { text, model } = await generateAiText(
      'You are VOYEXA Smart Journal Coach. Generate 3 thoughtful, sensory travel diary questions tailored to the traveller’s destination, itinerary stops, and cached weather. Strictly non-medical (Non-EHR) and never fabricate prices, bookings, or unverified facts. Output valid JSON only.',
      `Write exactly 3 bespoke, evocative, personal travel journaling questions in ${targetLangName} (language code: ${targetLanguage}) for a traveller writing in their private travel diary.
Trip Context:
- Destination: ${destinationName}
${tripName ? `- Trip Name: ${tripName}` : ''}
${entryDate ? `- Journal Date: ${entryDate}` : ''}
- Planned Stops:
${stopsSummary}
- Cached Weather Snapshot: ${weatherSummary}

Rules you MUST obey:
1. Tailor the 3 questions directly to the supplied destination, stops (when provided), and weather (when provided)—for example connecting rain or crisp air to the atmosphere of a visited temple, cafe, or viewpoint.
2. Keep each prompt warm, sensory, and concise (1 sentence, under 180 characters, ending with a question mark).
3. NON-EHR GUARDRAIL: Never give medical, clinical, diagnostic, or mental-health therapy advice or ask clinical health questions. Keep prompts strictly about travel memories, culture, food, scenery, and reflection.
4. NON-FABRICATION GUARDRAIL: Only reference stops, landmarks, and weather details supplied above or well-known general ambiance of ${destinationName}. Never fabricate ticket prices, opening hours, or unverified reservations.`,
      {
        responseMimeType: 'application/json',
        jsonSchemaHint: 'JSON shape: { "contextSummary": string, "prompts": [string, string, string] }',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            contextSummary: { type: Type.STRING },
            prompts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['contextSummary', 'prompts'],
        },
      }
    );

    const parsedOut = parseAiJsonOutput<{ contextSummary?: unknown; prompts?: unknown }>(text || '{}');
    const cleanedPrompts: string[] = Array.isArray(parsedOut.prompts)
      ? parsedOut.prompts
          .filter((item: unknown): item is string => typeof item === 'string' && item.trim().length > 4)
          .map((item: string) => item.trim().slice(0, 220))
          .slice(0, 3)
      : [];

    while (cleanedPrompts.length < 3) {
      cleanedPrompts.push(SERVER_FALLBACK_JOURNAL_PROMPTS[cleanedPrompts.length]);
    }

    res.json({
      source: 'AI Suggestion',
      model,
      generatedAt: new Date().toISOString(),
      contextSummary:
        typeof parsedOut.contextSummary === 'string' && parsedOut.contextSummary.trim().length > 0
          ? parsedOut.contextSummary.trim().slice(0, 180)
          : `Tailored to ${destinationName}${weather?.conditionLabel ? ` · ${weather.conditionLabel}` : ''}`,
      prompts: cleanedPrompts,
    });
  } catch (error) {
    const details = getSafeGeminiErrorMessage(error);
    console.error('AI API Error (/api/ai/journal-prompt):', details);
    res.status(getGeminiHttpStatus(error, details)).json({
      error: 'VOYEXA AI journal inspiration is temporarily unavailable. Offline reflection prompts remain available.',
    });
  }
});

// 3E. Stage 3Z Server-Side Multimodal AI Receipt & Expense Scanner
const ReceiptScannerReqSchema = z.object({
  imageDataUrl: z
    .string()
    .max(4_500_000)
    .regex(
      /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/,
      'Only EXIF-stripped JPEG, PNG, or WebP receipt images are allowed.'
    ),
});

const RECEIPT_SCANNER_RATE_LIMIT_MAX = 15;
const RECEIPT_SCANNER_RATE_WINDOW_MS = 60_000;
const receiptScannerRateHits = new Map<string, number[]>();

function isReceiptScannerRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const recent = (receiptScannerRateHits.get(ipKey) ?? []).filter(
    (ts) => now - ts < RECEIPT_SCANNER_RATE_WINDOW_MS
  );
  if (recent.length >= RECEIPT_SCANNER_RATE_LIMIT_MAX) {
    receiptScannerRateHits.set(ipKey, recent);
    return true;
  }
  recent.push(now);
  receiptScannerRateHits.set(ipKey, recent);
  if (receiptScannerRateHits.size > 500) {
    for (const [k, list] of receiptScannerRateHits.entries()) {
      if (list.every((ts) => now - ts >= RECEIPT_SCANNER_RATE_WINDOW_MS)) {
        receiptScannerRateHits.delete(k);
      }
    }
  }
  return false;
}

const RECEIPT_ALLOWED_CATEGORIES = new Set(['Food', 'Transport', 'Stay', 'Shopping', 'Other']);

app.post('/api/ai/receipt-scanner', async (req, res) => {
  const ipKey = String(req.ip || req.socket.remoteAddress || 'unknown');
  if (isReceiptScannerRateLimited(ipKey)) {
    res.status(429).json({
      error: 'Too many receipt scans in a short time. Please wait a minute or enter manually.',
    });
    return;
  }

  const parsed = ReceiptScannerReqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please upload a valid EXIF-stripped JPEG, PNG, or WebP receipt photo under 4.5 MB.',
    });
    return;
  }

  if (!hasAiProviderConfigured()) {
    res.status(503).json({
      error: "Couldn't scan receipt. Please enter manually.",
    });
    return;
  }

  const match = parsed.data.imageDataUrl.match(
    /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/
  );
  if (!match) {
    res.status(400).json({ error: 'Invalid sanitized receipt image format.' });
    return;
  }
  const [, mimeType, base64Data] = match;

  try {
    const { text, model } = await generateAiText(
      'You are VOYEXA Receipt Scanner. Extract printed merchant name, final total amount, 3-letter currency code, and high-level category (Food, Transport, Stay, Shopping, Other) strictly from legible receipts. Never fabricate or estimate prices—if blurry or unreadable, return readable: false and amount: 0. Output valid JSON only.',
      `Inspect this photo and extract travel expense details ONLY if it is a legible receipt, bill, ticket, or invoice.
Fields to extract:
- readable: boolean (true ONLY if a clear final total amount is legibly printed on the receipt; false if blurry, dark, cropped, not a receipt, or illegible).
- unreadableReason: string (if readable is false, briefly explain why—e.g., "The receipt total is too blurry to read clearly"; if readable is true, return empty string).
- merchantName: string (printed business or venue name, or empty string if unreadable).
- amount: number (exact final total printed on the receipt as a positive decimal number; return 0 if readable is false).
- currency: string (3-letter ISO 4217 code such as USD, JPY, EUR, GBP, LKR, SGD, THB, AUD, CAD if identifiable from symbol/text, otherwise empty string).
- category: one of "Food", "Transport", "Stay", "Shopping", or "Other".
- date: YYYY-MM-DD if clearly printed on the receipt, otherwise empty string.

STRICT NON-FABRICATION GUARDRAIL:
1. NEVER guess, invent, estimate, or hallucinate a price, currency, merchant name, or date.
2. If the total is blurry, obscured, or not a receipt, you MUST set readable to false, amount to 0, and explain honestly in unreadableReason.
3. NON-EHR GUARDRAIL: Do not interpret or extract clinical/medical diagnosis notes if a pharmacy receipt appears; only extract basic commercial receipt total if legible.`,
      {
        image: { mimeType, base64Data },
        responseMimeType: 'application/json',
        jsonSchemaHint:
          'JSON shape: { "readable": boolean, "unreadableReason": string, "merchantName": string, "amount": number, "currency": string, "category": "Food"|"Transport"|"Stay"|"Shopping"|"Other", "date": string }',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            readable: { type: Type.BOOLEAN },
            unreadableReason: { type: Type.STRING },
            merchantName: { type: Type.STRING },
            amount: { type: Type.NUMBER },
            currency: { type: Type.STRING },
            category: { type: Type.STRING },
            date: { type: Type.STRING },
          },
          required: [
            'readable',
            'unreadableReason',
            'merchantName',
            'amount',
            'currency',
            'category',
            'date',
          ],
        },
      }
    );

    const parsedOut = parseAiJsonOutput<Record<string, unknown>>(text || '{}');
    const rawReadable = Boolean(parsedOut.readable);
    const rawAmount =
      typeof parsedOut.amount === 'number' && Number.isFinite(parsedOut.amount) && parsedOut.amount > 0
        ? Math.round(parsedOut.amount * 100) / 100
        : 0;
    const isReadable = rawReadable && rawAmount > 0;
    const rawCategory =
      typeof parsedOut.category === 'string' && RECEIPT_ALLOWED_CATEGORIES.has(parsedOut.category.trim())
        ? parsedOut.category.trim()
        : 'Other';
    const rawCurrency =
      typeof parsedOut.currency === 'string' && /^[A-Za-z]{3}$/.test(parsedOut.currency.trim())
        ? parsedOut.currency.trim().toUpperCase()
        : '';
    const rawDate =
      typeof parsedOut.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsedOut.date.trim())
        ? parsedOut.date.trim()
        : '';

    res.json({
      source: 'AI Suggestion',
      model,
      generatedAt: new Date().toISOString(),
      readable: isReadable,
      unreadableReason: isReadable
        ? ''
        : typeof parsedOut.unreadableReason === 'string' && parsedOut.unreadableReason.trim().length > 0
          ? parsedOut.unreadableReason.trim().slice(0, 220)
          : 'The receipt image was too blurry or did not display a readable total amount.',
      merchantName:
        isReadable && typeof parsedOut.merchantName === 'string'
          ? parsedOut.merchantName.trim().slice(0, 120)
          : '',
      amount: isReadable ? rawAmount : 0,
      currency: isReadable ? rawCurrency : '',
      category: rawCategory,
      date: isReadable ? rawDate : '',
      disclaimer:
        'AI Suggestion — verify the extracted merchant, total amount, currency, and category before saving to your budget.',
    });
  } catch (error) {
    const details = getSafeGeminiErrorMessage(error);
    console.error('AI API Error (/api/ai/receipt-scanner):', details);
    res.status(getGeminiHttpStatus(error, details)).json({
      error: "Couldn't scan receipt. Please enter manually.",
    });
  }
});

// 3F. Stage 3Z Server-Side Voice-to-Journal AI Formatter
const FormatJournalReqSchema = z.object({
  rawTranscript: z.string().trim().min(3).max(4000),
  destinationName: z.string().trim().min(1).max(120),
  tripName: z.string().trim().max(140).optional(),
  entryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  targetLanguage: z.enum(['en', 'es', 'fr', 'ja', 'si', 'ta']).default('en'),
});

const FORMAT_JOURNAL_RATE_LIMIT_MAX = 20;
const FORMAT_JOURNAL_RATE_WINDOW_MS = 60_000;
const formatJournalRateHits = new Map<string, number[]>();

function isFormatJournalRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const recent = (formatJournalRateHits.get(ipKey) ?? []).filter(
    (ts) => now - ts < FORMAT_JOURNAL_RATE_WINDOW_MS
  );
  if (recent.length >= FORMAT_JOURNAL_RATE_LIMIT_MAX) {
    formatJournalRateHits.set(ipKey, recent);
    return true;
  }
  recent.push(now);
  formatJournalRateHits.set(ipKey, recent);
  if (formatJournalRateHits.size > 500) {
    for (const [k, list] of formatJournalRateHits.entries()) {
      if (list.every((ts) => now - ts >= FORMAT_JOURNAL_RATE_WINDOW_MS)) {
        formatJournalRateHits.delete(k);
      }
    }
  }
  return false;
}

const VALID_JOURNAL_MOODS = new Set([
  'Inspired',
  'Relaxed',
  'Adventurous',
  'Grateful',
  'Reflective',
]);

app.post('/api/ai/format-journal', async (req, res) => {
  const ipKey = String(req.ip || req.socket.remoteAddress || 'unknown');
  if (isFormatJournalRateLimited(ipKey)) {
    res.status(429).json({
      error: 'Too many voice formatting requests. Please wait a minute and try again.',
    });
    return;
  }

  const parsed = FormatJournalReqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please record a spoken travel note before requesting AI journal formatting.',
    });
    return;
  }

  if (!hasAiProviderConfigured()) {
    res.status(503).json({
      error: 'VOYEXA AI journal formatting is temporarily unavailable. Your raw voice transcript is preserved.',
    });
    return;
  }

  const { rawTranscript, destinationName, tripName, entryDate, targetLanguage } = parsed.data;
  const targetLangName = VISION_LENS_LANGUAGE_NAMES[targetLanguage] || 'English';

  try {
    const { text, model } = await generateAiText(
      'You are VOYEXA Voice-to-Journal Editor. Polish raw dictated travel voice notes into clear, heartfelt travel journal prose while strictly preserving only the facts spoken by the user. Never fabricate details and strictly obey Non-EHR boundaries (no medical or therapeutic advice). Output valid JSON only.',
      `Clean up and format this dictated voice note into a warm, cohesive, reflective first-person travel diary entry in ${targetLangName} (language code: ${targetLanguage}).
Context:
- Destination: ${destinationName}
${tripName ? `- Trip: ${tripName}` : ''}
${entryDate ? `- Date: ${entryDate}` : ''}

Spoken Transcript:
"""
${rawTranscript}
"""

Rules you MUST obey:
1. Preserve the traveller's authentic voice and facts—remove filler words ("um", "uh", repetitions), fix punctuation, and organize into 1–3 readable paragraphs.
2. NON-FABRICATION GUARDRAIL: NEVER invent landmarks, meals, companions, prices, weather, or events that were NOT mentioned in the Spoken Transcript.
3. NON-EHR GUARDRAIL: NEVER provide medical advice, clinical diagnosis, health instructions, or mental-health therapy commentary. Keep the output strictly a personal travel memory reflection.
4. Provide a concise suggestedTitle (under 80 characters) and suggestedMood (strictly one of: Inspired, Relaxed, Adventurous, Grateful, Reflective).`,
      {
        responseMimeType: 'application/json',
        jsonSchemaHint:
          'JSON shape: { "suggestedTitle": string, "formattedBody": string, "suggestedMood": "Inspired"|"Relaxed"|"Adventurous"|"Grateful"|"Reflective" }',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestedTitle: { type: Type.STRING },
            formattedBody: { type: Type.STRING },
            suggestedMood: { type: Type.STRING },
          },
          required: ['suggestedTitle', 'formattedBody', 'suggestedMood'],
        },
      }
    );

    const parsedOut = parseAiJsonOutput<Record<string, unknown>>(text || '{}');
    const formattedBody =
      typeof parsedOut.formattedBody === 'string' && parsedOut.formattedBody.trim().length > 0
        ? parsedOut.formattedBody.trim().slice(0, 4800)
        : rawTranscript;
    const suggestedTitle =
      typeof parsedOut.suggestedTitle === 'string' && parsedOut.suggestedTitle.trim().length > 0
        ? parsedOut.suggestedTitle.trim().slice(0, 120)
        : `Memories from ${destinationName}`;
    const rawMood = typeof parsedOut.suggestedMood === 'string' ? parsedOut.suggestedMood.trim() : '';
    const suggestedMood = VALID_JOURNAL_MOODS.has(rawMood) ? rawMood : 'Reflective';

    res.json({
      source: 'AI Suggestion',
      model,
      generatedAt: new Date().toISOString(),
      suggestedTitle,
      formattedBody,
      suggestedMood,
    });
  } catch (error) {
    const details = getSafeGeminiErrorMessage(error);
    console.error('AI API Error (/api/ai/format-journal):', details);
    res.status(getGeminiHttpStatus(error, details)).json({
      error: 'VOYEXA AI journal formatting is temporarily unavailable. Your transcript is preserved locally.',
    });
  }
});

// 3G. Stage 4C Server-Side Smart Weather Itinerary Rescheduler (Rate-Limited, Validated, Non-Fabricating)
const RescheduleStopSchema = z.object({
  id: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(160),
  itemType: z.enum(['Attraction', 'Meal', 'Accommodation', 'Transport', 'Activity', 'Note']),
  dayNumber: z.number().int().min(1).max(60),
  sortOrder: z.number().int().min(0).max(500),
  startTime: z.string().trim().max(20).default('10:00'),
  notes: z.string().trim().max(600).default(''),
  venueSetting: z.enum(['outdoor', 'indoor', 'flexible']),
});

const RescheduleReqSchema = z.object({
  destinationName: z.string().trim().min(1).max(120),
  rainyDayNumber: z.number().int().min(1).max(60),
  targetSunnyDayNumber: z.number().int().min(1).max(60).nullable().optional(),
  totalTripDays: z.number().int().min(1).max(60),
  weatherCondition: z.string().trim().min(1).max(160),
  stops: z.array(RescheduleStopSchema).min(1).max(40),
});

const RESCHEDULE_RATE_LIMIT_MAX = 15;
const RESCHEDULE_RATE_WINDOW_MS = 60_000;
const rescheduleRateHits = new Map<string, number[]>();

function isRescheduleRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const recent = (rescheduleRateHits.get(ipKey) ?? []).filter(
    (ts) => now - ts < RESCHEDULE_RATE_WINDOW_MS
  );
  if (recent.length >= RESCHEDULE_RATE_LIMIT_MAX) {
    rescheduleRateHits.set(ipKey, recent);
    return true;
  }
  recent.push(now);
  rescheduleRateHits.set(ipKey, recent);
  if (rescheduleRateHits.size > 500) {
    for (const [k, list] of rescheduleRateHits.entries()) {
      if (list.every((ts) => now - ts >= RESCHEDULE_RATE_WINDOW_MS)) {
        rescheduleRateHits.delete(k);
      }
    }
  }
  return false;
}

const VALID_HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

app.post('/api/ai/reschedule', async (req, res) => {
  const ipKey = String(req.ip || req.socket.remoteAddress || 'unknown');
  if (isRescheduleRateLimited(ipKey)) {
    res.status(429).json({
      error: 'Too many reschedule requests in a short time. Please wait a minute and try again.',
    });
    return;
  }

  const parsed = RescheduleReqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please provide valid trip days and existing itinerary stops to reschedule.',
    });
    return;
  }

  if (!hasAiProviderConfigured()) {
    res.status(503).json({
      error: 'VOYEXA AI smart rescheduling is temporarily unavailable. You can use the Offline Local Rule option instead.',
    });
    return;
  }

  const {
    destinationName,
    rainyDayNumber,
    targetSunnyDayNumber = null,
    totalTripDays,
    weatherCondition,
    stops,
  } = parsed.data;

  const allowedDaySet = new Set<number>([rainyDayNumber]);
  if (
    targetSunnyDayNumber !== null &&
    targetSunnyDayNumber >= 1 &&
    targetSunnyDayNumber <= totalTripDays
  ) {
    allowedDaySet.add(targetSunnyDayNumber);
  }
  const allowedDayList = Array.from(allowedDaySet).sort((a, b) => a - b);

  const stopsPayloadText = stops
    .map(
      (s) =>
        `- id: "${s.id}" | Day ${s.dayNumber} at ${s.startTime} | "${s.title}" (${s.itemType}, classification: ${s.venueSetting})${
          s.notes ? ` | notes: ${s.notes}` : ''
        }`
    )
    .join('\n');

  const dayGuidance =
    targetSunnyDayNumber !== null && targetSunnyDayNumber !== rainyDayNumber
      ? `Rainy Day: Day ${rainyDayNumber}. Next clearer/sunny day: Day ${targetSunnyDayNumber}. Move indoor stops (Restaurants, Museums, Hotels, Cafes) onto Day ${rainyDayNumber}, and move outdoor stops (Attractions, Hidden Gems, Parks, Trails) onto Day ${targetSunnyDayNumber}. Only assign dayNumber to ${allowedDayList.join(' or ')}.`
      : `Single-day scope on Day ${rainyDayNumber}: Keep all stops on Day ${rainyDayNumber}, prioritizing sheltered indoor stops earlier in the schedule and placing outdoor stops later when showers may ease.`;

  try {
    const { text, model } = await generateAiText(
      `You are VOYEXA Smart Weather Itinerary Rescheduler.
STRICT NON-FABRICATION RULES:
1. You may ONLY reorder and reassign dayNumber and startTime (HH:MM 24h) for the EXACT existing stop IDs supplied in the prompt.
2. NEVER invent new venues, restaurants, museums, or stop IDs. NEVER drop or omit any supplied stop ID.
3. Prioritize indoor stops (Restaurants, Museums, Hotels, Cafes) on the rainy day and shift outdoor stops (Attractions, Hidden Gems, Parks, Trails) to the target clearer/sunny day when available.
4. Keep startTime realistic in 24-hour HH:MM format (e.g., 09:00, 11:30, 14:00, 18:30) and provide a brief, practical 1-sentence reason per stop.
5. Output strictly valid JSON matching the schema.`,
      `Reorder the following existing itinerary stops for ${destinationName} in response to a weather advisory (${weatherCondition}).
${dayGuidance}

Existing stops (EVERY SINGLE id below MUST appear ONCE in rescheduledStops; NEVER invent new ids or drop existing ids):
${stopsPayloadText}`,
      {
        responseMimeType: 'application/json',
        jsonSchemaHint:
          'JSON shape: { "rationale": string, "rescheduledStops": [{ "id": string, "dayNumber": integer, "startTime": "HH:MM", "reason": string }] }',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            rationale: {
              type: Type.STRING,
              description: 'Brief 1-2 sentence explanation of how indoor and outdoor stops were rebalanced.',
            },
            rescheduledStops: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: 'Exact existing stop ID from the input list.' },
                  dayNumber: { type: Type.INTEGER, description: 'Assigned trip day number.' },
                  startTime: { type: Type.STRING, description: '24-hour HH:MM time slot.' },
                  reason: { type: Type.STRING, description: 'Short explanation for this placement.' },
                },
                required: ['id', 'dayNumber', 'startTime', 'reason'],
              },
            },
          },
          required: ['rationale', 'rescheduledStops'],
        },
      }
    );

    const parsedOut = parseAiJsonOutput<{
      rationale?: unknown;
      rescheduledStops?: Array<{
        id?: unknown;
        dayNumber?: unknown;
        startTime?: unknown;
        reason?: unknown;
      }>;
    }>(text || '{}');

    // Strict server-side non-fabrication enforcement: allowlist ONLY submitted stop IDs & preserve 100% of them
    const inputById = new Map(stops.map((s) => [s.id, s]));
    const seenIds = new Set<string>();
    const validatedStops: Array<{
      id: string;
      dayNumber: number;
      startTime: string;
      sortOrder: number;
      reason: string;
    }> = [];

    const aiList = Array.isArray(parsedOut.rescheduledStops) ? parsedOut.rescheduledStops : [];
    for (const candidate of aiList) {
      const id = typeof candidate?.id === 'string' ? candidate.id.trim() : '';
      const original = inputById.get(id);
      if (!original || seenIds.has(id)) continue;
      seenIds.add(id);

      const proposedDay = Number(candidate.dayNumber);
      const dayNumber =
        Number.isInteger(proposedDay) && allowedDaySet.has(proposedDay)
          ? proposedDay
          : original.dayNumber;

      const rawTime = typeof candidate.startTime === 'string' ? candidate.startTime.trim() : '';
      const startTime = VALID_HHMM_RE.test(rawTime) ? rawTime : original.startTime;

      const reason =
        typeof candidate.reason === 'string' && candidate.reason.trim().length > 0
          ? candidate.reason.trim().slice(0, 180)
          : original.venueSetting === 'indoor'
            ? `Prioritized on Day ${dayNumber} for rainy-weather comfort`
            : `Scheduled on Day ${dayNumber} for clearer conditions`;

      validatedStops.push({
        id,
        dayNumber,
        startTime,
        sortOrder: validatedStops.length,
        reason,
      });
    }

    // Guarantee 100% stop conservation: append any original stop omitted by AI
    for (const original of stops) {
      if (seenIds.has(original.id)) continue;
      seenIds.add(original.id);
      validatedStops.push({
        id: original.id,
        dayNumber: original.dayNumber,
        startTime: original.startTime,
        sortOrder: validatedStops.length,
        reason: 'Retained in original day slot',
      });
    }

    // Re-index sortOrder cleanly per day
    const perDayCounter = new Map<number, number>();
    const normalizedStops = validatedStops.map((stop) => {
      const idx = perDayCounter.get(stop.dayNumber) ?? 0;
      perDayCounter.set(stop.dayNumber, idx + 1);
      return {
        ...stop,
        sortOrder: idx,
      };
    });

    res.status(200).json({
      source: 'AI Suggestion',
      model,
      generatedAt: new Date().toISOString(),
      rationale:
        typeof parsedOut.rationale === 'string' && parsedOut.rationale.trim().length > 0
          ? parsedOut.rationale.trim().slice(0, 320)
          : `Rebalanced your existing ${stops.length} stops to prioritize indoor venues on Day ${rainyDayNumber}.`,
      disclaimer:
        'AI Suggestion — strictly reordered your existing stops without inventing new venues, prices, or reservations.',
      rainyDayNumber,
      targetSunnyDayNumber,
      rescheduledStops: normalizedStops,
    });
  } catch (error: unknown) {
    const details = getSafeGeminiErrorMessage(error);
    console.error('AI API Error (/api/ai/reschedule):', details);
    res.status(getGeminiHttpStatus(error, details)).json({
      error: 'VOYEXA AI smart rescheduling is temporarily unavailable. You can use the Offline Local Rule option instead.',
    });
  }
});

// 3j. Stage 4K Server-Side AI Culture Coach (/api/ai/culture-coach — rate-limited, Zod-validated)
const CultureCoachReqSchema = z.object({
  destinationId: z.string().trim().min(1).max(64).optional(),
  destinationName: z.string().trim().min(2).max(80),
  country: z.string().trim().min(2).max(80),
  region: z.string().trim().max(60).optional(),
  language: z.string().trim().max(30).optional(),
});

const CULTURE_COACH_RATE_LIMIT_MAX = 15;
const CULTURE_COACH_RATE_WINDOW_MS = 60_000;
const cultureCoachRateHits = new Map<string, number[]>();

function isCultureCoachRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const recent = (cultureCoachRateHits.get(ipKey) ?? []).filter(
    (ts) => now - ts < CULTURE_COACH_RATE_WINDOW_MS
  );
  if (recent.length >= CULTURE_COACH_RATE_LIMIT_MAX) {
    cultureCoachRateHits.set(ipKey, recent);
    return true;
  }
  recent.push(now);
  cultureCoachRateHits.set(ipKey, recent);
  if (cultureCoachRateHits.size > 500) {
    for (const [k, list] of cultureCoachRateHits.entries()) {
      if (list.every((ts) => now - ts >= CULTURE_COACH_RATE_WINDOW_MS)) {
        cultureCoachRateHits.delete(k);
      }
    }
  }
  return false;
}

app.post('/api/ai/culture-coach', async (req, res) => {
  const ipKey = String(req.ip || req.socket.remoteAddress || 'unknown');
  if (isCultureCoachRateLimited(ipKey)) {
    res.status(429).json({
      error: 'Too many Culture Coach requests right now. Please wait a minute and try again.',
    });
    return;
  }

  const parsed = CultureCoachReqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please provide a valid destination name and country for the Cultural Cheat Sheet.',
    });
    return;
  }

  if (!hasAiProviderConfigured()) {
    res.status(503).json({
      error: 'AI Culture Coach is temporarily unavailable. You can use the Offline Reference guide instead.',
    });
    return;
  }

  const { destinationId, destinationName, country, region, language } = parsed.data;
  const safeDestId =
    destinationId ||
    destinationName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') ||
    'destination';

  try {
    const { text, model } = await generateAiText(
      'You are VOYEXA AI Culture Coach. Provide only widely established, factual public travel etiquette, tipping norms, practical Do\'s and Don\'ts, and 4–5 everyday polite local phrases with accurate meanings and simple pronunciation hints. STRICT GOVERNANCE RULES: (1) Never invent or fabricate customs, taboos, local laws, prices, bookings, or unverified claims; if a norm varies regionally, state that clearly. (2) Never provide medical, diagnostic, clinical, vaccination, or health treatment advice (non-medical scope only). (3) Keep every bullet short (1 sentence max), warm, respectful, and immediately useful for travellers.',
      `Generate a concise, factual Cultural Cheat Sheet for respectful travellers visiting ${destinationName}, ${country}${
        region ? ` (${region})` : ''
      }. Write explanations in clear English${language && language !== 'en' ? ` (traveller UI locale: ${language})` : ''}.`,
      {
        responseMimeType: 'application/json',
        jsonSchemaHint:
          'JSON shape: { "greetingsAndEtiquette": string[], "tippingRules": string[], "dos": string[], "donts": string[], "localPhrases": [{ "phrase": string, "meaning": string, "pronunciation": string, "lang": string }] }',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            greetingsAndEtiquette: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 to 4 factual greeting and social etiquette tips.',
            },
            tippingRules: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 3 factual tipping and bill-paying norms.',
            },
            dos: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 to 4 respectful things travellers should do.',
            },
            donts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 to 4 common faux pas travellers should avoid.',
            },
            localPhrases: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  phrase: { type: Type.STRING, description: 'Everyday local phrase (romanized or native).' },
                  meaning: { type: Type.STRING, description: 'Concise English meaning.' },
                  pronunciation: { type: Type.STRING, description: 'Simple phonetic pronunciation hint.' },
                  lang: { type: Type.STRING, description: 'BCP-47 language tag (e.g. ja-JP, fr-FR, es-PE).' },
                },
                required: ['phrase', 'meaning'],
              },
              description: '4 to 5 polite local phrases.',
            },
          },
          required: ['greetingsAndEtiquette', 'tippingRules', 'dos', 'donts', 'localPhrases'],
        },
      }
    );

    const parsedOut = parseAiJsonOutput<{
      greetingsAndEtiquette?: unknown[];
      tippingRules?: unknown[];
      dos?: unknown[];
      donts?: unknown[];
      localPhrases?: Array<{
        phrase?: unknown;
        meaning?: unknown;
        pronunciation?: unknown;
        lang?: unknown;
      }>;
    }>(text || '{}');

    const sanitizeLines = (list: unknown[] | undefined, maxItems = 5): string[] =>
      (Array.isArray(list) ? list : [])
        .map((item) => (typeof item === 'string' ? item.trim().slice(0, 220) : ''))
        .filter((s) => s.length >= 3)
        .slice(0, maxItems);

    const localPhrases = (Array.isArray(parsedOut.localPhrases) ? parsedOut.localPhrases : [])
      .map((p) => ({
        phrase: typeof p?.phrase === 'string' ? p.phrase.trim().slice(0, 80) : '',
        meaning: typeof p?.meaning === 'string' ? p.meaning.trim().slice(0, 100) : '',
        pronunciation:
          typeof p?.pronunciation === 'string' && p.pronunciation.trim().length > 0
            ? p.pronunciation.trim().slice(0, 80)
            : undefined,
        lang:
          typeof p?.lang === 'string' && /^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/.test(p.lang.trim())
            ? p.lang.trim()
            : undefined,
      }))
      .filter((p) => p.phrase.length > 0 && p.meaning.length > 0)
      .slice(0, 6);

    const greetingsAndEtiquette = sanitizeLines(parsedOut.greetingsAndEtiquette, 5);
    const tippingRules = sanitizeLines(parsedOut.tippingRules, 4);
    const dos = sanitizeLines(parsedOut.dos, 5);
    const donts = sanitizeLines(parsedOut.donts, 5);

    if (
      greetingsAndEtiquette.length === 0 ||
      tippingRules.length === 0 ||
      localPhrases.length === 0
    ) {
      res.status(502).json({
        error: 'AI Culture Coach returned an incomplete cheat sheet. Please retry or use the Offline Reference guide.',
      });
      return;
    }

    res.json({
      cheatSheet: {
        destinationId: safeDestId,
        destinationName,
        country,
        source: 'AI Suggestion',
        greetingsAndEtiquette,
        tippingRules,
        dos,
        donts,
        localPhrases,
        disclaimer:
          'AI Suggestion for general cultural awareness only — not legal, official government, or medical advice. Always observe posted local signs and customs.',
        model,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error: unknown) {
    const details = getSafeGeminiErrorMessage(error);
    console.error('AI API Error (/api/ai/culture-coach):', details);
    res.status(getGeminiHttpStatus(error, details)).json({
      error: 'AI Culture Coach is temporarily unavailable. You can use the Offline Reference guide instead.',
    });
  }
});

// 4. Open-Meteo Real Weather Proxy (No API key required, honest source & timestamp)
app.get('/api/weather', async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    res.status(400).json({ error: 'Valid latitude and longitude are required.' });
    return;
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=3&timezone=auto`;
    const upstream = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!upstream.ok) {
      throw new Error(`Open-Meteo HTTP ${upstream.status}`);
    }
    const data = await upstream.json();
    res.json({
      source: 'Open-Meteo',
      fetchedAt: new Date().toISOString(),
      temperatureC: data.current?.temperature_2m ?? null,
      weatherCode: data.current?.weather_code ?? null,
      windKmh: data.current?.wind_speed_10m ?? null,
      daily: data.daily ?? null,
    });
  } catch (error) {
    console.error('Weather proxy error:', error);
    res.status(502).json({
      error: 'Live weather feed is temporarily unreachable. Cached weather is shown if available.',
    });
  }
});

// 5. Open Reference FX Rates Proxy (Frankfurter / ECB, zero API key required)
const fxCache = new Map<string, { payload: unknown; expiresAt: number }>();

app.get('/api/fx', async (req, res) => {
  const base = String(req.query.base || 'USD').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3) || 'USD';
  const cached = fxCache.get(base);
  if (cached && cached.expiresAt > Date.now()) {
    res.json(cached.payload);
    return;
  }

  try {
    const url = `https://api.frankfurter.app/latest?from=${encodeURIComponent(base)}`;
    const upstream = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!upstream.ok) {
      throw new Error(`Frankfurter HTTP ${upstream.status}`);
    }
    const data = await upstream.json();
    const payload = {
      base: data.base ?? base,
      date: data.date ?? new Date().toISOString().slice(0, 10),
      rates: { [base]: 1, ...(data.rates ?? {}) },
      fetchedAt: new Date().toISOString(),
      source: 'European Central Bank (Frankfurter)',
      isLive: true,
    };
    fxCache.set(base, { payload, expiresAt: Date.now() + 1000 * 60 * 30 });
    res.json(payload);
  } catch (error) {
    console.error('FX proxy error:', error);
    res.status(502).json({
      error: 'Live exchange rate feed is currently unavailable. Cached rates are used when offline.',
    });
  }
});

// 6. OpenStreetMap Nominatim Global Geocoding Proxy (Cached, $0, Honest Attribution)
const geocodeCache = new Map<string, { payload: unknown; expiresAt: number }>();

app.get('/api/map/geocode', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2 || q.length > 140) {
    res.status(400).json({ error: 'Enter a place, city, or address (2–140 characters).' });
    return;
  }

  const cacheKey = q.toLowerCase();
  const cached = geocodeCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.json(cached.payload);
    return;
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(q)}`;
    const upstream = await fetch(url, {
      signal: AbortSignal.timeout(7000),
      headers: {
        'User-Agent': 'VOYEXA-Foundation-Platform/2.6 (Global Travel Discovery)',
        Accept: 'application/json',
      },
    });
    if (!upstream.ok) {
      throw new Error(`Nominatim HTTP ${upstream.status}`);
    }
    const raw = (await upstream.json()) as Array<{
      place_id: number;
      display_name: string;
      lat: string;
      lon: string;
      type?: string;
      category?: string;
    }>;

    const results = (Array.isArray(raw) ? raw : [])
      .map((item) => ({
        id: `osm-${item.place_id}`,
        displayName: String(item.display_name || ''),
        latitude: Number(item.lat),
        longitude: Number(item.lon),
        category: String(item.category || item.type || 'place'),
      }))
      .filter((r) => Number.isFinite(r.latitude) && Number.isFinite(r.longitude));

    const payload = {
      source: 'OpenStreetMap (Nominatim)',
      fetchedAt: new Date().toISOString(),
      results,
    };
    geocodeCache.set(cacheKey, { payload, expiresAt: Date.now() + 1000 * 60 * 15 });
    res.json(payload);
  } catch (error) {
    console.error('Geocode proxy error:', error);
    res.status(502).json({
      error: 'Global place search is temporarily unreachable. You can still browse VOYEXA destinations offline.',
    });
  }
});

// 7. Open OSRM Walking/Driving Route Proxy with Honest Fallback ($0, Cached)
const routeCache = new Map<string, { payload: unknown; expiresAt: number }>();

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

app.get('/api/map/route', async (req, res) => {
  const coordsParam = String(req.query.coords || '').trim();
  const profileParam = req.query.profile === 'driving' ? 'driving' : 'foot';

  const pairs = coordsParam
    .split(';')
    .map((p) => p.split(',').map(Number))
    .filter(
      (pair) =>
        pair.length === 2 &&
        Number.isFinite(pair[0]) &&
        Number.isFinite(pair[1]) &&
        pair[0] >= -180 &&
        pair[0] <= 180 &&
        pair[1] >= -90 &&
        pair[1] <= 90
    );

  if (pairs.length < 2 || pairs.length > 20) {
    res.status(400).json({ error: 'Provide between 2 and 20 valid lon,lat coordinate pairs.' });
    return;
  }

  const normalizedCoords = pairs.map(([lon, lat]) => `${lon.toFixed(5)},${lat.toFixed(5)}`).join(';');
  const cacheKey = `${profileParam}:${normalizedCoords}`;
  const cached = routeCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.json(cached.payload);
    return;
  }

  try {
    const url = `https://router.project-osrm.org/route/v1/${profileParam}/${normalizedCoords}?overview=full&geometries=geojson`;
    const upstream = await fetch(url, {
      signal: AbortSignal.timeout(7000),
      headers: { 'User-Agent': 'VOYEXA-Foundation-Platform/2.6' },
    });
    if (!upstream.ok) {
      throw new Error(`OSRM HTTP ${upstream.status}`);
    }
    const data = (await upstream.json()) as {
      routes?: Array<{
        distance: number;
        duration: number;
        geometry?: { coordinates?: Array<[number, number]> };
      }>;
    };
    const route = data.routes?.[0];
    if (!route?.geometry?.coordinates?.length) {
      throw new Error('No route geometry returned');
    }

    const latLngs: Array<[number, number]> = route.geometry.coordinates.map(([lon, lat]) => [lat, lon]);
    const payload = {
      source: 'OpenStreetMap Routing (OSRM)',
      profile: profileParam === 'driving' ? 'driving' : 'walking',
      isFallback: false,
      distanceKm: Number((route.distance / 1000).toFixed(2)),
      durationMin: Math.max(1, Math.round(route.duration / 60)),
      coordinates: latLngs,
      fetchedAt: new Date().toISOString(),
    };
    routeCache.set(cacheKey, { payload, expiresAt: Date.now() + 1000 * 60 * 30 });
    res.json(payload);
  } catch (error) {
    console.warn('OSRM routing fallback triggered:', error);
    let totalKm = 0;
    for (let i = 1; i < pairs.length; i += 1) {
      totalKm += haversineKm(pairs[i - 1][1], pairs[i - 1][0], pairs[i][1], pairs[i][0]);
    }
    const speedKmh = profileParam === 'driving' ? 35 : 4.5;
    res.json({
      source: 'Straight-Line Estimate (Routing Unavailable)',
      profile: profileParam === 'driving' ? 'driving' : 'walking',
      isFallback: true,
      distanceKm: Number(totalKm.toFixed(2)),
      durationMin: Math.max(1, Math.round((totalKm / speedKmh) * 60)),
      coordinates: pairs.map(([lon, lat]) => [lat, lon] as [number, number]),
      fetchedAt: new Date().toISOString(),
    });
  }
});

// 7B. Full Transparency Blueprint Direct Download
app.get('/api/blueprint/download', (_req, res) => {
  const blueprintPath = path.resolve(__dirname, 'VOYEXA_FULL_TRANSPARENCY_BLUEPRINT.md');
  if (!fs.existsSync(blueprintPath)) {
    res.status(404).json({ error: 'Full Transparency Blueprint file not found.' });
    return;
  }
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="VOYEXA_FULL_TRANSPARENCY_BLUEPRINT.md"');
  res.sendFile(blueprintPath);
});

// 7B-2. Single-File Codebase & Changed-Files Audit Bundle Download (Validated, Secret-Safe & Rate-Limited)
const AUDIT_BUNDLE_RATE_WINDOW_MS = 60_000;
const AUDIT_BUNDLE_RATE_MAX = 15;
const auditBundleRateMap = new Map<string, number[]>();

const AUDIT_CHANGED_FILES: readonly string[] = [
  'src/App.tsx',
  'src/components/TripsView.tsx',
  'src/lib/preDepartureChecklist.ts',
  'src/components/PreDepartureChecklistCard.tsx',
  'tests/stage3w-emergency-qr-checklist.test.ts',
];

const AUDIT_SKIP_DIRS = new Set(['node_modules', 'dist', '.git', 'assets', '.aistudio']);
const AUDIT_SKIP_FILES = new Set([
  'package-lock.json',
  'VOYEXA_CHANGED_FILES_ANALYSIS.md',
  'VOYEXA_FULL_CODEBASE_ANALYSIS.md',
]);
const AUDIT_TEXT_EXTS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.md',
  '.css',
  '.html',
  '.rules',
  '.yml',
  '.yaml',
  '.txt',
  '.sh',
]);

function isExcludedSecretFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  if (lower.startsWith('.env') && lower !== '.env.example') return true;
  if (
    lower.endsWith('.pem') ||
    lower.endsWith('.key') ||
    lower.endsWith('.p12') ||
    lower.endsWith('.pfx') ||
    lower.endsWith('.jks')
  ) {
    return true;
  }
  return AUDIT_SKIP_FILES.has(fileName);
}

function getFenceLangForFile(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.ts':
      return 'ts';
    case '.tsx':
      return 'tsx';
    case '.js':
    case '.mjs':
    case '.cjs':
      return 'js';
    case '.jsx':
      return 'jsx';
    case '.json':
      return 'json';
    case '.md':
      return 'markdown';
    case '.css':
      return 'css';
    case '.html':
      return 'html';
    case '.yml':
    case '.yaml':
      return 'yaml';
    case '.sh':
      return 'bash';
    default:
      return 'text';
  }
}

function collectWorkspaceAuditFiles(workspaceRoot: string): string[] {
  const results: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        if (AUDIT_SKIP_DIRS.has(entry.name)) continue;
        walk(path.join(dir, entry.name));
        continue;
      }
      if (!entry.isFile()) continue;
      if (isExcludedSecretFile(entry.name)) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!AUDIT_TEXT_EXTS.has(ext)) continue;
      const resolved = path.resolve(dir, entry.name);
      if (!resolved.startsWith(workspaceRoot + path.sep)) continue;
      const relPath = path.relative(workspaceRoot, resolved).split(path.sep).join('/');
      results.push(relPath);
    }
  };
  walk(workspaceRoot);
  results.sort((a, b) => a.localeCompare(b));
  return results;
}

function buildSingleFileAuditBundle(
  workspaceRoot: string,
  scope: 'changed' | 'all'
): string {
  const relPaths =
    scope === 'changed'
      ? AUDIT_CHANGED_FILES.filter((relPath) => {
          const resolved = path.resolve(workspaceRoot, relPath);
          return resolved.startsWith(workspaceRoot + path.sep) && fs.existsSync(resolved);
        })
      : collectWorkspaceAuditFiles(workspaceRoot);

  const entries: Array<{ relPath: string; content: string; lines: number; bytes: number }> = [];
  for (const relPath of relPaths) {
    const resolved = path.resolve(workspaceRoot, relPath);
    if (!resolved.startsWith(workspaceRoot + path.sep)) continue;
    const content = fs.readFileSync(resolved, 'utf8');
    const lines = content.length === 0 ? 0 : content.split(/\r?\n/).length;
    entries.push({
      relPath,
      content,
      lines,
      bytes: Buffer.byteLength(content, 'utf8'),
    });
  }

  const totalLines = entries.reduce((sum, e) => sum + e.lines, 0);
  const totalKb = (entries.reduce((sum, e) => sum + e.bytes, 0) / 1024).toFixed(1);
  const title =
    scope === 'changed'
      ? 'VOYEXA — Changed Files Analysis Bundle (5 Files)'
      : `VOYEXA — Full Codebase Analysis Bundle (${entries.length} Files)`;

  const parts: string[] = [
    `# ${title}`,
    '',
    `- **Generated At:** ${new Date().toISOString()}`,
    `- **Scope:** \`${scope}\``,
    `- **Files Included:** ${entries.length}`,
    `- **Total Lines:** ${totalLines.toLocaleString('en-US')}`,
    `- **Total Source Size:** ${totalKb} KB`,
    '- **Exclusions:** Secrets (`.env*` except `.env.example`, `*.pem`, `*.key`), `node_modules/`, `dist/`, `.git/`, `package-lock.json`, and binary media assets.',
    '',
    '## Table of Contents',
    '',
    ...entries.map(
      (entry, index) =>
        `${index + 1}. \`${entry.relPath}\` (${entry.lines} lines · ${(entry.bytes / 1024).toFixed(1)} KB)`
    ),
    '',
    '---',
    '',
  ];

  entries.forEach((entry, index) => {
    const lang = getFenceLangForFile(entry.relPath);
    const fence = entry.content.includes('````')
      ? '`````'
      : entry.content.includes('```')
        ? '````'
        : '```';
    parts.push(`## File ${index + 1}/${entries.length}: \`${entry.relPath}\``);
    parts.push('');
    parts.push(`${fence}${lang}`);
    parts.push(entry.content.replace(/\s+$/, ''));
    parts.push(fence);
    parts.push('');
  });

  return parts.join('\n');
}

app.get('/api/audit-bundle/download', (req, res) => {
  const ipKey = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const recent = (auditBundleRateMap.get(ipKey) ?? []).filter(
    (t) => now - t < AUDIT_BUNDLE_RATE_WINDOW_MS
  );
  if (recent.length >= AUDIT_BUNDLE_RATE_MAX) {
    auditBundleRateMap.set(ipKey, recent);
    res.status(429).json({ error: 'Too many download requests. Please wait a moment and try again.' });
    return;
  }
  recent.push(now);
  auditBundleRateMap.set(ipKey, recent);

  const rawScope = typeof req.query.scope === 'string' ? req.query.scope.trim().toLowerCase() : 'all';
  if (rawScope !== 'changed' && rawScope !== 'all') {
    res.status(400).json({ error: 'Invalid scope. Allowed values are "changed" or "all".' });
    return;
  }

  const workspaceRoot = path.resolve(__dirname);
  const bundleMarkdown = buildSingleFileAuditBundle(workspaceRoot, rawScope);
  const filename =
    rawScope === 'changed'
      ? 'VOYEXA_CHANGED_FILES_ANALYSIS.md'
      : 'VOYEXA_FULL_CODEBASE_ANALYSIS.md';

  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).send(bundleMarkdown);
});

// 7C. Google Play Store Ratings -> VOYEXA Community Bridge API (Validated & Rate-Limited)
const PLAY_STORE_RATE_LIMIT_WINDOW_MS = 60_000;
const PLAY_STORE_RATE_LIMIT_MAX = 30;
const playStoreRateLimitMap = new Map<string, number[]>();

function isPlayStoreRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const recent = (playStoreRateLimitMap.get(ipKey) ?? []).filter(
    (t) => now - t < PLAY_STORE_RATE_LIMIT_WINDOW_MS
  );
  if (recent.length >= PLAY_STORE_RATE_LIMIT_MAX) {
    playStoreRateLimitMap.set(ipKey, recent);
    return true;
  }
  recent.push(now);
  playStoreRateLimitMap.set(ipKey, recent);
  return false;
}

const PlayStoreWebhookSchema = z.object({
  reviewId: z.string().trim().min(3).max(120).optional(),
  authorName: z.string().trim().min(1).max(80),
  authorHandle: z.string().trim().min(2).max(40).optional(),
  starRating: z.number().int().min(1).max(5),
  title: z.string().trim().min(1).max(100),
  comment: z.string().trim().min(5).max(800),
  appVersion: z.string().trim().min(1).max(24).optional(),
  deviceLabel: z.string().trim().max(60).optional(),
  mode: z.enum(['sandbox_test', 'live_webhook']).optional(),
});

interface ServerSyncedPlayStoreReview {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  starRating: 1 | 2 | 3 | 4 | 5;
  title: string;
  comment: string;
  appVersion: string;
  deviceLabel: string;
  playStoreReviewId: string;
  verificationSource: 'Sandbox Play Webhook' | 'Verified Google Play API';
  helpfulCount: number;
  sharedToFeed: boolean;
  reported: boolean;
  createdAt: string;
}

const syncedPlayStoreBuffer: ServerSyncedPlayStoreReview[] = [];

function verifyPlayStoreWebhookSecret(req: Request, configuredSecret: string): boolean {
  const headerSecret = req.header('x-play-webhook-secret') ?? '';
  const expectedBuf = Buffer.from(configuredSecret, 'utf8');
  const providedBuf = Buffer.from(headerSecret, 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

app.get('/api/play-store/reviews', (_req, res) => {
  const packageName = process.env.GOOGLE_PLAY_PACKAGE_NAME?.trim() || 'com.voyexa.app';
  const hasConfiguredSecret = Boolean(process.env.GOOGLE_PLAY_WEBHOOK_SECRET?.trim());
  res.json({
    packageName,
    bridgeMode: hasConfiguredSecret ? 'configured_webhook' : 'sandbox_bridge',
    livePlayApiConnected: hasConfiguredSecret,
    reviews: syncedPlayStoreBuffer.slice(0, 50),
    syncedAt: new Date().toISOString(),
  });
});

app.post('/api/play-store/webhook', (req, res) => {
  const ipKey = req.ip || req.socket.remoteAddress || 'unknown';
  if (isPlayStoreRateLimited(ipKey)) {
    res.status(429).json({
      error: 'Too many Play Store webhook requests. Please wait a moment before retrying.',
    });
    return;
  }

  const configuredSecret = process.env.GOOGLE_PLAY_WEBHOOK_SECRET?.trim() || '';
  if (configuredSecret) {
    if (!verifyPlayStoreWebhookSecret(req, configuredSecret)) {
      res.status(401).json({
        error: 'Unauthorized Play Store webhook request: missing or invalid signature secret.',
      });
      return;
    }
  } else if (req.body?.mode !== 'sandbox_test') {
    res.status(403).json({
      error:
        'Live Google Play webhook ingestion requires GOOGLE_PLAY_WEBHOOK_SECRET on the server. Use mode="sandbox_test" for sandbox preview testing.',
    });
    return;
  }

  const parsed = PlayStoreWebhookSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid Play Store review payload.',
      details: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    });
    return;
  }

  const data = parsed.data;
  const reviewId =
    data.reviewId || `gp-webhook-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const cleanHandleBase = (
    data.authorHandle ||
    data.authorName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') ||
    'play_reviewer'
  ).slice(0, 38);
  const normalizedHandle = cleanHandleBase.startsWith('@')
    ? cleanHandleBase
    : `@${cleanHandleBase}`;

  const record: ServerSyncedPlayStoreReview = {
    id: `play-rating-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    authorId: configuredSecret ? 'google-play-webhook' : 'sandbox-play-webhook',
    authorName: data.authorName,
    authorHandle: normalizedHandle.slice(0, 40),
    starRating: data.starRating as 1 | 2 | 3 | 4 | 5,
    title: data.title,
    comment: data.comment,
    appVersion: data.appVersion || '2.6.1',
    deviceLabel: data.deviceLabel || 'Android Device',
    playStoreReviewId: reviewId,
    verificationSource: configuredSecret ? 'Verified Google Play API' : 'Sandbox Play Webhook',
    helpfulCount: 0,
    sharedToFeed: false,
    reported: false,
    createdAt: new Date().toISOString(),
  };

  const dedupedIdx = syncedPlayStoreBuffer.findIndex(
    (r) => r.playStoreReviewId === record.playStoreReviewId
  );
  if (dedupedIdx >= 0) {
    syncedPlayStoreBuffer.splice(dedupedIdx, 1);
  }
  syncedPlayStoreBuffer.unshift(record);
  if (syncedPlayStoreBuffer.length > 50) {
    syncedPlayStoreBuffer.length = 50;
  }

  res.status(201).json({
    synced: true,
    bridgeMode: configuredSecret ? 'configured_webhook' : 'sandbox_bridge',
    review: record,
  });
});

// 8. Guaranteed JSON-Only Catch-All & Error Handlers for /api/* (NEVER return HTML / index.html)
app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const errObj = err as { status?: number; statusCode?: number; type?: string; message?: string };
  if (errObj?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid JSON request payload.' });
    return;
  }
  if (errObj?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request payload exceeds server limit.' });
    return;
  }
  const status = typeof errObj?.status === 'number' ? errObj.status : 500;
  console.error('Unhandled /api error:', err);
  res.status(status >= 400 && status < 600 ? status : 500).json({
    error: status === 500 ? 'Internal API error' : errObj?.message || 'API request failed',
  });
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const vitePkg = 'vite';
    const { createServer: createViteServer } = (await import(vitePkg)) as typeof import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`VOYEXA server running on http://0.0.0.0:${PORT}`);
  });
}

const isServerlessRuntime = Boolean(
  process.env.NETLIFY ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.LAMBDA_TASK_ROOT
);

const isDirectExecution = (() => {
  if (isServerlessRuntime) return false;
  const entryScript = process.argv[1];
  if (!entryScript) return false;
  try {
    return path.resolve(entryScript) === path.resolve(__filename);
  } catch {
    return false;
  }
})();

if (isDirectExecution) {
  void startServer();
}

export { app, startServer };
export default app;
