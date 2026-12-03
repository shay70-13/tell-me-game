const PACKS = {
  soft: {
    id: 'soft',
    name: 'Soirée Potes',
    badge: 'GRATUIT',
    isPremium: false,
    description: 'L’essentiel pour briser la glace, balancer des dossiers et tester tes potes.',
    prompts: {
      confession: [
        "J'ai toujours voulu te dire que la première fois que je t'ai vu(e), je me suis dit...",
        "Le truc que j'admire le plus chez toi en secret, c'est...",
        "Si je devais être coincé(e) sur une île déserte avec toi, je...",
        "Mon plus gros dossier sur toi que je n'ai jamais raconté..."
      ],
      action: [
        "J'aimerais trop qu'on fasse un road-trip ensemble juste pour...",
        "Si on échangeait nos téléphones pendant 10 minutes, la première chose que je ferais c'est...",
        "Le défi que je rêve de te voir réaliser ce soir..."
      ],
      word: [
        "En un mot, l'énergie que tu dégages quand tu arrives en soirée...",
        "Ton plus gros défaut qui te rend attachant(e)..."
      ]
    },
    dares: [
      "Envoie un message vocal de 5 secondes en imitant une pub de parfum de luxe.",
      "Laisse le groupe choisir ton nouveau surnom pour le reste de la partie.",
      "Montre la 3ème photo de ta galerie (ou décris-la sans mentir pendant 10 secondes).",
      "Fais un compliment ultra dramatique au joueur à ta gauche dans la liste.",
      "Avoue ton dernier mensonge (même petit) à voix haute ou dans le chat."
    ],
    minigames: [
      {
        type: 'qui_pourrait',
        title: '⚡ Speed Vote : Qui pourrait...',
        question: "Qui pourrait se faire virer d'un groupe WhatsApp dès le premier jour ?"
      },
      {
        type: 'qui_pourrait',
        title: '⚡ Speed Vote : Qui pourrait...',
        question: "Qui pourrait envoyer un message à son ex à 3h du matin et accuser le correcteur ?"
      },
      {
        type: 'qui_pourrait',
        title: '⚡ Speed Vote : Qui pourrait...',
        question: "Qui pourrait devenir millionnaire grâce à une idée complètement stupide ?"
      },
      {
        type: 'roulette',
        title: '🎰 Roulette Russe : Assumer ou Double Gage',
        question: "Avoue ici-même le truc le plus gênant que tu aies fait pour plaire à quelqu'un, OU prends un double gage !"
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
    description: 'Tensions, aveux cachés, regards en coin et défis osés. Parfait pour faire monter la température.',
    prompts: {
      confession: [
        "Ce que je n'ai jamais osé t'avouer après minuit...",
        "La fois où tu m'as fait douter de mes propres limites...",
        "Si on était seuls dans une pièce maintenant, je te dirais..."
      ],
      action: [
        "Le truc que j'aimerais tester avec toi si personne ne regardait...",
        "Un gage que j'aimerais te donner rien que pour voir ta réaction..."
      ],
      word: [
        "Ton plus gros 'green flag' ou 'red flag' selon moi..."
      ]
    },
    dares: [
      "Regarde la Cible droit dans les yeux (ou cite son @) et dis-lui ce qui te plaît le plus chez elle.",
      "Lis le dernier message que tu as envoyé sur Insta/Snap (sans le contexte).",
      "Note de 1 à 10 le niveau de charisme de chaque joueur dans le chat.",
      "Accepte un 'Action ou Vérité' en direct choisi par la Cible."
    ],
    minigames: [
      {
        type: 'qui_pourrait',
        title: '🔥 Speed Vote : Tension Max',
        question: "Qui a le plus de chances de ghoster quelqu'un après un premier date parfait ?"
      },
      {
        type: 'qui_pourrait',
        title: '🔥 Speed Vote : Tension Max',
        question: "Qui cache un crush secret dans cette partie en ce moment même ?"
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
    description: 'Zéro pitié, bluff psychologique et dossiers explosifs entre vrais amis.',
    prompts: {
      confession: [
        "La vraie raison pour laquelle je ne te prête jamais d'argent ou d'affaires...",
        "Le moment précis où tu m'as mis(e) le plus mal à l'aise...",
        "Ce que tout le monde pense de toi mais que personne n'ose dire..."
      ],
      action: [
        "Si je pouvais supprimer une de tes habitudes pour toujours, ce serait...",
        "Le pari que je suis sûr(e) de gagner contre toi..."
      ],
      word: [
        "Ce qui te résume quand tu es de mauvaise humeur..."
      ]
    },
    dares: [
      "Laisse le vainqueur du tour écrire ton statut / bio pendant 1 heure.",
      "Avoue quel joueur de la partie tu appellerais en DERNIER pour t'aider à déménager.",
      "Fais tes excuses les plus hypocrites possibles à la Cible."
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
        question: "Qui serait le premier à trahir son équipe dans un jeu de survie ?"
      }
    ]
  },
  custom: {
    id: 'custom',
    name: 'Pack Perso (Entre Potes)',
    badge: 'CUSTOM ✨',
    isPremium: false,
    description: 'Ajoute tes propres gages et questions privées pour ta bande !',
    prompts: {
      confession: ["Le dossier privé que j'ai sur toi..."],
      action: ["Le défi spécial de notre groupe..."],
      word: ["Ton surnom secret..."]
    },
    dares: [
      "Fais le gage inventé par l'hôte de la partie !",
      "Raconte une anecdote vraie sur quelqu'un ici."
    ],
    minigames: [
      {
        type: 'qui_pourrait',
        title: '⚡ Speed Vote Perso',
        question: "Qui est le plus gros dossier de cette bande ?"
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
  "Franchement j'ai toujours trouvé que t'avais un charisme de fou mais tu t'en rends même pas compte.",
  "J'aimerais trop qu'on se fasse une soirée où on coupe nos téléphones et on dit que la vérité.",
  "Le jour où tu m'as regardé en rigolant sans raison, j'ai su qu'on était sur la même longueur d'onde.",
  "Si on devait partir en week-end surprise demain matin, je te prendrais direct dans ma team.",
  "En vrai, t'es la personne la plus imprévisible de ce groupe et c'est pour ça qu'on t'adore.",
  "J'ai déjà rêvé qu'on montait un business ensemble et qu'on devenait riches en 6 mois.",
  "Honnêtement, tu fais genre t'es calme mais je sais très bien que t'es le pire dossier de la bande."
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

module.exports = { PACKS, COIN_BUNDLES, getShopItemById, BOT_PROFILES, BOT_MESSAGES };
