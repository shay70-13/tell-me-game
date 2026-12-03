// SingPay Gabon REST API v1 Client (Moov Money 62, Airtel Money 74, External Checkout /ext — XAF)
// Base URL: https://gateway.singpay.ga/v1 (override via SINGPAY_BASE_URL if needed)

function getSingPayConfig() {
  const clientId = (process.env.SINGPAY_CLIENT_ID || '').trim();
  const clientSecret = (process.env.SINGPAY_CLIENT_SECRET || '').trim();
  const walletId = (process.env.SINGPAY_WALLET_ID || '').trim();
  const disbursementId = (process.env.SINGPAY_DISBURSEMENT_ID || '').trim();
  const baseUrl = (process.env.SINGPAY_BASE_URL || 'https://gateway.singpay.ga/v1').replace(/\/+$/, '');

  return {
    configured: Boolean(clientId && clientSecret && walletId),
    clientId,
    clientSecret,
    walletId,
    disbursementId,
    baseUrl
  };
}

function extractGabonEightDigits(rawPhone) {
  let digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.startsWith('241')) digits = digits.slice(3);
  if (digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

function normalizeGabonMsisdn(rawPhone) {
  const eight = extractGabonEightDigits(rawPhone);
  return eight.length === 8 ? `0${eight}` : eight;
}

function detectGabonOperator(msisdn) {
  const clean = normalizeGabonMsisdn(msisdn);
  if (clean.startsWith('06')) return 'moov';
  if (clean.startsWith('07')) return 'airtel';
  return 'moov';
}

async function singPayRequest(endpoint, method = 'GET', body = null) {
  const cfg = getSingPayConfig();
  if (!cfg.configured) {
    throw new Error('SINGPAY_NOT_CONFIGURED');
  }

  const res = await fetch(`${cfg.baseUrl}${endpoint}`, {
    method,
    headers: {
      'x-client-id': cfg.clientId,
      'x-client-secret': cfg.clientSecret,
      'x-wallet': cfg.walletId,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new Error('SINGPAY_PENDING');
    }
    const msg = data?.status?.message || data?.message || data?.error || `Service de paiement momentanément indisponible.`;
    throw new Error(msg);
  }
  return data;
}

async function initiateUssdPush({ item, phone, operator, reference }) {
  const cfg = getSingPayConfig();
  const eight = extractGabonEightDigits(phone);
  const msisdnIntl = `241${eight}`;
  const msisdnLocal = `0${eight}`;
  const chosenOp = operator === 'airtel' || operator === 'moov' ? operator : detectGabonOperator(msisdnLocal);
  const endpoint = chosenOp === 'airtel' ? '/74/paiement' : '/62/paiement';

  const buildPayload = (msisdnVal) => {
    const p = {
      amount: Math.round(item.amountXof),
      reference,
      client_msisdn: msisdnVal,
      portefeuille: cfg.walletId,
      isTransfer: false
    };
    if (cfg.disbursementId) {
      p.disbursement = cfg.disbursementId;
    }
    return p;
  };

  let data;
  try {
    data = await singPayRequest(endpoint, 'POST', buildPayload(msisdnLocal));
  } catch (firstErr) {
    // Fallback to 241XXXXXXXX format if SingPay operator gateway expects international MSISDN
    data = await singPayRequest(endpoint, 'POST', buildPayload(msisdnIntl)).catch(() => {
      throw firstErr;
    });
  }
  const tx = data.transaction || data;
  const txId = tx._id || tx.id || tx.reference || reference;

  return {
    mode: 'ussd',
    operator: chosenOp,
    transactionId: String(txId),
    reference,
    status: tx.status || 'Start',
    message:
      chosenOp === 'moov'
        ? 'Demande Moov Money envoyée ! Valide ton code PIN sur ton téléphone.'
        : 'Demande Airtel Money envoyée ! Valide ton code PIN sur ton téléphone.'
  };
}

async function initiateExternalCheckout({ item, reference, successUrl, errorUrl, logoUrl }) {
  const cfg = getSingPayConfig();
  const payload = {
    portefeuille: cfg.walletId,
    reference,
    redirect_success: successUrl,
    redirect_error: errorUrl,
    amount: Math.round(item.amountXof),
    logoURL: logoUrl || '',
    isTransfer: false
  };
  if (cfg.disbursementId) {
    payload.disbursement = cfg.disbursementId;
  }

  const data = await singPayRequest('/ext', 'POST', payload);
  const checkoutUrl = data.link || data.url;
  if (!checkoutUrl) {
    throw new Error('Impossible de générer le lien de paiement SingPay.');
  }

  return {
    mode: 'ext',
    transactionId: String(data.id || reference),
    reference,
    checkoutUrl
  };
}

async function checkTransactionStatus(transactionId, reference = null) {
  let data;
  try {
    data = await singPayRequest(`/transaction/api/status/${encodeURIComponent(transactionId)}`, 'GET');
  } catch (err) {
    if (reference) {
      data = await singPayRequest(`/transaction/api/search/by-reference/${encodeURIComponent(reference)}`, 'GET');
    } else {
      throw err;
    }
  }

  const tx = data.transaction || data;
  const rawStatus = String(tx.status || '').toLowerCase();
  const rawResult = String(tx.result || '').toLowerCase();

  const approved =
    (rawStatus === 'terminate' && (rawResult === 'success' || rawResult === '')) ||
    rawStatus === 'success' ||
    rawStatus === 'paid' ||
    rawStatus === 'approved';

  const failed =
    rawResult === 'passworderror' ||
    rawResult === 'balanceerror' ||
    rawResult === 'timeout' ||
    rawResult === 'error' ||
    rawStatus === 'failed' ||
    rawStatus === 'cancelled';

  return {
    id: String(tx._id || tx.id || transactionId),
    reference: tx.reference || reference || '',
    status: tx.status || 'pending',
    result: tx.result || '',
    approved,
    failed
  };
}

module.exports = {
  getSingPayConfig,
  normalizeGabonMsisdn,
  detectGabonOperator,
  initiateUssdPush,
  initiateExternalCheckout,
  checkTransactionStatus
};
