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
      "Ouvre tes DM Insta ou Snap et lis à voix haute le dernier message privé reçu (hors famille) !",
      "Fais un TikTok ou une danse complètement folle de 15 secondes devant tout le salon pendant que quelqu'un filme (sans forcément poster).",
      "Montre les 3 dernières photos que tu as aimées sur Instagram ou TikTok sans fermer l'application.",
      "Lis à voix haute le dernier message envoyé dans le groupe WhatsApp de ta famille.",
      "Envoie un message vocal de 10 secondes à un(e) pote en chantant comme si tu passais une audition à la télé.",
      "Laisse la personne à ta droite choisir ta photo de profil WhatsApp pendant 2 heures.",
      "Fais 15 pompes ou 20 squats en criant « Je suis le boss du game ! » à chaque répétition.",
      "Montre la conversation archivée la plus mystérieuse de ton WhatsApp (au moins les 3 derniers messages).",
      "Appelle un(e) ami(e) au hasard, demande-lui sérieusement s'il peut te cacher chez lui pendant 3 jours sans poser de questions.",
      "Imite pendant 20 secondes la façon de parler, de marcher et les expressions du joueur assis en face de toi.",
      "Montre ta liste d'applications les plus utilisées cette semaine (Temps d'écran) et assume les heures passées.",
      "Laisse un autre joueur écrire ton prochain statut WhatsApp et garde-le en ligne pendant 1 heure complète.",
      "Fais une déclaration d'amitié ultra théâtrale à genoux devant la personne à ta gauche pendant 15 secondes.",
      "Montre les 5 emojis que tu utilises le plus souvent sur ton clavier et explique pourquoi chacun est là.",
      "Mets le prochain message vocal reçu sur WhatsApp en haut-parleur devant toute la salle.",
      "Envoie un « Tu me manques un peu en vrai... » à une personne choisie dans tes contacts par le groupe (sans dire que c'est un jeu avant 15 min).",
      "Parle avec un accent étranger imposé par le groupe jusqu'au début de la manche suivante !",
      "Montre le tout dernier TikTok ou Reel que tu as mis en favori ou enregistré.",
      "Tiens en équilibre sur une jambe les yeux fermés pendant 25 secondes sans poser l'autre pied.",
      "Laisse le groupe fouiller tes brouillons TikTok ou ta corbeille photo pendant 15 secondes.",
      "Raconte en 30 secondes ton pire moment de honte en public ou à l'école/fac sans rien cacher.",
      "Envoie un selfie grimace ultra moche à la 2ème personne de tes discussions récentes Snap ou WhatsApp.",
      "Reste silencieux comme une statue pendant 2 tours entiers : si tu parles ou souris trop fort, double gage !",
      "Chante le refrain d'un son du moment à pleins poumons en fixant un joueur dans les yeux.",
      "Fais un câlin ultra sincère de 10 secondes à la personne que tu connais le moins dans la pièce.",
      "Montre ton historique YouTube des 3 dernières vidéos regardées.",
      "Laisse la Cible choisir un mot interdit : si tu le prononces avant la fin du tour, tu prends un gage bonus.",
      "Envoie un point d'interrogation « ? » tout seul à ton dernier contact WhatsApp de sexe opposé et montre sa réponse.",
      "Décris sans mentir la toute première impression que tu as eue en voyant chacun des joueurs présents ce soir."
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
    badge: 'PACK VIP 18+ 🔥',
    isPremium: true,
    amountXof: 1000,
    price: '1 000 FCFA',
    description: 'Tensions, crushs secrets, baisers audacieux, face-à-face privés et gages ultra-osés 18+ entre adultes consentants.',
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
      "Embrasse la personne assise à ta gauche (sur la joue ou les lèvres avec son accord — sinon Double Gage immédiat).",
      "Embrasse la personne assise à ta droite (sur la joue ou les lèvres avec son accord — sinon Double Gage immédiat).",
      "Embrasse la personne qui te plaît le plus dans la salle ce soir (avec son accord — sinon vous prenez chacun un gage).",
      "Va dans une autre pièce ou un coin isolé pendant 30 secondes avec la personne qui te plaît ici (avec son accord) : tête-à-tête privé, faites ce qui vous fait envie !",
      "Susurre à l'oreille de la personne de ton choix dans la salle ce que tu aimerais vraiment faire avec elle si vous étiez seuls ce soir.",
      "Danse un slow collé-serré ultra sensuel de 20 secondes avec le joueur de ton choix (avec son accord).",
      "Assieds-toi sur les genoux de la personne qui te plaît le plus dans la salle jusqu'au prochain tour (avec son accord).",
      "Fais un baiser dans le cou de la personne choisie par le groupe (avec son accord — sinon Double Gage).",
      "Soutiens le regard à moins de 15 cm du visage d'un autre joueur pendant 25 secondes sans sourire ni détourner les yeux.",
      "Envoie un vocal WhatsApp ou Insta à ton dernier crush (ou ex) en disant juste : « J'ai pensé à toi ce soir... » et montre la preuve !",
      "Classe honnêtement à voix haute (ou dans le chat) ton Top 3 des personnes les plus attirantes de la partie !",
      "Passe ton téléphone déverrouillé pendant 20 secondes à la Cible : elle a le droit d'ouvrir UNE conversation DM de son choix.",
      "Fais ton meilleur vocal de drague de 10 secondes destiné à la Cible (en direct ou dans le groupe) sans éclater de rire.",
      "Laisse la Cible liker une vieille photo (de plus de 6 mois !) sur le profil Insta ou TikTok de ton crush.",
      "Avoue le prénom de la dernière personne avec qui tu as flirté par message et montre les 3 derniers emojis échangés !",
      "Décris sans filtre et en détails ce qui t'attire physiquement en premier chez un(e) partenaire.",
      "Embrasse la main puis l'épaule du joueur à ta gauche avec un regard ultra intense (avec son accord).",
      "Enlève un vêtement ou accessoire non essentiel choisi par le groupe (veste, ceinture, montre, chaussures...) jusqu'à la fin de la partie.",
      "Laisse la personne de ton choix te bander les yeux pendant 20 secondes et devine qui vient t'effleurer le visage ou la main.",
      "Avoue à voix haute avec qui dans cette pièce tu accepterais de passer une nuit entière si personne ne le savait jamais.",
      "Envoie « On se capte ce soir tard ? 👀🔥 » à la 1ère personne du sexe opposé dans tes discussions récentes.",
      "Raconte ton fantasme ou scénario romantique le plus osé en 20 secondes devant tout le monde.",
      "Mords-toi la lèvre et fais ton meilleur compliment ultra chaud à la personne assise en face de toi.",
      "Montre la photo la plus sexy ou osée que tu gardes dans ta galerie (ou ton dossier caché) à un seul joueur au choix.",
      "Fais un massage des épaules et de la nuque pendant 30 secondes à la personne qui te plaît ici (avec son accord).",
      "Échange un vêtement (t-shirt, pull ou chemise) avec le joueur à ta droite jusqu'à la fin de la manche suivante.",
      "Avoue combien de personnes tu as embrassées cette année et laquelle embrassait le mieux.",
      "Pose ta main sur la cuisse du joueur de ton choix pendant les 2 prochaines minutes de jeu (avec son accord).",
      "Lit à voix haute le message le plus chaud ou flirtant que tu aies reçu ou envoyé ces 30 derniers jours.",
      "Donne 3 secondes de baiser sur le front ou la joue à deux joueurs différents désignés par le groupe (avec leur accord).",
      "Fais un check complet « corps et charme » : donne une note sur 10 au charme et au style du joueur de ton choix et justifie face à lui.",
      "Laisse un autre joueur choisir un contact dans ton téléphone à qui tu dois envoyer « J'ai rêvé de toi cette nuit 😳 ».",
      "Mime pendant 15 secondes ta façon d'embrasser ou de séduire quelqu'un en soirée.",
      "Réponds 100% cash : préfères-tu tenter quelque chose avec la personne à ta gauche ou à ta droite ce soir ? Justifie !",
      "Chuchote un secret ultra intime sur ta vie amoureuse à un seul joueur, qui a ensuite le droit de donner sa réaction sans révéler le détail.",
      "Reste main dans la main (doigts entrelacés) avec la personne de ton choix pendant tout le tour suivant (avec son accord).",
      "Avoue le lieu le plus insolite ou risqué où tu as déjà vécu un moment intime (ou rêvé d'en vivre un).",
      "Envoie un emoji « 😈🔥 » seul à ton ex ou ton dernier crush et montre sa réaction dès qu'elle arrive.",
      "Fais un câlin très serré de 20 secondes joue contre joue avec la personne qui t'attire le plus ici (avec son accord).",
      "Déboutonne un bouton ou relève ton haut/manches de manière stylée et fais un défilé séduction de 10 secondes au centre du salon.",
      "Raconte la fois où tu as pris le plus gros râteau — ou au contraire la fois où tu as conclu le plus vite.",
      "Laisse le groupe poser UNE question intime sans tabou à laquelle tu dois répondre par Oui ou Non immédiatement.",
      "Écris en direct un SMS de drague audacieux sous la dictée du joueur à ta gauche et montre-le avant d'appuyer sur envoyer.",
      "Tente d'obtenir un sourire gêné de la personne en face de toi en lui murmurant 3 compliments ultra osés en 15 secondes.",
      "Avoue si tu as déjà envoyé ou reçu des photos privées osées cette année et combien de personnes les ont vues.",
      "Danse pendant 15 secondes face au joueur de ton choix comme si tu voulais le/la séduire en boîte de nuit.",
      "Prends un selfie ultra proche et complice avec la personne qui te plaît le plus dans la salle.",
      "Si deux joueurs ici forment le duo le plus chaud selon toi, désigne-les et propose-leur un défi de 15 secondes (ou prends le gage à leur place)."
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
      "Envoie un selfie avec la grimace la plus ridicule possible dans le groupe WhatsApp le plus sérieux où tu es (hors boulot) pendant 5 minutes !",
      "Dis cash en face quel joueur ici tu amènerais en DERNIER en voyage avec toi, et explique pourquoi sans tourner autour du pot.",
      "Montre le solde ou la dernière transaction visible de ton dernier SMS bancaire/Mobile Money (ou explique où passe tout ton argent le week-end !).",
      "Laisse le groupe lire les 5 derniers messages de la conversation WhatsApp que tu ouvres le plus souvent.",
      "Cite 2 défauts réels chez la personne à ta gauche et 2 qualités chez celle que tu connais le moins bien ici.",
      "Avoue le pire mensonge que tu as sorti récemment à un(e) pote présent(e) dans cette salle ou sur ce salon.",
      "Appelle ton meilleur pote en haut-parleur et dis-lui « J'ai besoin d'un alibi pour ce soir entre 22h et minuit, tu me couvres ? ».",
      "Montre les 3 dernières personnes que tu as bloquées ou archivées sur WhatsApp/Insta et explique pourquoi.",
      "Classe tous les joueurs de cette partie du plus fiable au plus gros « serpent » en cas de galère.",
      "Ouvre ton appli Notes ou Enregistreur vocal et fais écouter ou lis le fichier le plus vieux encore gardé.",
      "Envoie « Je dois te rendre quelque chose demain, rappelle-moi quoi 😅 » à une personne désignée par le groupe.",
      "Avoue quelle habitude de l'hôte de la soirée t'énerve le plus secrètement.",
      "Laisse le groupe choisir la 1ère photo dans ton dossier « Téléchargements » et explique ce qu'elle fait là.",
      "Dis en face à chaque joueur s'il est plutôt « bluffeur pro » ou « livre ouvert ».",
      "Fais un message vocal de 10 secondes où tu présentes tes excuses officielles pour la plus grosse bêtise de ton mois.",
      "Montre les 3 derniers posts que tu as partagés ou transférés en DM sur Insta/TikTok.",
      "Avoue combien de fois tu as déjà fait semblant d'être occupé(e) ou sans réseau pour éviter quelqu'un ici.",
      "Laisse un joueur écrire une question gênante à poser à ton dernier contact WhatsApp — et envoie-la pour de vrai.",
      "Dis cash qui dans cette salle tomberait le plus vite dans un piège ou une arnaque évidente.",
      "Révèle la plus grosse somme d'argent que tu aies dépensée sur un coup de tête complètement inutile.",
      "Montre ton alarme du matin et le nombre d'alarmes espacées de 5 minutes que tu mets chaque jour.",
      "Désigne la personne ici à qui tu ne prêterais jamais ta voiture ou ton téléphone sans surveiller.",
      "Avoue le pire conseil amoureux ou de vie que tu aies donné à un ami — qui a fini en catastrophe.",
      "Ouvre ton panier sur une appli d'achat (ou tes photos de produits enregistrés) et assume tes envies du moment.",
      "Cite le nom de la personne hors jeu qui manque le plus d'ambiance quand elle vient en soirée.",
      "Lis à voix haute le dernier message que tu as supprimé ou jamais envoyé dans un brouillon.",
      "Fais un discours sérieux de 20 secondes expliquant pourquoi TU mérites de gagner cette soirée plus que tous les autres."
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
