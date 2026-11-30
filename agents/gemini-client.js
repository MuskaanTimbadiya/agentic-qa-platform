// @ts-check
import https from 'https';
import './env-loader.js';

/**
 * Resilient Gemini Model Fallback Ladder (Mandatory Production Directive 6)
 * Order: Primary -> High-Availability Fallback -> Dynamic Alias -> Deep Reasoning Fallback
 */
export const MODEL_FALLBACK_LADDER = [
  'gemini-3.6-flash',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
  'gemini-3.7-flash',
];

/**
 * Recoverable status codes mapped for automated fallback recovery
 */
const RECOVERABLE_STATUS_CODES = new Set([404, 429, 500, 503]);

/**
 * Executes an HTTPS request to the Google Generative Language API
 * @param {string} model
 * @param {string} apiKey
 * @param {any} payload
 * @returns {Promise<{ status: number, data: any }>}
 */
function callGeminiApi(model, apiKey, payload) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(payload);
    const options = {
      hostname: 'generativelanguage.googleapis.com',
      port: 443,
      path: `/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
      },
      timeout: 30000,
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const json = JSON.parse(body || '{}');
          resolve({ status: res.statusCode || 500, data: json });
        } catch (err) {
          resolve({ status: res.statusCode || 500, data: { error: { message: body } } });
        }
      });
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`API request timed out after 30s on model ${model}`));
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.write(postData);
    req.end();
  });
}

/**
 * Standard Helper Implementation: generateContentWithFallback (Production Directive 6)
 * Wraps content generation calls with the resilient fallback ladder and error recovery matrix.
 *
 * @param {string} prompt - User instruction or query
 * @param {string} [systemInstruction=''] - Optional system persona context
 * @param {object} [options={}] - Additional generation options
 * @returns {Promise<{ content: string, modelUsed: string, isFallback: boolean, attempts: string[] }>}
 */
export async function generateContentWithFallback(prompt, systemInstruction = '', options = {}) {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';

  // Defensive input sanitization
  const safePrompt = String(prompt || '').trim();
  if (!safePrompt) {
    throw new Error('generateContentWithFallback requires a non-empty prompt');
  }

  // If no API key configured, flag that offline fallback will be engaged
  if (!apiKey) {
    return {
      content: '',
      modelUsed: 'offline-heuristic-engine',
      isFallback: true,
      attempts: ['no-api-key-provided'],
    };
  }

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [{ text: safePrompt }],
      },
    ],
  };

  if (systemInstruction) {
    payload.systemInstruction = {
      role: 'system',
      parts: [{ text: systemInstruction }],
    };
  }

  if (options.temperature !== undefined || options.maxOutputTokens !== undefined) {
    payload.generationConfig = {};
    if (options.temperature !== undefined) payload.generationConfig.temperature = options.temperature;
    if (options.maxOutputTokens !== undefined) payload.generationConfig.maxOutputTokens = options.maxOutputTokens;
  }

  const attempts = [];
  let lastError = null;

  for (let i = 0; i < MODEL_FALLBACK_LADDER.length; i++) {
    const currentModel = MODEL_FALLBACK_LADDER[i];
    attempts.push(currentModel);

    try {
      const response = await callGeminiApi(currentModel, apiKey, payload);

      if (response.status === 200 && response.data?.candidates?.[0]?.content?.parts?.[0]?.text) {
        return {
          content: response.data.candidates[0].content.parts[0].text,
          modelUsed: currentModel,
          isFallback: i > 0,
          attempts,
        };
      }

      const statusCode = response.status;
      const errorMsg = response.data?.error?.message || `HTTP ${statusCode}`;
      lastError = new Error(`Model ${currentModel} failed with [${statusCode}]: ${errorMsg}`);

      // Check if status code matches recoverable matrix
      if (RECOVERABLE_STATUS_CODES.has(statusCode) || statusCode === 400) {
        console.warn(`[Gemini Fallback] ${currentModel} returned ${statusCode}. Attempting next model in ladder...`);
        continue;
      } else {
        // Non-recoverable error, attempt next model as precaution
        continue;
      }
    } catch (err) {
      lastError = err;
      console.warn(`[Gemini Fallback] Network exception on ${currentModel}: ${err.message}. Cascading down ladder...`);
    }
  }

  // If all cloud models exhausted, return empty content to engage agent offline heuristics
  return {
    content: '',
    modelUsed: 'offline-heuristic-fallback',
    isFallback: true,
    attempts,
    lastError: lastError?.message,
  };
}
