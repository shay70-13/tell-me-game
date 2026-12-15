const PACKS = {
  soft: {
    id: 'soft',
    name: 'Soirée Potes',
    badge: 'GRATUIT',
    isPremium: false,
    description: 'Dossiers chauds, appels piégés, confessions choc et fous rires garantis entre potes.',
    prompts: {
      confession: [
        "J'ai toujours voulu te dire que la première fois que je t'ai vu(e), je me suis dit...",
        "Le truc que tout le monde remarque chez toi mais que personne n'ose te dire...",
        "Mon plus gros dossier sur toi que j'ai gardé secret jusqu'à ce soir...",
        "La vraie raison pour laquelle je me méfie parfois de toi..."
      ],
      action: [
        "Si j'avais ton téléphone déverrouillé pendant 2 minutes, la première chose que je regarderais c'est...",
        "Le défi complètement fou que je rêve de te voir faire ce soir...",
        "L'endroit le plus improbable où je nous vois finir une soirée ensemble..."
      ],
      word: [
        "En une phrase cash, l'image que tu donnes avant qu'on te connaisse vraiment...",
        "Ton plus gros red flag en amitié ou en soirée..."
      ],
      aveu: [
        "Je confesse que j'ai déjà menti à tout le groupe pour esquiver une sortie parce qu'en vrai...",
        "Je confesse que la plus grosse bêtise que j'ai cachée à ma famille jusqu'à aujourd'hui, c'est...",
        "Je confesse que j'ai déjà espionné le téléphone ou les DM de quelqu'un et j'ai découvert...",
        "Je confesse que le truc le plus gênant dans mon historique de recherche cette semaine, c'est..."
      ]
    },
    dares: [
      "Appelle le 4ème contact de tes appels récents en haut-parleur, dis-lui « Cache tout, ils ont tout découvert ! » et tiens 10 secondes sans rire.",
      "Déverrouille ton téléphone et montre tes 5 dernières recherches TikTok, Insta ou Google à tout le groupe !",
      "Laisse le groupe poster une Story WhatsApp ou Snap sur ton compte pendant 30 minutes (interdit de préciser que c'est un gage !).",
      "Envoie « Faut vraiment qu'on parle toi et moi 👀 » à la 3ème personne de tes discussions WhatsApp et lis sa réponse en direct.",
      "Montre la toute dernière capture d'écran de ta galerie photo sans tricher — sinon double gage immédiat !",
      "Laisse le gagnant du tour envoyer un vocal de 8 secondes depuis ton téléphone à un contact choisi ensemble.",
      "Ouvre tes DM Insta ou Snap et lis à voix haute le dernier message privé reçu (hors famille) !"
    ],
    minigames: [
      {
        type: 'qui_pourrait',
        title: '⚡ Speed Vote : Qui pourrait...',
        question: "Qui pourrait mener une double vie pendant 2 ans sans que personne ici ne s'en rende compte ?"
      },
      {
        type: 'qui_pourrait',
        title: '⚡ Speed Vote : Qui pourrait...',
        question: "Qui pourrait envoyer un vocal de 4 minutes à son ex à 3h du matin et accuser le réseau ?"
      },
      {
        type: 'qui_pourrait',
        title: '⚡ Speed Vote : Qui pourrait...',
        question: "Qui finirait en garde à vue en premier lors d'un voyage entre potes ?"
      },
      {
        type: 'roulette',
        title: '🎰 Roulette Russe : Assumer ou Double Gage',
        question: "Montre la dernière photo supprimée de ta corbeille (ou ta dernière recherche Insta) OU prends un Double Gage !"
      }
    ]
  },
  hot: {
    id: 'hot',
    name: 'Sans Filtre & Crush',
    badge: 'PACK VIP 🔥',
    isPremium: true,
    amountXof: 1000,
    price: '1 000 FCFA',
    description: 'Tensions, crushs secrets, DM brûlants et gages ultra-osés qui font monter la température.',
    prompts: {
      confession: [
        "Ce que je n'ai jamais osé t'avouer quand on se retrouve rien que tous les deux...",
        "La fois précise où tu m'as fait craquer ou douter sans même t'en rendre compte...",
        "Si personne ici n'en savait jamais rien, avec toi je..."
      ],
      action: [
        "Le truc que j'aimerais tester avec toi après minuit si tout restait secret...",
        "Ce que je ferais si on était enfermés ensemble pendant 1 heure sans téléphone..."
      ],
      word: [
        "Ce qui te rend dangereusement attirant(e) — et ton pire red flag amoureux..."
      ],
      aveu: [
        "Je confesse que j'ai déjà eu une vraie attirance secrète pour quelqu'un dans ce groupe ou dans notre bande...",
        "Je confesse que le message le plus chaud ou risqué que j'ai envoyé récemment disait...",
        "Je confesse que j'ai déjà stalké un crush ou un(e) ex avec un faux compte pendant des semaines...",
        "Je confesse mon pire rendez-vous amoureux / date catastrophique que je n'ai jamais raconté..."
      ]
    },
    dares: [
      "Envoie un vocal WhatsApp ou Insta à ton dernier crush (ou ex) en disant juste : « J'ai pensé à toi ce soir... » et montre la preuve !",
      "Classe honnêtement à voix haute (ou dans le chat) ton Top 3 des personnes les plus attirantes de la partie !",
      "Passe ton téléphone déverrouillé pendant 20 secondes à la Cible : elle a le droit d'ouvrir UNE conversation DM de son choix.",
      "Fais ton meilleur vocal de drague de 10 secondes destiné à la Cible (en direct ou dans le groupe) sans éclater de rire.",
      "Laisse la Cible liker une vieille photo (de plus de 6 mois !) sur le profil Insta ou TikTok de ton crush.",
      "Avoue le prénom de la dernière personne avec qui tu as flirté par message et montre les 3 derniers emojis échangés !"
    ],
    minigames: [
      {
        type: 'qui_pourrait',
        title: '🔥 Speed Vote : Tension Max',
        question: "Qui ici parle à 4 personnes en même temps tout en jurant être 100% fidèle ?"
      },
      {
        type: 'qui_pourrait',
        title: '🔥 Speed Vote : Tension Max',
        question: "Qui cache un crush secret sur quelqu'un dans cette partie en ce moment même ?"
      },
      {
        type: 'roulette',
        title: '🎰 Roulette Russe : Chaud Devant',
        question: "Avoue avec qui dans tes contacts tu pourrais craquer dès ce soir, OU encaisse un Double Gage !"
      }
    ]
  },
  clash: {
    id: 'clash',
    name: 'Vérités Cash',
    badge: 'PACK PRO 😈',
    isPremium: true,
    amountXof: 500,
    price: '500 FCFA',
    description: 'Zéro pitié, bluff psychologique, égos brisés et gages impitoyables entre vrais amis.',
    prompts: {
      confession: [
        "La vraie raison pour laquelle je ne te confierais jamais mon plus gros secret...",
        "Le moment précis où tu as raconté un mytho et tout le monde a fait semblant d'y croire...",
        "Ce que tout le monde pense de toi dans le groupe mais que personne n'ose te dire en face..."
      ],
      action: [
        "Si je devais supprimer un seul de tes comportements insupportables, ce serait...",
        "Le pari que tu perdrais à 100% contre moi..."
      ],
      word: [
        "La vérité crue sur ton niveau de loyauté quand ça chauffe..."
      ],
      aveu: [
        "Je confesse la chose la plus hypocrite que j'ai faite envers un ami sans jamais me faire attraper...",
        "Je confesse le plus gros mytho que j'ai inventé pour impressionner quelqu'un...",
        "Je confesse que j'ai déjà parlé dans le dos de quelqu'un ici à propos de..."
      ]
    },
    dares: [
      "Appelle un pote hors de la soirée en haut-parleur et demande-lui de te dépanner 15 000 FCFA d'urgence pour une excuse absurde choisie par le groupe !",
      "Laisse le groupe changer ta bio WhatsApp ou Insta pendant 1 heure complète sans y toucher.",
      "Désigne en face qui dans cette partie a le plus gros ego ET qui est le plus mauvais menteur.",
      "Lis à voix haute la toute dernière note écrite dans l'appli Notes de ton téléphone !",
      "Montre ton temps d'écran de la semaine et avoue sur quelle appli tu perds ta vie en cachette.",
      "Envoie un selfie avec la grimace la plus ridicule possible dans le groupe WhatsApp le plus sérieux où tu es (hors boulot) pendant 5 minutes !"
    ],
    minigames: [
      {
        type: 'qui_pourrait',
        title: '😈 Speed Vote : Sans Pitié',
        question: "Qui ment le mieux dans cette salle depuis le début de la partie ?"
      },
      {
        type: 'qui_pourrait',
        title: '😈 Speed Vote : Sans Pitié',
        question: "Qui vendrait tout le groupe pour 1 million de FCFA sans hésiter une seconde ?"
      },
      {
        type: 'roulette',
        title: '🎰 Roulette Russe : Vérité Crue',
        question: "Dis en face quel joueur ici tu amènerais en DERNIER en vacances avec toi, OU prends un Double Gage !"
      }
    ]
  },
  custom: {
    id: 'custom',
    name: 'Pack Perso (Entre Potes)',
    badge: 'CUSTOM ✨',
    isPremium: false,
    description: 'Ajoute tes propres gages sauvages et questions privées pour ta bande !',
    prompts: {
      confession: ["Le dossier privé que j'ai sur toi..."],
      action: ["Le défi spécial de notre groupe..."],
      word: ["La vérité cash sur toi..."],
      aveu: ["Je confesse devant le groupe un dossier que j'ai caché à tout le monde :..."]
    },
    dares: [
      "Exécute le gage spécial choisi à l'unanimité par le reste du salon !",
      "Appelle quelqu'un en haut-parleur avec une phrase imposée par l'hôte !"
    ],
    minigames: [
      {
        type: 'qui_pourrait',
        title: '⚡ Speed Vote Perso',
        question: "Qui détient le plus gros dossier secret de cette bande ?"
      }
    ]
  }
};

const BOT_PROFILES = [
  { name: 'Kenza', avatar: 'bot' },
  { name: 'Yanis', avatar: 'bot' },
  { name: 'Sacha', avatar: 'bot' },
  { name: 'Lina', avatar: 'bot' },
  { name: 'Malo', avatar: 'bot' }
];

const BOT_MESSAGES = [
  "Franchement j'ai toujours trouvé que t'avais un charisme de fou mais tu fais trop le mystérieux.",
  "Si j'avais ton téléphone 2 minutes, j'irais direct vérifier tes DM archivés sur WhatsApp.",
  "En vrai, t'es la personne la plus imprévisible de ce groupe et je sais que tu caches un dossier.",
  "Tu fais genre t'es sage mais tout le monde sait que t'es le pire élément en soirée.",
  "Honnêtement il y a une fois où tu as sorti une excuse tellement grosse que personne n'y a cru."
];

const BOT_AVEUX = [
  "Je confesse que j'ai déjà fait semblant de dormir ou de ne plus avoir de batterie juste pour ghoster quelqu'un.",
  "Je confesse que j'ai déjà regardé le profil d'un crush avec le téléphone d'un pote pour pas me faire griller.",
  "Je confesse que j'ai gardé un secret énorme qu'on m'avait interdit de répéter... pendant exactement 10 minutes."
];

const COIN_BUNDLES = [
  {
    id: 'coins_500',
    type: 'coins',
    title: 'Recharge 500 🪙',
    coins: 500,
    amountXof: 200,
    price: '200 FCFA',
    tag: 'POPULAIRE'
  },
  {
    id: 'coins_1500',
    type: 'coins',
    title: 'Méga Coffre 1 500 🪙',
    coins: 1500,
    amountXof: 500,
    price: '500 FCFA',
    tag: 'MEILLEURE OFFRE 🔥'
  }
];

function getShopItemById(itemId) {
  if (itemId === 'all_vip') {
    return {
      id: 'all_vip',
      type: 'all_vip',
      packIds: Object.values(PACKS).filter((p) => p.isPremium).map((p) => p.id),
      coins: 500,
      title: 'Pass VIP Intégral (Tous Packs + 500 🪙)',
      amountXof: 1500,
      price: '1 500 FCFA'
    };
  }
  const coinBundle = COIN_BUNDLES.find((b) => b.id === itemId);
  if (coinBundle) return coinBundle;
  const pack = PACKS[itemId];
  if (pack && pack.isPremium) {
    return {
      id: pack.id,
      type: 'pack',
      packId: pack.id,
      title: `Pack ${pack.name}`,
      amountXof: pack.amountXof || 500,
      price: pack.price
    };
  }
  return null;
}

module.exports = { PACKS, COIN_BUNDLES, getShopItemById, BOT_PROFILES, BOT_MESSAGES, BOT_AVEUX };
