const crypto = require('crypto');

const ITEM_TO_TAG = {
  hot: 'HOT',
  clash: 'CLASH',
  coins_500: 'C500',
  coins_1500: 'C1500',
  all_vip: 'ALL'
};

const TAG_TO_ITEM = {
  HOT: 'hot',
  CLASH: 'clash',
  C500: 'coins_500',
  C1500: 'coins_1500',
  ALL: 'all_vip'
};

const NONCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const redeemedVipCodes = new Map();

function getDirectMomoConfig() {
  const number = (process.env.MOMO_NUMBER || '066 03 01 15').trim();
  const rawNumber = number.replace(/\D/g, '') || '066030115';
  const name = (process.env.MOMO_NAME || 'GABAO VISION (Hadley)').trim();
  const whatsapp = (process.env.WHATSAPP_NUMBER || '24166030115').replace(/\D/g, '') || '24166030115';
  const adminPin = (process.env.ADMIN_VIP_PIN || '24166').trim();
  const secret = (process.env.VIP_CODE_SECRET || 'GV-TELLME-VIP-2026-GABON-HMAC-SECRET').trim();

  return {
    number,
    rawNumber,
    name,
    whatsapp,
    adminPin,
    secret
  };
}

function sha256Buf(val) {
  return crypto.createHash('sha256').update(String(val || '')).digest();
}

function verifyAdminPin(inputPin) {
  const cfg = getDirectMomoConfig();
  const a = sha256Buf(String(inputPin || '').trim());
  const b = sha256Buf(cfg.adminPin);
  return crypto.timingSafeEqual(a, b);
}

function signToken(tag, expStr, nonce, secret) {
  return crypto
    .createHmac('sha256', secret)
    .update(`${tag}:${expStr}:${nonce}`)
    .digest('hex')
    .slice(0, 4)
    .toUpperCase();
}

function randomNonce(len = 4) {
  let out = '';
  for (let i = 0; i < len; i++) {
    out += NONCE_ALPHABET[crypto.randomInt(0, NONCE_ALPHABET.length)];
  }
  return out;
}

function generateVipCode(itemId, ttlHours = 72) {
  const tag = ITEM_TO_TAG[itemId];
  if (!tag) {
    throw new Error('Article VIP inconnu.');
  }
  const cfg = getDirectMomoConfig();
  const expHr = Math.floor(Date.now() / 3600000) + Math.max(1, Math.min(168, Number(ttlHours) || 72));
  const expStr = expHr.toString(36).toUpperCase().padStart(5, '0');
  const nonce = randomNonce(4);
  const sig = signToken(tag, expStr, nonce, cfg.secret);

  return {
    code: `TM-${tag}-${expStr}${nonce}-${sig}`,
    itemId,
    expiresAt: expHr * 3600000
  };
}

function verifyAndNormalizeVipCode(rawCode) {
  const normalized = String(rawCode || '').trim().toUpperCase().replace(/\s+/g, '');
  const parts = normalized.split('-');
  if (parts.length !== 4 || parts[0] !== 'TM') {
    return { valid: false, error: 'Format du code invalide (ex: TM-HOT-XXXXX-XXXX).' };
  }

  const [, tag, token, sig] = parts;
  const itemId = TAG_TO_ITEM[tag];
  if (!itemId || token.length < 6 || sig.length !== 4) {
    return { valid: false, error: 'Code VIP invalide.' };
  }

  const nonce = token.slice(-4);
  const expStr = token.slice(0, -4);
  const expHr = parseInt(expStr, 36);
  if (!Number.isFinite(expHr)) {
    return { valid: false, error: 'Code VIP invalide.' };
  }

  const cfg = getDirectMomoConfig();
  const expectedSig = signToken(tag, expStr, nonce, cfg.secret);
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, error: 'Code VIP incorrect ou non reconnu.' };
  }

  if (expHr * 3600000 <= Date.now()) {
    return { valid: false, error: 'Ce code VIP a expiré. Contacte Gabao Vision sur WhatsApp.' };
  }

  if (redeemedVipCodes.has(normalized)) {
    return { valid: false, error: 'Ce code VIP a déjà été utilisé.' };
  }

  return {
    valid: true,
    normalized,
    itemId
  };
}

function markVipCodeRedeemed(normalized) {
  redeemedVipCodes.set(normalized, Date.now());
}

function pruneRedeemedVipCodes() {
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  for (const [code, ts] of redeemedVipCodes.entries()) {
    if (ts < cutoff) redeemedVipCodes.delete(code);
  }
}

module.exports = {
  getDirectMomoConfig,
  verifyAdminPin,
  generateVipCode,
  verifyAndNormalizeVipCode,
  markVipCodeRedeemed,
  pruneRedeemedVipCodes
};
