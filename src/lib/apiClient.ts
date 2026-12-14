import type {
  ChatMessage,
  CircularSummaryResult,
  DrafterLanguage,
  DrafterTemplate,
  DrafterTone,
  OfficeProfile,
} from '../types/raildesk';

export class AssistantRequestError extends Error {
  readonly status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = 'AssistantRequestError';
    this.status = status;
  }
}

function buildHeaders(proCode: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (proCode && proCode.trim()) {
    headers['x-pro-access-code'] = proCode.trim();
  }
  return headers;
}

async function parseErrorResponse(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string; message?: string };
    if (data?.error) return data.error;
    if (data?.message) return data.message;
  } catch {
    // Ignore parse failure
  }
  return 'The AI Assistant could not finish this request right now. Please try again shortly.';
}

export async function verifyProAccessCode(
  code: string
): Promise<{ valid: boolean; normalizedCode?: string; message: string }> {
  let res: Response;
  try {
    res = await fetch('/api/verify-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
  } catch {
    throw new AssistantRequestError(
      'Unable to connect to verify the Pro Access Code. Please check your internet connection.',
      0
    );
  }

  const data = (await res.json().catch(() => ({}))) as {
    valid?: boolean;
    normalizedCode?: string;
    message?: string;
  };

  return {
    valid: Boolean(data.valid),
    normalizedCode: data.normalizedCode,
    message:
      data.message ||
      (data.valid
        ? 'Pro Plan activated! Unlimited daily AI Assistant uses are now unlocked.'
        : 'That Pro Access Code could not be verified.'),
  };
}

export interface NotingRequest {
  template: DrafterTemplate;
  subject: string;
  keyPoints: string;
  recipient: string;
  tone: DrafterTone;
  language: DrafterLanguage;
  fileNo: string;
  date: string;
  officeProfile: OfficeProfile;
}

export interface NotingResponse {
  bilingual: boolean;
  text: string;
  englishText?: string;
  hindiText?: string;
}

export async function generateNotingDraft(
  payload: NotingRequest,
  proCode: string
): Promise<NotingResponse> {
  let res: Response;
  try {
    res = await fetch('/api/generate', {
      method: 'POST',
      headers: buildHeaders(proCode),
      body: JSON.stringify({ mode: 'noting', payload }),
    });
  } catch {
    throw new AssistantRequestError(
      'Network connection interrupted. Please check your internet and try again.',
      0
    );
  }

  if (!res.ok) {
    throw new AssistantRequestError(await parseErrorResponse(res), res.status);
  }

  const result = (await res.json()) as { data: NotingResponse };
  return result.data;
}

export async function generateCircularSummary(
  payload: {
    circularText: string;
    focus: string;
    sourceName?: string;
    officeProfile: OfficeProfile;
  },
  proCode: string
): Promise<CircularSummaryResult> {
  let res: Response;
  try {
    res = await fetch('/api/generate', {
      method: 'POST',
      headers: buildHeaders(proCode),
      body: JSON.stringify({ mode: 'summarize', payload }),
    });
  } catch {
    throw new AssistantRequestError(
      'Network connection interrupted. Please check your internet and try again.',
      0
    );
  }

  if (!res.ok) {
    throw new AssistantRequestError(await parseErrorResponse(res), res.status);
  }

  const result = (await res.json()) as { data: CircularSummaryResult };
  return result.data;
}

export async function translateRajbhashaText(
  payload: {
    text: string;
    direction: 'en-to-hi' | 'hi-to-en';
  },
  proCode: string
): Promise<{ translatedText: string; direction: 'en-to-hi' | 'hi-to-en' }> {
  let res: Response;
  try {
    res = await fetch('/api/generate', {
      method: 'POST',
      headers: buildHeaders(proCode),
      body: JSON.stringify({ mode: 'translate', payload }),
    });
  } catch {
    throw new AssistantRequestError(
      'Network connection interrupted. Please check your internet and try again.',
      0
    );
  }

  if (!res.ok) {
    throw new AssistantRequestError(await parseErrorResponse(res), res.status);
  }

  const result = (await res.json()) as {
    data: { translatedText: string; direction: 'en-to-hi' | 'hi-to-en' };
  };
  return result.data;
}

export async function sendOfficeChatTurn(
  payload: {
    messages: Pick<ChatMessage, 'role' | 'content'>[];
    attachmentText?: string;
    attachmentName?: string;
    officeProfile: OfficeProfile;
  },
  proCode: string
): Promise<{ reply: string }> {
  let res: Response;
  try {
    res = await fetch('/api/chat', {
      method: 'POST',
      headers: buildHeaders(proCode),
      body: JSON.stringify(payload),
    });
  } catch {
    throw new AssistantRequestError(
      'Network connection interrupted. Please check your internet and try again.',
      0
    );
  }

  if (!res.ok) {
    throw new AssistantRequestError(await parseErrorResponse(res), res.status);
  }

  const result = (await res.json()) as { reply: string };
  return { reply: result.reply };
}
