(function () {
  'use strict';

  const LOCAL_HOST_ID = 'local-host';

  function pickRandom(arr) {
    if (!Array.isArray(arr) || !arr.length) return '';
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function sanitizeText(val, maxLen) {
    if (typeof val !== 'string') return '';
    return val
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/[<>]/g, '')
      .trim()
      .slice(0, maxLen || 140);
  }

  function makeRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function nowTime() {
    try {
      return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    } catch (_) {
      return '00:00';
    }
  }

  function createEngine(handlers) {
    const data = window.TellMeOfflineData || {
      PACKS: {},
      BOT_PROFILES: [],
      BOT_MESSAGES: [],
      BOT_AVEUX: []
    };
    const PACKS = data.PACKS || {};
    const BOT_PROFILES = data.BOT_PROFILES || [];
    const BOT_MESSAGES = data.BOT_MESSAGES || [];
    const BOT_AVEUX = data.BOT_AVEUX || [];

    const emit = (ev, payload) => {
      if (handlers && typeof handlers[ev] === 'function') handlers[ev](payload);
    };

    let room = null;
    let botTimers = [];

    function clearBotTimers() {
      botTimers.forEach((t) => clearTimeout(t));
      botTimers = [];
    }

    function scheduleBot(fn, delayMs) {
      const t = setTimeout(() => {
        if (room) fn();
      }, delayMs);
      botTimers.push(t);
    }

    function pickUniqueDare(darePool, excludeSet) {
      if (!Array.isArray(darePool) || darePool.length === 0) {
        return 'Exécute un gage choisi par tout le groupe !';
      }
      if (!(room.usedDares instanceof Set)) room.usedDares = new Set();
      const ex = excludeSet || new Set();
      let candidates = darePool.filter((d) => !room.usedDares.has(d) && !ex.has(d));
      if (!candidates.length) {
        room.usedDares.clear();
        candidates = darePool.filter((d) => !ex.has(d));
      }
      if (!candidates.length) candidates = darePool;
      const chosen = pickRandom(candidates);
      room.usedDares.add(chosen);
      return chosen;
    }

    function addSystemChat(text) {
      if (!room) return;
      room.chat.push({
        id: Date.now() + Math.random(),
        system: true,
        text,
        time: nowTime()
      });
      if (room.chat.length > 35) room.chat = room.chat.slice(-30);
    }

    function serialize() {
      if (!room) return null;
      return {
        code: room.code,
        hostId: LOCAL_HOST_ID,
        packId: room.packId,
        totalRounds: room.totalRounds,
        currentRound: room.currentRound,
        isTutorialRound: Boolean(room.isTutorialRound),
        isLocalMode: true,
        isOffline: true,
        phase: room.phase,
        spectatorCount: 0,
        customDares: room.customDares.slice(),
        publicVoteSummary: null,
        players: room.players.map((p) => ({
          id: p.id,
          name: p.name,
          avatar: p.avatar,
          score: p.score,
          coins: p.coins,
          isBot: Boolean(p.isBot),
          isLocal: Boolean(p.isLocal),
          hasShield: Boolean(p.hasShield),
          doubleBet: Boolean(p.doubleBet),
          bluffsWon: p.bluffsWon || 0,
          timesTargeted: p.timesTargeted || 0,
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
              hintLetter: room.currentReveal.hintRevealed
                ? String(room.currentReveal.authorName || '?')[0].toUpperCase()
                : null,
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

    function broadcast() {
      if (!room) return;
      emit('room_state', serialize());
    }

    function getPackList() {
      return Object.values(PACKS).map((p) => ({
        id: p.id,
        name: p.name,
        badge: p.badge,
        isPremium: Boolean(p.isPremium),
        price: p.price || null,
        amountXof: p.amountXof || null,
        description: p.description || '',
        prompts: p.prompts || { confession: [], action: [], word: [], aveu: [] },
        dareCount: Array.isArray(p.dares) ? p.dares.length : 0
      }));
    }

    function getDarePool() {
      const pack = PACKS[room.packId] || PACKS.soft;
      if (room.packId === 'custom' && room.customDares.length) return room.customDares;
      return (pack && pack.dares) || ['Fais un gage choisi par le groupe !'];
    }

    function startWritingPhase() {
      clearBotTimers();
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
        addSystemChat('🎓 Tour de chauffe hors-ligne : écris ou enregistre un secret !');
      } else {
        addSystemChat(`🔥 Manche ${room.currentRound}/${room.totalRounds} : Mode 1 Téléphone (Hors-ligne) !`);
      }
      broadcast();

      const bots = room.players.filter((p) => p.isBot);
      bots.forEach((bot, idx) => {
        scheduleBot(() => {
          if (!room || room.phase !== 'writing') return;
          if (room.submissions.some((s) => s.authorId === bot.id)) return;
          const possibleTargets = room.players.filter((p) => p.id !== bot.id);
          const target = pickRandom(possibleTargets);
          const categories = ['confession', 'action', 'word', 'aveu'];
          const category = room.isTutorialRound ? 'confession' : pickRandom(categories);
          const text = room.isTutorialRound
            ? `Franchement ${target.name}, t'es la personne qui met le plus d'ambiance ici !`
            : category === 'aveu'
            ? pickRandom(BOT_AVEUX)
            : pickRandom(BOT_MESSAGES);
          submitMessageForPlayer(bot, category === 'aveu' ? null : target.id, category, text, null, null);
        }, 700 + idx * 450);
      });
    }

    function submitMessageForPlayer(player, targetId, category, text, audioDataUrl, voiceEffect) {
      if (!room || room.phase !== 'writing') return;
      if (room.submissions.some((s) => s.authorId === player.id)) return;
      const hasAudio =
        typeof audioDataUrl === 'string' &&
        audioDataUrl.length <= 750000 &&
        /^data:audio\/[a-z0-9.+-]+(?:;[a-z0-9=.-]+)*;base64,[a-z0-9+/=]+$/i.test(audioDataUrl);
      const cleanText = sanitizeText(text, 220) || (hasAudio ? '🎙️ Confession vocale anonyme' : '');
      if (!cleanText) return;

      const isSelfConfession = category === 'aveu';
      let target = null;
      if (!isSelfConfession) {
        target = room.players.find((p) => p.id === targetId);
        if (!target) return;
        target.timesTargeted += 1;
      }

      room.submissions.push({
        id: `${player.id}-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        authorId: player.id,
        authorName: player.name,
        targetId: target ? target.id : null,
        category: category || 'confession',
        text: cleanText,
        audio: hasAudio ? audioDataUrl : null,
        voiceEffect: hasAudio ? voiceEffect || 'dark' : null,
        hintRevealed: false
      });

      if (room.submissions.length >= room.players.length) {
        room.submissions.sort(() => Math.random() - 0.5);
        room.revealIndex = 0;
        advanceToNextReveal();
      } else {
        broadcast();
      }
    }

    function advanceToNextReveal() {
      clearBotTimers();
      if (room.revealIndex >= room.submissions.length) {
        if (
          !room.isTutorialRound &&
          room.currentRound > 0 &&
          room.currentRound < room.totalRounds &&
          room.currentRound % 2 === 1
        ) {
          startMinigamePhase();
          return;
        }
        advanceRoundOrEnd();
        return;
      }

      room.phase = 'voting';
      room.votes = {};
      room.verdict = null;
      room.currentReveal = room.submissions[room.revealIndex];
      broadcast();

      const bots = room.players.filter((p) => p.isBot);
      bots.forEach((bot, idx) => {
        scheduleBot(() => {
          if (!room || room.phase !== 'voting' || !room.currentReveal) return;
          if (room.votes[bot.id]) return;
          const candidates = room.players.filter((p) => p.id !== room.currentReveal.targetId);
          const chosen = pickRandom(candidates.length ? candidates : room.players);
          castVoteForPlayer(bot, chosen.id);
        }, 650 + idx * 450);
      });
    }

    function castVoteForPlayer(player, suspectId) {
      if (!room || room.phase !== 'voting' || !room.currentReveal) return;
      room.votes[player.id] = suspectId;
      if (Object.keys(room.votes).length >= room.players.length) {
        resolveVoteVerdict();
      } else {
        broadcast();
      }
    }

    function resolveVoteVerdict() {
      const reveal = room.currentReveal;
      const author = room.players.find((p) => p.id === reveal.authorId);
      const target = room.players.find((p) => p.id === reveal.targetId);
      const darePool = getDarePool();

      const correctVoters = [];
      Object.entries(room.votes).forEach(([vid, sid]) => {
        if (vid !== author.id && sid === author.id) correctVoters.push(vid);
      });

      const targetGuessedRight = target ? room.votes[target.id] === author.id : false;
      const authorCaught =
        targetGuessedRight || correctVoters.length >= Math.ceil((room.players.length - 1) / 2);

      const pointsAwarded = [];
      let dare = null;
      let bluffVictim = target;
      if (!bluffVictim) {
        const wrongIds = Object.keys(room.votes).filter(
          (vid) => vid !== author.id && room.votes[vid] !== author.id
        );
        const wrongPlayers = room.players.filter((p) => wrongIds.includes(p.id));
        const nonAuthors = room.players.filter((p) => p.id !== author.id);
        bluffVictim = pickRandom(wrongPlayers.length ? wrongPlayers : nonAuthors) || author;
      }

      if (authorCaught) {
        correctVoters.forEach((vid) => {
          const p = room.players.find((pl) => pl.id === vid);
          if (!p) return;
          const pts = p.doubleBet ? 200 : 100;
          p.score += pts;
          p.coins += 25;
          pointsAwarded.push({ name: p.name, delta: p.doubleBet ? `+${pts} pts (Double Mise ⚡)` : `+${pts} pts` });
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
          addSystemChat(`🛡️ ${author.name} a bloqué le gage avec son Bouclier !`);
        } else {
          dare = {
            victimId: author.id,
            victimName: author.name,
            victimAvatar: author.avatar,
            reason: `${author.name} s'est fait démasquer !`,
            text: pickUniqueDare(darePool)
          };
          addSystemChat(`🚨 ${author.name} a été démasqué(e) ! Gage en cours...`);
        }
      } else {
        author.score += 200;
        author.coins += 60;
        author.bluffsWon = (author.bluffsWon || 0) + 1;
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
          addSystemChat(`🛡️ ${bluffVictim.name} a bloqué le gage grâce à son Bouclier !`);
        } else {
          dare = {
            victimId: bluffVictim.id,
            victimName: bluffVictim.name,
            victimAvatar: bluffVictim.avatar,
            reason: target
              ? `${author.name} a bluffé tout le monde ! ${bluffVictim.name} prend le gage.`
              : `${author.name} a bluffé le groupe sur sa Confession ! ${bluffVictim.name} s'est trompé(e).`,
            text: pickUniqueDare(darePool)
          };
          addSystemChat(`🎭 Bluff parfait de ${author.name} (+200 pts) ! ${bluffVictim.name} prend le gage.`);
        }
      }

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
      broadcast();
    }

    function startMinigamePhase() {
      clearBotTimers();
      const pack = PACKS[room.packId] || PACKS.soft;
      const mg = pickRandom(pack.minigames || []);
      room.phase = 'minigame';
      room.currentReveal = null;
      room.verdict = null;
      room.minigameVotes = {};
      room.minigameResult = null;

      if (!mg) {
        advanceRoundOrEnd();
        return;
      }

      if (mg.type === 'roulette') {
        const target = pickRandom(room.players);
        room.minigame = {
          ...mg,
          targetId: target.id,
          targetName: target.name,
          targetAvatar: target.avatar
        };
        addSystemChat(`🎰 Roulette Russe sur ${target.name} !`);
        broadcast();
        if (target.isBot) {
          scheduleBot(() => {
            if (room && room.phase === 'minigame' && !room.minigameResult) {
              resolveRoulette(target, Math.random() > 0.4 ? 'assume' : 'double_dare');
            }
          }, 1200);
        }
        return;
      }

      room.minigame = mg;
      addSystemChat(`⚡ Mini-jeu express : ${mg.question}`);
      broadcast();

      room.players
        .filter((p) => p.isBot)
        .forEach((bot, idx) => {
          scheduleBot(() => {
            if (room && room.phase === 'minigame' && !room.minigameResult) {
              castMinigameVote(bot, pickRandom(room.players).id);
            }
          }, 600 + idx * 400);
        });
    }

    function resolveRoulette(target, choice) {
      if (!room || room.phase !== 'minigame' || room.minigameResult) return;
      const darePool = getDarePool();
      if (choice === 'assume') {
        target.score += 150;
        target.coins += 40;
        room.minigameResult = {
          winnerName: target.name,
          winnerAvatar: target.avatar,
          votes: 'Assumé !',
          bonusDare: `${target.name} a choisi d'ASSUMER en direct (+150 pts) !`
        };
        addSystemChat(`🔥 ${target.name} assume la Roulette Russe (+150 pts) !`);
      } else {
        target.score += 50;
        const d1 = pickUniqueDare(darePool);
        const d2 = pickUniqueDare(darePool, new Set([d1]));
        room.minigameResult = {
          winnerName: target.name,
          winnerAvatar: target.avatar,
          votes: 'Double Gage',
          bonusDare: `Double Gage pour ${target.name} : 1) "${d1}" ET 2) "${d2}"`
        };
        addSystemChat(`😈 ${target.name} préfère le Double Gage !`);
      }
      broadcast();
    }

    function castMinigameVote(player, targetId) {
      if (!room || room.phase !== 'minigame' || room.minigameResult) return;
      room.minigameVotes[player.id] = targetId;
      if (Object.keys(room.minigameVotes).length >= room.players.length) {
        const counts = {};
        Object.values(room.minigameVotes).forEach((id) => {
          counts[id] = (counts[id] || 0) + 1;
        });
        const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
        const winner = room.players.find((p) => p.id === sorted[0][0]);
        if (winner) {
          winner.score += 120;
          winner.coins += 30;
        }
        room.minigameResult = {
          winnerName: winner ? winner.name : 'Personne',
          winnerAvatar: winner ? winner.avatar : '🎉',
          votes: sorted[0][1],
          bonusDare: pickUniqueDare(getDarePool())
        };
        addSystemChat(`🏆 ${room.minigameResult.winnerName} remporte le Speed Vote (+120 pts) !`);
      }
      broadcast();
    }

    function advanceRoundOrEnd() {
      if (room.isTutorialRound) {
        room.isTutorialRound = false;
        room.currentRound = 1;
        startWritingPhase();
        return;
      }
      if (room.currentRound >= room.totalRounds) {
        finishGame();
        return;
      }
      room.currentRound += 1;
      startWritingPhase();
    }

    function finishGame() {
      clearBotTimers();
      const ranked = [...room.players].sort((a, b) => b.score - a.score);
      const bestBluffer = [...room.players].sort((a, b) => (b.bluffsWon || 0) - (a.bluffsWon || 0))[0];
      const mostTargeted = [...room.players].sort(
        (a, b) => (b.timesTargeted || 0) - (a.timesTargeted || 0)
      )[0];
      const spicyQuote = pickRandom(room.allRevealedHistory) || {
        text: 'Les dossiers de ce soir restent gravés !',
        authorName: ranked[0].name
      };

      room.recap = {
        winner: ranked[0],
        ranked,
        awards: [
          {
            title: '👑 Roi du Bluff',
            player: bestBluffer.name,
            detail: `${bestBluffer.bluffsWon || 0} bluff(s) parfait(s) réussis !`
          },
          {
            title: '🎯 Cible n°1 de la soirée',
            player: mostTargeted.name,
            detail: `Visé(e) ${mostTargeted.timesTargeted || 0} fois par les secrets.`
          },
          {
            title: '🔥 Phrase Choc',
            player: spicyQuote.authorName,
            detail: `"${spicyQuote.text}"`
          }
        ]
      };
      room.phase = 'podium';
      addSystemChat(`🎉 Fin de partie hors-ligne ! ${ranked[0].name} remporte la couronne !`);
      broadcast();
    }

    function handleEmit(event, payload) {
      if (event === 'create_room') {
        clearBotTimers();
        const hostName = sanitizeText(payload?.name, 16) || 'Joueur 1';
        room = {
          code: makeRoomCode(),
          hostId: LOCAL_HOST_ID,
          packId: 'soft',
          totalRounds: 3,
          currentRound: 1,
          isTutorialRound: false,
          phase: 'lobby',
          customDares: [],
          usedDares: new Set(),
          players: [
            {
              id: LOCAL_HOST_ID,
              name: hostName,
              avatar: payload?.avatar || 'amina',
              score: 0,
              coins: 120,
              isBot: false,
              isLocal: false,
              hasShield: false,
              doubleBet: false,
              bluffsWon: 0,
              timesTargeted: 0
            }
          ],
          submissions: [],
          votes: {},
          minigameVotes: {},
          currentReveal: null,
          verdict: null,
          minigame: null,
          minigameResult: null,
          allRevealedHistory: [],
          recap: null,
          chat: []
        };
        addSystemChat('📴 Mode 1 Téléphone hors-ligne actif : 0 data consommée !');
        broadcast();
        return;
      }

      if (!room) return;

      if (event === 'leave_room') {
        clearBotTimers();
        room = null;
        return;
      }

      if (event === 'add_local_player') {
        if (room.phase !== 'lobby' || room.players.length >= 10) return;
        const cleanName = sanitizeText(payload?.name, 16);
        if (!cleanName) return;
        room.players.push({
          id: `local-${Date.now()}-${Math.floor(Math.random() * 999)}`,
          name: cleanName,
          avatar: payload?.avatar || 'kofi',
          score: 0,
          coins: 120,
          isBot: false,
          isLocal: true,
          hasShield: false,
          doubleBet: false,
          bluffsWon: 0,
          timesTargeted: 0
        });
        addSystemChat(`📱 ${cleanName} rejoint la partie sur ce téléphone !`);
        broadcast();
        return;
      }

      if (event === 'remove_local_player') {
        if (room.phase !== 'lobby') return;
        room.players = room.players.filter((p) => p.id !== payload || p.id === LOCAL_HOST_ID);
        broadcast();
        return;
      }

      if (event === 'add_bots') {
        if (room.phase !== 'lobby') return;
        const needed = Math.max(0, 3 - room.players.length);
        const toAdd = needed > 0 ? needed : 1;
        for (let i = 0; i < toAdd; i++) {
          if (room.players.length >= 8) break;
          const used = new Set(room.players.map((p) => p.name));
          const prof = BOT_PROFILES.find((b) => !used.has(b.name)) || {
            name: `Bot${room.players.length + 1}`,
            avatar: 'bot'
          };
          room.players.push({
            id: `bot-${Date.now()}-${i}`,
            name: prof.name,
            avatar: prof.avatar,
            score: 0,
            coins: 100,
            isBot: true,
            isLocal: false,
            hasShield: false,
            doubleBet: false,
            bluffsWon: 0,
            timesTargeted: 0
          });
        }
        addSystemChat('🤖 Bots IA ajoutés (fonctionne sans Internet) !');
        broadcast();
        return;
      }

      if (event === 'select_pack') {
        if (PACKS[payload]) {
          room.packId = payload;
          addSystemChat(`🎴 Pack activé : ${PACKS[payload].name} (${PACKS[payload].badge})`);
          broadcast();
        }
        return;
      }

      if (event === 'add_custom_dare') {
        const clean = sanitizeText(payload, 140);
        if (!clean) return;
        room.customDares.push(clean);
        addSystemChat(`✨ Gage perso ajouté (${room.customDares.length} au total)`);
        broadcast();
        return;
      }

      if (event === 'start_game') {
        if (room.players.length < 3) {
          emit('error_msg', 'Il faut au moins 3 joueurs (ajoute tes potes ou des bots IA !).');
          return;
        }
        room.players.forEach((p) => {
          p.score = 0;
          p.bluffsWon = 0;
          p.timesTargeted = 0;
          p.hasShield = false;
          p.doubleBet = false;
        });
        room.allRevealedHistory = [];
        room.isTutorialRound = Boolean(payload?.withTutorial);
        room.currentRound = room.isTutorialRound ? 0 : 1;
        startWritingPhase();
        return;
      }

      if (event === 'submit_message') {
        const actingId = payload?.playerId || LOCAL_HOST_ID;
        const player = room.players.find((p) => p.id === actingId) || room.players[0];
        if (!player) return;
        submitMessageForPlayer(
          player,
          payload?.targetId,
          payload?.category,
          payload?.text,
          payload?.audioDataUrl,
          payload?.voiceEffect
        );
        return;
      }

      if (event === 'cast_vote') {
        const suspectId = typeof payload === 'string' ? payload : payload?.suspectId;
        const groupVote = typeof payload === 'object' && Boolean(payload?.groupVote);
        if (!suspectId) return;
        if (groupVote) {
          const pending = room.players.filter((p) => !p.isBot && !room.votes[p.id]);
          for (const p of pending) {
            if (room.phase !== 'voting') break;
            castVoteForPlayer(p, suspectId);
          }
          return;
        }
        const actingId = (typeof payload === 'object' && payload?.playerId) || LOCAL_HOST_ID;
        const player = room.players.find((p) => p.id === actingId) || room.players[0];
        if (player) castVoteForPlayer(player, suspectId);
        return;
      }

      if (event === 'use_hint') {
        if (room.phase !== 'voting' || !room.currentReveal) return;
        const host = room.players.find((p) => p.id === LOCAL_HOST_ID);
        if (!host || host.coins < 50 || room.currentReveal.hintRevealed) return;
        host.coins -= 50;
        room.currentReveal.hintRevealed = true;
        addSystemChat(`💡 ${host.name} a utilisé un Joker Indice (-50🪙) !`);
        broadcast();
        return;
      }

      if (event === 'use_shield') {
        const host = room.players.find((p) => p.id === LOCAL_HOST_ID);
        if (!host || host.coins < 80 || host.hasShield) return;
        host.coins -= 80;
        host.hasShield = true;
        addSystemChat(`🛡️ ${host.name} a activé un Bouclier Anti-Gage !`);
        broadcast();
        return;
      }

      if (event === 'use_double_bet') {
        if (room.phase !== 'voting') return;
        const host = room.players.find((p) => p.id === LOCAL_HOST_ID);
        if (!host || host.coins < 40 || host.doubleBet) return;
        host.coins -= 40;
        host.doubleBet = true;
        addSystemChat(`⚡ ${host.name} a activé la Double Mise !`);
        broadcast();
        return;
      }

      if (event === 'reroll_dare') {
        if (room.phase !== 'verdict' || !room.verdict?.dare || room.verdict.dare.shieldBlocked) return;
        const victim = room.players.find((p) => p.id === room.verdict.dare.victimId);
        if (!victim || victim.coins < 30) return;
        victim.coins -= 30;
        room.verdict.dare.text = pickUniqueDare(getDarePool(), new Set([room.verdict.dare.text]));
        addSystemChat(`🎲 ${victim.name} a payé 30 🪙 pour tirer un autre gage !`);
        broadcast();
        return;
      }

      if (event === 'submit_dare_proof') {
        if (room.phase !== 'verdict' || !room.verdict?.dare || room.verdict.dare.shieldBlocked) return;
        if (!payload?.imageDataUrl) return;
        room.verdict.dare.proof = {
          image: payload.imageDataUrl,
          ts: Date.now(),
          votes: {},
          resolved: null
        };
        addSystemChat(`📸 ${room.verdict.dare.victimName} a envoyé une preuve photo (10s) !`);
        broadcast();
        return;
      }

      if (event === 'vote_dare_proof') {
        if (room.phase !== 'verdict' || !room.verdict?.dare?.proof) return;
        const proof = room.verdict.dare.proof;
        if (proof.resolved) return;
        const approve = Boolean(payload?.approve);
        proof.resolved = approve ? 'approved' : 'rejected';
        const victim = room.players.find((p) => p.id === room.verdict.dare.victimId);
        if (approve && victim) {
          victim.score += 40;
          victim.coins += 20;
          addSystemChat(`✅ Preuve validée ! ${victim.name} gagne +40 pts & +20 🪙 !`);
        } else if (victim) {
          addSystemChat(`🥃 Preuve refusée — ${victim.name} passe au Shot !`);
        }
        broadcast();
        return;
      }

      if (event === 'mark_dare_shot') {
        if (room.phase !== 'verdict' || !room.verdict?.dare || room.verdict.dare.shieldBlocked) return;
        room.verdict.dare.shotTaken = true;
        addSystemChat(`🥃 ${room.verdict.dare.victimName} a assumé son Shot ! La partie continue !`);
        broadcast();
        return;
      }

      if (event === 'claim_ad_reward') {
        const host = room.players.find((p) => p.id === LOCAL_HOST_ID);
        if (!host) return;
        host.coins += 60;
        addSystemChat(`🎬 ${host.name} a gagné +60 🪙 !`);
        broadcast();
        return;
      }

      if (event === 'roulette_choice') {
        if (room.phase !== 'minigame' || !room.minigame || room.minigame.type !== 'roulette') return;
        const target = room.players.find((p) => p.id === room.minigame.targetId);
        if (target) resolveRoulette(target, payload);
        return;
      }

      if (event === 'cast_minigame_vote') {
        const targetId = typeof payload === 'string' ? payload : payload?.targetId;
        if (!targetId) return;
        const groupVote = typeof payload === 'object' && Boolean(payload?.groupVote);
        if (groupVote) {
          const pending = room.players.filter((p) => !p.isBot && !room.minigameVotes[p.id]);
          for (const p of pending) {
            if (room.phase !== 'minigame' || room.minigameResult) break;
            castMinigameVote(p, targetId);
          }
          return;
        }
        castMinigameVote(room.players[0], targetId);
        return;
      }

      if (event === 'next_step') {
        if (room.phase === 'verdict') {
          room.revealIndex += 1;
          advanceToNextReveal();
        } else if (room.phase === 'minigame' && room.minigameResult) {
          advanceRoundOrEnd();
        }
        return;
      }

      if (event === 'play_again') {
        room.phase = 'lobby';
        broadcast();
        return;
      }

      if (event === 'send_reaction') {
        emit('live_reaction', { emoji: payload });
        return;
      }

      if (event === 'send_chat') {
        const clean = sanitizeText(payload, 140);
        if (!clean) return;
        const host = room.players[0];
        room.chat.push({
          id: Date.now() + Math.random(),
          sender: host ? host.name : 'Moi',
          avatar: host ? host.avatar : 'amina',
          text: clean,
          time: nowTime()
        });
        broadcast();
        return;
      }

      if (event === 'send_voice_note') {
        if (!payload?.audioDataUrl) return;
        const host = room.players[0];
        room.chat.push({
          id: Date.now() + Math.random(),
          sender: host ? host.name : 'Moi',
          avatar: host ? host.avatar : 'amina',
          audio: payload.audioDataUrl,
          durationSec: Math.min(15, Math.max(1, Math.round(Number(payload.durationSec) || 1))),
          time: nowTime()
        });
        broadcast();
      }
    }

    return {
      LOCAL_HOST_ID,
      emit: handleEmit,
      getPackList,
      getRandomDare: (packId) => {
        const p = PACKS[packId] || PACKS.hot || PACKS.soft;
        return pickRandom((p && p.dares) || ['Bois 1 shot !']);
      }
    };
  }

  window.TellMeOfflineEngine = { createEngine, LOCAL_HOST_ID };
})();
