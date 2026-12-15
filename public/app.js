(() => {
  'use strict';

const socket = io({
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 20000
});
const { AVATAR_ROSTER, getMascotSVG, getAvatarSVG, getPackArtworkSVG, getOnboardingSlides } = window.TellMeAssets;

let myAvatar = AVATAR_ROSTER[0].id;
let localNewAvatar = AVATAR_ROSTER[1].id;
let passPhoneRevealedFor = null;
let selectedPackId = 'soft';
let unlockedPacks = new Set(['soft', 'custom']);
try {
  const savedPacks = JSON.parse(localStorage.getItem('tellme_unlocked_packs') || '[]');
  savedPacks.forEach((id) => unlockedPacks.add(id));
} catch (_) {}
let shopCatalog = { configured: false, env: 'sandbox', coinBundles: [], premiumPacks: [] };
let pendingShopItem = null;
let packsList = [];
let currentRoom = null;
let selectedTargetId = null;
let selectedCategory = 'confession';
let soundEnabled = true;
let lastPhase = null;
let lastRevealId = null;
let lastCoins = null;
let lastChatLen = 0;
let tensionTimer = null;

const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeAudioDataUrl(url) {
  return typeof url === 'string' && /^data:audio\/[a-z0-9.+-]+(?:;[a-z0-9=.-]+)*;base64,[a-z0-9+/=]+$/i.test(url);
}

// Inject Mascot SVGs
$('topbar-mascot').innerHTML = getMascotSVG(36);
$('hero-mascot').innerHTML = getMascotSVG(86);
$('tutorial-mascot').innerHTML = getMascotSVG(52);
$('loader-mascot').innerHTML = getMascotSVG(74);

// Render 8 Diverse African Youth Avatars on Home
function renderAvatarPicker() {
  $('avatar-picker').innerHTML = AVATAR_ROSTER.map(
    (c) => `
    <button type="button" class="avatar-card-btn ${c.id === myAvatar ? 'selected' : ''}" data-avatar="${c.id}">
      ${getAvatarSVG(c.id, c.id === myAvatar ? 'happy' : 'neutral', 50)}
      <span>${c.name}</span>
    </button>
  `
  ).join('');

  $('avatar-picker').querySelectorAll('.avatar-card-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      myAvatar = btn.dataset.avatar;
      playSfx('pop');
      renderAvatarPicker();
    });
  });
}
renderAvatarPicker();

// Web Audio SFX
function playSfx(type) {
  if (!soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!playSfx._ctx) playSfx._ctx = new AudioCtx();
    const ctx = playSfx._ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;

    if (type === 'pop') {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(820, now + 0.07);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === 'reveal') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.24);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (type === 'verdict') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.setValueAtTime(340, now + 0.12);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'coin') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(1180, now + 0.07);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (type === 'win') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523, now);
      osc.frequency.setValueAtTime(659, now + 0.1);
      osc.frequency.setValueAtTime(784, now + 0.2);
      osc.frequency.setValueAtTime(1046, now + 0.32);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.start(now);
      osc.stop(now + 0.55);
    }
  } catch (_) {}
}

// Sound toggle
$('btn-sound').addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  $('btn-sound').textContent = soundEnabled ? '🔊' : '🔇';
});

// =========================================================================
// UNDERCOVER-STYLE SWIPEABLE ONBOARDING / RULES CAROUSEL
// =========================================================================
const onboardingSlides = getOnboardingSlides();
let onbIndex = 0;

function renderOnboardingSlide() {
  const slide = onboardingSlides[onbIndex];
  if (!slide) return;
  $('onb-art-frame').innerHTML = slide.art;
  $('onb-panel').style.backgroundColor = slide.panelColor;
  $('onb-title').textContent = slide.title;
  $('onb-body').innerHTML = slide.paragraphs.map((p) => `<p>${p}</p>`).join('');

  $('onb-dots').innerHTML = onboardingSlides
    .map(
      (_, i) =>
        `<button type="button" class="onb-dot ${i === onbIndex ? 'active' : ''}" data-slide="${i}" aria-label="Slide ${i + 1}"></button>`
    )
    .join('');

  $('onb-dots').querySelectorAll('.onb-dot').forEach((d) => {
    d.addEventListener('click', () => {
      onbIndex = Number(d.dataset.slide);
      playSfx('pop');
      renderOnboardingSlide();
    });
  });

  $('btn-onb-prev').disabled = onbIndex === 0;
  const isLast = onbIndex === onboardingSlides.length - 1;
  $('btn-onb-next').style.visibility = isLast ? 'hidden' : 'visible';
  $('btn-onb-start').classList.toggle('hidden', !isLast);
}

function openOnboarding(startAt = 0) {
  onbIndex = startAt;
  renderOnboardingSlide();
  $('onboarding-overlay').classList.remove('hidden');
}

function closeOnboarding() {
  $('onboarding-overlay').classList.add('hidden');
  try {
    localStorage.setItem('tellme_onboarded_v1', '1');
  } catch (_) {}
}

$('btn-help').addEventListener('click', () => {
  playSfx('pop');
  openOnboarding(0);
});
$('btn-onb-skip').addEventListener('click', () => {
  playSfx('pop');
  closeOnboarding();
});
$('btn-onb-start').addEventListener('click', () => {
  playSfx('reveal');
  closeOnboarding();
});
$('btn-onb-prev').addEventListener('click', () => {
  if (onbIndex > 0) {
    onbIndex -= 1;
    playSfx('pop');
    renderOnboardingSlide();
  }
});
$('btn-onb-next').addEventListener('click', () => {
  if (onbIndex < onboardingSlides.length - 1) {
    onbIndex += 1;
    playSfx('pop');
    renderOnboardingSlide();
  }
});

// Touch & Mouse horizontal swipe on Onboarding Stage
let swipeStartX = null;
const onbStage = $('onb-stage');
onbStage.addEventListener('touchstart', (e) => {
  swipeStartX = e.touches[0].clientX;
}, { passive: true });
onbStage.addEventListener('touchend', (e) => {
  if (swipeStartX === null) return;
  const dx = e.changedTouches[0].clientX - swipeStartX;
  swipeStartX = null;
  if (dx < -45 && onbIndex < onboardingSlides.length - 1) {
    onbIndex += 1;
    playSfx('pop');
    renderOnboardingSlide();
  } else if (dx > 45 && onbIndex > 0) {
    onbIndex -= 1;
    playSfx('pop');
    renderOnboardingSlide();
  }
});
onbStage.addEventListener('mousedown', (e) => {
  swipeStartX = e.clientX;
});
onbStage.addEventListener('mouseup', (e) => {
  if (swipeStartX === null) return;
  const dx = e.clientX - swipeStartX;
  swipeStartX = null;
  if (dx < -55 && onbIndex < onboardingSlides.length - 1) {
    onbIndex += 1;
    playSfx('pop');
    renderOnboardingSlide();
  } else if (dx > 55 && onbIndex > 0) {
    onbIndex -= 1;
    playSfx('pop');
    renderOnboardingSlide();
  }
});

// Show Undercover-style tutorial automatically on first visit
try {
  if (!localStorage.getItem('tellme_onboarded_v1')) {
    openOnboarding(0);
  }
} catch (_) {
  openOnboarding(0);
}

// =========================================================================
// HOME SEGMENTED MODE TABS (1 Téléphone vs En Ligne)
// =========================================================================
function setHomeMode(mode) {
  const isLocal = mode === 'local';
  $('tab-mode-local').classList.toggle('active', isLocal);
  $('tab-mode-online').classList.toggle('active', !isLocal);
  $('panel-mode-local').classList.toggle('hidden', !isLocal);
  $('panel-mode-online').classList.toggle('hidden', isLocal);
}

$('tab-mode-local').addEventListener('click', () => { playSfx('pop'); setHomeMode('local'); });
$('tab-mode-online').addEventListener('click', () => { playSfx('pop'); setHomeMode('online'); });

// =========================================================================
// LEAVE ROOM FLOW
// =========================================================================
$('btn-leave-room').addEventListener('click', () => {
  playSfx('pop');
  $('leave-modal').classList.remove('hidden');
});

$('btn-leave-cancel').addEventListener('click', () => {
  playSfx('pop');
  $('leave-modal').classList.add('hidden');
});

$('btn-leave-confirm').addEventListener('click', () => {
  playSfx('pop');
  $('leave-modal').classList.add('hidden');
  socket.emit('leave_room');
  currentRoom = null;
  lastPhase = null;
  lastRevealId = null;
  lastCoins = null;
  passPhoneRevealedFor = null;
  $('btn-leave-room').classList.add('hidden');
  $('room-badge').classList.add('hidden');
  $('spec-badge').classList.add('hidden');
  $('player-wallet').classList.add('hidden');
  $('game-sidebar').classList.remove('sheet-open');
  showScreen('screen-home');
  showToast('Tu as quitté la partie.');
});

const ALERT_META = {
  info: { icon: '💬', title: 'Info', duration: 3800 },
  success: { icon: '✅', title: 'Confirmé', duration: 3600 },
  warning: { icon: '⚠️', title: 'Attention', duration: 4200 },
  error: { icon: '🚨', title: 'Erreur', duration: 5000 },
  security: { icon: '🛡️', title: 'Sécurité', duration: 4800 }
};

function inferAlertType(msg) {
  const s = String(msg || '');
  if (/^[✅🔓🎁🔥🎉]/u.test(s) || /confirmé|débloqué|crédités|copié|connecté/i.test(s)) return 'success';
  if (/^[⏳⚠️]/u.test(s) || /patiente|attente|autorise|hors-ligne/i.test(s)) return 'warning';
  if (/^[❌🚨]/u.test(s) || /erreur|introuvable|impossible|trop longue|invalide|refusé|perdue/i.test(s)) return 'error';
  return 'info';
}

function showAlert(message, type = 'info', opts = {}) {
  const stack = $('alert-stack');
  if (!stack || !message) return;

  const meta = ALERT_META[type] || ALERT_META.info;
  const duration = typeof opts.duration === 'number' ? opts.duration : meta.duration;
  const title = opts.title || meta.title;
  const icon = opts.icon || meta.icon;

  while (stack.children.length >= 3) {
    stack.firstElementChild.remove();
  }

  const card = document.createElement('div');
  card.className = `alert-toast alert-${type}`;
  card.setAttribute('role', type === 'error' || type === 'security' ? 'alert' : 'status');
  card.style.setProperty('--alert-ms', `${duration}ms`);

  const iconEl = document.createElement('span');
  iconEl.className = 'alert-icon';
  iconEl.textContent = icon;

  const content = document.createElement('div');
  content.className = 'alert-content';

  const titleEl = document.createElement('div');
  titleEl.className = 'alert-title';
  titleEl.textContent = title;

  const msgEl = document.createElement('div');
  msgEl.className = 'alert-msg';
  msgEl.textContent = String(message);

  content.appendChild(titleEl);
  content.appendChild(msgEl);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'alert-close';
  closeBtn.setAttribute('aria-label', 'Fermer');
  closeBtn.textContent = '✕';

  const progress = document.createElement('div');
  progress.className = 'alert-progress';

  card.appendChild(iconEl);
  card.appendChild(content);
  card.appendChild(closeBtn);
  card.appendChild(progress);
  stack.appendChild(card);

  let removed = false;
  const dismiss = () => {
    if (removed) return;
    removed = true;
    clearTimeout(timer);
    card.classList.add('is-leaving');
    setTimeout(() => card.remove(), 220);
  };

  closeBtn.addEventListener('click', dismiss);
  const timer = setTimeout(dismiss, duration);
}

function showToast(msg, type) {
  showAlert(msg, type || inferAlertType(msg));
}

function setNetworkBanner(message, variant = 'is-waking') {
  const banner = $('network-banner');
  if (!banner) return;
  if (!message) {
    banner.classList.add('hidden');
    banner.textContent = '';
    banner.classList.remove('is-waking', 'is-offline', 'is-error');
    return;
  }
  banner.classList.remove('hidden', 'is-waking', 'is-offline', 'is-error');
  banner.classList.add(variant);
  banner.textContent = message;
}

function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $(screenId).classList.add('active');
}

// Flying Coins Animation to Wallet
function flyCoinsToWallet(count = 6) {
  const wallet = $('player-wallet');
  const layer = $('coins-layer');
  if (!wallet || !layer) return;
  const target = wallet.getBoundingClientRect();
  playSfx('coin');
  for (let i = 0; i < count; i++) {
    const coin = document.createElement('div');
    coin.className = 'flying-coin';
    coin.textContent = '🪙';
    const startX = window.innerWidth / 2 + (Math.random() - 0.5) * 140;
    const startY = window.innerHeight * 0.55 + (Math.random() - 0.5) * 80;
    coin.style.left = `${startX}px`;
    coin.style.top = `${startY}px`;
    layer.appendChild(coin);
    requestAnimationFrame(() => {
      const dx = target.left + target.width / 2 - startX;
      const dy = target.top + target.height / 2 - startY;
      coin.style.transform = `translate(${dx}px, ${dy}px) scale(0.55)`;
      coin.style.opacity = '0.2';
    });
    setTimeout(() => {
      coin.remove();
      wallet.classList.add('wallet-bump');
      setTimeout(() => wallet.classList.remove('wallet-bump'), 350);
    }, 760 + i * 40);
  }
}

// 4-Box OTP Room Code Logic
const otpInputs = Array.from(document.querySelectorAll('.otp-box'));
function syncOtpValue() {
  const code = otpInputs.map((i) => i.value.toUpperCase()).join('');
  $('input-code').value = code;
}

otpInputs.forEach((box, idx) => {
  box.addEventListener('input', (e) => {
    const val = e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    box.value = val.slice(0, 1);
    if (box.value && idx < 3) otpInputs[idx + 1].focus();
    syncOtpValue();
  });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace' && !box.value && idx > 0) {
      otpInputs[idx - 1].focus();
    }
  });
  box.addEventListener('paste', (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData.getData('text') || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4);
    pasted.split('').forEach((ch, i) => {
      if (otpInputs[i]) otpInputs[i].value = ch;
    });
    syncOtpValue();
  });
});

// Auto-fill from URL (?room=CODE)
const urlParams = new URLSearchParams(window.location.search);
const prefillCode = (urlParams.get('room') || '').toUpperCase().slice(0, 4);
if (prefillCode) {
  setHomeMode('online');
  closeOnboarding();
  prefillCode.split('').forEach((ch, i) => {
    if (otpInputs[i]) otpInputs[i].value = ch;
  });
  syncOtpValue();
}

// Home Actions
$('btn-create-local').addEventListener('click', () => {
  const name = $('input-name').value.trim() || 'Joueur 1';
  playSfx('pop');
  socket.emit('create_room', { name, avatar: myAvatar, isLocalMode: true });
});

$('btn-create').addEventListener('click', () => {
  const name = $('input-name').value.trim() || 'Hôte';
  playSfx('pop');
  socket.emit('create_room', { name, avatar: myAvatar, isLocalMode: false });
});

$('btn-join').addEventListener('click', () => {
  const name = $('input-name').value.trim() || 'Joueur';
  syncOtpValue();
  const code = $('input-code').value.trim().toUpperCase();
  const isSpectator = $('toggle-spectator').checked;
  if (!code || code.length < 4) {
    showToast('Entre les 4 caractères du code salon.');
    otpInputs[0].focus();
    return;
  }
  playSfx('pop');
  socket.emit('join_room', { code, name, avatar: myAvatar, isSpectator });
});

// Rewarded Ad Modal (3s Progress Ring)
$('btn-ad-reward').addEventListener('click', () => {
  const modal = $('ad-modal');
  const ring = $('ad-ring-fill');
  const countEl = $('ad-countdown');
  const statusEl = $('ad-status');
  modal.classList.remove('hidden');
  let sec = 3;
  countEl.textContent = sec;
  statusEl.textContent = 'Récompense dans 3 secondes...';
  ring.style.strokeDashoffset = '0';

  requestAnimationFrame(() => {
    ring.style.strokeDashoffset = '96';
  });

  const timer = setInterval(() => {
    sec -= 1;
    if (sec <= 0) {
      clearInterval(timer);
      ring.style.strokeDashoffset = '289';
      countEl.textContent = '✓';
      statusEl.textContent = '+60 🪙 ajoutées à ton portefeuille !';
      socket.emit('claim_ad_reward');
      setTimeout(() => {
        modal.classList.add('hidden');
        flyCoinsToWallet(7);
      }, 450);
    } else {
      countEl.textContent = sec;
      ring.style.strokeDashoffset = String((3 - sec) * 96 + 96);
      statusEl.textContent = `Récompense dans ${sec} seconde(s)...`;
    }
  }, 1000);
});

// =========================================================================
// BOUTIQUE & PAIEMENT MOOV MONEY (FEDAPAY)
// =========================================================================
function persistUnlockedPacks() {
  try {
    localStorage.setItem('tellme_unlocked_packs', JSON.stringify(Array.from(unlockedPacks)));
  } catch (_) {}
}

async function loadShopCatalog() {
  try {
    const res = await fetch('/api/shop/catalog');
    if (res.ok) {
      shopCatalog = await res.json();
    }
  } catch (_) {}
}
loadShopCatalog();

function renderBoutiqueModal() {
  const container = $('boutique-items');
  if (!container) return;
  const coinHtml = (shopCatalog.coinBundles || [])
    .map(
      (b) => `
      <div class="boutique-row">
        <div class="boutique-left">
          <div class="boutique-coin-icon">🪙</div>
          <div>
            <div class="boutique-title">${escapeHtml(b.title)}</div>
            <div class="boutique-tag">${escapeHtml(b.tag)} • ${escapeHtml(b.price)}</div>
          </div>
        </div>
        <button type="button" class="btn-vip btn-gold-cta btn-xs" data-buy-coins="${escapeHtml(b.id)}">${escapeHtml(b.price)}</button>
      </div>`
    )
    .join('');

  const packsHtml = (packsList.length ? packsList : shopCatalog.premiumPacks || [])
    .filter((p) => p.isPremium)
    .map((p) => {
      const owned = unlockedPacks.has(p.id);
      return `
      <div class="boutique-row">
        <div class="boutique-left">
          ${getPackArtworkSVG(p.id)}
          <div>
            <div class="boutique-title">${escapeHtml(p.name)}</div>
            <div class="boutique-tag">${owned ? '✅ DÉBLOQUÉ' : escapeHtml(p.badge) + ' • ' + escapeHtml(p.price)}</div>
          </div>
        </div>
        <button type="button" class="btn-vip ${owned ? 'btn-ghost' : 'btn-violet'} btn-xs" data-buy-pack="${escapeHtml(p.id)}" ${owned ? 'disabled' : ''}>
          ${owned ? 'Actif' : escapeHtml(p.price)}
        </button>
      </div>`;
    })
    .join('');

  container.innerHTML = coinHtml + packsHtml;

  container.querySelectorAll('[data-buy-coins]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bundle = (shopCatalog.coinBundles || []).find((b) => b.id === btn.dataset.buyCoins);
      if (!bundle) return;
      $('boutique-modal').classList.add('hidden');
      openShopModal({
        id: bundle.id,
        type: 'coins',
        name: bundle.title,
        badge: bundle.tag,
        price: bundle.price,
        description: `Ajoute instantanément +${bundle.coins} pièces 🪙 pour tes Indices, Boucliers et Double Mises !`
      });
    });
  });

  container.querySelectorAll('[data-buy-pack]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pack = (packsList.length ? packsList : shopCatalog.premiumPacks || []).find(
        (p) => p.id === btn.dataset.buyPack
      );
      if (!pack) return;
      $('boutique-modal').classList.add('hidden');
      openShopModal({ ...pack, type: 'pack' });
    });
  });
}

$('btn-open-boutique').addEventListener('click', async () => {
  playSfx('pop');
  await loadShopCatalog();
  renderBoutiqueModal();
  $('boutique-modal').classList.remove('hidden');
});

$('btn-close-boutique').addEventListener('click', () => {
  $('boutique-modal').classList.add('hidden');
});

let selectedSingPayOp = 'moov';
let ussdPollTimer = null;

function setSingPayOperator(op) {
  selectedSingPayOp = op;
  document.querySelectorAll('.op-btn').forEach((b) => b.classList.toggle('active', b.dataset.op === op));
  $('shop-phone-wrap').classList.toggle('hidden', op === 'ext');
  if (op === 'moov') $('shop-phone').placeholder = 'Ex: 062 12 34 56';
  else if (op === 'airtel') $('shop-phone').placeholder = 'Ex: 074 12 34 56';

  if (pendingShopItem) {
    const label = op === 'moov' ? 'Moov Money' : op === 'airtel' ? 'Airtel Money' : 'SingPay';
    $('btn-shop-pay-momo').textContent = `💳 Payer ${pendingShopItem.price || ''} (${label})`;
  }
}

document.querySelectorAll('.op-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    playSfx('pop');
    setSingPayOperator(btn.dataset.op);
  });
});

// Auto-detect Gabon operator (06x = Moov Money, 07x = Airtel Money)
$('shop-phone').addEventListener('input', () => {
  if (selectedSingPayOp === 'ext') return;
  const digits = $('shop-phone').value.replace(/\D/g, '');
  if (digits.startsWith('07') || digits.startsWith('7')) {
    if (selectedSingPayOp !== 'airtel') setSingPayOperator('airtel');
  } else if (digits.startsWith('06') || digits.startsWith('6')) {
    if (selectedSingPayOp !== 'moov') setSingPayOperator('moov');
  }
});

function stopUssdPolling() {
  if (ussdPollTimer) {
    clearInterval(ussdPollTimer);
    ussdPollTimer = null;
  }
}

function openShopModal(item) {
  stopUssdPolling();
  pendingShopItem = item;
  $('shop-pack-badge').textContent = `${item.badge || 'VIP'} • ${item.price || ''}`;
  $('shop-pack-art').innerHTML =
    item.type === 'coins'
      ? '<div class="boutique-coin-icon" style="width:52px;height:52px;font-size:1.7rem;">🪙</div>'
      : getPackArtworkSVG(item.id);
  $('shop-pack-name').textContent = item.name;
  $('shop-pack-desc').textContent = item.description || '';

  const hasSample = Boolean(item.prompts?.confession?.[0]);
  $('shop-preview-wrap').classList.toggle('hidden', !hasSample);
  if (hasSample) {
    $('shop-pack-sample').textContent = `"${item.prompts.confession[0]}"`;
  }

  $('ussd-wait-box').classList.add('hidden');
  setSingPayOperator(selectedSingPayOp);
  $('btn-shop-pay-momo').disabled = false;
  $('btn-shop-unlock-coins').classList.toggle('hidden', shopCatalog.configured || item.type === 'coins');
  $('shop-modal').classList.remove('hidden');
}

function closeShopModal() {
  stopUssdPolling();
  $('shop-modal').classList.add('hidden');
  pendingShopItem = null;
}

$('btn-close-shop').addEventListener('click', closeShopModal);
$('btn-shop-cancel').addEventListener('click', closeShopModal);

function completeVerifiedPurchase(item) {
  stopUssdPolling();
  if (item.type === 'pack') {
    unlockedPacks.add(item.packId || item.id);
    persistUnlockedPacks();
    selectedPackId = item.packId || item.id;
    if (currentRoom && currentRoom.hostId === socket.id) {
      socket.emit('select_pack', selectedPackId);
    }
    showToast(`✅ Paiement SingPay confirmé ! ${item.title} débloqué 🔥`);
  } else if (item.type === 'coins') {
    showToast(`✅ Paiement SingPay confirmé ! +${item.coins} 🪙 crédités !`);
    flyCoinsToWallet(8);
  }
  launchConfetti();
  playSfx('win');
  renderPacks();
  closeShopModal();
}

function startUssdStatusPolling(transactionId, reference, itemId) {
  stopUssdPolling();
  let attempts = 0;
  ussdPollTimer = setInterval(async () => {
    attempts += 1;
    if (attempts > 30) {
      stopUssdPolling();
      $('ussd-wait-text').textContent = '⏱️ Délai dépassé. Si tu as validé, recharge la page ou réessaie.';
      $('btn-shop-pay-momo').disabled = false;
      return;
    }
    try {
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactionId,
          reference,
          itemId,
          socketId: socket.id,
          roomCode: currentRoom?.code || ''
        })
      });
      const data = await res.json();
      if (data.approved && data.item) {
        completeVerifiedPurchase(data.item);
      } else if (data.failed) {
        stopUssdPolling();
        $('ussd-wait-text').textContent = '❌ Paiement refusé ou annulé sur le téléphone.';
        $('btn-shop-pay-momo').disabled = false;
      }
    } catch (_) {}
  }, 3000);
}

$('btn-shop-pay-momo').addEventListener('click', async () => {
  if (!pendingShopItem) return;
  const phoneRaw = $('shop-phone').value.replace(/\s+/g, '');
  if (selectedSingPayOp !== 'ext' && phoneRaw.replace(/\D/g, '').length < 8) {
    showToast('Entre un numéro Moov Money (06x) ou Airtel Money (07x) valide.');
    $('shop-phone').focus();
    return;
  }

  const payBtn = $('btn-shop-pay-momo');
  payBtn.disabled = true;
  payBtn.textContent = '⏳ Connexion SingPay...';

  try {
    const res = await fetch('/api/payments/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: pendingShopItem.id,
        phone: phoneRaw,
        operator: selectedSingPayOp,
        roomCode: currentRoom?.code || ''
      })
    });
    const data = await res.json();
    if (!res.ok) {
      if (data.error === 'SINGPAY_NOT_CONFIGURED' || data.error === 'SINGPAY_PENDING') {
        showToast('⏳ Paiement Mobile Money bientôt disponible !');
        if (pendingShopItem.type === 'pack') {
          $('btn-shop-unlock-coins').textContent = '🎁 Débloquer gratuitement (Offre Lancement)';
          $('btn-shop-unlock-coins').classList.remove('hidden');
        }
      } else {
        showToast(data.error || 'Paiement indisponible pour le moment, réessaie.');
      }
      payBtn.disabled = false;
      setSingPayOperator(selectedSingPayOp);
      return;
    }

    try {
      sessionStorage.setItem(
        'tellme_pending_tx',
        JSON.stringify({ transactionId: data.transactionId, reference: data.reference, itemId: pendingShopItem.id })
      );
    } catch (_) {}

    if (data.mode === 'ext' && data.checkoutUrl) {
      window.location.href = data.checkoutUrl;
      return;
    }

    // Direct USSD Push (Moov Money 62 / Airtel Money 74)
    $('ussd-wait-box').classList.remove('hidden');
    $('ussd-wait-text').textContent = data.message || '📲 Valide ton code PIN Mobile Money sur ton téléphone...';
    payBtn.textContent = '⏳ En attente de validation PIN...';
    startUssdStatusPolling(data.transactionId, data.reference, pendingShopItem.id);
  } catch (_) {
    showToast('Erreur réseau vers SingPay.');
    payBtn.disabled = false;
    setSingPayOperator(selectedSingPayOp);
  }
});

// Fallback Beta Unlock when SingPay keys aren't set yet
$('btn-shop-unlock-coins').addEventListener('click', () => {
  if (!pendingShopItem || pendingShopItem.type === 'coins') return;
  unlockedPacks.add(pendingShopItem.id);
  persistUnlockedPacks();
  selectedPackId = pendingShopItem.id;
  socket.emit('select_pack', selectedPackId);
  playSfx('win');
  showToast(`🔓 Pack "${pendingShopItem.name}" débloqué (mode Beta) !`);
  closeShopModal();
});

// Verify SingPay External Return (?payment_return=1&ref=...)
async function checkPaymentReturn() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('payment_error')) {
    showToast('Paiement SingPay annulé ou échoué.');
  }
  if (!params.get('payment_return')) return;

  let txId = params.get('id') || params.get('transaction_id');
  let ref = params.get('ref') || params.get('reference');
  let itemId = params.get('item');
  try {
    const saved = JSON.parse(sessionStorage.getItem('tellme_pending_tx') || 'null');
    if (!txId && saved?.transactionId) txId = saved.transactionId;
    if (!ref && saved?.reference) ref = saved.reference;
    if (!itemId && saved?.itemId) itemId = saved.itemId;
  } catch (_) {}

  if (!txId && !ref) return;
  try {
    const res = await fetch('/api/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transactionId: txId, reference: ref, itemId })
    });
    const data = await res.json();
    if (data.approved && data.item) {
      completeVerifiedPurchase(data.item);
      try {
        sessionStorage.removeItem('tellme_pending_tx');
      } catch (_) {}
    } else {
      showToast('Paiement en attente de confirmation SingPay.');
    }
  } catch (_) {
    showToast('Vérification du paiement impossible pour le moment.');
  }

  const cleanUrl = window.location.pathname + (params.get('room') ? `?room=${params.get('room')}` : '');
  window.history.replaceState({}, '', cleanUrl);
}
checkPaymentReturn();

// Lobby Controls
$('btn-copy-code').addEventListener('click', () => {
  if (!currentRoom) return;
  const inviteUrl = `${window.location.origin}/?room=${currentRoom.code}`;
  navigator.clipboard?.writeText(inviteUrl);
  playSfx('pop');
  showToast(`Lien d'invitation copié ! (${currentRoom.code}) 🔗`);
});

$('btn-add-bots').addEventListener('click', () => {
  playSfx('pop');
  socket.emit('add_bots');
});

function renderLocalMiniAvatars() {
  const el = $('local-avatar-mini');
  if (!el) return;
  el.innerHTML = AVATAR_ROSTER.map(
    (c) => `
    <button type="button" class="mini-av-btn ${c.id === localNewAvatar ? 'selected' : ''}" data-av="${c.id}" title="${c.name}">
      ${getAvatarSVG(c.id, 'happy', 36)}
    </button>`
  ).join('');
  el.querySelectorAll('.mini-av-btn').forEach((b) => {
    b.addEventListener('click', () => {
      localNewAvatar = b.dataset.av;
      playSfx('pop');
      renderLocalMiniAvatars();
    });
  });
}
renderLocalMiniAvatars();

function handleAddLocalPlayer() {
  const input = $('input-local-name');
  const name = input.value.trim();
  if (!name) {
    showToast('Entre le prénom du joueur !');
    input.focus();
    return;
  }
  playSfx('pop');
  socket.emit('add_local_player', { name, avatar: localNewAvatar });
  input.value = '';
  const nextIdx = (AVATAR_ROSTER.findIndex((c) => c.id === localNewAvatar) + 1) % AVATAR_ROSTER.length;
  localNewAvatar = AVATAR_ROSTER[nextIdx].id;
  renderLocalMiniAvatars();
  input.focus();
}

$('btn-add-local').addEventListener('click', handleAddLocalPlayer);
$('input-local-name').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    handleAddLocalPlayer();
  }
});

$('btn-pass-ready').addEventListener('click', () => {
  if (!currentRoom) return;
  const pending = currentRoom.players.filter((p) => (p.id === socket.id || p.isLocal) && !p.hasSubmitted);
  if (pending[0]) {
    passPhoneRevealedFor = pending[0].id;
    playSfx('pop');
    const me = currentRoom.players.find((p) => p.id === socket.id);
    renderGame(currentRoom, me, currentRoom.hostId === socket.id);
  }
});

$('toggle-group-vote').addEventListener('change', () => {
  if (!currentRoom) return;
  const me = currentRoom.players.find((p) => p.id === socket.id);
  renderGame(currentRoom, me, currentRoom.hostId === socket.id);
});

$('btn-add-custom-dare').addEventListener('click', () => {
  const txt = $('input-custom-dare').value.trim();
  if (!txt) return;
  socket.emit('add_custom_dare', txt);
  $('input-custom-dare').value = '';
  playSfx('pop');
});

$('btn-start-game').addEventListener('click', () => {
  playSfx('reveal');
  socket.emit('start_game', { withTutorial: $('toggle-tutorial').checked });
});

// Writing Controls
function updateCategoryModeUI() {
  const isAveu = selectedCategory === 'aveu';
  $('target-section-wrap').classList.toggle('hidden', isAveu);
  $('aveu-banner').classList.toggle('hidden', !isAveu);
  $('input-message').placeholder = isAveu
    ? "Je confesse que j'ai déjà... (ton propre dossier anonyme !)"
    : "Écris ce que tu n'as jamais osé lui dire...";
}

document.querySelectorAll('.cat-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.cat-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedCategory = btn.dataset.cat;
    updateCategoryModeUI();
    playSfx('pop');
  });
});

$('btn-inspire').addEventListener('click', () => {
  const pack = packsList.find((p) => p.id === (currentRoom?.packId || 'soft')) || packsList[0];
  if (!pack) return;
  const list = pack.prompts[selectedCategory] || pack.prompts.confession;
  const idea = list[Math.floor(Math.random() * list.length)];
  $('input-message').value = idea + ' ';
  $('input-message').focus();
  playSfx('pop');
});

$('btn-submit-message').addEventListener('click', () => {
  const isAveu = selectedCategory === 'aveu';
  if (!isAveu && !selectedTargetId) {
    showToast('Choisis d’abord ta cible !');
    return;
  }
  const text = $('input-message').value.trim();
  if (text.length < 3) {
    showToast('Écris un vrai message (au moins 3 caractères).');
    return;
  }
  playSfx('pop');
  const actingId = passPhoneRevealedFor || socket.id;
  socket.emit('submit_message', {
    targetId: isAveu ? null : selectedTargetId,
    category: selectedCategory,
    text,
    playerId: actingId
  });
  $('input-message').value = '';
  passPhoneRevealedFor = null;
});

$('btn-reroll-dare').addEventListener('click', () => {
  playSfx('pop');
  socket.emit('reroll_dare');
});

// 3D Card Manual Flip toggle
$('secret-flip-card').addEventListener('click', () => {
  $('secret-flip-card').classList.add('is-flipped');
});

// Jokers
$('btn-use-hint').addEventListener('click', () => { playSfx('pop'); socket.emit('use_hint'); });
$('btn-use-shield').addEventListener('click', () => { playSfx('pop'); socket.emit('use_shield'); });
$('btn-use-double').addEventListener('click', () => { playSfx('pop'); socket.emit('use_double_bet'); });

// Roulette Choices
$('btn-roulette-assume').addEventListener('click', () => { playSfx('pop'); socket.emit('roulette_choice', 'assume'); });
$('btn-roulette-dare').addEventListener('click', () => { playSfx('pop'); socket.emit('roulette_choice', 'double_dare'); });

// Flow Controls
$('btn-next-step').addEventListener('click', () => { playSfx('pop'); socket.emit('next_step'); });
$('btn-mg-next').addEventListener('click', () => { playSfx('pop'); socket.emit('next_step'); });
$('btn-play-again').addEventListener('click', () => { playSfx('pop'); socket.emit('play_again'); });

// Live Reactions
document.querySelectorAll('.react-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    playSfx('pop');
    socket.emit('send_reaction', btn.dataset.emoji);
  });
});

function spawnFloatingEmoji(emoji) {
  const layer = $('reactions-layer');
  if (!layer) return;
  const el = document.createElement('div');
  el.className = 'floating-emoji';
  el.textContent = emoji;
  el.style.left = `${12 + Math.random() * 76}%`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 2100);
}

// Register PWA Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

// Native 9:16 Story PNG Generator (1080x1920)
function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 2) {
  const words = String(text).split(' ');
  let line = '';
  let lineCount = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lineCount += 1;
      if (lineCount >= maxLines) {
        ctx.fillText(line.slice(0, -1) + '…', x, y);
        return;
      }
      ctx.fillText(line, x, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, y);
}

async function exportStoryPNG() {
  if (!currentRoom?.recap) return;
  const r = currentRoom.recap;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');

  // Deep VIP Navy-Violet Background
  const bg = ctx.createLinearGradient(0, 0, 1080, 1920);
  bg.addColorStop(0, '#0A0F2C');
  bg.addColorStop(0.5, '#22104A');
  bg.addColorStop(1, '#080D24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1920);

  // Ambient Neon Glows
  const glow1 = ctx.createRadialGradient(220, 320, 20, 220, 320, 420);
  glow1.addColorStop(0, 'rgba(124, 58, 237, 0.45)');
  glow1.addColorStop(1, 'rgba(124, 58, 237, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, 1080, 1920);

  const glow2 = ctx.createRadialGradient(860, 1450, 20, 860, 1450, 450);
  glow2.addColorStop(0, 'rgba(245, 197, 66, 0.25)');
  glow2.addColorStop(1, 'rgba(245, 197, 66, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, 1080, 1920);

  // Outer Gold Card Frame
  roundRectPath(ctx, 56, 72, 968, 1776, 48);
  ctx.fillStyle = 'rgba(15, 21, 56, 0.65)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#F5C542';
  ctx.stroke();

  // Top Header
  ctx.fillStyle = '#FFD97A';
  ctx.font = '900 44px "Fredoka", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('💬 TELL ME', 110, 168);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#A855F7';
  ctx.font = '800 32px "Nunito", sans-serif';
  ctx.fillText(`#TELLME • ${currentRoom.code}`, 970, 166);

  // Crown & Champion Spotlight
  ctx.textAlign = 'center';
  ctx.font = '120px sans-serif';
  ctx.fillText('👑', 540, 355);

  roundRectPath(ctx, 270, 395, 540, 62, 31);
  ctx.fillStyle = 'rgba(245, 197, 66, 0.2)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#F5C542';
  ctx.stroke();

  ctx.fillStyle = '#FFD97A';
  ctx.font = '900 28px "Nunito", sans-serif';
  ctx.fillText('CHAMPION DE LA SOIRÉE', 540, 436);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 84px "Fredoka", sans-serif';
  ctx.fillText(r.winner.name, 540, 545);

  ctx.fillStyle = '#FFD97A';
  ctx.font = '700 50px "Fredoka", sans-serif';
  ctx.fillText(`${r.winner.score} pts  •  ${r.winner.coins} 🪙`, 540, 616);

  // 3 Viral Award Cards
  let y = 690;
  r.awards.forEach((a) => {
    roundRectPath(ctx, 108, y, 864, 196, 30);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFD97A';
    ctx.font = '800 34px "Fredoka", sans-serif';
    ctx.fillText(`${a.title} — ${a.player}`, 148, y + 62);

    ctx.fillStyle = '#F7F7FC';
    ctx.font = '700 30px "Nunito", sans-serif';
    drawWrappedText(ctx, a.detail, 148, y + 114, 784, 42, 2);
    y += 224;
  });

  // Top 3 Ranking
  ctx.textAlign = 'left';
  ctx.fillStyle = '#A6B0D8';
  ctx.font = '800 28px "Nunito", sans-serif';
  ctx.fillText('CLASSEMENT FINAL', 112, 1408);

  let ry = 1434;
  r.ranked.slice(0, 3).forEach((p, idx) => {
    roundRectPath(ctx, 108, ry, 864, 84, 22);
    ctx.fillStyle = idx === 0 ? 'rgba(245, 197, 66, 0.16)' : 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 34px "Nunito", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`#${idx + 1}  ${p.name}`, 144, ry + 54);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFD97A';
    ctx.fillText(`${p.score} pts`, 936, ry + 54);
    ry += 102;
  });

  // Viral Footer Watermark + Gabao Vision
  ctx.textAlign = 'center';
  ctx.fillStyle = '#A6B0D8';
  ctx.font = '700 26px "Nunito", sans-serif';
  ctx.fillText('Balance tes secrets. Bluffe tes potes.', 540, 1756);
  ctx.fillStyle = '#FFD97A';
  ctx.font = '800 32px "Fredoka", sans-serif';
  ctx.fillText(`Joue sur TELL ME  •  CODE ${currentRoom.code}`, 540, 1798);
  ctx.fillStyle = '#38BDF8';
  ctx.font = '800 24px "Nunito", sans-serif';
  ctx.fillText('Propulsé par GABAO VISION — Imaginer aujourd’hui. Construire demain.', 540, 1834);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return;
  const file = new File([blob], `tell-me-story-${currentRoom.code}.png`, { type: 'image/png' });

  playSfx('win');
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: 'TELL ME — Récap de la soirée',
        text: `Qui ose jouer avec nous sur TELL ME ? 🔥`,
        files: [file]
      });
      return;
    } catch (_) {}
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tell-me-story-${currentRoom.code}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  showToast('Story PNG 9:16 téléchargée ! Poste-la sur Snap/WhatsApp/Insta 📸');
}

$('btn-download-story').addEventListener('click', exportStoryPNG);

// Story Recap Copy
$('btn-share-recap').addEventListener('click', () => {
  if (!currentRoom?.recap) return;
  const r = currentRoom.recap;
  const summary =
    `💬 TELL ME — RÉCAP DE LA SOIRÉE (${currentRoom.code})\n` +
    `👑 Champion : ${r.winner.name} (${r.winner.score} pts)\n` +
    r.awards.map((a) => `${a.title} : ${a.player} (${a.detail})`).join('\n') +
    `\nBalance tes secrets sur TELL ME !`;
  navigator.clipboard?.writeText(summary);
  playSfx('win');
  showToast('Récap texte copié ! Colle-le sur WhatsApp 📸');
});

// Chat & Voice Notes & Mobile Bottom Sheet
let voiceRecorder = null;
let voiceChunks = [];
let voiceStream = null;
let voiceTimer = null;
let voiceSeconds = 0;
let lastRenderedChatKey = '';

function resetVoiceButton() {
  const btn = $('btn-record-voice');
  btn.classList.remove('recording');
  btn.textContent = '🎤';
  clearInterval(voiceTimer);
  voiceTimer = null;
  voiceSeconds = 0;
  if (voiceStream) {
    voiceStream.getTracks().forEach((t) => t.stop());
    voiceStream = null;
  }
}

$('btn-record-voice').addEventListener('click', async () => {
  if (voiceRecorder && voiceRecorder.state === 'recording') {
    voiceRecorder.stop();
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
    showToast('Ton navigateur ne supporte pas les notes vocales.');
    return;
  }

  try {
    voiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
    const supportedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m));
    voiceChunks = [];
    voiceSeconds = 0;

    voiceRecorder = supportedMime
      ? new MediaRecorder(voiceStream, { mimeType: supportedMime, audioBitsPerSecond: 32000 })
      : new MediaRecorder(voiceStream);

    voiceRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) voiceChunks.push(e.data);
    };

    voiceRecorder.onstop = () => {
      const durationSec = Math.max(1, voiceSeconds);
      const blob = new Blob(voiceChunks, { type: voiceRecorder.mimeType || 'audio/webm' });
      resetVoiceButton();
      if (blob.size < 200) return;

      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          socket.emit('send_voice_note', { audioDataUrl: reader.result, durationSec });
          playSfx('pop');
        }
      };
      reader.readAsDataURL(blob);
    };

    voiceRecorder.start();
    const btn = $('btn-record-voice');
    btn.classList.add('recording');
    btn.textContent = '⏹ 0s';
    playSfx('pop');

    voiceTimer = setInterval(() => {
      voiceSeconds += 1;
      btn.textContent = `⏹ ${voiceSeconds}s`;
      if (voiceSeconds >= 15 && voiceRecorder && voiceRecorder.state === 'recording') {
        voiceRecorder.stop();
      }
    }, 1000);
  } catch (_) {
    resetVoiceButton();
    showToast('Autorise le micro pour envoyer une note vocale 🎤');
  }
});

$('chat-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const msg = $('chat-input').value.trim();
  if (!msg) return;
  socket.emit('send_chat', msg);
  $('chat-input').value = '';
});

function openMobileSheet(tab) {
  $('game-sidebar').classList.add('sheet-open');
  $('tab-score-panel').classList.toggle('hidden', tab !== 'scores');
  $('tab-chat-panel').classList.toggle('hidden', tab !== 'chat');
  if (tab === 'chat') $('chat-dot').classList.add('hidden');
}

$('btn-open-scores').addEventListener('click', () => openMobileSheet('scores'));
$('btn-open-chat').addEventListener('click', () => openMobileSheet('chat'));
$('btn-close-sheet').addEventListener('click', () => {
  $('game-sidebar').classList.remove('sheet-open');
  $('tab-score-panel').classList.remove('hidden');
  $('tab-chat-panel').classList.remove('hidden');
});

// Confetti Burst
function launchConfetti() {
  if (document.body.classList.contains('reduced-motion')) return;
  const canvas = $('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ['#F5C542', '#FFD97A', '#A855F7', '#FF4D9D', '#22E58A'];
  const pieces = Array.from({ length: 75 }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * 120,
    w: 7 + Math.random() * 6,
    h: 10 + Math.random() * 8,
    vx: (Math.random() - 0.5) * 4,
    vy: 3 + Math.random() * 5,
    rot: Math.random() * Math.PI,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));
  let frame = 0;
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += 0.08;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    frame++;
    if (frame < 110) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(tick);
}

// Connection State, Cold-Start Wake-Up & Alert Engine
let wasDisconnectedOrWaking = false;
let wakeOverlayTimer = null;
let wakeRetryBtnTimer = null;
let lastRuntimeErrToastAt = 0;
let lastShieldAlertAt = 0;

function clearWakeTimers() {
  clearTimeout(wakeOverlayTimer);
  clearTimeout(wakeRetryBtnTimer);
  wakeOverlayTimer = null;
  wakeRetryBtnTimer = null;
}

function startWakeCheck() {
  clearWakeTimers();
  fetch('/health', { cache: 'no-store' }).catch(() => {});
  if (socket.connected) return;

  wakeOverlayTimer = setTimeout(() => {
    if (socket.connected) return;
    wasDisconnectedOrWaking = true;
    $('loading-overlay').classList.remove('hidden');
    $('loading-title').textContent = 'Réveil du serveur Gabao Vision...';
    $('loading-sub').textContent = 'Démarrage en cours (serveur en veille). Connexion automatique...';
    setNetworkBanner('⏳ Démarrage du serveur en cours, merci de patienter quelques secondes...', 'is-waking');
  }, 1800);

  wakeRetryBtnTimer = setTimeout(() => {
    if (!socket.connected) {
      $('btn-retry-connect')?.classList.remove('hidden');
      $('loading-sub').textContent = 'Le serveur met un peu plus de temps que prévu à démarrer.';
    }
  }, 14000);
}
startWakeCheck();

$('btn-retry-connect')?.addEventListener('click', () => {
  playSfx('pop');
  $('btn-retry-connect').classList.add('hidden');
  $('loading-sub').textContent = 'Nouvelle tentative de connexion...';
  fetch('/health', { cache: 'no-store' }).catch(() => {});
  if (!socket.connected) socket.connect();
  startWakeCheck();
});

socket.on('disconnect', () => {
  wasDisconnectedOrWaking = true;
  $('loading-overlay').classList.remove('hidden');
  $('loading-title').textContent = 'Connexion perdue...';
  $('loading-sub').textContent = 'Tentative de reconnexion au club VIP';
  setNetworkBanner('⚠️ Connexion interrompue — reconnexion automatique en cours...', 'is-offline');
});

socket.on('connect', () => {
  clearWakeTimers();
  $('loading-overlay').classList.add('hidden');
  $('btn-retry-connect')?.classList.add('hidden');
  setNetworkBanner(null);
  if (wasDisconnectedOrWaking) {
    wasDisconnectedOrWaking = false;
    showAlert('Serveur connecté ! Bonne partie 🔥', 'success', { title: 'En ligne' });
  }
});

socket.on('connect_error', () => {
  wasDisconnectedOrWaking = true;
  setNetworkBanner('⏳ Serveur en cours de réveil ou réseau instable...', 'is-waking');
});

socket.io.on('reconnect_attempt', (attempt) => {
  if (attempt >= 3) {
    $('btn-retry-connect')?.classList.remove('hidden');
  }
});

socket.io.on('reconnect_failed', () => {
  setNetworkBanner('🚨 Impossible de joindre le serveur. Vérifie ta connexion internet.', 'is-error');
  showAlert('Connexion au serveur impossible. Clique sur Réessayer.', 'error', { title: 'Hors ligne' });
});

socket.on('server_alert', (payload) => {
  if (!payload || !payload.message) return;
  showAlert(payload.message, payload.type || 'info', { title: payload.title });
});

socket.on('error_msg', (msg) => showAlert(msg, 'error', { title: 'Action impossible' }));

window.addEventListener('offline', () => {
  setNetworkBanner('📵 Tu es hors-ligne. Vérifie ta connexion internet.', 'is-offline');
  showAlert('Connexion internet perdue.', 'warning', { title: 'Hors-ligne' });
});

window.addEventListener('online', () => {
  setNetworkBanner('🔄 Connexion retrouvée, synchronisation...', 'is-waking');
  showAlert('Connexion internet rétablie !', 'success', { title: 'De retour en ligne' });
  fetch('/health', { cache: 'no-store' }).catch(() => {});
  if (!socket.connected) socket.connect();
});

window.addEventListener('error', () => {
  const now = Date.now();
  if (now - lastRuntimeErrToastAt > 5000) {
    lastRuntimeErrToastAt = now;
    showAlert('Une petite anomalie est survenue. Si besoin, recharge la page.', 'error');
  }
});

window.addEventListener('unhandledrejection', () => {
  const now = Date.now();
  if (now - lastRuntimeErrToastAt > 5000) {
    lastRuntimeErrToastAt = now;
    showAlert('Une requête réseau a échoué. Vérifie ta connexion.', 'warning');
  }
});

// Client-Side Anti-Inspection Shield (Ctrl+U / DevTools shortcuts / Context menu)
function triggerShieldAlert() {
  const now = Date.now();
  if (now - lastShieldAlertAt < 3000) return;
  lastShieldAlertAt = now;
  showAlert('Code protégé — Propriété intellectuelle Gabao Vision.', 'security', {
    title: '🛡️ Protection active'
  });
}

document.addEventListener('keydown', (e) => {
  const k = (e.key || '').toUpperCase();
  const ctrlOrMeta = e.ctrlKey || e.metaKey;
  const blocked =
    k === 'F12' ||
    (ctrlOrMeta && !e.shiftKey && (k === 'U' || k === 'S')) ||
    (ctrlOrMeta && e.shiftKey && (k === 'I' || k === 'J' || k === 'C'));
  if (blocked) {
    e.preventDefault();
    e.stopPropagation();
    triggerShieldAlert();
  }
});

document.addEventListener('contextmenu', (e) => {
  const t = e.target;
  const isEditable =
    t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
  if (!isEditable) {
    e.preventDefault();
    triggerShieldAlert();
  }
});

if (typeof console !== 'undefined' && console.log) {
  console.log(
    '%c⛔ STOP — TELL ME / GABAO VISION',
    'color:#ef4444;font-size:22px;font-weight:900;'
  );
  console.log(
    '%cCe jeu et son architecture sont protégés (Propriété intellectuelle Gabao Vision).',
    'color:#a78bfa;font-size:13px;font-weight:700;'
  );
}
socket.on('live_reaction', ({ emoji }) => spawnFloatingEmoji(emoji));

socket.on('packs_list', (packs) => {
  packsList = packs;
  renderPacks();
});

socket.on('room_state', (room) => {
  currentRoom = room;
  const me = room.players.find((p) => p.id === socket.id);
  const isHost = room.hostId === socket.id;

  // Coin gain dopamine animation
  if (me && lastCoins !== null && me.coins > lastCoins) {
    flyCoinsToWallet(5);
  }
  if (me) lastCoins = me.coins;

  // Unread chat dot on mobile
  if (room.chat.length > lastChatLen && !$('game-sidebar').classList.contains('sheet-open')) {
    $('chat-dot').classList.remove('hidden');
  }
  lastChatLen = room.chat.length;

  // Phase change cues
  if (room.phase !== lastPhase) {
    if (room.phase === 'voting') playSfx('reveal');
    else if (room.phase === 'verdict') {
      playSfx('verdict');
      if (room.verdict?.authorCaught) {
        document.body.classList.add('screen-shake');
        setTimeout(() => document.body.classList.remove('screen-shake'), 460);
      } else {
        launchConfetti();
      }
    } else if (room.phase === 'podium') {
      playSfx('win');
      launchConfetti();
    } else if (room.phase === 'minigame' && room.minigame?.type === 'roulette') {
      const barrel = $('roulette-barrel');
      if (barrel) {
        barrel.classList.remove('spinning');
        barrel.offsetHeight;
        barrel.classList.add('spinning');
      }
    }
    lastPhase = room.phase;
  }

  $('btn-leave-room').classList.remove('hidden');
  $('room-badge').classList.toggle('hidden', Boolean(room.isLocalMode));
  $('room-code-display').textContent = room.code;
  $('spec-badge').classList.toggle('hidden', !room.spectatorCount);
  $('spec-count').textContent = room.spectatorCount || 0;

  if (me) {
    $('player-wallet').classList.remove('hidden');
    $('my-coins').textContent = me.coins;
  } else {
    $('player-wallet').classList.add('hidden');
  }

  if (room.phase === 'lobby') {
    showScreen('screen-lobby');
    renderLobby(room, isHost);
  } else {
    showScreen('screen-game');
    renderGame(room, me, isHost);
  }
});

function renderPacks() {
  const container = $('packs-container');
  if (!container) return;
  const isHost = currentRoom ? currentRoom.hostId === socket.id : true;
  const activePackId = currentRoom ? currentRoom.packId : selectedPackId;

  container.innerHTML = packsList
    .map((pack) => {
      const locked = pack.isPremium && !unlockedPacks.has(pack.id);
      return `
      <div class="pack-card ${pack.id === activePackId ? 'selected' : ''}" data-pack="${escapeHtml(pack.id)}">
        ${getPackArtworkSVG(pack.id)}
        <div class="pack-content">
          <div class="pack-top">
            <strong>${escapeHtml(pack.name)}</strong>
            <span class="pack-badge ${pack.isPremium ? 'vip' : ''}">
              ${locked ? '🔒 ' : ''}${escapeHtml(pack.badge)}${pack.isPremium ? ' • ' + escapeHtml(pack.price) : ''}
            </span>
          </div>
          <p class="pack-desc">${escapeHtml(pack.description)}</p>
        </div>
      </div>`;
    })
    .join('');

  container.querySelectorAll('.pack-card').forEach((card) => {
    card.addEventListener('click', () => {
      if (!isHost) {
        showToast("Seul l'hôte choisit le pack du salon.");
        return;
      }
      const pack = packsList.find((p) => p.id === card.dataset.pack);
      if (!pack) return;
      if (pack.isPremium && !unlockedPacks.has(pack.id)) {
        openShopModal({ ...pack, type: 'pack' });
        return;
      }
      selectedPackId = pack.id;
      playSfx('pop');
      socket.emit('select_pack', selectedPackId);
    });
  });
}

function renderLobby(room, isHost) {
  $('lobby-count').textContent = room.players.length;
  $('lobby-players').innerHTML = room.players
    .map(
      (p) => `
      <div class="player-row">
        <div class="player-info">
          ${getAvatarSVG(p.isBot ? 'bot' : p.avatar, 'happy', 42)}
          <span>${escapeHtml(p.name)}</span>
        </div>
        <div>
          <span class="ready-badge ${p.id === room.hostId ? 'host-badge' : ''}">
            ${p.id === room.hostId ? '👑 Hôte' : p.isBot ? '🤖 Bot IA' : p.isLocal ? '📱 Sur ce tél' : '✓ Prêt'}
          </span>
          ${isHost && p.id !== room.hostId ? `<button type="button" class="remove-player-btn" data-remove="${escapeHtml(p.id)}">✕</button>` : ''}
        </div>
      </div>`
    )
    .join('');

  $('lobby-players').querySelectorAll('.remove-player-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSfx('pop');
      socket.emit('remove_local_player', btn.dataset.remove);
    });
  });

  $('local-player-adder').classList.toggle('hidden', !isHost);
  $('host-controls').classList.toggle('hidden', !isHost);
  $('guest-waiting').classList.toggle('hidden', isHost);
  $('custom-pack-box').classList.toggle('hidden', !isHost || room.packId !== 'custom');
  $('custom-dares-count').textContent = `${room.customDares?.length || 0} gage(s) perso ajouté(s)`;
  renderPacks();
}

function updateTutorialBanner(room) {
  const banner = $('tutorial-banner');
  if (!room.isTutorialRound) {
    banner.classList.add('hidden');
    return;
  }
  const tips = {
    writing: "Étape 1/3 : Choisis une cible et scelle ton message secret. Personne ne saura que c'est toi !",
    voting: "Étape 2/3 : L'enveloppe s'ouvre ! Devinez qui a écrit ce secret. Si tu bluffes bien, tu rafleras le jackpot.",
    verdict: "Étape 3/3 : Verdict ! Démasqué = gage pour l'auteur. Bluff réussi = gage pour la cible !"
  };
  const tip = tips[room.phase];
  if (tip) {
    banner.classList.remove('hidden');
    $('tutorial-text').textContent = tip;
  } else {
    banner.classList.add('hidden');
  }
}

function renderGame(room, me, isHost) {
  updateTutorialBanner(room);

  ['phase-writing', 'phase-voting', 'phase-verdict', 'phase-minigame', 'phase-podium'].forEach((id) =>
    $(id).classList.add('hidden')
  );

  // Live Scoreboard with Avatar Moods
  const sorted = [...room.players].sort((a, b) => b.score - a.score);
  $('scoreboard-list').innerHTML = sorted
    .map(
      (p, idx) => `
      <div class="score-row">
        <div class="score-left">
          <span>${idx === 0 ? '👑' : idx + 1 + '.'}</span>
          ${getAvatarSVG(p.isBot ? 'bot' : p.avatar, idx === 0 ? 'victorious' : 'neutral', 32)}
          <span>${escapeHtml(p.name)}</span>
        </div>
        <strong class="big-num">${Number(p.score) || 0} pts</strong>
      </div>`
    )
    .join('');

  // Chat (with voice notes — only re-render when messages change so playing audio never cuts!)
  const chatEl = $('chat-messages');
  const chatKey = `${room.code}:${room.chat.length}:${room.chat[room.chat.length - 1]?.id || ''}`;
  if (chatKey !== lastRenderedChatKey) {
    lastRenderedChatKey = chatKey;
    chatEl.innerHTML = room.chat
      .map((c) => {
        if (c.system) {
          return `<div class="chat-msg system">${escapeHtml(c.text)}</div>`;
        }
        if (c.audio && isSafeAudioDataUrl(c.audio)) {
          const sec = String(c.durationSec || 1).padStart(2, '0');
          return `
            <div class="chat-msg voice-msg">
              <div class="voice-meta">
                <strong>🎤 ${escapeHtml(c.sender)}</strong>
                <span>0:${escapeHtml(sec)}</span>
              </div>
              <audio class="voice-player" controls preload="metadata" src="${escapeHtml(c.audio)}"></audio>
            </div>`;
        }
        return `<div class="chat-msg"><strong>${escapeHtml(c.sender)}:</strong> ${escapeHtml(c.text)}</div>`;
      })
      .join('');
    chatEl.scrollTop = chatEl.scrollHeight;
  }

  // PHASE: WRITING
  if (room.phase === 'writing') {
    $('phase-writing').classList.remove('hidden');
    $('round-pill').textContent = room.isTutorialRound
      ? '🎓 TOUR DE CHAUFFE'
      : `MANCHE ${room.currentRound}/${room.totalRounds}`;
    const readyCount = room.players.filter((p) => p.hasSubmitted).length;
    $('writing-progress').textContent = `${readyCount}/${room.players.length} prêts`;

    if (!me) {
      $('pass-phone-screen').classList.add('hidden');
      $('writing-form-wrap').classList.remove('hidden');
      $('btn-submit-message').classList.add('hidden');
      $('writing-done-box').classList.remove('hidden');
      $('writing-done-box').textContent = '🎥 Mode Spectateur : les joueurs scellent leurs secrets...';
      return;
    }

    const hasLocalFriends = isHost && room.players.some((p) => p.isLocal && p.id !== socket.id);
    const localWritersPending = hasLocalFriends
      ? room.players.filter((p) => (p.id === socket.id || p.isLocal) && !p.hasSubmitted)
      : [];
    const activeWriter = hasLocalFriends ? localWritersPending[0] || null : me;

    // Show confidential Pass-the-Phone screen between players on 1 phone!
    if (hasLocalFriends && activeWriter && passPhoneRevealedFor !== activeWriter.id) {
      $('pass-phone-screen').classList.remove('hidden');
      $('writing-form-wrap').classList.add('hidden');
      $('pass-phone-avatar').innerHTML = getAvatarSVG(activeWriter.avatar, 'happy', 84);
      $('pass-phone-title').textContent = `Passe le téléphone à ${activeWriter.name}`;
      return;
    }

    $('pass-phone-screen').classList.add('hidden');
    $('writing-form-wrap').classList.remove('hidden');

    if (hasLocalFriends && activeWriter) {
      $('local-writer-banner').classList.remove('hidden');
      $('local-writer-banner').textContent = `📱 En train d'écrire : ${activeWriter.name} (${readyCount + 1}/${room.players.length})`;
    } else {
      $('local-writer-banner').classList.add('hidden');
    }

    const writerId = activeWriter ? activeWriter.id : socket.id;
    const targets = room.players.filter((p) => p.id !== writerId);
    if (!selectedTargetId || !targets.some((t) => t.id === selectedTargetId)) {
      selectedTargetId = targets[0]?.id || null;
    }

    $('target-picker').innerHTML = targets
      .map(
        (t) => `
        <button type="button" class="target-btn ${t.id === selectedTargetId ? 'selected' : ''}" data-id="${escapeHtml(t.id)}">
          ${getAvatarSVG(t.isBot ? 'bot' : t.avatar, t.id === selectedTargetId ? 'shy' : 'neutral', 48)}
          <span>${escapeHtml(t.name)}</span>
        </button>`
      )
      .join('');

    $('target-picker').querySelectorAll('.target-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedTargetId = btn.dataset.id;
        playSfx('pop');
        renderGame(room, me, isHost);
      });
    });

    updateCategoryModeUI();
    const submitted = hasLocalFriends ? !activeWriter : Boolean(me.hasSubmitted);
    $('btn-submit-message').classList.toggle('hidden', submitted);
    $('writing-done-box').classList.toggle('hidden', !submitted);
  }

  // PHASE: VOTING (3D Flip Card)
  if (room.phase === 'voting' && room.currentReveal) {
    $('phase-voting').classList.remove('hidden');
    const rev = room.currentReveal;
    const target = room.players.find((p) => p.id === rev.targetId);
    const catMap = {
      confession: '🤫 SECRET',
      action: '🎯 ENVIE / ACTION',
      word: '🔥 VÉRITÉ CASH',
      aveu: '🕯️ CONFESSION'
    };

    $('reveal-counter').textContent = `CARTE ${rev.revealIndex + 1}/${rev.totalReveals}`;
    $('reveal-cat-badge').textContent = catMap[rev.category] || '🤫 SECRET';
    $('reveal-target-name').textContent =
      rev.category === 'aveu' ? 'Tout le groupe' : target ? target.name : 'Un joueur';
    $('reveal-text').textContent = `"${rev.text}"`;

    // Trigger Wax Seal -> 3D Flip once per reveal
    if (rev.id !== lastRevealId) {
      lastRevealId = rev.id;
      const card = $('secret-flip-card');
      card.classList.remove('is-flipped');
      setTimeout(() => {
        card.classList.add('is-flipped');
        playSfx('reveal');
      }, 650);
    }

    if (rev.hintLetter) {
      $('reveal-hint-box').classList.remove('hidden');
      $('reveal-hint-box').textContent = `💡 Indice : le pseudo commence par "${rev.hintLetter}"`;
      $('btn-use-hint').disabled = true;
    } else {
      $('reveal-hint-box').classList.add('hidden');
      $('btn-use-hint').disabled = !me || me.coins < 50;
    }

    $('btn-use-shield').disabled = !me || me.coins < 80 || me.hasShield;
    $('btn-use-shield').textContent = me?.hasShield ? '🛡️ Actif' : '🛡️ Bouclier 80🪙';
    $('btn-use-double').disabled = !me || me.coins < 40 || me.doubleBet;
    $('btn-use-double').textContent = me?.doubleBet ? '⚡ x2 Actif' : '⚡ x2 40🪙';

    if (room.publicVoteSummary) {
      $('public-vote-box').classList.remove('hidden');
      $('public-vote-box').textContent = `🎥 Vote du Stream (${room.publicVoteSummary.total} voix) : ${room.publicVoteSummary.name} en tête !`;
    } else {
      $('public-vote-box').classList.add('hidden');
    }

    const hasLocalFriends = isHost && room.players.some((p) => p.isLocal && p.id !== socket.id);
    const localVotersPending = hasLocalFriends
      ? room.players.filter((p) => (p.id === socket.id || p.isLocal) && !p.hasVoted)
      : [];
    const activeVoter = hasLocalFriends ? localVotersPending[0] || null : me;
    const isGroupVote = hasLocalFriends && $('toggle-group-vote').checked;

    $('local-voter-bar').classList.toggle('hidden', !hasLocalFriends || !activeVoter);
    if (hasLocalFriends && activeVoter) {
      $('local-voter-label').textContent = isGroupVote
        ? '⚡ Vote du groupe : touchez votre suspect !'
        : `📱 Vote de ${activeVoter.name} (${room.players.length - localVotersPending.length + 1}/${room.players.length})`;
    }

    const voted = hasLocalFriends ? !activeVoter : Boolean(me?.hasVoted);
    $('vote-grid').classList.toggle('hidden', voted);
    $('vote-done-box').classList.toggle('hidden', !voted);

    if (!voted) {
      $('vote-grid').innerHTML = room.players
        .map(
          (p) => `
          <button type="button" class="target-btn" data-suspect="${escapeHtml(p.id)}">
            ${getAvatarSVG(p.isBot ? 'bot' : p.avatar, 'shocked', 46)}
            <span>${escapeHtml(p.name)}</span>
          </button>`
        )
        .join('');

      $('vote-grid').querySelectorAll('.target-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          playSfx('pop');
          if (hasLocalFriends) {
            socket.emit('cast_vote', {
              suspectId: btn.dataset.suspect,
              playerId: activeVoter.id,
              groupVote: isGroupVote
            });
          } else {
            socket.emit('cast_vote', btn.dataset.suspect);
          }
        });
      });
    }
  }

  // PHASE: VERDICT & GAGE
  if (room.phase === 'verdict' && room.verdict) {
    $('phase-verdict').classList.remove('hidden');
    const v = room.verdict;
    const authorPlayer = room.players.find((p) => p.id === v.authorId);
    const victimPlayer = room.players.find((p) => p.id === v.dare.victimId);

    $('verdict-status-badge').textContent = v.authorCaught ? '🚨 DÉMASQUÉ !' : '🎭 BLUFF PARFAIT !';
    $('verdict-avatar-stage').innerHTML = getAvatarSVG(
      authorPlayer?.isBot ? 'bot' : v.authorAvatar,
      v.authorCaught ? 'busted' : 'victorious',
      78
    );
    $('verdict-title').textContent = `C'était ${v.authorName} !`;
    $('verdict-subtitle').textContent = v.authorCaught
      ? `${v.correctCount} joueur(s) ont démasqué le coupable.`
      : `Personne ne l'a vu venir ! ${v.authorName} rafle le jackpot.`;

    $('dare-card').classList.toggle('shield-blocked', Boolean(v.dare.shieldBlocked));
    $('dare-avatar').innerHTML = getAvatarSVG(
      victimPlayer?.isBot ? 'bot' : v.dare.victimAvatar,
      v.dare.shieldBlocked ? 'happy' : 'shocked',
      50
    );
    $('dare-victim-name').textContent = v.dare.victimName;
    $('dare-reason').textContent = v.dare.reason;
    $('dare-text').textContent = v.dare.shieldBlocked ? `🛡️ ${v.dare.text}` : `👉 "${v.dare.text}"`;

    const canReroll =
      !v.dare.shieldBlocked &&
      victimPlayer &&
      victimPlayer.coins >= 30 &&
      (victimPlayer.id === socket.id || (isHost && victimPlayer.isLocal));
    $('btn-reroll-dare').classList.toggle('hidden', !canReroll);

    $('points-list').innerHTML = v.pointsAwarded
      .map((pt) => `<span class="point-pill">${escapeHtml(pt.name)} : ${escapeHtml(pt.delta)}</span>`)
      .join('');

    $('btn-next-step').classList.toggle('hidden', !isHost);
    $('wait-host-next').classList.toggle('hidden', isHost);
  }

  // PHASE: MINIGAME
  if (room.phase === 'minigame' && room.minigame) {
    $('phase-minigame').classList.remove('hidden');
    $('mg-title').textContent = room.minigame.title;
    $('mg-question').textContent = room.minigame.question;

    const hasLocalFriends = isHost && room.players.some((p) => p.isLocal && p.id !== socket.id);
    const hasResult = Boolean(room.minigameResult);
    const isRoulette = room.minigame.type === 'roulette';
    const voted = hasLocalFriends
      ? room.players.filter((p) => p.id === socket.id || p.isLocal).every((p) => p.hasVoted)
      : Boolean(me?.hasVoted);

    $('mg-roulette-box').classList.toggle('hidden', !isRoulette || hasResult);
    if (isRoulette && !hasResult) {
      const targetPlayer = room.players.find((p) => p.id === room.minigame.targetId);
      const canAct = room.minigame.targetId === socket.id || (isHost && targetPlayer?.isLocal);
      $('mg-roulette-target').textContent = canAct
        ? `🎯 Le barillet s’arrête sur ${room.minigame.targetName} ! Tu assumes ou Double Gage ?`
        : `🎯 Le barillet vise ${room.minigame.targetName}... En attente de sa décision !`;
      $('mg-roulette-actions').classList.toggle('hidden', !canAct);
    }

    $('mg-vote-grid').classList.toggle('hidden', isRoulette || voted || hasResult || !me);
    $('mg-done-box').classList.toggle('hidden', isRoulette || !voted || hasResult);
    $('mg-result-box').classList.toggle('hidden', !hasResult);
    $('btn-mg-next').classList.toggle('hidden', !hasResult || !isHost);

    if (!isRoulette && !voted && !hasResult && me) {
      $('mg-vote-grid').innerHTML = room.players
        .map(
          (p) => `
          <button type="button" class="target-btn" data-mg="${escapeHtml(p.id)}">
            ${getAvatarSVG(p.isBot ? 'bot' : p.avatar, 'neutral', 46)}
            <span>${escapeHtml(p.name)}</span>
          </button>`
        )
        .join('');

      $('mg-vote-grid').querySelectorAll('.target-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          playSfx('pop');
          if (hasLocalFriends) {
            socket.emit('cast_minigame_vote', { targetId: btn.dataset.mg, groupVote: true });
          } else {
            socket.emit('cast_minigame_vote', btn.dataset.mg);
          }
        });
      });
    }

    if (hasResult) {
      const res = room.minigameResult;
      $('mg-winner-text').textContent = `🏆 ${res.winnerName} (${res.votes})`;
      $('mg-bonus-dare').textContent = res.bonusDare;
    }
  }

  // PHASE: PODIUM & STORY WRAPPED
  if (room.phase === 'podium' && room.recap) {
    $('phase-podium').classList.remove('hidden');
    const r = room.recap;
    $('story-room-tag').textContent = `#TELLME • ${room.code}`;
    $('story-code-footer').textContent = `CODE: ${room.code}`;
    $('winner-avatar').innerHTML = getAvatarSVG(r.winner.isBot ? 'bot' : r.winner.avatar, 'victorious', 86);
    $('winner-name').textContent = r.winner.name;
    $('winner-score').textContent = `${r.winner.score} pts • ${r.winner.coins} 🪙`;

    $('awards-list').innerHTML = r.awards
      .map(
        (a) => `
        <div class="award-item">
          <strong>${escapeHtml(a.title)} — ${escapeHtml(a.player)}</strong>
          <span>${escapeHtml(a.detail)}</span>
        </div>`
      )
      .join('');

    $('final-ranking').innerHTML = r.ranked
      .map(
        (p, i) => `
        <div class="score-row">
          <div class="score-left">
            <span>#${i + 1}</span>
            ${getAvatarSVG(p.isBot ? 'bot' : p.avatar, i === 0 ? 'victorious' : 'neutral', 30)}
            <span>${escapeHtml(p.name)}</span>
          </div>
          <strong class="big-num">${Number(p.score) || 0} pts</strong>
        </div>`
      )
      .join('');

    $('btn-play-again').classList.toggle('hidden', !isHost);
  }
}
})();
