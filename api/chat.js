import { callGeminiWithFallback, ServiceUnavailableError } from './_lib/gemini.js';
import {
  checkAbuseGuard,
  ensurePostMethod,
  getRequestProStatus,
  parseBody,
} from './_lib/security.js';

function buildOfficeContext(profile = {}) {
  const divisionZone = String(profile.divisionZone || '').trim();
  const department = String(profile.department || '').trim();
  const place = String(profile.place || '').trim();
  const signatory = String(profile.signatory || '').trim();
  const filePrefix = String(profile.filePrefix || '').trim();

  const lines = [];
  if (divisionZone) lines.push(`Division/Zone: ${divisionZone}`);
  if (department) lines.push(`Branch/Department: ${department}`);
  if (place) lines.push(`Station/Place: ${place}`);
  if (signatory) lines.push(`Signatory Designation: ${signatory}`);
  if (filePrefix) lines.push(`File Prefix: ${filePrefix}`);
  return lines.length > 0 ? `\nUser's Saved Office Profile:\n${lines.join('\n')}` : '';
}

function normalizeConversationTurns(rawMessages, attachmentText, attachmentName, maxDocChars) {
  const cleaned = (Array.isArray(rawMessages) ? rawMessages : [])
    .filter((m) => m && typeof m.content === 'string' && m.content.trim().length > 0)
    .slice(-10)
    .map((m) => ({
      role: m.role === 'assistant' || m.role === 'model' ? 'model' : 'user',
      text: m.content.trim().slice(0, 12_000),
    }));

  // Ensure first turn is always a 'user' message as required by Gemini REST contents
  if (cleaned.length > 0 && cleaned[0].role === 'model') {
    cleaned.unshift({
      role: 'user',
      text: 'Please review the following office draft or circular context and help me refine it.',
    });
  }

  // Merge consecutive same-role messages to guarantee strict user/model alternation
  const merged = [];
  for (const item of cleaned) {
    const last = merged[merged.length - 1];
    if (last && last.role === item.role) {
      last.text = `${last.text}\n\n${item.text}`;
    } else {
      merged.push({ ...item });
    }
  }

  if (merged.length === 0) {
    return [];
  }

  const trimmedDoc =
    typeof attachmentText === 'string' ? attachmentText.trim().slice(0, maxDocChars) : '';

  if (trimmedDoc) {
    const docLabel = attachmentName ? `Attached Document (${attachmentName})` : 'Attached Document';
    const docBlock = `[${docLabel} — Extracted Text]\n"""\n${trimmedDoc}\n"""\n\n`;
    // Inject into the first user turn so every follow-up turn sees it cleanly
    merged[0].text = `${docBlock}${merged[0].text}`;
  }

  return merged.map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));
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
  const maxDocChars = isPro ? 45_000 : 25_000;
  const contents = normalizeConversationTurns(
    body.messages,
    body.attachmentText,
    body.attachmentName,
    maxDocChars
  );

  if (contents.length === 0) {
    res.status(400).json({ error: 'Please enter a message before sending.' });
    return;
  }

  const officeContext = buildOfficeContext(body.officeProfile || {});

  const systemInstruction = `You are RailDesk AI Office Assistant — a calm, experienced, and trustworthy helper designed for Indian Railway Clerks and Office Superintendents (Establishment, Accounts, Commercial, and General Administration).

How to help effectively:
1. Draft, refine, shorten, or formalize Railway letters, Green Sheet office notes, memorandums, charge sheets, transfer orders, and RTI replies.
2. Translate or polish official Rajbhasha Hindi phrasing using authentic Ministry of Railways / Central Government administrative vocabulary.
3. Provide accurate, easy-to-paste Excel / Calc formulas for leave registers, pay fixation tables, seniority rosters, and attendance sheets.
4. Answer questions clearly based on any attached circular or document text. If a document is attached, quote or cite clauses strictly from that attached text.
5. Be honest about uncertainty: if a question depends on a specific local Zonal/Divisional circular or rule number that has not been provided, state clearly what should be verified against the Railway Board RBE / IREC / IREM before issuing.
6. Write in plain, respectful, easy-to-scan formatting suited for printing or pasting into e-Office or MS Word. Avoid technical software jargon.${officeContext}`;

  try {
    const result = await callGeminiWithFallback({
      systemInstruction,
      contents,
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 4096,
      },
    });

    res.status(200).json({
      ok: true,
      isPro,
      reply: result.text.trim(),
    });
  } catch (err) {
    if (err instanceof ServiceUnavailableError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    res.status(500).json({
      error: 'The AI Assistant could not reply right now. Please try again in a moment.',
    });
  }
}
