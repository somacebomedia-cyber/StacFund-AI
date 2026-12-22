// services/geminiClient.ts
/**
 * Client-side Gemini client.
 *
 * Returns a GoogleGenAI instance configured to talk to the server-side proxy
 * at /api/gemini/. The server proxy validates the user's Firebase ID token
 * and injects GEMINI_API_KEY from server environment variables.
 */
import './geminiInterceptor';
import { GoogleGenAI } from '@google/genai';
import { auth } from './firebase';

export async function createGeminiClient(): Promise<GoogleGenAI> {
  const user = auth.currentUser;
  let token = '';
  if (user) {
    try {
      token = await user.getIdToken();
    } catch (error) {
      console.warn('Failed to get Firebase ID token for Gemini proxy:', error);
    }
  }

  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return new GoogleGenAI({
    apiKey: 'proxy',
    httpOptions: {
      baseUrl: typeof window !== 'undefined' ? window.location.origin + '/api/gemini/' : 'http://localhost:3000/api/gemini/',
      headers: Object.keys(headers).length > 0 ? headers : undefined
    }
  });
}

/**
 * Resilient retry wrapper with exponential backoff for Gemini calls.
 * Automatically catches HTTP 429 (rate limits), 503s, and transient network drops.
 */
export async function withGeminiRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelayMs = 1500
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err: unknown) {
      attempt++;
      const errMsg = err instanceof Error ? err.message : String(err);
      const msg = errMsg.toLowerCase();
      const isRateOrTransient =
        msg.includes('429') ||
        msg.includes('resource_exhausted') ||
        msg.includes('quota') ||
        msg.includes('too many requests') ||
        msg.includes('rate limit') ||
        msg.includes('503') ||
        msg.includes('overloaded') ||
        msg.includes('econnreset') ||
        msg.includes('fetch failed') ||
        msg.includes('network');

      if (attempt > maxRetries || !isRateOrTransient) {
        throw err;
      }
      const delay = baseDelayMs * Math.pow(2, attempt - 1) + Math.random() * 400;
      console.warn(`[Gemini Retry] Attempt ${attempt} encountered transient issue (${errMsg}). Retrying in ${Math.round(delay)}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}
