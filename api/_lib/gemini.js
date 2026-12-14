export const PRIMARY_MODEL = 'gemini-4-hydrogen';
export const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

export class ServiceUnavailableError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.name = 'ServiceUnavailableError';
    this.statusCode = statusCode;
  }
}

function isTransientOrRateLimit(status, errorStatusText = '', message = '') {
  if (status === 429 || status === 408 || (status >= 500 && status <= 599)) {
    return true;
  }
  const upperStatus = String(errorStatusText).toUpperCase();
  if (
    upperStatus === 'RESOURCE_EXHAUSTED' ||
    upperStatus === 'UNAVAILABLE' ||
    upperStatus === 'DEADLINE_EXCEEDED' ||
    upperStatus === 'INTERNAL'
  ) {
    return true;
  }
  const lowerMsg = String(message).toLowerCase();
  return (
    lowerMsg.includes('rate limit') ||
    lowerMsg.includes('quota') ||
    lowerMsg.includes('overloaded') ||
    lowerMsg.includes('temporarily unavailable')
  );
}

function extractTextFromResponse(data) {
  const candidates = data?.candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return { text: '', blocked: Boolean(data?.promptFeedback?.blockReason) };
  }
  const first = candidates[0];
  const parts = first?.content?.parts;
  if (!Array.isArray(parts)) {
    return {
      text: '',
      blocked: first?.finishReason === 'SAFETY' || first?.finishReason === 'RECITATION',
    };
  }
  const text = parts
    .map((part) => (typeof part?.text === 'string' ? part.text : ''))
    .join('')
    .trim();

  return {
    text,
    blocked: first?.finishReason === 'SAFETY' || first?.finishReason === 'RECITATION',
  };
}

async function invokeGeminiModel({
  model,
  apiKey,
  systemInstruction,
  contents,
  generationConfig,
  timeoutMs = 45_000,
}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const requestBody = {
    contents,
    generationConfig: {
      temperature: 0.35,
      maxOutputTokens: 4096,
      ...generationConfig,
    },
  };

  if (systemInstruction) {
    requestBody.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
  }

  try {
    const response = await fetch(`${GEMINI_BASE_URL}/${model}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const apiErr = data?.error || {};
      const transient = isTransientOrRateLimit(response.status, apiErr.status, apiErr.message);
      const err = new Error(apiErr.message || `Upstream error (${response.status})`);
      err.status = response.status;
      err.transient = transient;
      throw err;
    }

    const { text, blocked } = extractTextFromResponse(data);
    if (blocked) {
      throw new ServiceUnavailableError(
        'The AI Assistant could not process part of this text due to safety guidelines. Please remove sensitive personal details and try again.',
        400
      );
    }

    if (!text) {
      const emptyErr = new Error('Empty response received');
      emptyErr.status = 502;
      emptyErr.transient = true;
      throw emptyErr;
    }

    return text;
  } catch (err) {
    if (err instanceof ServiceUnavailableError) {
      throw err;
    }
    if (err?.name === 'AbortError') {
      const timeoutErr = new Error('Request timed out');
      timeoutErr.status = 504;
      timeoutErr.transient = true;
      throw timeoutErr;
    }
    if (err && typeof err.transient === 'boolean') {
      throw err;
    }
    const netErr = new Error(err?.message || 'Network failure');
    netErr.status = 503;
    netErr.transient = true;
    throw netErr;
  } finally {
    clearTimeout(timer);
  }
}

export async function callGeminiWithFallback({
  systemInstruction,
  contents,
  generationConfig,
  timeoutMs = 45_000,
}) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'your_gemini_key_here') {
    throw new ServiceUnavailableError(
      'The AI Assistant is not yet activated for this workspace. Please ask your administrator to complete the setup.',
      503
    );
  }

  const models = [PRIMARY_MODEL, FALLBACK_MODEL];
  let lastError = null;

  for (let i = 0; i < models.length; i += 1) {
    const model = models[i];
    try {
      const text = await invokeGeminiModel({
        model,
        apiKey,
        systemInstruction,
        contents,
        generationConfig,
        timeoutMs,
      });
      return {
        text,
        usedFallback: i > 0,
      };
    } catch (err) {
      if (err instanceof ServiceUnavailableError) {
        throw err;
      }
      lastError = err;
      const canFallback = i === 0 && Boolean(err?.transient);
      if (!canFallback) {
        break;
      }
    }
  }

  if (lastError?.status === 401 || lastError?.status === 403) {
    throw new ServiceUnavailableError(
      'The AI Assistant could not verify workspace credentials. Please contact your administrator.',
      503
    );
  }

  if (lastError?.status === 429) {
    throw new ServiceUnavailableError(
      'The AI Assistant is experiencing heavy office traffic right now. Please wait a few seconds and try again.',
      429
    );
  }

  throw new ServiceUnavailableError(
    'The AI Assistant could not complete this request right now. Please try again in a moment.',
    503
  );
}
