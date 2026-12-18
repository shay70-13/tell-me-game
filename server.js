const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');
const { PACKS, COIN_BUNDLES, getShopItemById, BOT_PROFILES, BOT_MESSAGES, BOT_AVEUX } = require('./data/packs');
const {
  getSingPayConfig,
  initiateUssdPush,
  initiateExternalCheckout,
  checkTransactionStatus
} = require('./payments/singpay');
const {
  getDirectMomoConfig,
  verifyAdminPin,
  generateVipCode,
  verifyAndNormalizeVipCode,
  markVipCodeRedeemed,
  pruneRedeemedVipCodes
} = require('./payments/vip-codes');
const {
  verifyMomoSmsSecret,
  parseMoovSms,
  recordIncomingDeposit,
  claimMatchingDeposit,
  listRecentDeposits,
  pruneRecentDeposits
} = require('./payments/momo-sms');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const server = http.createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 1.5e6,
  cors: {
    origin: true,
    methods: ['GET', 'POST']
  }
});

const redeemedTransactions = new Map();
const pendingTransactions = new Map();

// =========================================================================
// SÉCURITÉ, EN-TÊTES HTTP, ANTI-ABU / RATE-LIMITING & MOTEUR D'ALERTES
// =========================================================================
const securityAlerts = [];
const httpRateBuckets = new Map();
const socketRateBuckets = new Map();

function logSecurityAlert(level, code, details = {}) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    code,
    ...details
  };
  securityAlerts.push(entry);
  if (securityAlerts.length > 100) securityAlerts.shift();
  const tag = `[SECURITY:${level.toUpperCase()}] ${code}`;
  if (level === 'error' || level === 'critical') {
    console.error(tag, JSON.stringify(details));
  } else {
    console.warn(tag, JSON.stringify(details));
  }
}

function emitAlert(socket, type, message, title) {
  if (!socket) return;
  socket.emit('server_alert', {
    type: type || 'info',
    title: title || undefined,
    message,
    ts: Date.now()
  });
}

function sanitizeText(val, maxLen = 140) {
  if (typeof val !== 'string') return '';
  return val
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function checkRateLimit(bucketMap, key, limit, windowMs) {
  const now = Date.now();
  const cutoff = now - windowMs;
  const arr = (bucketMap.get(key) || []).filter((t) => t > cutoff);
  if (arr.length >= limit) {
    bucketMap.set(key, arr);
    return false;
  }
  arr.push(now);
  bucketMap.set(key, arr);
  return true;
}

// Security headers on all responses
const ALLOWED_CORS_ORIGINS = new Set([
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'https://tell-me-game.onrender.com'
]);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (
    origin &&
    (ALLOWED_CORS_ORIGINS.has(origin) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin))
  ) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Pin, X-Momo-Secret');
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS' && (req.path.startsWith('/api/') || req.path === '/health')) {
    return res.sendStatus(204);
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'microphone=(self), camera=(self), geolocation=()');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' ws: wss: https://tell-me-game.onrender.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
  );
  next();
});

// Block direct access to sensitive files, dotfiles and server source directories
app.use((req, res, next) => {
  if (/^\/(\.|server\.js|package(-lock)?\.json|render\.yaml|capacitor\.config\.json|payments\/|data\/|scripts\/)/i.test(req.path)) {
    logSecurityAlert('warn', 'FORBIDDEN_PATH_PROBE', { ip: req.ip, path: req.path });
    return res.status(403).json({ error: 'Accès interdit.' });
  }
  next();
});

const distDir = path.join(__dirname, 'dist');
const publicDir = path.join(__dirname, 'public');
const staticRoot = fs.existsSync(path.join(distDir, 'index.html')) ? distDir : publicDir;

app.use(
  express.static(staticRoot, {
    dotfiles: 'deny',
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html') || filePath.endsWith('sw.js')) {
        res.setHeader('Cache-Control', 'no-cache');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    }
  })
);
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: false, limit: '20kb' }));

// Lightweight health check for anti-sleep pings (Cron-job.org / UptimeRobot / GitHub Actions)
app.get('/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    status: 'ok',
    game: 'tell-me',
    version: '2.0',
    activeRooms: rooms.size,
    uptimeSec: Math.round(process.uptime())
  });
});

// =========================================================================
// MUR ANONYME « JEUDI CONFESSION 241 » (Rétention 7j/7)
// =========================================================================
const CONFESSIONS_FILE = path.join(__dirname, 'data', 'confessions-wall.json');
const CONFESSION_CITIES = ['Libreville', 'Port-Gentil', 'Franceville', 'Akanda', 'Oyem', 'Diaspora'];
const CONFESSION_TAGS = ['🔥 Crush', '🤫 Secret', '😈 Soirée', '💸 Dossier'];
const CONFESSION_REACTIONS = ['🔥', '💀', '🧢', '😱'];

let confessionsWall = [];
try {
  if (fs.existsSync(CONFESSIONS_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(CONFESSIONS_FILE, 'utf8'));
    if (Array.isArray(parsed)) confessionsWall = parsed;
  }
} catch (_) {
  confessionsWall = [];
}

function persistConfessionsWall() {
  try {
    fs.writeFile(CONFESSIONS_FILE, JSON.stringify(confessionsWall.slice(0, 80), null, 2), () => {});
  } catch (_) {}
}

app.get('/api/confessions', (req, res) => {
  const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
  const list =
    city && CONFESSION_CITIES.includes(city)
      ? confessionsWall.filter((c) => c.city === city)
      : confessionsWall;
  res.json({ confessions: list.slice(0, 60) });
});

app.post('/api/confessions', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(httpRateBuckets, `conf:${ip}`, 3, 60000)) {
    return res.status(429).json({ error: 'Patiente 1 minute avant de publier une autre confession.' });
  }
  const text = sanitizeText(req.body?.text, 280);
  if (text.length < 10) {
    return res.status(400).json({ error: 'Écris une vraie confession (au moins 10 caractères).' });
  }
  const city = CONFESSION_CITIES.includes(req.body?.city) ? req.body.city : 'Libreville';
  const tag = CONFESSION_TAGS.includes(req.body?.tag) ? req.body.tag : '🤫 Secret';
  const entry = {
    id: `conf-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    city,
    tag,
    text,
    reactions: { '🔥': 0, '💀': 0, '🧢': 0, '😱': 0 },
    comments: [],
    createdAt: Date.now()
  };
  confessionsWall.unshift(entry);
  if (confessionsWall.length > 80) confessionsWall = confessionsWall.slice(0, 80);
  persistConfessionsWall();
  res.status(201).json({ confession: entry });
});

app.post('/api/confessions/:id/react', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(httpRateBuckets, `creact:${ip}`, 30, 30000)) {
    return res.status(429).json({ error: 'Trop de réactions d’un coup.' });
  }
  const entry = confessionsWall.find((c) => c.id === req.params.id);
  if (!entry) return res.status(404).json({ error: 'Confession introuvable.' });
  const emoji = req.body?.emoji;
  if (!CONFESSION_REACTIONS.includes(emoji)) {
    return res.status(400).json({ error: 'Réaction invalide.' });
  }
  entry.reactions = entry.reactions || { '🔥': 0, '💀': 0, '🧢': 0, '😱': 0 };
  entry.reactions[emoji] = (entry.reactions[emoji] || 0) + 1;
  persistConfessionsWall();
  res.json({ confession: entry });
});

app.post('/api/confessions/:id/comment', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(httpRateBuckets, `ccmt:${ip}`, 8, 60000)) {
    return res.status(429).json({ error: 'Ralentis un peu sur les commentaires.' });
  }
  const entry = confessionsWall.find((c) => c.id === req.params.id);
  if (!entry) return res.status(404).json({ error: 'Confession introuvable.' });
  const text = sanitizeText(req.body?.text, 160);
  if (text.length < 2) return res.status(400).json({ error: 'Commentaire trop court.' });
  const pseudo = sanitizeText(req.body?.pseudo, 20) || 'Anonyme 241';
  entry.comments = Array.isArray(entry.comments) ? entry.comments : [];
  entry.comments.push({ pseudo, text, ts: Date.now() });
  if (entry.comments.length > 30) entry.comments = entry.comments.slice(-30);
  persistConfessionsWall();
  res.json({ confession: entry });
});

// =========================================================================
// MONÉTISATION MOOV MONEY DIRECT + CODES VIP (ET SINGPAY CONSERVÉ EN SECOURS)
// =========================================================================
app.get('/api/shop/catalog', (_req, res) => {
  const momoCfg = getDirectMomoConfig();
  res.json({
    provider: 'moov_direct',
    currency: 'FCFA (XAF)',
    configured: true,
    momo: {
      number: momoCfg.number,
      rawNumber: momoCfg.rawNumber,
      name: momoCfg.name,
      whatsapp: momoCfg.whatsapp
    },
    coinBundles: COIN_BUNDLES,
    premiumPacks: Object.values(PACKS).filter((p) => p.isPremium)
  });
});

app.get('/vip-admin', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.sendFile(path.join(staticRoot, 'vip-admin.html'));
});

function applyRewardToRoom(item, socketId, roomCode, sourceLabel = 'Moov Money') {
  const activeRoomCode = sanitizeText(roomCode, 8).toUpperCase();
  if (!activeRoomCode || !rooms.has(activeRoomCode)) return;
  const room = rooms.get(activeRoomCode);
  if (item.type === 'coins' && socketId) {
    const p = room.players.find((pl) => pl.id === socketId);
    if (p) {
      p.coins += item.coins;
      addSystemChat(room, `🪙 ${p.name} a activé +${item.coins} pièces via ${sourceLabel} !`);
      broadcastRoom(room);
    }
  } else if (item.type === 'pack') {
    room.packId = item.packId;
    addSystemChat(room, `👑 Pack VIP "${item.title}" débloqué pour tout le salon (${sourceLabel}) !`);
    broadcastRoom(room);
  } else if (item.type === 'all_vip') {
    room.packId = 'hot';
    if (socketId) {
      const p = room.players.find((pl) => pl.id === socketId);
      if (p) p.coins += item.coins || 500;
    }
    addSystemChat(room, `👑 Pass VIP Intégral activé pour tout le salon (${sourceLabel}) !`);
    broadcastRoom(room);
  }
}

app.post('/api/vip/redeem', (req, res) => {
  if (!checkRateLimit(httpRateBuckets, `vip_redeem:${req.ip}`, 8, 60000)) {
    logSecurityAlert('warn', 'HTTP_VIP_REDEEM_RATE_LIMIT', { ip: req.ip });
    return res.status(429).json({ error: 'Trop de tentatives. Patiente 1 minute.' });
  }

  const { code, socketId, roomCode } = req.body || {};
  const check = verifyAndNormalizeVipCode(code);
  if (!check.valid) {
    logSecurityAlert('warn', 'VIP_CODE_INVALID', { ip: req.ip, reason: check.error });
    return res.status(400).json({ error: check.error || 'Code VIP invalide.' });
  }

  const item = getShopItemById(check.itemId);
  if (!item) {
    return res.status(400).json({ error: 'Article VIP introuvable.' });
  }

  markVipCodeRedeemed(check.normalized);
  applyRewardToRoom(item, socketId, roomCode, 'Code VIP');

  return res.json({ approved: true, item });
});

app.post('/api/payments/momo-sms', (req, res) => {
  if (!checkRateLimit(httpRateBuckets, `momo_sms:${req.ip}`, 30, 60000)) {
    logSecurityAlert('warn', 'HTTP_MOMO_SMS_RATE_LIMIT', { ip: req.ip });
    return res.status(429).json({ error: 'Trop de requêtes SMS.' });
  }

  const authHeader = String(req.headers.authorization || '');
  const bearerSecret = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const providedSecret =
    req.headers['x-momo-secret'] ||
    bearerSecret ||
    req.body?.secret ||
    req.query?.secret ||
    '';

  if (!verifyMomoSmsSecret(providedSecret)) {
    logSecurityAlert('warn', 'MOMO_SMS_BAD_SECRET', { ip: req.ip });
    return res.status(401).json({ error: 'Secret SMS invalide.' });
  }

  const body = req.body || {};
  const message = body.message || body.text || body.body || body.sms || body.msg || '';
  const from = body.from || body.sender || body.address || '';

  const parsed = parseMoovSms({
    from,
    message,
    ownNumber: getDirectMomoConfig().rawNumber
  });

  if (!parsed.ok) {
    return res.status(200).json({ ignored: true, reason: parsed.reason });
  }

  const rec = recordIncomingDeposit(parsed);
  console.log(
    `[Moov SMS Deposit] amount=${parsed.amount} XAF sender=***${parsed.sender8.slice(-4)} ref=${parsed.ref || '-'} dup=${rec.duplicate}`
  );
  return res.status(200).json({
    ok: true,
    recorded: !rec.duplicate,
    duplicate: rec.duplicate,
    amount: parsed.amount,
    sender8: parsed.sender8,
    ref: parsed.ref
  });
});

app.post('/api/payments/claim-sms', (req, res) => {
  if (!checkRateLimit(httpRateBuckets, `claim_sms:${req.ip}`, 25, 60000)) {
    return res.status(429).json({ error: 'Trop de vérifications. Patiente quelques secondes.' });
  }

  const { itemId, phone, ref, socketId, roomCode } = req.body || {};
  const item = getShopItemById(itemId);
  if (!item) {
    return res.status(400).json({ error: 'Article introuvable.' });
  }

  const match = claimMatchingDeposit({
    phone,
    ref,
    requiredAmount: item.amountXof,
    itemId: item.id
  });

  if (!match.matched) {
    return res.status(200).json({
      approved: false,
      waiting: true,
      message: 'Dépôt pas encore reçu. Si tu viens d’envoyer, patiente quelques secondes...'
    });
  }

  applyRewardToRoom(item, socketId, roomCode, 'Moov Money Auto');
  return res.status(200).json({
    approved: true,
    item,
    deposit: {
      amount: match.deposit.amount,
      ref: match.deposit.ref
    }
  });
});

app.post('/api/vip/generate', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!checkRateLimit(httpRateBuckets, `vip_gen:${req.ip}`, 20, 300000)) {
    logSecurityAlert('warn', 'HTTP_VIP_GEN_RATE_LIMIT', { ip: req.ip });
    return res.status(429).json({ error: 'Trop de requêtes. Patiente quelques minutes.' });
  }

  const { pin, itemId, ttlHours } = req.body || {};
  if (!verifyAdminPin(pin)) {
    logSecurityAlert('warn', 'ADMIN_VIP_BAD_PIN', { ip: req.ip });
    return res.status(401).json({ error: 'Code PIN administrateur incorrect.' });
  }

  const item = getShopItemById(itemId);
  if (!item) {
    return res.status(400).json({ error: 'Article invalide.' });
  }

  const safeTtl = Math.min(168, Math.max(1, Number(ttlHours) || 72));
  const generated = generateVipCode(item.id, safeTtl);
  return res.json({
    ok: true,
    code: generated.code,
    item,
    expiresAt: generated.expiresAt
  });
});

app.post('/api/vip/recent-deposits', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!checkRateLimit(httpRateBuckets, `vip_dep:${req.ip}`, 20, 300000)) {
    return res.status(429).json({ error: 'Trop de requêtes.' });
  }
  const { pin } = req.body || {};
  if (!verifyAdminPin(pin)) {
    logSecurityAlert('warn', 'ADMIN_VIP_BAD_PIN', { ip: req.ip });
    return res.status(401).json({ error: 'Code PIN administrateur incorrect.' });
  }
  return res.json({ ok: true, deposits: listRecentDeposits(15) });
});

app.post('/api/vip/test-sms', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!checkRateLimit(httpRateBuckets, `vip_test_sms:${req.ip}`, 10, 300000)) {
    return res.status(429).json({ error: 'Trop de tests d’affilée.' });
  }
  const { pin, phone, amount } = req.body || {};
  if (!verifyAdminPin(pin)) {
    logSecurityAlert('warn', 'ADMIN_VIP_BAD_PIN', { ip: req.ip });
    return res.status(401).json({ error: 'Code PIN administrateur incorrect.' });
  }
  const cleanPhone = sanitizeText(phone, 16) || '062123456';
  const numAmt = Math.max(100, Math.min(500000, Math.round(Number(amount) || 1000)));
  const testRef = `TEST${Date.now().toString(36).toUpperCase()}`;
  const sampleSms = `Vous avez recu ${numAmt} FCFA de ${cleanPhone}. Nouveau solde: 50000 FCFA. Ref: ${testRef}`;
  const parsed = parseMoovSms({
    from: 'MoovMoney',
    message: sampleSms,
    ownNumber: getDirectMomoConfig().rawNumber
  });
  if (!parsed.ok) {
    return res.status(400).json({ error: parsed.reason });
  }
  const rec = recordIncomingDeposit(parsed);
  return res.json({ ok: true, parsed, recorded: !rec.duplicate });
});

app.post('/api/payments/create', async (req, res) => {
  if (!checkRateLimit(httpRateBuckets, `pay_create:${req.ip}`, 10, 60000)) {
    logSecurityAlert('warn', 'HTTP_PAYMENT_RATE_LIMIT', { ip: req.ip, endpoint: '/api/payments/create' });
    return res.status(429).json({ error: 'Trop de requêtes. Patiente quelques secondes.' });
  }
  try {
    const { itemId, phone, operator, roomCode } = req.body || {};
    const item = getShopItemById(itemId);
    if (!item) {
      return res.status(400).json({ error: 'Article introuvable.' });
    }

    const cfg = getSingPayConfig();
    if (!cfg.configured) {
      return res.status(503).json({
        error: 'SINGPAY_NOT_CONFIGURED',
        message: 'Ajoute SINGPAY_CLIENT_ID, SINGPAY_CLIENT_SECRET et SINGPAY_WALLET_ID dans Render pour activer SingPay.'
      });
    }

    const reference = `TM-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const origin = `${req.headers['x-forwarded-proto'] || req.protocol}://${req.headers['x-forwarded-host'] || req.get('host')}`;

    let result;
    if (operator === 'ext') {
      const successUrl = `${origin}/?payment_return=1&ref=${encodeURIComponent(reference)}&item=${encodeURIComponent(item.id)}${roomCode ? `&room=${encodeURIComponent(roomCode)}` : ''}`;
      const errorUrl = `${origin}/?payment_error=1${roomCode ? `&room=${encodeURIComponent(roomCode)}` : ''}`;
      result = await initiateExternalCheckout({
        item,
        reference,
        successUrl,
        errorUrl,
        logoUrl: `${origin}/icon.svg`
      });
    } else {
      if (!phone || String(phone).replace(/\D/g, '').length < 8) {
        return res.status(400).json({ error: 'Entre un numéro Moov Money ou Airtel Money gabonais valide (ex: 062xxxxxx / 074xxxxxx).' });
      }
      result = await initiateUssdPush({
        item,
        phone,
        operator,
        reference
      });
    }

    pendingTransactions.set(result.transactionId, {
      itemId: item.id,
      reference,
      roomCode: roomCode || '',
      createdAt: Date.now()
    });
    pendingTransactions.set(reference, {
      itemId: item.id,
      transactionId: result.transactionId,
      roomCode: roomCode || '',
      createdAt: Date.now()
    });

    return res.json(result);
  } catch (err) {
    console.error('[SingPay create error]', err.message);
    if (err.message === 'SINGPAY_PENDING') {
      return res.status(503).json({
        error: 'SINGPAY_PENDING',
        message: 'Paiement Mobile Money bientôt disponible !'
      });
    }
    return res.status(500).json({ error: err.message || 'Erreur lors de la création du paiement SingPay.' });
  }
});

app.post('/api/payments/verify', async (req, res) => {
  if (!checkRateLimit(httpRateBuckets, `pay_verify:${req.ip}`, 10, 60000)) {
    logSecurityAlert('warn', 'HTTP_PAYMENT_RATE_LIMIT', { ip: req.ip, endpoint: '/api/payments/verify' });
    return res.status(429).json({ error: 'Trop de requêtes. Patiente quelques secondes.' });
  }
  try {
    const { transactionId, reference, itemId, socketId, roomCode } = req.body || {};
    const lookupKey = String(transactionId || reference || '');
    if (!lookupKey) {
      return res.status(400).json({ error: 'transactionId ou reference requis.' });
    }

    if (redeemedTransactions.has(lookupKey)) {
      return res.json({
        approved: true,
        alreadyRedeemed: true,
        item: redeemedTransactions.get(lookupKey)
      });
    }

    const pending = pendingTransactions.get(lookupKey);
    const tx = await checkTransactionStatus(
      String(transactionId || pending?.transactionId || reference),
      reference || pending?.reference || null
    );

    if (!tx.approved) {
      return res.json({
        approved: false,
        failed: tx.failed,
        status: tx.status,
        result: tx.result
      });
    }

    const resolvedItemId = pending?.itemId || itemId;
    const item = getShopItemById(resolvedItemId);
    if (!item) {
      return res.status(400).json({ error: 'Article acheté introuvable.' });
    }

    const savedItem = { ...item, _redeemedAt: Date.now() };
    redeemedTransactions.set(lookupKey, savedItem);
    if (tx.id) redeemedTransactions.set(tx.id, savedItem);
    if (tx.reference) redeemedTransactions.set(tx.reference, savedItem);

    const activeRoomCode = roomCode || pending?.roomCode;
    if (activeRoomCode && rooms.has(activeRoomCode)) {
      const room = rooms.get(activeRoomCode);
      if (item.type === 'coins' && socketId) {
        const p = room.players.find((pl) => pl.id === socketId);
        if (p) {
          p.coins += item.coins;
          addSystemChat(room, `🪙 ${p.name} a rechargé +${item.coins} pièces via SingPay !`);
          broadcastRoom(room);
        }
      } else if (item.type === 'pack') {
        room.packId = item.packId;
        addSystemChat(room, `👑 Pack VIP "${item.title}" débloqué pour tout le salon !`);
        broadcastRoom(room);
      }
    }

    return res.json({ approved: true, item });
  } catch (err) {
    console.error('[SingPay verify error]', err.message);
    return res.status(500).json({ error: err.message || 'Impossible de vérifier le paiement SingPay.' });
  }
});

// SingPay Server-to-Server Callback URL (configurer sur SingPay: https://tell-me-game.onrender.com/api/payments/callback)
app.post('/api/payments/callback', (req, res) => {
  const payload = req.body || {};
  const tx = payload.transaction || payload;
  console.log('[SingPay Callback]', tx._id || tx.id || tx.reference, tx.status, tx.result);
  res.status(200).json({ received: true });
});

const rooms = new Map();

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickUniqueDare(room, darePool, excludeSet = new Set()) {
  if (!Array.isArray(darePool) || darePool.length === 0) {
    return 'Exécute un gage choisi par tout le groupe !';
  }
  if (!(room.usedDares instanceof Set)) {
    room.usedDares = new Set();
  }
  let candidates = darePool.filter((d) => !room.usedDares.has(d) && !excludeSet.has(d));
  if (candidates.length === 0) {
    room.usedDares.clear();
    candidates = darePool.filter((d) => !excludeSet.has(d));
  }
  if (candidates.length === 0) {
    candidates = darePool;
  }
  const chosen = pickRandom(candidates);
  room.usedDares.add(chosen);
  return chosen;
}

function getPublicVoteSummary(room) {
  const counts = {};
  Object.values(room.publicVotes || {}).forEach((suspectId) => {
    counts[suspectId] = (counts[suspectId] || 0) + 1;
  });
  const total = Object.keys(room.publicVotes || {}).length;
  if (!total) return null;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  const p = room.players.find((pl) => pl.id === top[0]);
  return p ? { name: p.name, avatar: p.avatar, votes: top[1], total } : null;
}

function getRoomStateForClients(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    packId: room.packId,
    totalRounds: room.totalRounds,
    currentRound: room.currentRound,
    isTutorialRound: room.isTutorialRound,
    isLocalMode: Boolean(room.isLocalMode),
    phase: room.phase,
    spectatorCount: room.spectators.length,
    customDares: room.customDares,
    publicVoteSummary: getPublicVoteSummary(room),
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      score: p.score,
      coins: p.coins,
      isBot: p.isBot,
      isLocal: Boolean(p.isLocal),
      hasShield: Boolean(p.hasShield),
      doubleBet: Boolean(p.doubleBet),
      bluffsWon: p.bluffsWon,
      timesTargeted: p.timesTargeted,
      hasSubmitted: room.submissions.some((s) => s.authorId === p.id),
      hasVoted: room.currentReveal ? Boolean(room.votes[p.id]) : Boolean(room.minigameVotes[p.id])
    })),
    currentReveal: room.currentReveal
      ? {
          id: room.currentReveal.id,
          targetId: room.currentReveal.targetId,
          category: room.currentReveal.category,
          text: room.currentReveal.text,
          audio: room.currentReveal.audio || null,
          voiceEffect: room.currentReveal.voiceEffect || null,
          hintLetter: room.currentReveal.hintRevealed ? room.currentReveal.authorName[0].toUpperCase() : null,
          revealIndex: room.revealIndex,
          totalReveals: room.submissions.length
        }
      : null,
    verdict: room.verdict,
    minigame: room.minigame,
    minigameResult: room.minigameResult,
    recap: room.recap,
    chat: room.chat.slice(-30)
  };
}

function broadcastRoom(room) {
  room.lastActivityAt = Date.now();
  io.to(room.code).emit('room_state', getRoomStateForClients(room));
}

function addSystemChat(room, text) {
  room.chat.push({
    id: Date.now() + Math.random(),
    system: true,
    text,
    time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  });
}

function scheduleBotSubmissions(room) {
  const bots = room.players.filter((p) => p.isBot);
  bots.forEach((bot, idx) => {
    setTimeout(() => {
      if (room.phase !== 'writing') return;
      if (room.submissions.some((s) => s.authorId === bot.id)) return;

      const possibleTargets = room.players.filter((p) => p.id !== bot.id);
      const target = pickRandom(possibleTargets);
      const categories = ['confession', 'action', 'word', 'aveu'];
      const category = room.isTutorialRound ? 'confession' : pickRandom(categories);
      const text = room.isTutorialRound
        ? `Franchement ${target.name}, t'es la personne qui met le plus d'ambiance ici sans forcer.`
        : category === 'aveu'
        ? pickRandom(BOT_AVEUX)
        : pickRandom(BOT_MESSAGES);

      submitMessageForPlayer(room, bot, category === 'aveu' ? null : target.id, category, text);
    }, 1200 + idx * 900);
  });
}

function submitMessageForPlayer(room, player, targetId, category, text, audioDataUrl = null, voiceEffect = null) {
  if (room.phase !== 'writing') return;
  if (room.submissions.some((s) => s.authorId === player.id)) return;

  const isValidAudio =
    typeof audioDataUrl === 'string' &&
    audioDataUrl.length <= 650000 &&
    /^data:audio\/[a-z0-9.+-]+(?:;[a-z0-9=.-]+)*;base64,[a-z0-9+/=]+$/i.test(audioDataUrl);
  const safeEffect = ['dark', 'robot', 'chipmunk', 'raw'].includes(voiceEffect) ? voiceEffect : 'dark';

  const cleanText = sanitizeText(text, 220) || (isValidAudio ? '🎙️ Confession vocale anonyme' : '');
  if (cleanText.length < 1) return;

  const isSelfConfession = category === 'aveu';
  let target = null;
  if (!isSelfConfession) {
    target = room.players.find((p) => p.id === targetId);
    if (!target) return;
    target.timesTargeted += 1;
  }

  room.submissions.push({
    id: `${player.id}-${Date.now()}`,
    authorId: player.id,
    authorName: player.name,
    targetId: target ? target.id : null,
    category: category || 'confession',
    text: cleanText,
    audio: isValidAudio ? audioDataUrl : null,
    voiceEffect: isValidAudio ? safeEffect : null,
    hintRevealed: false
  });

  if (room.submissions.length >= room.players.length) {
    startRevealPhase(room);
  } else {
    broadcastRoom(room);
  }
}

function startWritingPhase(room) {
  room.phase = 'writing';
  room.submissions = [];
  room.votes = {};
  room.currentReveal = null;
  room.verdict = null;
  room.minigame = null;
  room.minigameVotes = {};
  room.minigameResult = null;
  room.revealIndex = 0;

  if (room.isTutorialRound) {
    addSystemChat(room, '🎓 Tour de chauffe : écris un message secret à un joueur pour comprendre les règles en jouant !');
  } else {
    addSystemChat(room, `🔥 Manche ${room.currentRound}/${room.totalRounds} : À vos claviers, personne ne sait qui écrit !`);
  }

  broadcastRoom(room);
  scheduleBotSubmissions(room);
}

function startRevealPhase(room) {
  // Shuffle submissions so order doesn't leak author
  room.submissions.sort(() => Math.random() - 0.5);
  room.revealIndex = 0;
  advanceToNextReveal(room);
}

function advanceToNextReveal(room) {
  if (room.revealIndex >= room.submissions.length) {
    // End of round -> trigger minigame or next round or podium
    if (!room.isTutorialRound && room.currentRound > 0 && room.currentRound < room.totalRounds && room.currentRound % 2 === 1) {
      startMinigamePhase(room);
      return;
    }
    advanceRoundOrEnd(room);
    return;
  }

  room.phase = 'voting';
  room.votes = {};
  room.publicVotes = {};
  room.verdict = null;
  room.currentReveal = room.submissions[room.revealIndex];
  broadcastRoom(room);
  scheduleBotVotes(room);
}

function scheduleBotVotes(room) {
  const bots = room.players.filter((p) => p.isBot);
  bots.forEach((bot, idx) => {
    setTimeout(() => {
      if (room.phase !== 'voting' || !room.currentReveal) return;
      if (room.votes[bot.id]) return;

      const candidates = room.players.filter((p) => p.id !== room.currentReveal.targetId);
      const chosen = pickRandom(candidates.length ? candidates : room.players);
      castVoteForPlayer(room, bot, chosen.id);
    }, 1000 + idx * 700);
  });
}

function castVoteForPlayer(room, player, suspectId) {
  if (room.phase !== 'voting' || !room.currentReveal) return;
  room.votes[player.id] = suspectId;

  if (Object.keys(room.votes).length >= room.players.length) {
    resolveVoteVerdict(room);
  } else {
    broadcastRoom(room);
  }
}

function resolveVoteVerdict(room) {
  const reveal = room.currentReveal;
  const author = room.players.find((p) => p.id === reveal.authorId);
  const target = room.players.find((p) => p.id === reveal.targetId);
  const pack = PACKS[room.packId] || PACKS.soft;
  const darePool = room.packId === 'custom' && room.customDares.length ? room.customDares : pack.dares;

  // Count votes for the real author (excluding author's own bluff vote)
  let correctVoters = [];
  Object.entries(room.votes).forEach(([voterId, suspectId]) => {
    if (voterId !== author.id && suspectId === author.id) {
      correctVoters.push(voterId);
    }
  });

  const targetGuessedRight = target ? room.votes[target.id] === author.id : false;
  const authorCaught = targetGuessedRight || correctVoters.length >= Math.ceil((room.players.length - 1) / 2);

  let pointsAwarded = [];
  let dare = null;

  // Choose who gets the dare if the author bluffs successfully
  let bluffVictim = target;
  if (!bluffVictim) {
    const wrongVoterIds = Object.keys(room.votes).filter(
      (vid) => vid !== author.id && room.votes[vid] !== author.id
    );
    const wrongPlayers = room.players.filter((p) => wrongVoterIds.includes(p.id));
    const nonAuthors = room.players.filter((p) => p.id !== author.id);
    bluffVictim = pickRandom(wrongPlayers.length ? wrongPlayers : nonAuthors) || author;
  }

  if (authorCaught) {
    correctVoters.forEach((vid) => {
      const p = room.players.find((pl) => pl.id === vid);
      if (p) {
        const pts = p.doubleBet ? 200 : 100;
        p.score += pts;
        p.coins += 25;
        pointsAwarded.push({ name: p.name, delta: p.doubleBet ? `+${pts} pts (Double Mise ⚡)` : `+${pts} pts` });
      }
    });
    if (author.hasShield) {
      author.hasShield = false;
      dare = {
        victimId: author.id,
        victimName: author.name,
        victimAvatar: author.avatar,
        shieldBlocked: true,
        reason: `${author.name} s'est fait démasquer... mais son Bouclier 🛡️ a bloqué le gage !`,
        text: 'Gage annulé par le Bouclier Anti-Gage !'
      };
      addSystemChat(room, `🛡️ ${author.name} a utilisé son Bouclier pour bloquer le gage !`);
    } else {
      dare = {
        victimId: author.id,
        victimName: author.name,
        victimAvatar: author.avatar,
        reason: `${author.name} s'est fait démasquer !`,
        text: pickUniqueDare(room, darePool)
      };
      addSystemChat(room, `🚨 ${author.name} a été démasqué(e) ! Gage en cours...`);
    }
  } else {
    author.score += 200;
    author.coins += 60;
    author.bluffsWon += 1;
    pointsAwarded.push({ name: author.name, delta: '+200 pts (Bluff parfait !)' });
    if (bluffVictim.hasShield) {
      bluffVictim.hasShield = false;
      dare = {
        victimId: bluffVictim.id,
        victimName: bluffVictim.name,
        victimAvatar: bluffVictim.avatar,
        shieldBlocked: true,
        reason: `${author.name} a bluffé tout le monde... mais ${bluffVictim.name} avait un Bouclier 🛡️ !`,
        text: 'Gage annulé par le Bouclier Anti-Gage !'
      };
      addSystemChat(room, `🛡️ ${bluffVictim.name} a bloqué le gage grâce à son Bouclier !`);
    } else {
      dare = {
        victimId: bluffVictim.id,
        victimName: bluffVictim.name,
        victimAvatar: bluffVictim.avatar,
        reason: target
          ? `${author.name} a bluffé tout le monde ! ${bluffVictim.name} prend le gage.`
          : `${author.name} a bluffé le groupe sur sa Confession ! ${bluffVictim.name} s'est trompé(e) et prend le gage.`,
        text: pickUniqueDare(room, darePool)
      };
      addSystemChat(room, `🎭 Bluff parfait de ${author.name} (+200 pts) ! ${bluffVictim.name} prend le gage.`);
    }
  }

  // Reset per-vote doubleBet flags
  room.players.forEach((p) => {
    p.doubleBet = false;
  });

  room.allRevealedHistory.push({
    text: reveal.text,
    authorName: author.name,
    targetName: target ? target.name : 'Tout le groupe',
    bluffed: !authorCaught
  });

  room.phase = 'verdict';
  room.verdict = {
    authorId: author.id,
    authorName: author.name,
    authorAvatar: author.avatar,
    targetName: target ? target.name : 'Tout le groupe',
    authorCaught,
    correctCount: correctVoters.length,
    pointsAwarded,
    dare
  };

  broadcastRoom(room);
}

function startMinigamePhase(room) {
  const pack = PACKS[room.packId] || PACKS.soft;
  const mg = pickRandom(pack.minigames);
  room.phase = 'minigame';
  room.currentReveal = null;
  room.verdict = null;
  room.minigameVotes = {};
  room.minigameResult = null;

  if (mg.type === 'roulette') {
    const target = pickRandom(room.players);
    room.minigame = {
      ...mg,
      targetId: target.id,
      targetName: target.name,
      targetAvatar: target.avatar
    };
    addSystemChat(room, `🎰 Roulette Russe sur ${target.name} ! Assumer ou Double Gage ?`);
    broadcastRoom(room);
    if (target.isBot) {
      setTimeout(() => {
        if (room.phase !== 'minigame' || room.minigameResult) return;
        resolveRouletteChoice(room, target, Math.random() > 0.4 ? 'assume' : 'double_dare');
      }, 1600);
    }
    return;
  }

  room.minigame = mg;
  addSystemChat(room, `⚡ Mini-jeu express : ${mg.question}`);
  broadcastRoom(room);

  // Bot votes for minigame
  const bots = room.players.filter((p) => p.isBot);
  bots.forEach((bot, idx) => {
    setTimeout(() => {
      if (room.phase !== 'minigame' || room.minigameResult) return;
      const chosen = pickRandom(room.players);
      castMinigameVote(room, bot, chosen.id);
    }, 1000 + idx * 600);
  });
}

function resolveRouletteChoice(room, target, choice) {
  if (room.phase !== 'minigame' || room.minigameResult) return;
  const pack = PACKS[room.packId] || PACKS.soft;
  const darePool = room.packId === 'custom' && room.customDares.length ? room.customDares : pack.dares;
  if (choice === 'assume') {
    target.score += 150;
    target.coins += 40;
    room.minigameResult = {
      winnerName: target.name,
      winnerAvatar: target.avatar,
      votes: 'Assumé !',
      bonusDare: `${target.name} a choisi d'ASSUMER en direct (+150 pts) ! Réponds maintenant dans le chat ou à l'oral.`
    };
    addSystemChat(room, `🔥 ${target.name} assume la Roulette Russe (+150 pts) !`);
  } else {
    target.score += 50;
    const d1 = pickUniqueDare(room, darePool);
    const d2 = pickUniqueDare(room, darePool, new Set([d1]));
    room.minigameResult = {
      winnerName: target.name,
      winnerAvatar: target.avatar,
      votes: 'Double Gage',
      bonusDare: `Double Gage pour ${target.name} : 1) "${d1}" ET 2) "${d2}"`
    };
    addSystemChat(room, `😈 ${target.name} préfère le Double Gage !`);
  }
  broadcastRoom(room);
}

function castMinigameVote(room, player, targetId) {
  if (room.phase !== 'minigame' || room.minigameResult) return;
  room.minigameVotes[player.id] = targetId;

  if (Object.keys(room.minigameVotes).length >= room.players.length) {
    const counts = {};
    Object.values(room.minigameVotes).forEach((id) => {
      counts[id] = (counts[id] || 0) + 1;
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const winnerId = sorted[0][0];
    const winner = room.players.find((p) => p.id === winnerId);
    if (winner) {
      winner.score += 120;
      winner.coins += 30;
    }
    const pack = PACKS[room.packId] || PACKS.soft;
    const darePool = room.packId === 'custom' && room.customDares.length ? room.customDares : pack.dares;
    room.minigameResult = {
      winnerName: winner ? winner.name : 'Personne',
      winnerAvatar: winner ? winner.avatar : '🎉',
      votes: sorted[0][1],
      bonusDare: pickUniqueDare(room, darePool)
    };
    addSystemChat(room, `🏆 ${room.minigameResult.winnerName} remporte le Speed Vote (+120 pts) !`);
    broadcastRoom(room);
  } else {
    broadcastRoom(room);
  }
}

function advanceRoundOrEnd(room) {
  if (room.isTutorialRound) {
    room.isTutorialRound = false;
    room.currentRound = 1;
    startWritingPhase(room);
    return;
  }

  if (room.currentRound >= room.totalRounds) {
    finishGame(room);
    return;
  }

  room.currentRound += 1;
  startWritingPhase(room);
}

function finishGame(room) {
  room.phase = 'podium';
  room.currentReveal = null;
  room.verdict = null;
  room.minigame = null;

  const ranked = [...room.players].sort((a, b) => b.score - a.score);
  const topBluffer = [...room.players].sort((a, b) => b.bluffsWon - a.bluffsWon)[0];
  const mostTargeted = [...room.players].sort((a, b) => b.timesTargeted - a.timesTargeted)[0];
  const bestQuote = room.allRevealedHistory.length
    ? pickRandom(room.allRevealedHistory)
    : { text: "Une soirée légendaire sur Tell Me.", authorName: ranked[0]?.name || 'Joueur' };

  room.recap = {
    winner: ranked[0],
    ranked,
    awards: [
      { title: '🎭 Le Mytho d’Or', player: topBluffer?.name || '-', detail: `${topBluffer?.bluffsWon || 0} bluff(s) parfait(s)` },
      { title: '🎯 La Cible Préférée', player: mostTargeted?.name || '-', detail: `${mostTargeted?.timesTargeted || 0} message(s) reçus` },
      { title: '💬 Punchline de la Game', player: bestQuote.authorName, detail: `"${bestQuote.text}"` }
    ]
  };
  broadcastRoom(room);
}

io.on('connection', (socket) => {
  socket.emit('packs_list', Object.values(PACKS));

  socket.on('create_room', ({ name, avatar, isLocalMode }) => {
    if (!checkRateLimit(socketRateBuckets, `create:${socket.id}`, 4, 60000)) {
      logSecurityAlert('warn', 'SOCKET_CREATE_RATE_LIMIT', { socketId: socket.id });
      emitAlert(socket, 'warning', 'Doucement ! Tu crées des salons trop rapidement.', 'Limite atteinte');
      return;
    }
    if (rooms.size >= 500) {
      logSecurityAlert('warn', 'MAX_ROOMS_REACHED', { rooms: rooms.size });
      emitAlert(socket, 'warning', 'Le serveur accueille beaucoup de parties. Réessaie dans un instant.', 'Serveur saturé');
      return;
    }

    const code = generateRoomCode();
    const cleanName = sanitizeText(name, 16) || 'Hôte';
    const player = {
      id: socket.id,
      name: cleanName,
      avatar: avatar || 'amina',
      score: 0,
      coins: 120,
      isBot: false,
      isLocal: Boolean(isLocalMode),
      hasShield: false,
      doubleBet: false,
      bluffsWon: 0,
      timesTargeted: 0
    };

    const room = {
      code,
      hostId: socket.id,
      isLocalMode: Boolean(isLocalMode),
      packId: 'soft',
      totalRounds: 3,
      currentRound: 0,
      isTutorialRound: true,
      phase: 'lobby',
      lastActivityAt: Date.now(),
      players: [player],
      spectators: [],
      customDares: [],
      usedDares: new Set(),
      submissions: [],
      revealIndex: 0,
      currentReveal: null,
      votes: {},
      publicVotes: {},
      verdict: null,
      minigame: null,
      minigameVotes: {},
      minigameResult: null,
      allRevealedHistory: [],
      recap: null,
      chat: []
    };

    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;
    addSystemChat(
      room,
      isLocalMode
        ? `📱 ${player.name} a lancé une soirée sur 1 téléphone ! Ajoute tes potes ci-dessous.`
        : `🚀 ${player.name} a ouvert le salon ${code}. Partage le code à tes potes !`
    );
    broadcastRoom(room);
  });

  socket.on('add_local_player', ({ name, avatar }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id || room.phase !== 'lobby') return;
    if (room.players.length >= 10) {
      socket.emit('error_msg', 'Salon complet (10 joueurs max).');
      return;
    }
    const cleanName = sanitizeText(name, 16);
    if (!cleanName) {
      socket.emit('error_msg', 'Entre un prénom pour ce joueur !');
      return;
    }
    room.isLocalMode = true;
    room.players.push({
      id: `local-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: cleanName,
      avatar: avatar || 'kofi',
      score: 0,
      coins: 120,
      isBot: false,
      isLocal: true,
      hasShield: false,
      doubleBet: false,
      bluffsWon: 0,
      timesTargeted: 0
    });
    addSystemChat(room, `📱 ${cleanName} a rejoint sur ce téléphone !`);
    broadcastRoom(room);
  });

  socket.on('remove_local_player', (playerId) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id || room.phase !== 'lobby') return;
    if (playerId === room.hostId) return;
    room.players = room.players.filter((p) => p.id !== playerId);
    broadcastRoom(room);
  });

  socket.on('join_room', ({ code, name, avatar, isSpectator }) => {
    if (!checkRateLimit(socketRateBuckets, `join:${socket.id}`, 12, 60000)) {
      logSecurityAlert('warn', 'SOCKET_JOIN_RATE_LIMIT', { socketId: socket.id });
      emitAlert(socket, 'security', 'Trop de tentatives de connexion au salon. Patiente 1 minute.', 'Sécurité');
      return;
    }
    const cleanCode = sanitizeText(code, 8).toUpperCase();
    const room = rooms.get(cleanCode);
    if (!room) {
      socket.emit('error_msg', `Salon "${cleanCode}" introuvable.`);
      return;
    }

    if (isSpectator) {
      const spec = {
        id: socket.id,
        name: sanitizeText(name, 16) || 'Viewer',
        avatar: avatar || '👁️'
      };
      room.spectators.push(spec);
      socket.join(cleanCode);
      socket.data.roomCode = cleanCode;
      socket.data.isSpectator = true;
      addSystemChat(room, `🎥 ${spec.name} regarde la partie en mode Spectateur / Stream !`);
      broadcastRoom(room);
      return;
    }

    if (room.phase !== 'lobby') {
      socket.emit('error_msg', 'La partie a déjà commencé dans ce salon (tu peux rejoindre en Spectateur !).');
      return;
    }
    if (room.players.length >= 10) {
      socket.emit('error_msg', 'Salon complet (10 joueurs max).');
      return;
    }

    const player = {
      id: socket.id,
      name: sanitizeText(name, 16) || 'Joueur',
      avatar: avatar || '🔥',
      score: 0,
      coins: 120,
      isBot: false,
      hasShield: false,
      doubleBet: false,
      bluffsWon: 0,
      timesTargeted: 0
    };

    room.players.push(player);
    socket.join(cleanCode);
    socket.data.roomCode = cleanCode;
    addSystemChat(room, `👋 ${player.name} a rejoint la partie !`);
    broadcastRoom(room);
  });

  socket.on('add_bots', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id || room.phase !== 'lobby') return;

    const needed = Math.max(0, 4 - room.players.length);
    const toAdd = needed > 0 ? needed : 1;
    for (let i = 0; i < toAdd; i++) {
      if (room.players.length >= 8) break;
      const usedNames = new Set(room.players.map((p) => p.name));
      const profile = BOT_PROFILES.find((b) => !usedNames.has(b.name)) || {
        name: `Bot${room.players.length + 1}`,
        avatar: 'bot'
      };
      room.players.push({
        id: `bot-${Date.now()}-${i}`,
        name: profile.name,
        avatar: profile.avatar,
        score: 0,
        coins: 100,
        isBot: true,
        bluffsWon: 0,
        timesTargeted: 0
      });
    }
    addSystemChat(room, '🤖 Des joueurs IA ont rejoint le salon pour tester la game !');
    broadcastRoom(room);
  });

  socket.on('select_pack', (packId) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id || room.phase !== 'lobby') return;
    if (PACKS[packId]) {
      room.packId = packId;
      addSystemChat(room, `🎴 Pack activé : ${PACKS[packId].name} (${PACKS[packId].badge})`);
      broadcastRoom(room);
    }
  });

  socket.on('start_game', ({ withTutorial }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id) return;
    if (room.players.length < 3) {
      socket.emit('error_msg', 'Il faut au moins 3 joueurs (ajoute des bots IA si tu testes en solo !).');
      return;
    }

    room.players.forEach((p) => {
      p.score = 0;
      p.bluffsWon = 0;
      p.timesTargeted = 0;
    });
    room.allRevealedHistory = [];
    room.isTutorialRound = Boolean(withTutorial);
    room.currentRound = room.isTutorialRound ? 0 : 1;
    startWritingPhase(room);
  });

  socket.on('submit_message', ({ targetId, category, text, playerId, audioDataUrl, voiceEffect }) => {
    const room = rooms.get(socket.data.roomCode);
    const hasAudio = typeof audioDataUrl === 'string' && audioDataUrl.length > 0;
    const cleanText = sanitizeText(text, 220);
    if (!room || (!hasAudio && cleanText.length < 1)) return;
    const actingId = room.hostId === socket.id && playerId ? playerId : socket.id;
    const player = room.players.find((p) => p.id === actingId);
    if (!player) return;
    if (actingId !== socket.id && !player.isLocal) return;
    submitMessageForPlayer(room, player, targetId, category, cleanText, audioDataUrl, voiceEffect);
  });

  socket.on('submit_dare_proof', ({ imageDataUrl }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== 'verdict' || !room.verdict?.dare || room.verdict.dare.shieldBlocked) return;
    const victim = room.players.find((p) => p.id === room.verdict.dare.victimId);
    if (!victim) return;
    const canAct = victim.id === socket.id || (room.hostId === socket.id && victim.isLocal);
    if (!canAct) return;
    if (
      typeof imageDataUrl !== 'string' ||
      imageDataUrl.length > 300000 ||
      !/^data:image\/(jpeg|jpg|png|webp);base64,[a-z0-9+/=]+$/i.test(imageDataUrl)
    ) {
      socket.emit('error_msg', 'Photo de preuve invalide ou trop lourde.');
      return;
    }
    room.verdict.dare.proof = {
      image: imageDataUrl,
      ts: Date.now(),
      votes: {},
      resolved: null
    };
    room.lastProofImage = imageDataUrl;
    addSystemChat(room, `📸 ${victim.name} a envoyé une preuve photo (10s) ! Votez !`);
    broadcastRoom(room);
  });

  socket.on('vote_dare_proof', ({ approve }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== 'verdict' || !room.verdict?.dare?.proof) return;
    const proof = room.verdict.dare.proof;
    if (proof.resolved) return;
    const voter = room.players.find((p) => p.id === socket.id);
    if (!voter) return;
    proof.votes[socket.id] = Boolean(approve);

    const voteVals = Object.values(proof.votes);
    const yesCount = voteVals.filter(Boolean).length;
    const noCount = voteVals.length - yesCount;
    const humans = room.players.filter((p) => !p.isBot && !p.isLocal).length;
    const needed = Math.max(1, Math.ceil(Math.max(1, humans - 1) / 2));
    const victim = room.players.find((p) => p.id === room.verdict.dare.victimId);

    if (room.hostId === socket.id && room.isLocalMode) {
      proof.resolved = approve ? 'approved' : 'rejected';
    } else if (yesCount >= needed) {
      proof.resolved = 'approved';
    } else if (noCount >= needed) {
      proof.resolved = 'rejected';
    }

    if (proof.resolved === 'approved' && victim) {
      victim.score += 40;
      victim.coins += 20;
      addSystemChat(room, `✅ Preuve validée ! ${victim.name} gagne +40 pts & +20 🪙 !`);
    } else if (proof.resolved === 'rejected' && victim) {
      addSystemChat(room, `🥃 Preuve refusée — ${victim.name} passe au Shot !`);
    }
    broadcastRoom(room);
  });

  socket.on('mark_dare_shot', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== 'verdict' || !room.verdict?.dare || room.verdict.dare.shieldBlocked) return;
    if (room.verdict.dare.shotTaken) return;
    const victim = room.players.find((p) => p.id === room.verdict.dare.victimId);
    if (!victim) return;
    const canAct = victim.id === socket.id || (room.hostId === socket.id && victim.isLocal);
    if (!canAct) return;
    room.verdict.dare.shotTaken = true;
    addSystemChat(room, `🥃 ${victim.name} a assumé son Shot ! La partie continue !`);
    broadcastRoom(room);
  });

  socket.on('cast_vote', (payload) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const suspectId = typeof payload === 'string' ? payload : payload?.suspectId;
    const playerId = typeof payload === 'object' ? payload?.playerId : null;
    const groupVote = typeof payload === 'object' && Boolean(payload?.groupVote);
    if (!suspectId) return;

    if (socket.data.isSpectator) {
      if (room.phase === 'voting') {
        room.publicVotes[socket.id] = suspectId;
        broadcastRoom(room);
      }
      return;
    }

    if (groupVote && room.hostId === socket.id) {
      const localUnvoted = room.players.filter((p) => (p.isLocal || p.id === room.hostId) && !room.votes[p.id]);
      for (const p of localUnvoted) {
        if (room.phase !== 'voting') break;
        castVoteForPlayer(room, p, suspectId);
      }
      return;
    }

    const actingId = room.hostId === socket.id && playerId ? playerId : socket.id;
    const player = room.players.find((p) => p.id === actingId);
    if (!player) return;
    if (actingId !== socket.id && !player.isLocal) return;
    castVoteForPlayer(room, player, suspectId);
  });

  socket.on('use_hint', (payload) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== 'voting' || !room.currentReveal) return;
    const actingId = room.hostId === socket.id && payload?.playerId ? payload.playerId : socket.id;
    const player = room.players.find((p) => p.id === actingId);
    if (!player || player.coins < 50 || room.currentReveal.hintRevealed) return;

    player.coins -= 50;
    room.currentReveal.hintRevealed = true;
    addSystemChat(room, `💡 ${player.name} a utilisé un Joker Indice (-50 pièces) !`);
    broadcastRoom(room);
  });

  socket.on('use_shield', (payload) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const actingId = room.hostId === socket.id && payload?.playerId ? payload.playerId : socket.id;
    const player = room.players.find((p) => p.id === actingId);
    if (!player || player.coins < 80 || player.hasShield) return;

    player.coins -= 80;
    player.hasShield = true;
    addSystemChat(room, `🛡️ ${player.name} a activé un Bouclier Anti-Gage !`);
    broadcastRoom(room);
  });

  socket.on('use_double_bet', (payload) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== 'voting') return;
    const actingId = room.hostId === socket.id && payload?.playerId ? payload.playerId : socket.id;
    const player = room.players.find((p) => p.id === actingId);
    if (!player || player.coins < 40 || player.doubleBet) return;

    player.coins -= 40;
    player.doubleBet = true;
    addSystemChat(room, `⚡ ${player.name} a activé la Double Mise sur ce vote !`);
    broadcastRoom(room);
  });

  socket.on('reroll_dare', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== 'verdict' || !room.verdict?.dare || room.verdict.dare.shieldBlocked) return;
    const victim = room.players.find((p) => p.id === room.verdict.dare.victimId);
    if (!victim) return;
    const canAct = victim.id === socket.id || (room.hostId === socket.id && victim.isLocal);
    if (!canAct || victim.coins < 30) return;

    const pack = PACKS[room.packId] || PACKS.soft;
    const darePool = room.packId === 'custom' && room.customDares.length ? room.customDares : pack.dares;
    const nextDare = pickUniqueDare(room, darePool, new Set([room.verdict.dare.text]));

    victim.coins -= 30;
    room.verdict.dare.text = nextDare;
    addSystemChat(room, `🎲 ${victim.name} a payé 30 🪙 pour tirer un autre gage !`);
    broadcastRoom(room);
  });

  socket.on('claim_ad_reward', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const player = room.players.find((p) => p.id === socket.id);
    if (!player) return;

    const now = Date.now();
    if (socket.data.lastAdRewardAt && now - socket.data.lastAdRewardAt < 45000) {
      logSecurityAlert('warn', 'AD_REWARD_COOLDOWN_BYPASS', { socketId: socket.id, room: room.code });
      emitAlert(socket, 'security', 'Patiente 45 secondes avant de réclamer une nouvelle récompense.', 'Anti-triche');
      return;
    }
    socket.data.lastAdRewardAt = now;

    player.coins += 60;
    addSystemChat(room, `🎬 ${player.name} a gagné +60 🪙 via une pub récompensée !`);
    broadcastRoom(room);
  });

  socket.on('add_custom_dare', (dareText) => {
    const room = rooms.get(socket.data.roomCode);
    const cleanDare = sanitizeText(dareText, 140);
    if (!room || room.hostId !== socket.id || !cleanDare) return;
    room.customDares.push(cleanDare);
    addSystemChat(room, `✨ L'hôte a ajouté un gage perso (${room.customDares.length} au total) !`);
    broadcastRoom(room);
  });

  socket.on('roulette_choice', (choice) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== 'minigame' || !room.minigame || room.minigame.type !== 'roulette') return;
    const targetPlayer = room.players.find((p) => p.id === room.minigame.targetId);
    if (!targetPlayer) return;
    const canAct = targetPlayer.id === socket.id || (room.hostId === socket.id && targetPlayer.isLocal);
    if (!canAct) return;
    resolveRouletteChoice(room, targetPlayer, choice);
  });

  socket.on('next_step', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id) return;

    if (room.phase === 'verdict') {
      room.revealIndex += 1;
      advanceToNextReveal(room);
    } else if (room.phase === 'minigame' && room.minigameResult) {
      advanceRoundOrEnd(room);
    }
  });

  socket.on('cast_minigame_vote', (payload) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const targetId = typeof payload === 'string' ? payload : payload?.targetId;
    const playerId = typeof payload === 'object' ? payload?.playerId : null;
    const groupVote = typeof payload === 'object' && Boolean(payload?.groupVote);
    if (!targetId) return;

    if (groupVote && room.hostId === socket.id) {
      const localUnvoted = room.players.filter((p) => (p.isLocal || p.id === room.hostId) && !room.minigameVotes[p.id]);
      for (const p of localUnvoted) {
        if (room.phase !== 'minigame' || room.minigameResult) break;
        castMinigameVote(room, p, targetId);
      }
      return;
    }

    const actingId = room.hostId === socket.id && playerId ? playerId : socket.id;
    const player = room.players.find((p) => p.id === actingId);
    if (!player) return;
    castMinigameVote(room, player, targetId);
  });

  socket.on('play_again', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id) return;
    room.phase = 'lobby';
    broadcastRoom(room);
  });

  socket.on('send_reaction', (emoji) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !emoji) return;
    if (!checkRateLimit(socketRateBuckets, `react:${socket.id}`, 12, 10000)) return;
    const allowed = ['😂', '😱', '🔥', '🧢', '💀', '❤️'];
    if (!allowed.includes(emoji)) return;
    io.to(room.code).emit('live_reaction', { emoji });
  });

  socket.on('send_chat', (msg) => {
    const room = rooms.get(socket.data.roomCode);
    const cleanMsg = sanitizeText(msg, 140);
    if (!room || !cleanMsg) return;
    if (!checkRateLimit(socketRateBuckets, `chat:${socket.id}`, 15, 15000)) {
      emitAlert(socket, 'warning', 'Tu envoies trop de messages d’un coup. Ralentis un peu !', 'Anti-spam');
      return;
    }
    const senderObj = socket.data.isSpectator
      ? room.spectators.find((s) => s.id === socket.id)
      : room.players.find((p) => p.id === socket.id);
    if (!senderObj) return;
    room.chat.push({
      id: Date.now() + Math.random(),
      sender: socket.data.isSpectator ? `${senderObj.name} (Stream)` : senderObj.name,
      avatar: senderObj.avatar,
      text: cleanMsg,
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    });
    if (room.chat.length > 35) room.chat = room.chat.slice(-30);
    broadcastRoom(room);
  });

  socket.on('send_voice_note', ({ audioDataUrl, durationSec }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || typeof audioDataUrl !== 'string') return;
    if (!checkRateLimit(socketRateBuckets, `voice:${socket.id}`, 4, 30000)) {
      emitAlert(socket, 'warning', 'Patiente quelques secondes avant d’envoyer une autre note vocale.', 'Anti-spam vocal');
      return;
    }
    if (
      !/^data:audio\/[a-z0-9.+-]+(?:;[a-z0-9=.-]+)*;base64,[a-z0-9+/=]+$/i.test(audioDataUrl) ||
      audioDataUrl.length > 750000
    ) {
      socket.emit('error_msg', 'Note vocale invalide ou trop longue (15s max).');
      return;
    }
    const senderObj = socket.data.isSpectator
      ? room.spectators.find((s) => s.id === socket.id)
      : room.players.find((p) => p.id === socket.id);
    if (!senderObj) return;

    room.chat.push({
      id: Date.now() + Math.random(),
      sender: socket.data.isSpectator ? `${senderObj.name} (Stream)` : senderObj.name,
      avatar: senderObj.avatar,
      audio: audioDataUrl,
      durationSec: Math.min(15, Math.max(1, Math.round(Number(durationSec) || 1))),
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    });
    if (room.chat.length > 35) room.chat = room.chat.slice(-30);
    broadcastRoom(room);
  });

  function leaveCurrentRoom() {
    const code = socket.data.roomCode;
    if (!code) return;
    const room = rooms.get(code);
    socket.leave(code);
    socket.data.roomCode = null;
    const wasSpec = socket.data.isSpectator;
    socket.data.isSpectator = false;
    if (!room) return;

    if (wasSpec) {
      room.spectators = room.spectators.filter((s) => s.id !== socket.id);
      broadcastRoom(room);
      return;
    }

    const leaving = room.players.find((p) => p.id === socket.id);
    room.players = room.players.filter((p) => p.id !== socket.id);

    const humansLeft = room.players.filter((p) => !p.isBot && !p.isLocal);
    if (humansLeft.length === 0) {
      rooms.delete(code);
      return;
    }

    if (room.hostId === socket.id) {
      room.hostId = humansLeft[0].id;
      addSystemChat(room, `👑 ${humansLeft[0].name} est maintenant l'hôte.`);
    }
    if (leaving) {
      addSystemChat(room, `🚪 ${leaving.name} a quitté la partie.`);
    }
    broadcastRoom(room);
  }

  socket.on('leave_room', () => {
    leaveCurrentRoom();
  });

  socket.on('disconnect', () => {
    leaveCurrentRoom();
    for (const prefix of ['create:', 'join:', 'react:', 'chat:', 'voice:']) {
      socketRateBuckets.delete(prefix + socket.id);
    }
  });
});

// Nettoyage périodique (salons inactifs > 3h, transactions expirées, buckets rate-limit)
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (now - (room.lastActivityAt || 0) > 3 * 60 * 60 * 1000) {
      rooms.delete(code);
    }
  }
  for (const [k, tx] of pendingTransactions.entries()) {
    if (now - (tx?.createdAt || 0) > 2 * 60 * 60 * 1000) {
      pendingTransactions.delete(k);
    }
  }
  for (const [k, item] of redeemedTransactions.entries()) {
    if (item && item._redeemedAt && now - item._redeemedAt > 24 * 60 * 60 * 1000) {
      redeemedTransactions.delete(k);
    }
  }
  for (const [k, arr] of httpRateBuckets.entries()) {
    const fresh = arr.filter((t) => t > now - 60000);
    if (fresh.length === 0) httpRateBuckets.delete(k);
    else httpRateBuckets.set(k, fresh);
  }
  pruneRedeemedVipCodes();
  pruneRecentDeposits();
}, 10 * 60 * 1000).unref();

process.on('uncaughtException', (err) => {
  logSecurityAlert('critical', 'UNCAUGHT_EXCEPTION', { message: err?.message || String(err) });
});

process.on('unhandledRejection', (reason) => {
  logSecurityAlert('error', 'UNHANDLED_REJECTION', { message: reason?.message || String(reason) });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Tell Me server running on http://0.0.0.0:${PORT} (static: ${path.basename(staticRoot)})`);
});
