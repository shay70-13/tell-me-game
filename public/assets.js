// TELL ME — Visual Asset Library (Mascot, 8 Diverse Avatars x 6 Moods, Bots, Pack Artworks)
// Wrapped in an IIFE to prevent global lexical scope collisions with app.js
(() => {
  let svgUid = 0;

  const AVATAR_ROSTER = [
    { id: 'amina', name: 'Amina', skin: '#6D3B22', hair: '#1A1110', style: 'braids', accent: '#F5C542', shirt: '#7C3AED' },
    { id: 'kofi', name: 'Kofi', skin: '#4A2511', hair: '#120C0B', style: 'fade', accent: '#00E5FF', shirt: '#1E293B' },
    { id: 'nadia', name: 'Nadia', skin: '#8D5524', hair: '#F5C542', style: 'headwrap', accent: '#FF4D9D', shirt: '#FF4D9D' },
    { id: 'moussa', name: 'Moussa', skin: '#5C3118', hair: '#16100E', style: 'locs', accent: '#A855F7', shirt: '#312E81' },
    { id: 'zara', name: 'Zara', skin: '#7A4326', hair: '#18100E', style: 'afro', accent: '#FFD97A', shirt: '#DB2777' },
    { id: 'tarek', name: 'Tarek', skin: '#B57C4F', hair: '#1A1412', style: 'waves', accent: '#F5C542', shirt: '#0F172A' },
    { id: 'sira', name: 'Sira', skin: '#3D1E0D', hair: '#140E0D', style: 'buns', accent: '#FF4D9D', shirt: '#6D28D9' },
    { id: 'benoit', name: 'Benoît', skin: '#9E633A', hair: '#1E1512', style: 'bucket', accent: '#1CE589', shirt: '#1D4ED8' }
  ];

  function getMascotSVG(size = 64, mood = 'mischief') {
    const uid = ++svgUid;
    const smile =
      mood === 'shocked'
        ? `<circle cx="50" cy="70" r="6" fill="#0A0F2C" stroke="#FFD97A" stroke-width="2.5"/>`
        : `<path d="M36 66 Q50 78 64 66" fill="none" stroke="#FFD97A" stroke-width="4" stroke-linecap="round"/>`;
    return `
    <svg width="${size}" height="${size}" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" class="mascot-svg">
      <defs>
        <linearGradient id="mGrad_${uid}" x1="10" y1="15" x2="90" y2="85" gradientUnits="userSpaceOnUse">
          <stop stop-color="#A855F7"/>
          <stop offset="0.55" stop-color="#5B21B6"/>
          <stop offset="1" stop-color="#1E1B4B"/>
        </linearGradient>
        <linearGradient id="gRim_${uid}" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop stop-color="#FFD97A"/>
          <stop offset="1" stop-color="#F5C542"/>
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="44" fill="url(#mGrad_${uid})" opacity="0.22"/>
      <path d="M12 42 C16 24, 38 22, 50 32 C62 22, 84 24, 88 42 C90 56, 76 62, 64 56 C57 52, 53 48, 50 48 C47 48, 43 52, 36 56 C24 62, 10 56, 12 42 Z"
            fill="url(#mGrad_${uid})" stroke="url(#gRim_${uid})" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M43 27 L50 16 L57 27" fill="none" stroke="url(#gRim_${uid})" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="50" cy="14" r="3" fill="#FFD97A"/>
      <path d="M24 42 Q32 35 40 42 Q32 48 24 42 Z" fill="#0A0F2C" stroke="#FFD97A" stroke-width="1.8"/>
      <circle cx="33" cy="41.5" r="2.6" fill="#00E5FF"/>
      <path d="M60 42 Q68 35 76 42 Q68 48 60 42 Z" fill="#0A0F2C" stroke="#FFD97A" stroke-width="1.8"/>
      <circle cx="67" cy="41.5" r="2.6" fill="#00E5FF"/>
      ${smile}
    </svg>`;
  }

  function getBotAvatarSVG(size = 48) {
    return `
    <svg width="${size}" height="${size}" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="46" fill="#131B44" stroke="#00E5FF" stroke-width="3"/>
      <rect x="24" y="28" width="52" height="44" rx="14" fill="#1E293B" stroke="#7C3AED" stroke-width="3"/>
      <line x1="50" y1="16" x2="50" y2="28" stroke="#00E5FF" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="50" cy="14" r="4.5" fill="#F5C542"/>
      <rect x="33" y="42" width="12" height="8" rx="4" fill="#00E5FF"/>
      <rect x="55" y="42" width="12" height="8" rx="4" fill="#00E5FF"/>
      <path d="M38 60 H62" stroke="#F5C542" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`;
  }

  function getAvatarSVG(avatarId, mood = 'neutral', size = 56) {
    if (avatarId === 'bot' || avatarId === '🤖') return getBotAvatarSVG(size);
    const char = AVATAR_ROSTER.find((c) => c.id === avatarId) || AVATAR_ROSTER[0];

    let hairBack = '';
    let hairFront = '';
    if (char.style === 'afro') {
      hairBack = `<circle cx="50" cy="44" r="34" fill="${char.hair}"/>`;
    } else if (char.style === 'braids') {
      hairBack = `
        <rect x="20" y="34" width="10" height="44" rx="5" fill="${char.hair}"/>
        <rect x="70" y="34" width="10" height="44" rx="5" fill="${char.hair}"/>
        <circle cx="25" cy="74" r="3" fill="${char.accent}"/>
        <circle cx="75" cy="74" r="3" fill="${char.accent}"/>`;
      hairFront = `<path d="M24 40 C26 18, 74 18, 76 40 C66 30, 34 30, 24 40 Z" fill="${char.hair}"/>`;
    } else if (char.style === 'locs') {
      hairBack = `
        <rect x="22" y="28" width="9" height="44" rx="4.5" fill="${char.hair}"/>
        <rect x="69" y="28" width="9" height="44" rx="4.5" fill="${char.hair}"/>`;
      hairFront = `<path d="M24 38 C26 18, 74 18, 76 38 C68 28, 32 28, 24 38 Z" fill="${char.hair}"/>`;
    } else if (char.style === 'headwrap') {
      hairFront = `
        <path d="M23 42 C24 14, 76 14, 77 42 C64 34, 36 34, 23 42 Z" fill="${char.hair}"/>
        <circle cx="50" cy="22" r="9" fill="${char.accent}" opacity="0.9"/>`;
    } else if (char.style === 'buns') {
      hairBack = `<circle cx="26" cy="24" r="11" fill="${char.hair}"/><circle cx="74" cy="24" r="11" fill="${char.hair}"/>`;
      hairFront = `<path d="M26 40 C28 22, 72 22, 74 40 C64 32, 36 32, 26 40 Z" fill="${char.hair}"/>`;
    } else if (char.style === 'bucket') {
      hairFront = `
        <path d="M26 36 C28 18, 72 18, 74 36 Z" fill="${char.accent}"/>
        <ellipse cx="50" cy="36" rx="30" ry="6" fill="${char.accent}" stroke="#0A0F2C" stroke-width="1.5"/>`;
    } else {
      hairFront = `<path d="M27 38 C28 20, 72 20, 73 38 C65 29, 35 29, 27 38 Z" fill="${char.hair}"/>`;
    }

    let eyes = `<circle cx="40" cy="49" r="3.4" fill="#140D0B"/><circle cx="60" cy="49" r="3.4" fill="#140D0B"/>`;
    let mouth = `<path d="M43 62 Q50 67 57 62" fill="none" stroke="#140D0B" stroke-width="3" stroke-linecap="round"/>`;
    let extra = '';

    if (mood === 'happy' || mood === 'victorious') {
      eyes = `<path d="M35 49 Q40 44 45 49" fill="none" stroke="#140D0B" stroke-width="3" stroke-linecap="round"/>
              <path d="M55 49 Q60 44 65 49" fill="none" stroke="#140D0B" stroke-width="3" stroke-linecap="round"/>`;
      mouth = `<path d="M40 60 Q50 71 60 60 Z" fill="#FFFFFF" stroke="#140D0B" stroke-width="2"/>`;
      if (mood === 'victorious') {
        extra = `<path d="M36 17 L43 24 L50 13 L57 24 L64 17 L61 28 H39 Z" fill="#F5C542" stroke="#0A0F2C" stroke-width="1.5"/>`;
      }
    } else if (mood === 'shocked') {
      eyes = `<circle cx="40" cy="49" r="5" fill="#FFF" stroke="#140D0B" stroke-width="2"/><circle cx="40" cy="49" r="2" fill="#140D0B"/>
              <circle cx="60" cy="49" r="5" fill="#FFF" stroke="#140D0B" stroke-width="2"/><circle cx="60" cy="49" r="2" fill="#140D0B"/>`;
      mouth = `<ellipse cx="50" cy="64" rx="5" ry="6.5" fill="#140D0B"/>`;
    } else if (mood === 'busted') {
      eyes = `<path d="M36 46 L44 52 M44 46 L36 52" stroke="#FF3B5C" stroke-width="3" stroke-linecap="round"/>
              <path d="M56 46 L64 52 M64 46 L56 52" stroke="#FF3B5C" stroke-width="3" stroke-linecap="round"/>`;
      mouth = `<path d="M42 66 Q50 59 58 66" fill="none" stroke="#140D0B" stroke-width="3" stroke-linecap="round"/>`;
      extra = `<path d="M74 36 C74 36 80 44 74 47 C68 44 74 36 74 36 Z" fill="#00E5FF"/>`;
    } else if (mood === 'shy') {
      extra = `<circle cx="34" cy="56" r="5" fill="#FF4D9D" opacity="0.45"/><circle cx="66" cy="56" r="5" fill="#FF4D9D" opacity="0.45"/>`;
      mouth = `<path d="M45 63 Q50 65 55 63" fill="none" stroke="#140D0B" stroke-width="2.6" stroke-linecap="round"/>`;
    }

    return `
    <svg width="${size}" height="${size}" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" class="avatar-svg">
      <circle cx="50" cy="50" r="47" fill="#141C48" stroke="${char.accent}" stroke-width="3" stroke-opacity="0.7"/>
      <path d="M22 90 C25 74, 75 74, 78 90 Z" fill="${char.shirt}"/>
      ${hairBack}
      <rect x="27" y="26" width="46" height="50" rx="22" fill="${char.skin}"/>
      ${hairFront}
      ${eyes}
      ${mouth}
      <circle cx="26" cy="56" r="3" fill="${char.accent}"/>
      ${extra}
    </svg>`;
  }

  function getPackArtworkSVG(packId) {
    const uid = ++svgUid;
    if (packId === 'hot') {
      return `<svg width="46" height="46" viewBox="0 0 64 64" fill="none"><rect width="64" height="64" rx="16" fill="url(#pHot_${uid})"/><defs><linearGradient id="pHot_${uid}" x1="0" y1="0" x2="64" y2="64"><stop stop-color="#FF4D9D"/><stop offset="1" stop-color="#F5C542"/></linearGradient></defs><path d="M32 48 C32 48 16 37 16 25 C16 19 21 15 26 15 C29 15 31 17 32 19 C33 17 35 15 38 15 C43 15 48 19 48 25 C48 37 32 48 32 48 Z" fill="#FFF" opacity="0.92"/></svg>`;
    }
    if (packId === 'clash') {
      return `<svg width="46" height="46" viewBox="0 0 64 64" fill="none"><rect width="64" height="64" rx="16" fill="url(#pClash_${uid})"/><defs><linearGradient id="pClash_${uid}" x1="0" y1="0" x2="64" y2="64"><stop stop-color="#FF3B5C"/><stop offset="1" stop-color="#4C1D95"/></linearGradient></defs><polygon points="32,12 52,50 12,50" fill="#FFD97A" opacity="0.28"/><circle cx="32" cy="36" r="10" stroke="#FFD97A" stroke-width="3.5"/><circle cx="32" cy="36" r="3.5" fill="#FF3B5C"/></svg>`;
    }
    if (packId === 'custom') {
      return `<svg width="46" height="46" viewBox="0 0 64 64" fill="none"><rect width="64" height="64" rx="16" fill="url(#pCust_${uid})"/><defs><linearGradient id="pCust_${uid}" x1="0" y1="0" x2="64" y2="64"><stop stop-color="#A855F7"/><stop offset="1" stop-color="#00E5FF"/></linearGradient></defs><line x1="18" y1="46" x2="44" y2="20" stroke="#FFF" stroke-width="4.5" stroke-linecap="round"/><path d="M44 12 L46 18 L52 20 L46 22 L44 28 L42 22 L36 20 L42 18 Z" fill="#FFD97A"/></svg>`;
    }
    return `<svg width="46" height="46" viewBox="0 0 64 64" fill="none"><rect width="64" height="64" rx="16" fill="url(#pSoft_${uid})"/><defs><linearGradient id="pSoft_${uid}" x1="0" y1="0" x2="64" y2="64"><stop stop-color="#7C3AED"/><stop offset="1" stop-color="#F5C542"/></linearGradient></defs><circle cx="24" cy="24" r="5" fill="#FFD97A"/><circle cx="44" cy="22" r="3.5" fill="#00E5FF"/><path d="M22 44 L34 24 L44 44 Z" fill="#FFF" opacity="0.9"/></svg>`;
  }

  function getOnboardingSlides() {
    return [
      {
        title: 'Bienvenue dans TELL ME !',
        panelColor: '#1E3A7A',
        paragraphs: [
          'Tell Me est un jeu de secrets et de bluff à jouer en groupe.',
          'Joue en soirée sur 1 seul téléphone ou en ligne chacun sur le sien !',
          'Dis ce que tu n’oses pas dire — sans te faire griller.'
        ],
        art: `
          <svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg" class="onb-art-svg">
            <defs><linearGradient id="ob1" x1="0" y1="0" x2="320" y2="200"><stop stop-color="#312E81"/><stop offset="1" stop-color="#1E40AF"/></linearGradient></defs>
            <rect width="320" height="200" rx="14" fill="url(#ob1)"/>
            <circle cx="60" cy="40" r="46" fill="#7C3AED" opacity="0.35"/>
            <circle cx="270" cy="160" r="60" fill="#F5C542" opacity="0.22"/>
            <!-- 4 Squad Characters -->
            <g transform="translate(20, 72) scale(0.95)">${getAvatarSVG('amina', 'happy', 84)}</g>
            <g transform="translate(88, 62) scale(1.02)">${getAvatarSVG('kofi', 'victorious', 84)}</g>
            <g transform="translate(158, 66) scale(0.98)">${getAvatarSVG('nadia', 'shy', 84)}</g>
            <g transform="translate(224, 74) scale(0.92)">${getAvatarSVG('moussa', 'shocked', 84)}</g>
            <!-- Floating Mascot Crest -->
            <g transform="translate(126, 8)">${getMascotSVG(68)}</g>
          </svg>`
      },
      {
        title: '1. Écris en secret 🤫',
        panelColor: '#4C1D95',
        paragraphs: [
          'Choisis un joueur dans le groupe et écris-lui un message anonyme.',
          'Un secret caché, une envie ou une vérité cash...',
          'Personne ne saura que c’est toi !'
        ],
        art: `
          <svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg" class="onb-art-svg">
            <defs><linearGradient id="ob2" x1="0" y1="0" x2="320" y2="200"><stop stop-color="#4C1D95"/><stop offset="1" stop-color="#1E1B4B"/></linearGradient></defs>
            <rect width="320" height="200" rx="14" fill="url(#ob2)"/>
            <circle cx="160" cy="100" r="76" fill="#A855F7" opacity="0.22"/>
            <!-- Golden Sealed Envelope -->
            <rect x="66" y="42" width="188" height="118" rx="18" fill="#141C48" stroke="#F5C542" stroke-width="4"/>
            <path d="M68 48 L160 112 L252 48" stroke="#F5C542" stroke-width="4" stroke-linejoin="round"/>
            <circle cx="160" cy="108" r="24" fill="#F5C542"/>
            <text x="160" y="116" text-anchor="middle" fill="#1E1200" font-family="Fredoka, sans-serif" font-weight="700" font-size="18">TM</text>
            <text x="48" y="56" font-size="26">🤫</text>
            <text x="256" y="158" font-size="24">✨</text>
          </svg>`
      },
      {
        title: '2. Démasque l’auteur 🕵️',
        panelColor: '#7E1D56',
        paragraphs: [
          'L’enveloppe s’ouvre et la carte secrète se retourne devant tout le monde !',
          'Observe les réactions, débattez à voix haute et votez pour le suspect.',
          'Garde ta poker face si c’est toi l’auteur...'
        ],
        art: `
          <svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg" class="onb-art-svg">
            <defs><linearGradient id="ob3" x1="0" y1="0" x2="320" y2="200"><stop stop-color="#831843"/><stop offset="1" stop-color="#3B0764"/></linearGradient></defs>
            <rect width="320" height="200" rx="14" fill="url(#ob3)"/>
            <!-- Spotlight Cone -->
            <polygon points="160,10 270,190 50,190" fill="#FFD97A" opacity="0.16"/>
            <!-- Flipped Card -->
            <rect x="78" y="36" width="164" height="124" rx="16" fill="#FFFFFF" stroke="#F5C542" stroke-width="3.5"/>
            <rect x="78" y="36" width="164" height="32" rx="14" fill="#FF4D9D"/>
            <text x="160" y="57" text-anchor="middle" fill="#FFF" font-family="Fredoka, sans-serif" font-weight="700" font-size="12">🤫 MESSAGE SECRET</text>
            <rect x="98" y="84" width="124" height="10" rx="5" fill="#1E293B" opacity="0.8"/>
            <rect x="114" y="104" width="92" height="10" rx="5" fill="#1E293B" opacity="0.5"/>
            <text x="160" y="144" text-anchor="middle" font-size="26">🕵️‍♂️</text>
          </svg>`
      },
      {
        title: '3. Bluff ou Gage ⚡',
        panelColor: '#9A3412',
        paragraphs: [
          'Démasqué ? L’auteur prend un gage en direct !',
          'Bluff réussi ? Tu gagnes +200 pts et c’est ta cible qui prend le gage.',
          'Tu refuses un gage ? Personne n’arrête la partie : bois 1 shot 🥃 (ou un grand verre sans alcool) et on enchaîne !'
        ],
        art: `
          <svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg" class="onb-art-svg">
            <defs><linearGradient id="ob4" x1="0" y1="0" x2="320" y2="200"><stop stop-color="#991B1B"/><stop offset="1" stop-color="#7C2D12"/></linearGradient></defs>
            <rect width="320" height="200" rx="14" fill="url(#ob4)"/>
            <!-- Left Bluff Win -->
            <rect x="28" y="38" width="120" height="124" rx="18" fill="#141C48" stroke="#F5C542" stroke-width="3"/>
            <text x="88" y="88" text-anchor="middle" font-size="38">🎭</text>
            <text x="88" y="122" text-anchor="middle" fill="#FFD97A" font-family="Fredoka, sans-serif" font-weight="700" font-size="15">BLUFF +200</text>
            <text x="88" y="142" text-anchor="middle" fill="#A6B0D8" font-family="Nunito, sans-serif" font-weight="800" font-size="11">Jackpot !</text>
            <!-- Right Busted Dare -->
            <rect x="172" y="38" width="120" height="124" rx="18" fill="#3F0D1B" stroke="#FF3B5C" stroke-width="3"/>
            <text x="232" y="88" text-anchor="middle" font-size="38">⚡</text>
            <text x="232" y="122" text-anchor="middle" fill="#FF8599" font-family="Fredoka, sans-serif" font-weight="700" font-size="15">DÉMASQUÉ</text>
            <text x="232" y="142" text-anchor="middle" fill="#FECDD3" font-family="Nunito, sans-serif" font-weight="800" font-size="11">Gage direct !</text>
          </svg>`
      },
      {
        title: 'Jokers & Mini-Jeux 🎰',
        panelColor: '#1E3A8A',
        paragraphs: [
          'Dépense tes pièces 🪙 pour un Indice 💡, un Bouclier anti-gage 🛡️ ou un x2 ⚡.',
          'Survis aux Speed Votes et à la Roulette Russe entre les manches.',
          'Prêt à lancer la soirée ?'
        ],
        art: `
          <svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg" class="onb-art-svg">
            <defs><linearGradient id="ob5" x1="0" y1="0" x2="320" y2="200"><stop stop-color="#1E3A8A"/><stop offset="1" stop-color="#4C1D95"/></linearGradient></defs>
            <rect width="320" height="200" rx="14" fill="url(#ob5)"/>
            <circle cx="80" cy="100" r="36" fill="#F5C542" opacity="0.22" stroke="#F5C542" stroke-width="2.5"/>
            <text x="80" y="112" text-anchor="middle" font-size="34">💡</text>
            <circle cx="160" cy="88" r="44" fill="#7C3AED" opacity="0.35" stroke="#FFD97A" stroke-width="3"/>
            <text x="160" y="102" text-anchor="middle" font-size="40">🛡️</text>
            <circle cx="240" cy="100" r="36" fill="#FF4D9D" opacity="0.25" stroke="#FF4D9D" stroke-width="2.5"/>
            <text x="240" y="112" text-anchor="middle" font-size="34">🎰</text>
            <text x="160" y="168" text-anchor="middle" fill="#FFD97A" font-family="Fredoka, sans-serif" font-weight="700" font-size="14">DOMINE LA SOIRÉE 👑</text>
          </svg>`
      }
    ];
  }

  window.TellMeAssets = {
    AVATAR_ROSTER,
    getMascotSVG,
    getBotAvatarSVG,
    getAvatarSVG,
    getPackArtworkSVG,
    getOnboardingSlides
  };
})();
