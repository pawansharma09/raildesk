import { ensurePostMethod, parseBody, verifyProCodeValue } from './_lib/security.js';

export default async function handler(req, res) {
  if (!ensurePostMethod(req, res)) {
    return;
  }

  const body = parseBody(req);
  const candidate = typeof body.code === 'string' ? body.code.trim() : '';

  if (!candidate) {
    res.status(400).json({
      valid: false,
      message: 'Please enter a Pro Access Code before clicking Activate Pro.',
    });
    return;
  }

  const { valid, configured } = verifyProCodeValue(candidate);

  if (!configured) {
    res.status(503).json({
      valid: false,
      message:
        'Pro Access Codes are not configured for this office workspace yet. Please contact the administrator.',
    });
    return;
  }

  if (!valid) {
    res.status(401).json({
      valid: false,
      message:
        'That Pro Access Code was not recognized. Please check for spelling mistakes or request a valid code by email.',
    });
    return;
  }

  res.status(200).json({
    valid: true,
    normalizedCode: candidate.toUpperCase(),
    message: 'Pro Plan activated! Unlimited daily AI Assistant uses are now unlocked.',
  });
}
