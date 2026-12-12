import { SupportedLanguage, VisionLensResult } from '../types/voyexa';

export const VISION_LENS_OFFLINE_MESSAGE =
  'AI Vision Lens requires an internet connection to translate signs, menus, and tickets. Your Flashlight, Compass, and Unit Converter above remain 100% available offline.';

export const VISION_LENS_PRIVACY_NOTICE =
  'EXIF & GPS metadata are automatically stripped on your device before analysis. Images are never stored on VOYEXA servers.';

export const VISION_LENS_MEDICAL_DISCLAIMER =
  'Non-EHR Safety Notice: VOYEXA cannot diagnose conditions, interpret prescriptions, or recommend medical dosages. Always consult a licensed doctor or pharmacist.';

export interface VisionLensRequestParams {
  imageDataUrl: string;
  targetLanguage: SupportedLanguage;
  isOnline: boolean;
}

export type VisionLensResponse =
  | { ok: true; result: VisionLensResult }
  | { ok: false; offline?: boolean; error: string };

export async function requestVisionLensAnalysis({
  imageDataUrl,
  targetLanguage,
  isOnline,
}: VisionLensRequestParams): Promise<VisionLensResponse> {
  if (!isOnline) {
    return {
      ok: false,
      offline: true,
      error: VISION_LENS_OFFLINE_MESSAGE,
    };
  }

  if (!imageDataUrl || !imageDataUrl.startsWith('data:image/')) {
    return {
      ok: false,
      error: 'Please capture or upload a valid JPEG, PNG, or WebP photo.',
    };
  }

  try {
    const response = await fetch('/api/ai/vision-lens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageDataUrl,
        targetLanguage,
      }),
    });

    const data = (await response.json().catch(() => ({}))) as Partial<VisionLensResult> & {
      error?: string;
    };

    if (!response.ok) {
      return {
        ok: false,
        error:
          data.error ||
          'VOYEXA AI Vision Lens is temporarily unavailable. Please try again in a moment.',
      };
    }

    const result: VisionLensResult = {
      source: 'AI Suggestion',
      detectedLanguage:
        typeof data.detectedLanguage === 'string' && data.detectedLanguage.trim()
          ? data.detectedLanguage.trim()
          : 'Unknown',
      itemType:
        typeof data.itemType === 'string' && data.itemType.trim()
          ? data.itemType.trim()
          : 'Travel Sign / Document',
      translatedText:
        typeof data.translatedText === 'string' && data.translatedText.trim()
          ? data.translatedText.trim()
          : 'No readable text was detected in this photo.',
      culturalContext:
        typeof data.culturalContext === 'string' && data.culturalContext.trim()
          ? data.culturalContext.trim()
          : 'Unable to determine specific local cultural context from this image.',
      printedPriceNote:
        typeof data.printedPriceNote === 'string' && data.printedPriceNote.trim()
          ? data.printedPriceNote.trim()
          : null,
      isMedicalOrHealthLabel: Boolean(data.isMedicalOrHealthLabel),
      medicalSafetyNotice:
        typeof data.medicalSafetyNotice === 'string' && data.medicalSafetyNotice.trim()
          ? data.medicalSafetyNotice.trim()
          : data.isMedicalOrHealthLabel
          ? VISION_LENS_MEDICAL_DISCLAIMER
          : null,
      disclaimer:
        typeof data.disclaimer === 'string' && data.disclaimer.trim()
          ? data.disclaimer.trim()
          : 'AI Suggestion — verify critical transit times, prices, and instructions locally.',
      model: typeof data.model === 'string' ? data.model : 'gemini-3.1-flash-lite',
      generatedAt:
        typeof data.generatedAt === 'string' ? data.generatedAt : new Date().toISOString(),
    };

    return { ok: true, result };
  } catch {
    return {
      ok: false,
      offline: typeof navigator !== 'undefined' && navigator.onLine === false,
      error:
        typeof navigator !== 'undefined' && navigator.onLine === false
          ? VISION_LENS_OFFLINE_MESSAGE
          : 'Could not reach VOYEXA AI Vision Lens. Check your connection and try again.',
    };
  }
}
