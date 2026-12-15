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
    description: 'Tensions, crushs secrets, baisers audacieux, face-à-face privés et gages 18+ (refus = 1 shot 🥃, la partie continue !).',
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
      "Embrasse la personne assise à ta gauche (sur la joue ou les lèvres avec son accord — sinon bois 1 shot 🥃).",
      "Embrasse la personne assise à ta droite (sur la joue ou les lèvres avec son accord — sinon bois 1 shot 🥃).",
      "Embrasse la personne qui te plaît le plus dans la salle ce soir (avec son accord — sinon vous prenez chacun un shot 🥃).",
      "Va dans une autre pièce ou un coin isolé pendant 30 secondes avec la personne qui te plaît ici (avec son accord) : tête-à-tête privé, faites ce qui vous fait envie !",
      "Susurre à l'oreille de la personne de ton choix dans la salle ce que tu aimerais vraiment faire avec elle si vous étiez seuls ce soir.",
      "Danse un slow collé-serré ultra sensuel de 20 secondes avec le joueur de ton choix (avec son accord).",
      "Assieds-toi sur les genoux de la personne qui te plaît le plus dans la salle jusqu'au prochain tour (avec son accord).",
      "Fais un baiser dans le cou de la personne choisie par le groupe (avec son accord — sinon bois 1 shot 🥃).",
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
      "Si deux joueurs ici forment le duo le plus chaud selon toi, désigne-les et propose-leur un défi de 15 secondes (ou prends le gage à leur place).",
      "Choisis une personne volontaire et décris votre premier rendez-vous fictif. Fais-le comme si tu passais une audition pour un film romantique.",
      "Fais un mini-discours pour convaincre le groupe que tu es irrésistible. Fais-le avec un air mystérieux.",
      "Décris le genre de regard qui te fait comprendre qu’il y a une attirance. Fais-le avec un sérieux absolument exagéré.",
      "Invente une phrase d’accroche tellement osée qu’elle en devient drôle. Fais-le en moins de quinze secondes.",
      "Raconte une fois où tu as été surpris par ton propre charme. Fais-le comme si tu étais dans une télénovela.",
      "Fais une scène où tu avoues ton crush avec un aplomb exagéré. Fais-le en moins de quinze secondes.",
      "Choisis une personne volontaire et donne-lui un surnom séduisant mais respectueux. Fais-le comme si tu passais une audition pour un film romantique.",
      "Décris le type de conversation qui peut te faire oublier l’heure. Fais-le en moins de quinze secondes.",
      "Révèle le type de personnalité qui te fait perdre tes moyens. Fais-le avec un air mystérieux.",
      "Raconte ton expérience la plus drôle avec une application de rencontre. Fais-le comme si tu passais une audition pour un film romantique.",
      "Dis quelle serait ta réponse à une invitation romantique inattendue. Fais-le comme si tu étais dans une télénovela.",
      "Décris ton rendez-vous idéal avec quelqu’un présent dans la salle, sans le nommer. Fais-le comme si tu étais dans une télénovela.",
      "Révèle ce qui te fait perdre ton assurance face à quelqu’un qui te plaît. Fais-le avec un sérieux absolument exagéré.",
      "Raconte ton plus grand mensonge innocent pour impressionner un crush. Fais-le avec un sérieux absolument exagéré.",
      "Choisis deux joueurs et imagine leur rencontre dans une comédie romantique. Fais-le comme si tu passais une audition pour un film romantique.",
      "Dis si tu préfères faire le premier pas ou qu’on le fasse pour toi, et pourquoi. Fais-le en moins de quinze secondes.",
      "Dis quelle règle personnelle tu ne transgresserais jamais dans une relation. Fais-le avec un air mystérieux.",
      "Dis quel détail dans un message te fait comprendre qu’on te drague. Fais-le comme si tu passais une audition pour un film romantique.",
      "Fais une scène de flirt en ne prononçant que des questions. Fais-le avec un air mystérieux.",
      "Dis quelle ambiance rendrait un rendez-vous inoubliable. Fais-le avec un air mystérieux.",
      "Dis quelle serait ta réaction si ton crush te proposait un voyage à deux. Fais-le en moins de quinze secondes.",
      "Confie une envie romantique que tu aimerais réaliser un jour, sans obligation de la partager davantage. Fais-le comme si tu passais une audition pour un film romantique.",
      "Avoue une préférence romantique un peu inattendue. Fais-le avec un air mystérieux.",
      "Confie une chose que tu trouves attirante mais que tu assumes rarement. Fais-le comme si tu passais une audition pour un film romantique.",
      "Imite ta façon de réagir quand la personne qui te plaît t’envoie un message. Fais-le comme si tu passais une audition pour un film romantique.",
      "Donne trois indices sur une personne qui t’a déjà plu, sans révéler son identité. Fais-le en moins de quinze secondes.",
      "Choisis une personne volontaire et invente-lui une bio d’application de rencontre flatteuse. Fais-le avec un sérieux absolument exagéré.",
      "Donne un conseil de séduction à la personne à ta droite. Fais-le comme si tu étais dans une télénovela.",
      "Raconte le flirt le plus inattendu que tu aies vécu. Fais-le comme si tu étais dans une télénovela.",
      "Raconte une fois où tu as rougi à cause d’un compliment. Fais-le avec un air mystérieux.",
      "Décris ton style de baiser idéal sans entrer dans des détails explicites. Fais-le en moins de quinze secondes.",
      "Raconte une situation où tu as eu un coup de foudre, même bref. Fais-le avec un air mystérieux.",
      "Dis quelle limite est indispensable pour te sentir à l’aise dans un rapprochement. Fais-le avec un sérieux absolument exagéré.",
      "Fais une déclaration passionnée à un objet choisi par le groupe. Fais-le avec un sérieux absolument exagéré.",
      "Fais une scène de rupture dramatique avec une chaise comme partenaire. Fais-le comme si tu passais une audition pour un film romantique.",
      "Dis ce qui est le plus séduisant : mystère, spontanéité ou franchise. Fais-le avec un air mystérieux.",
      "Choisis une personne volontaire et dites chacun une qualité que vous appréciez chez l’autre. Fais-le en moins de quinze secondes.",
      "Fais une scène de séduction muette pendant dix secondes. Fais-le avec un sérieux absolument exagéré.",
      "Invente une invitation à un week-end romantique sans préciser la destination. Fais-le en moins de quinze secondes.",
      "Raconte une fois où tu as eu envie d’embrasser quelqu’un mais tu n’as pas osé. Fais-le en moins de quinze secondes.",
      "Fais une déclaration en chuchotant, uniquement si la personne choisie est d’accord. Fais-le comme si tu étais dans une télénovela.",
      "Dis quelle tenue te donne le plus confiance en toi pour un rendez-vous. Fais-le comme si tu passais une audition pour un film romantique.",
      "Choisis quelqu’un et improvise une invitation à sortir très assurée. Fais-le avec un sérieux absolument exagéré.",
      "Révèle un red flag qui te ferait arrêter immédiatement un flirt. Fais-le comme si tu étais dans une télénovela.",
      "Fais un compliment sur le style d’une personne qui accepte de participer. Fais-le en moins de quinze secondes.",
      "Joue une scène où tu demandes un numéro avec une confiance spectaculaire. Fais-le avec un air mystérieux.",
      "Choisis une personne volontaire et échangez un regard complice pendant cinq secondes. Fais-le avec un sérieux absolument exagéré.",
      "Fais une mini-scène de jalousie exagérée, façon feuilleton. Fais-le en moins de quinze secondes.",
      "Fais un compliment qui commence par « Je ne vais pas mentir… ». Fais-le avec un sérieux absolument exagéré.",
      "Décris ton idée d’une soirée à deux, de façon suggestive mais élégante. Fais-le avec un air mystérieux.",
      "Dis ce qui te séduit davantage : la voix, le regard, l’humour ou l’assurance. Fais-le comme si tu passais une audition pour un film romantique.",
      "Fais une déclaration de flirt avec un accent ou une voix de personnage. Fais-le en moins de quinze secondes.",
      "Avoue si tu as déjà eu un crush sur quelqu’un que tu connaissais à peine. Fais-le avec un sérieux absolument exagéré.",
      "Dis si tu préfères un baiser spontané ou un moment annoncé, en respectant le consentement. Fais-le en moins de quinze secondes.",
      "Décris le genre de compliment qui te ferait rougir instantanément. Fais-le en moins de quinze secondes.",
      "Donne ton avis : un long regard peut-il être plus intense qu’un baiser ? Fais-le comme si tu étais dans une télénovela.",
      "Décris ton rendez-vous parfait en cinq détails sensoriels non explicites. Fais-le en moins de quinze secondes.",
      "Révèle un green flag qui te ferait tomber sous le charme. Fais-le comme si tu étais dans une télénovela.",
      "Fais un compliment très audacieux à une personne consentante de la salle. Fais-le avec un sérieux absolument exagéré.",
      "Explique comment tu réagis quand quelqu’un te plaît vraiment. Fais-le avec un sérieux absolument exagéré.",
      "Confie le message le plus audacieux que tu aies déjà envoyé. Fais-le en moins de quinze secondes.",
      "Révèle une chose que tu trouves plus attirante que le physique. Fais-le en moins de quinze secondes.",
      "Fais un toast à la personne de la salle qui a le plus de charme, selon toi. Fais-le avec un sérieux absolument exagéré.",
      "Explique comment tu fais comprendre discrètement à quelqu’un qu’il te plaît. Fais-le en moins de quinze secondes.",
      "Décris la tension romantique d’une scène de film en trois phrases. Fais-le avec un air mystérieux.",
      "Choisis une personne volontaire et imagine votre rencontre cinq ans plus tard. Fais-le en moins de quinze secondes.",
      "Raconte ton plus grand échec de flirt. Fais-le comme si tu étais dans une télénovela.",
      "Choisis une personne volontaire et échangez un compliment chacun votre tour. Fais-le avec un air mystérieux.",
      "Choisis une personne et invente le surnom de couple le plus ridicule pour vous deux. Fais-le comme si tu étais dans une télénovela.",
      "Fais une déclaration romantique en utilisant trois mots imposés par le groupe. Fais-le en moins de quinze secondes.",
      "Fais semblant de séduire la caméra pendant dix secondes. Fais-le comme si tu étais dans une télénovela.",
      "Dis quelle phrase de drague pourrait vraiment te faire craquer. Fais-le comme si tu étais dans une télénovela.",
      "Décris ton ambiance idéale pour un moment romantique à deux. Fais-le avec un air mystérieux.",
      "Dis quelle chanson te met immédiatement dans une ambiance romantique. Fais-le comme si tu passais une audition pour un film romantique.",
      "Décris ton premier geste lors d’un rendez-vous qui se passe très bien. Fais-le en moins de quinze secondes.",
      "Fais semblant de recevoir un texto romantique et réagis comme dans un film. Fais-le comme si tu passais une audition pour un film romantique.",
      "Dis quelle qualité te donne immédiatement envie de revoir quelqu’un. Fais-le avec un sérieux absolument exagéré.",
      "Dis quel compliment tu aimerais recevoir ce soir. Fais-le comme si tu passais une audition pour un film romantique.",
      "Révèle si tu as déjà relu plusieurs fois un message d’une personne qui te plaisait. Fais-le en moins de quinze secondes.",
      "Choisis une personne volontaire et propose-lui un slow imaginaire. Fais-le comme si tu étais dans une télénovela.",
      "Dis quelle chanson serait la bande-son de ton prochain rendez-vous. Fais-le comme si tu passais une audition pour un film romantique.",
      "Fais une déclaration de 15 secondes avec le plus grand sérieux possible. Fais-le comme si tu étais dans une télénovela.",
      "Avoue quelle situation romantique te ferait complètement fondre. Fais-le comme si tu passais une audition pour un film romantique.",
      "Raconte une fois où tu as mal interprété un signe de flirt. Fais-le comme si tu étais dans une télénovela.",
      "Décris ton plus beau souvenir de rapprochement romantique, sans détails intimes. Fais-le avec un air mystérieux.",
      "Décris le message parfait à recevoir après un premier rendez-vous. Fais-le en moins de quinze secondes.",
      "Fais une déclaration de désir à la personne de ton choix, sans dire son prénom. Fais-le comme si tu passais une audition pour un film romantique.",
      "Fais un regard de séduction à la personne volontaire de ton choix pendant cinq secondes. Fais-le avec un sérieux absolument exagéré.",
      "Révèle si tu as déjà eu deux crushs en même temps. Fais-le avec un sérieux absolument exagéré.",
      "Dis ce qui peut transformer une simple amitié en attirance, selon toi. Fais-le en moins de quinze secondes.",
      "Fais une invitation à danser comme si c’était le dernier slow de la soirée. Fais-le en moins de quinze secondes.",
      "Dis quel serait ton scénario de rencontre improbable mais romantique. Fais-le en moins de quinze secondes.",
      "Dis quel geste tendre te touche le plus. Fais-le avec un sérieux absolument exagéré.",
      "Fais une imitation de quelqu’un qui essaie de cacher son attirance. Fais-le avec un sérieux absolument exagéré.",
      "Révèle le plus grand signe qui te fait comprendre que quelqu’un est intéressé. Fais-le avec un sérieux absolument exagéré.",
      "Raconte ton plus gros moment de gêne pendant une tentative de séduction. Fais-le comme si tu passais une audition pour un film romantique.",
      "Choisis une personne et invente le titre d’un film romantique dont vous seriez les vedettes. Fais-le avec un air mystérieux.",
      "Décris le rendez-vous le plus spontané que tu accepterais volontiers. Fais-le avec un air mystérieux.",
      "Fais un faux vocal de 10 secondes pour inviter quelqu’un à sortir. Fais-le avec un sérieux absolument exagéré.",
      "Confie une pensée flirt que tu n’as jamais osé dire à voix haute. Fais-le en moins de quinze secondes.",
      "Lis une phrase de drague inventée comme si tu jouais dans un film. Fais-le en moins de quinze secondes."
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
