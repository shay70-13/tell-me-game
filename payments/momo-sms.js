const crypto = require('crypto');

const recentDeposits = new Map();
const MAX_DEPOSITS = 500;
const CLAIM_WINDOW_MS = 20 * 60 * 1000;
const RETENTION_MS = 24 * 60 * 60 * 1000;

function getMomoSmsSecret() {
  return (
    process.env.MOMO_SMS_SECRET ||
    process.env.VIP_CODE_SECRET ||
    'GV-TELLME-VIP-2026-GABON-HMAC-SECRET'
  ).trim();
}

function sha256Buf(val) {
  return crypto.createHash('sha256').update(String(val || '')).digest();
}

function verifyMomoSmsSecret(provided) {
  const clean = String(provided || '').trim();
  if (!clean) return false;
  const a = sha256Buf(clean);
  const b = sha256Buf(getMomoSmsSecret());
  return crypto.timingSafeEqual(a, b);
}

function extractGabonEightDigits(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('241')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  return d.length === 8 && /^[67]/.test(d) ? d : '';
}

function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseMoovSms({ from = '', message = '', ownNumber = '' }) {
  const norm = normalizeText(message);
  if (!norm || norm.length < 10) {
    return { ok: false, reason: 'SMS trop court ou vide.' };
  }

  // Reject outgoing transactions when not accompanied by a receipt keyword
  if (
    /(vous avez envoye|transfert effectue vers|retrait effectue|achat de credit|paiement effectue)/i.test(norm) &&
    !/\brecu[e]?\b/i.test(norm)
  ) {
    return { ok: false, reason: 'SMS sortant (envoi/retrait/achat) ignoré.' };
  }

  if (!/\b(recu|recue|credit[e]?|depot|transfert\s+de)\b/i.test(norm)) {
    return { ok: false, reason: 'Pas un SMS de réception Mobile Money.' };
  }

  if (!/(f\s*cfa|fcfa|xaf|\bf\b)/i.test(norm)) {
    return { ok: false, reason: 'Devise FCFA/XAF absente.' };
  }

  // Always split before balance keywords so account balance is never mistaken for deposit amount
  const preBalance = norm.split(/(?:nouveau\s+solde|solde\s*(?:actuel|disponible)?|balance)\b/i)[0] || norm;

  const amtMatch = preBalance.match(/(\d{1,3}(?:[\s.,]\d{3})+|\d+)(?:[.,]\d{1,2})?\s*(?:f\s*cfa|fcfa|xaf|f\b)/i);
  if (!amtMatch) {
    return { ok: false, reason: 'Montant reçu introuvable.' };
  }

  const cleanAmtDigits = amtMatch[1].replace(/[\s.,]/g, '');
  const amount = parseInt(cleanAmtDigits, 10);
  if (!Number.isFinite(amount) || amount < 100 || amount > 500000) {
    return { ok: false, reason: 'Montant hors limites.' };
  }

  const ownEight = extractGabonEightDigits(ownNumber);
  const phoneRegex = /(?:\+?241[\s.-]?)?0?([67]\d[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2})/g;
  let sender8 = '';
  let match;
  while ((match = phoneRegex.exec(preBalance)) !== null) {
    const candidate = extractGabonEightDigits(match[1]);
    if (candidate && candidate !== ownEight) {
      sender8 = candidate;
      break;
    }
  }

  const refMatch = norm.match(
    /(?:ref(?:erence)?|id\s*(?:trans(?:action)?)?|txn|trans(?:action)?\s*id)[\s.:#-]*([a-z0-9._-]{4,32})/i
  );
  const ref = refMatch ? refMatch[1].toUpperCase() : '';

  if (!sender8 && !ref) {
    return { ok: false, reason: 'Numéro expéditeur et référence introuvables.' };
  }

  const id = ref
    ? `REF:${ref}`
    : `HASH:${crypto
        .createHash('sha256')
        .update(`${sender8}:${amount}:${norm.slice(0, 120)}`)
        .digest('hex')
        .slice(0, 16)
        .toUpperCase()}`;

  return {
    ok: true,
    id,
    ref,
    sender8,
    amount,
    from: String(from || '').slice(0, 40),
    rawPreview: String(message).trim().slice(0, 140)
  };
}

function recordIncomingDeposit(parsed) {
  if (recentDeposits.has(parsed.id)) {
    return { duplicate: true, deposit: recentDeposits.get(parsed.id) };
  }

  if (recentDeposits.size >= MAX_DEPOSITS) {
    const oldestKey = recentDeposits.keys().next().value;
    if (oldestKey) recentDeposits.delete(oldestKey);
  }

  const deposit = {
    ...parsed,
    receivedAt: Date.now(),
    claimed: false,
    claimedAt: null,
    claimedItemId: null
  };
  recentDeposits.set(parsed.id, deposit);
  return { duplicate: false, deposit };
}

function claimMatchingDeposit({ phone = '', ref = '', requiredAmount = 0, itemId = '' }) {
  const sender8 = extractGabonEightDigits(phone);
  const cleanRef = String(ref || '').trim().toUpperCase();
  if (!sender8 && cleanRef.length < 4) {
    return { matched: false };
  }

  const now = Date.now();
  const candidates = [];

  for (const dep of recentDeposits.values()) {
    if (dep.claimed) continue;
    if (now - dep.receivedAt > CLAIM_WINDOW_MS) continue;
    if (dep.amount < requiredAmount) continue;

    if (cleanRef && dep.ref && dep.ref === cleanRef) {
      candidates.push({ dep, priority: 3 });
    } else if (sender8 && dep.sender8 === sender8) {
      candidates.push({ dep, priority: dep.amount === requiredAmount ? 2 : 1 });
    }
  }

  if (!candidates.length) {
    return { matched: false };
  }

  candidates.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return b.dep.receivedAt - a.dep.receivedAt;
  });

  const chosen = candidates[0].dep;
  chosen.claimed = true;
  chosen.claimedAt = now;
  chosen.claimedItemId = itemId;

  return { matched: true, deposit: chosen };
}

function maskPhone(eight) {
  if (!eight || eight.length < 8) return 'inconnu';
  return `0${eight.slice(0, 2)} ** ** ${eight.slice(-2)}`;
}

function listRecentDeposits(limit = 15) {
  return Array.from(recentDeposits.values())
    .sort((a, b) => b.receivedAt - a.receivedAt)
    .slice(0, limit)
    .map((d) => ({
      id: d.id,
      sender8: d.sender8,
      maskedSender: maskPhone(d.sender8),
      amount: d.amount,
      ref: d.ref,
      receivedAt: d.receivedAt,
      claimed: d.claimed,
      claimedItemId: d.claimedItemId
    }));
}

function pruneRecentDeposits() {
  const cutoff = Date.now() - RETENTION_MS;
  for (const [id, dep] of recentDeposits.entries()) {
    if ((dep.receivedAt || 0) < cutoff) {
      recentDeposits.delete(id);
    }
  }
}

module.exports = {
  getMomoSmsSecret,
  verifyMomoSmsSecret,
  extractGabonEightDigits,
  parseMoovSms,
  recordIncomingDeposit,
  claimMatchingDeposit,
  listRecentDeposits,
  pruneRecentDeposits
};
