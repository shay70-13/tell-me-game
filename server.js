const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { PACKS, COIN_BUNDLES, getShopItemById, BOT_PROFILES, BOT_MESSAGES, BOT_AVEUX } = require('./data/packs');
const {
  getSingPayConfig,
  initiateUssdPush,
  initiateExternalCheckout,
  checkTransactionStatus
} = require('./payments/singpay');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 1e6
});

const redeemedTransactions = new Map();
const pendingTransactions = new Map();

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Lightweight health check for anti-sleep pings (Cron-job.org / UptimeRobot / GitHub Actions)
app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    game: 'tell-me',
    activeRooms: rooms.size,
    uptimeSec: Math.round(process.uptime())
  });
});

// =========================================================================
// MONÉTISATION SINGPAY GABON (Moov Money 62, Airtel Money 74, /ext — XAF)
// =========================================================================
app.get('/api/shop/catalog', (_req, res) => {
  const cfg = getSingPayConfig();
  res.json({
    provider: 'singpay',
    currency: 'FCFA (XAF)',
    configured: cfg.configured,
    coinBundles: COIN_BUNDLES,
    premiumPacks: Object.values(PACKS).filter((p) => p.isPremium)
  });
});

app.post('/api/payments/create', async (req, res) => {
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

    redeemedTransactions.set(lookupKey, item);
    if (tx.id) redeemedTransactions.set(tx.id, item);
    if (tx.reference) redeemedTransactions.set(tx.reference, item);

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

function submitMessageForPlayer(room, player, targetId, category, text) {
  if (room.phase !== 'writing') return;
  if (room.submissions.some((s) => s.authorId === player.id)) return;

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
    text: text.trim().slice(0, 220),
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
        text: pickRandom(darePool)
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
        text: pickRandom(darePool)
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
    room.minigameResult = {
      winnerName: target.name,
      winnerAvatar: target.avatar,
      votes: 'Double Gage',
      bonusDare: `Double Gage pour ${target.name} : 1) "${pickRandom(darePool)}" ET 2) "${pickRandom(darePool)}"`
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
    room.minigameResult = {
      winnerName: winner ? winner.name : 'Personne',
      winnerAvatar: winner ? winner.avatar : '🎉',
      votes: sorted[0][1],
      bonusDare: pickRandom(pack.dares)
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
    const code = generateRoomCode();
    const player = {
      id: socket.id,
      name: (name || 'Hôte').trim().slice(0, 16),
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
      players: [player],
      spectators: [],
      customDares: [],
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
    const cleanName = (name || '').trim().slice(0, 16);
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
    const cleanCode = (code || '').trim().toUpperCase();
    const room = rooms.get(cleanCode);
    if (!room) {
      socket.emit('error_msg', `Salon "${cleanCode}" introuvable.`);
      return;
    }

    if (isSpectator) {
      const spec = {
        id: socket.id,
        name: (name || 'Viewer').trim().slice(0, 16),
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
      name: (name || 'Joueur').trim().slice(0, 16),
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

  socket.on('submit_message', ({ targetId, category, text, playerId }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !text || !text.trim()) return;
    const actingId = room.hostId === socket.id && playerId ? playerId : socket.id;
    const player = room.players.find((p) => p.id === actingId);
    if (!player) return;
    if (actingId !== socket.id && !player.isLocal) return;
    submitMessageForPlayer(room, player, targetId, category, text);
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
    const alternatives = darePool.filter((d) => d !== room.verdict.dare.text);
    const nextDare = pickRandom(alternatives.length ? alternatives : darePool);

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

    player.coins += 60;
    addSystemChat(room, `🎬 ${player.name} a gagné +60 🪙 via une pub récompensée !`);
    broadcastRoom(room);
  });

  socket.on('add_custom_dare', (dareText) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id || !dareText || !dareText.trim()) return;
    room.customDares.push(dareText.trim().slice(0, 140));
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
    const allowed = ['😂', '😱', '🔥', '🧢', '💀', '❤️'];
    if (!allowed.includes(emoji)) return;
    io.to(room.code).emit('live_reaction', { emoji });
  });

  socket.on('send_chat', (msg) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !msg || !msg.trim()) return;
    const senderObj = socket.data.isSpectator
      ? room.spectators.find((s) => s.id === socket.id)
      : room.players.find((p) => p.id === socket.id);
    if (!senderObj) return;
    room.chat.push({
      id: Date.now() + Math.random(),
      sender: socket.data.isSpectator ? `${senderObj.name} (Stream)` : senderObj.name,
      avatar: senderObj.avatar,
      text: msg.trim().slice(0, 140),
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    });
    if (room.chat.length > 35) room.chat = room.chat.slice(-30);
    broadcastRoom(room);
  });

  socket.on('send_voice_note', ({ audioDataUrl, durationSec }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || typeof audioDataUrl !== 'string') return;
    if (!audioDataUrl.startsWith('data:audio/') || audioDataUrl.length > 750000) {
      socket.emit('error_msg', 'Note vocale trop longue (15s max).');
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
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Tell Me server running on http://localhost:${PORT}`);
});
