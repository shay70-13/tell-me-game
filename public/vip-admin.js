(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  let selectedItemId = 'hot';
  let lastGenerated = null;
  const historyList = [];

  try {
    const savedPin = sessionStorage.getItem('tm_admin_pin');
    if (savedPin) $('admin-pin').value = savedPin;
  } catch (_) {}

  const webhookUrl = `${window.location.origin}/api/payments/momo-sms`;
  if ($('webhook-url-display')) {
    $('webhook-url-display').value = webhookUrl;
  }

  function showAdminAlert(msg, type = 'info') {
    const stack = $('alert-stack');
    if (!stack) return;
    while (stack.children.length >= 2) stack.firstElementChild.remove();
    const card = document.createElement('div');
    card.className = `alert-toast alert-${type}`;
    const m = document.createElement('div');
    m.className = 'alert-msg';
    m.textContent = msg;
    card.appendChild(m);
    stack.appendChild(card);
    setTimeout(() => card.remove(), 3500);
  }

  $('btn-copy-webhook')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(webhookUrl).catch(() => {});
    showAdminAlert('URL Webhook copiée !', 'success');
  });

  function renderDeposits(deposits) {
    const list = $('deposits-list');
    if (!list) return;
    list.textContent = '';
    if (!deposits || !deposits.length) {
      const empty = document.createElement('div');
      empty.className = 'mini-hint';
      empty.textContent = 'Aucun SMS de dépôt reçu récemment.';
      list.appendChild(empty);
      return;
    }

    deposits.forEach((d) => {
      const row = document.createElement('div');
      row.className = 'boutique-row';
      const left = document.createElement('div');
      const t = document.createElement('div');
      t.className = 'boutique-title';
      t.textContent = `${d.amount} FCFA • ${d.maskedSender}`;
      const sub = document.createElement('div');
      sub.className = 'boutique-tag';
      const time = new Date(d.receivedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      sub.textContent = `${d.claimed ? '✅ Débloqué (' + (d.claimedItemId || '') + ')' : '⏳ En attente'} • ${time}${d.ref ? ' • Ref ' + d.ref : ''}`;
      left.appendChild(t);
      left.appendChild(sub);
      row.appendChild(left);
      list.appendChild(row);
    });
  }

  async function refreshDeposits() {
    const pin = $('admin-pin').value.trim();
    if (!pin) {
      showAdminAlert('Entre ton Code PIN administrateur ci-dessus.', 'warning');
      $('admin-pin').focus();
      return;
    }

    try {
      const res = await fetch('/api/vip/recent-deposits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        showAdminAlert(data.error || 'PIN refusé.', 'error');
        return;
      }
      try {
        sessionStorage.setItem('tm_admin_pin', pin);
      } catch (_) {}
      renderDeposits(data.deposits);
    } catch (_) {
      showAdminAlert('Erreur réseau.', 'error');
    }
  }

  $('btn-refresh-deposits')?.addEventListener('click', refreshDeposits);

  $('btn-sim-sms')?.addEventListener('click', async () => {
    const pin = $('admin-pin').value.trim();
    if (!pin) {
      showAdminAlert('Entre ton Code PIN administrateur ci-dessus.', 'warning');
      $('admin-pin').focus();
      return;
    }

    const phone = $('sim-phone').value.trim();
    const amount = Number($('sim-amount').value) || 1000;
    const btn = $('btn-sim-sms');
    btn.disabled = true;
    btn.textContent = '⏳ Envoi test...';

    try {
      const res = await fetch('/api/vip/test-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin, phone, amount })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        showAdminAlert(data.error || 'Test échoué.', 'error');
        return;
      }
      try {
        sessionStorage.setItem('tm_admin_pin', pin);
      } catch (_) {}
      showAdminAlert(`SMS test enregistré (${amount} FCFA) ! Tu peux tester l’auto-déblocage dans le jeu avec ce numéro.`, 'success');
      await refreshDeposits();
    } catch (_) {
      showAdminAlert('Erreur réseau.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = '🧪 Simuler un SMS Moov test';
    }
  });

  const itemBtns = Array.from(document.querySelectorAll('#admin-item-grid [data-item]'));
  itemBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      itemBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      selectedItemId = btn.dataset.item;
    });
  });

  function formatPlayerMessage(code, item) {
    return (
      `✅ Paiement Moov Money reçu ! Merci pour ton soutien sur TELL ME 🔥\n\n` +
      `🎁 Récompense : *${item.title}* (${item.price})\n` +
      `🎟️ Ton Code VIP unique : *${code}*\n\n` +
      `👉 Ouvre TELL ME → Boutique 🛒 → Entre le code puis clique sur Activer !`
    );
  }

  function formatClientWaNumber(raw) {
    let d = String(raw || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.startsWith('0') && d.length === 9) d = '241' + d.slice(1);
    else if (d.length === 8) d = '241' + d;
    return d;
  }

  function renderHistory() {
    const card = $('gen-history-card');
    const list = $('gen-history-list');
    if (!historyList.length) {
      card.classList.add('hidden');
      return;
    }
    card.classList.remove('hidden');
    list.textContent = '';
    historyList.slice(0, 8).forEach((entry) => {
      const row = document.createElement('div');
      row.className = 'boutique-row';
      const left = document.createElement('div');
      const t = document.createElement('div');
      t.className = 'boutique-title';
      t.textContent = entry.code;
      const sub = document.createElement('div');
      sub.className = 'boutique-tag';
      sub.textContent = `${entry.item.title} • ${entry.time}`;
      left.appendChild(t);
      left.appendChild(sub);
      row.appendChild(left);
      list.appendChild(row);
    });
  }

  $('btn-gen-code').addEventListener('click', async () => {
    const pin = $('admin-pin').value.trim();
    if (!pin) {
      showAdminAlert('Entre ton Code PIN administrateur.', 'warning');
      $('admin-pin').focus();
      return;
    }

    const btn = $('btn-gen-code');
    btn.disabled = true;
    btn.textContent = '⏳ Génération...';

    try {
      const res = await fetch('/api/vip/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin, itemId: selectedItemId, ttlHours: 72 })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        showAdminAlert(data.error || 'PIN refusé.', 'error');
        return;
      }

      try {
        sessionStorage.setItem('tm_admin_pin', pin);
      } catch (_) {}

      lastGenerated = data;
      $('gen-result-card').classList.remove('hidden');
      $('gen-code-display').textContent = data.code;
      $('gen-meta').textContent = `${data.item.title} (${data.item.price}) • Valable 72h • Usage unique`;

      const msg = formatPlayerMessage(data.code, data.item);
      const waDigits = formatClientWaNumber($('client-wa').value);
      const waBase = waDigits ? `https://wa.me/${waDigits}` : 'https://wa.me/';
      $('btn-send-wa-admin').href = `${waBase}?text=${encodeURIComponent(msg)}`;

      historyList.unshift({
        code: data.code,
        item: data.item,
        time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
      });
      renderHistory();
      showAdminAlert('Code VIP généré !', 'success');
    } catch (_) {
      showAdminAlert('Erreur réseau vers le serveur.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = '🎟️ Générer le Code VIP';
    }
  });

  $('btn-copy-code-admin').addEventListener('click', () => {
    if (!lastGenerated) return;
    const msg = formatPlayerMessage(lastGenerated.code, lastGenerated.item);
    navigator.clipboard?.writeText(msg).catch(() => {});
    showAdminAlert('Message + Code VIP copiés !', 'success');
  });
})();
