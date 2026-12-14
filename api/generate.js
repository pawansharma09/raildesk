import { callGeminiWithFallback, ServiceUnavailableError } from './_lib/gemini.js';
import {
  checkAbuseGuard,
  ensurePostMethod,
  getRequestProStatus,
  parseBody,
} from './_lib/security.js';

function formatOfficeHeader(profile = {}) {
  const divisionZone = String(profile.divisionZone || '').trim();
  const department = String(profile.department || '').trim();
  const place = String(profile.place || '').trim();
  const signatory = String(profile.signatory || '').trim();
  const filePrefix = String(profile.filePrefix || '').trim();

  const parts = [];
  if (divisionZone) parts.push(`Zone / Division: ${divisionZone}`);
  if (department) parts.push(`Office / Branch: ${department}`);
  if (place) parts.push(`Place / Station: ${place}`);
  if (signatory) parts.push(`Signatory Designation: ${signatory}`);
  if (filePrefix) parts.push(`File Prefix: ${filePrefix}`);
  return parts.length > 0
    ? parts.join('\n')
    : 'Use standard Indian Railways placeholders such as [Division / Zone], [Branch / Office], [Signatory Designation] where specific office details are not provided.';
}

function parseJsonSafely(rawText) {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

async function handleNotingMode(payload) {
  const template = String(payload.template || 'Office Note (Green Sheet)').trim();
  const subject = String(payload.subject || '').trim();
  const keyPoints = String(payload.keyPoints || '').trim();
  const recipient = String(payload.recipient || '').trim();
  const tone = String(payload.tone || 'Routine').trim();
  const language = String(payload.language || 'English').trim();
  const fileNo = String(payload.fileNo || '').trim();
  const date = String(payload.date || '').trim();
  const officeProfile = payload.officeProfile || {};

  if (!subject && !keyPoints) {
    throw new ServiceUnavailableError(
      'Please enter at least a Subject or Key Points before generating a draft.',
      400
    );
  }

  const officeContext = formatOfficeHeader(officeProfile);
  const isBilingual = language === 'Bilingual Side-by-Side';

  const systemInstruction = `You are a senior Indian Railways Office Superintendent with 25 years of experience in Establishment, Accounts, Commercial, and General Administration (Railway Board / Zonal / Divisional HQ).
Draft clear, formal, ready-to-issue Indian Railway office documents that follow authentic Central Government / Indian Railways formatting, NIC e-Office conventions, and Indian Railway Establishment Code / Manual style.
Rules:
- Keep output crisp, well-structured, free of filler commentary, and free of markdown asterisks or hashtags.
- Use clean numbered paragraphs (1., 2., 3.).
- Never invent specific RBE circular numbers or fake employee PF numbers unless provided by the user; use clear bracketed placeholders like [RBE No. / Date] or [PF / Employee No.] only where needed.
- Include the complete standard layout:
  * Office Header (Ministry of Railways / Zone / Division / Branch)
  * Document Title (e.g., OFFICE NOTE / MEMORANDUM / OFFICE ORDER / LETTER)
  * File No. & Date
  * Recipient ("To:") where appropriate for letters/memos/RTI
  * Subject ("Sub:") and Reference ("Ref:")
  * Formal numbered body
  * Standard Signatory Block and "Copy to:" where appropriate.`;

  const userPrompt = `Draft a "${template}" using the following details:

Office Profile:
${officeContext}

File / Reference No.: ${fileNo || '[File No.]'}
Date: ${date || '[Date]'}
Addressed To / Recipient: ${recipient || '[Concerned Officer / Employee]'}
Subject: ${subject || '[Based on Key Points below]'}
Tone: ${tone}
Output Language: ${language}

Key Points / Instructions from Clerk:
${keyPoints || 'Draft a complete standard format based on the subject.'}

Template-specific expectations:
- If "Office Note (Green Sheet)": Format as an internal Green Sheet / e-Office Put-Up Note with File No., Date, Sub, Ref, crisp factual paragraphs, clear recommendation, and "Submitted for kind perusal and approval please." (or Hindi equivalent).
- If "Memorandum / Show Cause": Format formally with clear observation, rule/duty expectation, specific reply window (e.g., 7 days), and "By Order" signatory block.
- If "Leave Sanction Order": Format as an Office Order showing employee/designation, leave type & dates, balance impact if mentioned, and standard "Copy to: Bill Section / Service Book / Employee".
- If "Forwarding Letter": Format with "To:", "Sub:", "Ref:", forwarding text, "Encl: As above", and "Copy to:".
- If "Transfer / Relieving Order": Format as an Office Order detailing relieving unit, reporting unit, handover of charge, and copies to Accounts/Service Book.
- If "RTI Reply Draft": Format under "RTI Act, 2005", addressing each query point-wise factually, and include the First Appellate Authority appeal clause (within 30 days).

Tone guidance:
- Routine: Standard courteous administrative Railway phrasing.
- Urgent: Highlight priority ("URGENT / TIME-BOUND" or "अति आवश्यक") and clear due dates.
- Strict: Firm, rule-based administrative tone emphasizing compliance and accountability without rudeness.`;

  if (isBilingual) {
    const result = await callGeminiWithFallback({
      systemInstruction: `${systemInstruction}
You MUST produce BOTH an authentic official English version and an authentic official Rajbhasha Hindi (Devanagari) version with parallel paragraph structure.`,
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 4096,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            englishText: {
              type: 'STRING',
              description: 'Complete formatted official Indian Railway document in English.',
            },
            hindiText: {
              type: 'STRING',
              description:
                'Parallel complete formatted official Indian Railway document in Rajbhasha Hindi (Devanagari).',
            },
          },
          required: ['englishText', 'hindiText'],
        },
      },
    });

    const parsed = parseJsonSafely(result.text);
    if (parsed && typeof parsed.englishText === 'string' && typeof parsed.hindiText === 'string') {
      return {
        bilingual: true,
        englishText: parsed.englishText.trim(),
        hindiText: parsed.hindiText.trim(),
        text: `${parsed.englishText.trim()}\n\n---\n\n${parsed.hindiText.trim()}`,
      };
    }

    return {
      bilingual: true,
      englishText: result.text.trim(),
      hindiText: result.text.trim(),
      text: result.text.trim(),
    };
  }

  const langDirective =
    language === 'Official Rajbhasha Hindi'
      ? 'Write the ENTIRE document strictly in official Indian Railway Rajbhasha Hindi (Devanagari script), using authentic terms such as कार्यालय टिप्पण, ज्ञापन, कार्यालय आदेश, सेवा में, विषय, संदर्भ, अवलोकनार्थ एवं अनुमोदनार्थ प्रस्तुत, संलग्न, सूचनार्थ एवं आवश्यक कार्रवाई हेतु, प्रतिलिपि.'
      : 'Write the ENTIRE document strictly in clean, formal Indian Government / Railway administrative English.';

  const result = await callGeminiWithFallback({
    systemInstruction,
    contents: [
      {
        role: 'user',
        parts: [{ text: `${userPrompt}\n\n${langDirective}` }],
      },
    ],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 4096,
    },
  });

  return {
    bilingual: false,
    text: result.text.trim(),
  };
}

async function handleSummarizeMode(payload, isPro) {
  const rawCircular = String(payload.circularText || '').trim();
  const focus = String(payload.focus || 'General Summary & Put-Up Note').trim();
  const sourceName = String(payload.sourceName || '').trim();
  const officeProfile = payload.officeProfile || {};

  if (rawCircular.length < 30) {
    throw new ServiceUnavailableError(
      'Please paste the circular text or attach a readable PDF/TXT file (at least a few lines).',
      400
    );
  }

  const maxChars = isPro ? 45_000 : 25_000;
  const circularText = rawCircular.slice(0, maxChars);
  const wasTrimmed = rawCircular.length > maxChars;
  const officeContext = formatOfficeHeader(officeProfile);

  const systemInstruction = `You are a senior Indian Railways Office Superintendent helping clerks review Railway Board circulars (RBEs), Zonal/DRM letters, and staff grievances.
Read the source text carefully and extract accurate, practical office intelligence without inventing figures or deadlines not supported by the text.
Write in plain, crisp Indian Government administrative English.`;

  const userPrompt = `Analyze the following official Railway circular / letter${sourceName ? ` (${sourceName})` : ''}.
Review Focus: ${focus}

Office Profile for Put-Up Note:
${officeContext}

Circular / Letter Text:
"""
${circularText}
"""`;

  const result = await callGeminiWithFallback({
    systemInstruction,
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 4096,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          circularTitle: {
            type: 'STRING',
            description: 'Concise subject / RBE or letter reference detected in the document.',
          },
          actionsAndDeadlines: {
            type: 'ARRAY',
            items: { type: 'STRING' },
            description:
              'Actionable tasks, compliance deadlines, target offices/sections, and reporting requirements.',
          },
          keyRulesAndFigures: {
            type: 'ARRAY',
            items: { type: 'STRING' },
            description:
              'Important rules, eligibility conditions, pay/allowance figures, dates, or rule citations from the text.',
          },
          putUpReply: {
            type: 'STRING',
            description:
              'Complete ready-to-submit Office Put-Up Note (Green Sheet) or compliance reply incorporating the Office Profile.',
          },
        },
        required: [
          'circularTitle',
          'actionsAndDeadlines',
          'keyRulesAndFigures',
          'putUpReply',
        ],
      },
    },
  });

  const parsed = parseJsonSafely(result.text);
  if (parsed && typeof parsed === 'object') {
    return {
      circularTitle: String(parsed.circularTitle || sourceName || 'Circular Summary').trim(),
      actionsAndDeadlines: Array.isArray(parsed.actionsAndDeadlines)
        ? parsed.actionsAndDeadlines.map((s) => String(s).trim()).filter(Boolean)
        : [],
      keyRulesAndFigures: Array.isArray(parsed.keyRulesAndFigures)
        ? parsed.keyRulesAndFigures.map((s) => String(s).trim()).filter(Boolean)
        : [],
      putUpReply: String(parsed.putUpReply || '').trim(),
      wasTrimmed,
    };
  }

  return {
    circularTitle: sourceName || 'Circular Summary',
    actionsAndDeadlines: ['Review the full put-up note below for required office action.'],
    keyRulesAndFigures: ['Key points extracted directly in the put-up note below.'],
    putUpReply: result.text.trim(),
    wasTrimmed,
  };
}

async function handleTranslateMode(payload, isPro) {
  const rawText = String(payload.text || '').trim();
  const direction = payload.direction === 'hi-to-en' ? 'hi-to-en' : 'en-to-hi';

  if (!rawText) {
    throw new ServiceUnavailableError('Please enter text to translate.', 400);
  }

  const maxChars = isPro ? 15_000 : 8_000;
  const text = rawText.slice(0, maxChars);

  const systemInstruction = `You are a Rajbhasha Adhikari (Official Language Officer) in Indian Railways.
Translate official Railway correspondence accurately while preserving file numbers, dates, figures, designations, and paragraph numbering.
Return ONLY the translated text without introductory explanations or extra commentary.

Key Official Railway Terminology Reference:
- Submitted for perusal = अवलोकनार्थ प्रस्तुत
- Submitted for approval = अनुमोदनार्थ प्रस्तुत
- Office Note = कार्यालय टिप्पण
- Memorandum = ज्ञापन
- Enclosed / Attached = संलग्न
- Sanctioned / Approved = स्वीकृत
- As proposed = यथाप्रस्तावित
- For information and necessary action = सूचनार्थ एवं आवश्यक कार्रवाई हेतु
- Establishment Branch = स्थापना शाखा
- Service Book = सेवा पुस्तिका
- Senior Divisional Personnel Officer = वरिष्ठ मंडल कार्मिक अधिकारी
- Office Superintendent = कार्यालय अधीक्षक
- Reminder = अनुस्मारक
- Relieving Order = कार्यमुक्ति आदेश`;

  const directive =
    direction === 'en-to-hi'
      ? 'Translate the following Indian Railway office text from English into formal Official Rajbhasha Hindi (Devanagari script):'
      : 'Translate the following Indian Railway office text from Hindi into formal Official Indian Government / Railway English:';

  const result = await callGeminiWithFallback({
    systemInstruction,
    contents: [
      {
        role: 'user',
        parts: [{ text: `${directive}\n\n${text}` }],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 4096,
    },
  });

  return {
    translatedText: result.text.trim(),
    direction,
  };
}

export default async function handler(req, res) {
  if (!ensurePostMethod(req, res)) {
    return;
  }

  const { isPro } = getRequestProStatus(req);
  const guard = checkAbuseGuard(req, isPro);
  if (!guard.allowed) {
    res.status(guard.status).json({ error: guard.message });
    return;
  }

  const body = parseBody(req);
  const mode = String(body.mode || '').trim();
  const payload = body.payload && typeof body.payload === 'object' ? body.payload : {};

  try {
    let data;
    if (mode === 'noting') {
      data = await handleNotingMode(payload);
    } else if (mode === 'summarize') {
      data = await handleSummarizeMode(payload, isPro);
    } else if (mode === 'translate') {
      data = await handleTranslateMode(payload, isPro);
    } else {
      res.status(400).json({ error: 'Unsupported tool action requested.' });
      return;
    }

    res.status(200).json({ ok: true, isPro, data });
  } catch (err) {
    if (err instanceof ServiceUnavailableError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    res.status(500).json({
      error: 'The AI Assistant could not finish this request right now. Please try again shortly.',
    });
  }
}
