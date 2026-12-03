// FedaPay REST API v1 Client (Moov Money, MTN MoMo, TMoney, Wave, Cartes — XOF)
// Zero external dependencies (uses Node 18+ built-in fetch)

function getFedaPayConfig() {
  const secretKey = (process.env.FEDAPAY_SECRET_KEY || '').trim();
  const explicitEnv = (process.env.FEDAPAY_ENV || '').trim().toLowerCase();
  const env =
    explicitEnv === 'live' || explicitEnv === 'sandbox'
      ? explicitEnv
      : secretKey.startsWith('sk_live_')
      ? 'live'
      : 'sandbox';
  const baseUrl = env === 'live' ? 'https://api.fedapay.com/v1' : 'https://sandbox-api.fedapay.com/v1';
  return {
    configured: Boolean(secretKey),
    secretKey,
    env,
    baseUrl
  };
}

async function fedaRequest(endpoint, method = 'GET', body = null) {
  const cfg = getFedaPayConfig();
  if (!cfg.configured) {
    throw new Error('FEDAPAY_NOT_CONFIGURED');
  }

  const res = await fetch(`${cfg.baseUrl}${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${cfg.secretKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.message || data?.errors?.[0] || `Erreur FedaPay (${res.status})`;
    throw new Error(msg);
  }
  return data;
}

async function createCheckoutSession({ item, customer, callbackUrl, metadata }) {
  const payload = {
    description: `TELL ME — ${item.title}`,
    amount: Math.round(item.amountXof),
    currency: { iso: 'XOF' },
    callback_url: callbackUrl,
    custom_metadata: metadata || {},
    customer: {
      firstname: (customer.firstname || 'Joueur').trim().slice(0, 32),
      lastname: (customer.lastname || 'TellMe').trim().slice(0, 32),
      email: (customer.email || 'player@tellmegame.app').trim(),
      ...(customer.phone
        ? {
            phone_number: {
              number: customer.phone.trim(),
              country: (customer.country || 'bj').toLowerCase()
            }
          }
        : {})
    }
  };

  const created = await fedaRequest('/transactions', 'POST', payload);
  const tx = created['v1/transaction'] || created;
  if (!tx || !tx.id) {
    throw new Error('Transaction FedaPay invalide.');
  }

  const tokenResp = await fedaRequest(`/transactions/${tx.id}/token`, 'POST', {});
  const checkoutUrl = tokenResp.url || tokenResp?.['v1/token']?.url;
  if (!checkoutUrl) {
    throw new Error('Impossible de générer le lien de paiement FedaPay.');
  }

  return {
    transactionId: String(tx.id),
    reference: tx.reference || '',
    checkoutUrl
  };
}

async function fetchTransactionStatus(transactionId) {
  const data = await fedaRequest(`/transactions/${encodeURIComponent(transactionId)}`, 'GET');
  const tx = data['v1/transaction'] || data;
  return {
    id: String(tx.id || transactionId),
    status: tx.status || 'unknown',
    amount: tx.amount,
    metadata: tx.custom_metadata || {}
  };
}

module.exports = {
  getFedaPayConfig,
  createCheckoutSession,
  fetchTransactionStatus
};
