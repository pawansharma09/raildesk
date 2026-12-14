import crypto from 'node:crypto';

const burstWindows = new Map();
const dailyIpCounts = new Map();

function sha256(value) {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

export function parseProCodes(rawCodes = process.env.PRO_ACCESS_CODES) {
  if (!rawCodes || typeof rawCodes !== 'string') {
    return [];
  }
  return rawCodes
    .split(',')
    .map((item) => item.trim().toUpperCase())
    .filter(Boolean);
}

export function verifyProCodeValue(candidateCode, rawCodes = process.env.PRO_ACCESS_CODES) {
  const validCodes = parseProCodes(rawCodes);
  if (validCodes.length === 0) {
    return { valid: false, configured: false };
  }

  const normalized = typeof candidateCode === 'string' ? candidateCode.trim().toUpperCase() : '';
  if (!normalized) {
    return { valid: false, configured: true };
  }

  const candidateDigest = sha256(normalized);
  for (const code of validCodes) {
    const codeDigest = sha256(code);
    if (crypto.timingSafeEqual(candidateDigest, codeDigest)) {
      return { valid: true, configured: true };
    }
  }

  return { valid: false, configured: true };
}

export function getRequestProStatus(req) {
  const rawHeader = req.headers?.['x-pro-access-code'];
  const headerValue = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  const result = verifyProCodeValue(headerValue);
  return {
    isPro: result.valid,
    hasHeader: Boolean(headerValue && String(headerValue).trim()),
    configured: result.configured,
  };
}

export function getClientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return String(forwarded[0]).trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function checkAbuseGuard(req, isPro) {
  const ip = getClientIp(req);
  const now = Date.now();

  // Short burst guard (per minute) to prevent accidental double-submits or scripts
  const minuteLimit = isPro ? 60 : 20;
  const recentTimestamps = (burstWindows.get(ip) || []).filter((ts) => now - ts < 60_000);
  if (recentTimestamps.length >= minuteLimit) {
    return {
      allowed: false,
      status: 429,
      message: 'Too many requests in a short time. Please wait a few seconds and try again.',
    };
  }
  recentTimestamps.push(now);
  burstWindows.set(ip, recentTimestamps);

  // Daily safety cap per office network IP for unauthenticated Free usage;
  // verified Pro Access Code headers always bypass this daily limit.
  if (!isPro) {
    const dayKey = `${ip}:${new Date().toISOString().slice(0, 10)}`;
    const count = dailyIpCounts.get(dayKey) || 0;
    if (count >= 120) {
      return {
        allowed: false,
        status: 429,
        message:
          'Daily office network request limit reached for the Free Plan. Enter a Pro Access Code for unlimited daily access.',
      };
    }
    dailyIpCounts.set(dayKey, count + 1);
  }

  return { allowed: true };
}

export function ensurePostMethod(req, res) {
  if (req.method === 'OPTIONS') {
    res.status(204).json({});
    return false;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed for this action.' });
    return false;
  }
  return true;
}

export function parseBody(req) {
  if (!req.body) {
    return {};
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  if (typeof req.body === 'object') {
    return req.body;
  }
  return {};
}
