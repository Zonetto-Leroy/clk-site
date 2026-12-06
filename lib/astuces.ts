/**
 * Touches, commandes et guides du serveur (page /astuces). Source : README-COMMANDES.md du projet,
 * relevé dans les scripts. Les commandes réservées au staff ou qui permettent de semer le désordre
 * (feux, PNJ hostiles…) n'apparaissent que pour le staff (`staffOnly`).
 */

export type AstuceCategory = "essentiels" | "vehicules" | "police" | "k9" | "secours" | "pompiers" | "discord" | "staff";

export type Astuce = {
  /** Commande (ex. "/carplay") ; vide si seulement une touche ou une action. */
  command?: string;
  /** Touche par défaut (modifiable dans Paramètres > Raccourcis clavier > FiveM). */
  key?: string;
  text: string;
  category: AstuceCategory;
  staffOnly?: boolean;
};

export const CATEGORIES: { id: AstuceCategory; label: string; hint?: string }[] = [
  { id: "essentiels", label: "Essentiels" },
  { id: "vehicules", label: "Véhicules" },
  { id: "police", label: "Police & Académie", hint: "LAPD, LASD, CHP et candidats de l'Académie" },
  { id: "k9", label: "Unité K9", hint: "Maîtres-chiens, au pavé numérique" },
  { id: "secours", label: "Secours", hint: "AMR et LAFD" },
  { id: "pompiers", label: "Pompiers", hint: "LAFD en service" },
  { id: "discord", label: "Discord" },
  { id: "staff", label: "Staff", hint: "Visible uniquement par l'équipe" },
];

export const ASTUCES: Astuce[] = [
  // Essentiels
  { command: "connect <adresse>", key: "F8", text: "Se connecter au serveur depuis la console FiveM. L'adresse est donnée aux membres sur le Discord.", category: "essentiels" },
  { command: "/911 [message]", text: "Appeler les secours, ou composer le 911 sur le téléphone : le dispatch décroche à la radio.", category: "essentiels" },
  { command: "/postal <code>", text: "Tracer l'itinéraire GPS jusqu'à un postal (ex. /postal 7D12). Sans code : efface l'itinéraire.", category: "essentiels" },
  { text: "Le postal le plus proche est affiché en bas de l'écran (« Adresse »). Donne-le toujours dans tes appels.", key: "—", category: "essentiels" },
  { command: "/report", text: "Envoyer un report au staff (bug, joueur, situation) : il arrive directement sur Discord.", category: "essentiels" },
  { command: "/watermarksettings true|false", text: "Afficher ou masquer le logo en haut à droite de l'écran.", category: "essentiels" },

  // Véhicules
  { command: "/carplay", key: "F6", text: "Tablette du véhicule : musique et radios en direct.", category: "vehicules" },
  { command: "/concert", text: "La musique du véhicule porte à 200 m avec une scène (événements). À nouveau pour revenir à la normale.", category: "vehicules" },
  { command: "/carplayinfo", text: "Version et diagnostic de CarPlay, si la tablette ne répond plus.", category: "vehicules" },

  // Police & Académie
  { command: "/menupolice", key: "F7", text: "Menu police : les actions d'intervention des agents en service.", category: "police" },
  { command: "/qcm", text: "Candidat de l'Académie : rouvrir sa feuille d'examen.", category: "police" },
  { command: "/instructeur", text: "Instructeur de l'Académie : menu de formation et d'examen.", category: "police" },

  // K9
  { command: "/k9_follow", key: "Pavé num. 7", text: "Le chien reste avec son maître.", category: "k9" },
  { command: "/k9_search", key: "Pavé num. 8", text: "Viser une personne ou un véhicule pour le faire fouiller.", category: "k9" },
  { command: "/k9_attack", key: "Pavé num. 9", text: "Viser un suspect pour le faire attaquer.", category: "k9" },
  { command: "/k9_sit", key: "Pavé num. 4", text: "Asseoir le chien.", category: "k9" },
  { command: "/k9_vehicle", key: "Pavé num. 5", text: "Faire monter ou descendre le chien du véhicule.", category: "k9" },

  // Secours
  { command: "/medbagposer", key: "G", text: "Poser le sac médical par terre.", category: "secours" },
  { command: "/defib", text: "Défibrillateur sur le joueur le plus proche.", category: "secours" },
  { command: "/brancard", text: "Sortir ou ranger un brancard.", category: "secours" },

  // Pompiers
  { command: "/lance", text: "Prendre ou ranger la lance.", category: "pompiers" },
  { command: "/tuyau", text: "Dérouler un tuyau d'attaque depuis l'engin le plus proche (ou le réenrouler).", category: "pompiers" },
  { command: "/alimentation", text: "Dérouler, raccorder ou réenrouler l'alimentation depuis une bouche incendie.", category: "pompiers" },
  { command: "/pompe", text: "Panneau de pompe de l'engin le plus proche.", category: "pompiers" },
  { command: "/monitor", text: "Poser ou retirer une lance monitor.", category: "pompiers" },
  { command: "/echelle", key: "F7 (au volant)", text: "Poste de commande de l'échelle aérienne.", category: "pompiers" },
  { command: "/ari", key: "J", text: "Mettre ou retirer le masque ARI.", category: "pompiers" },
  { command: "/largage", key: "E (maintenir)", text: "Larguer l'eau depuis un bombardier d'eau.", category: "pompiers" },
  { command: "/drone", text: "Déployer ou rappeler le drone.", category: "pompiers" },
  { command: "/ecarteur · /stabilisateurs · /ventilateur · /coussins · /cales", text: "Désincarcération : écarteur, stabilisateurs, ventilateur, coussins de levage, cales de roues.", category: "pompiers" },
  { command: "/coussinsaut · /sacsauvetage · /trepied · /nacelle", text: "Sauvetage : coussin de saut, sac de sauvetage, trépied, nacelle.", category: "pompiers" },
  { command: "/treuil", text: "Treuil : près de l'engin, viser le véhicule ; à nouveau pour retirer.", category: "pompiers" },
  { command: "/bipeur", text: "Allumer ou éteindre son bipeur.", category: "pompiers" },
  { command: "/bip <tonalités> - <détails>", text: "Envoyer un bip (fire, medical, rescue, other). Ex. /bip fire medical - Feu de broussailles.", category: "pompiers" },
  { command: "/annulerbip", text: "Annuler le bip en cours.", category: "pompiers" },
  { command: "/sirene", text: "Alerte caserne : sirène puis annonce lue à voix haute.", category: "pompiers" },
  { command: "/stopfeu [n°] · /stopfumee", text: "Éteindre un feu ou une fumée (sans numéro : le plus proche).", category: "pompiers" },
  { command: "/feux", text: "Liste des feux en cours.", category: "pompiers" },

  // Discord
  { command: "/personnage", text: "Fiche de ton personnage : visage, service, grade, niveau, dernière position. Privée par défaut.", category: "discord" },
  { command: "/personnage partager:True", text: "Publie ta fiche dans le salon (sans ta position).", category: "discord" },
  { command: "/dispatch-account creer", text: "Dispatch, staff et agents : crée ton identifiant et ton mot de passe du terminal MDT du site.", category: "discord" },
  { command: "/dispatch-account infos", text: "Rappelle ton identifiant MDT et ton niveau d'accès.", category: "discord" },

  // Staff
  { command: "/admin", key: "F10", text: "Menu d'administration (joueurs, météo, heure, annonces…).", category: "staff", staffOnly: true },
  { command: "/noclip · /rea", text: "Noclip ; réanimation.", category: "staff", staffOnly: true },
  { command: "/freecam", key: "Pavé num. 9", text: "Caméra libre. H : mode photo, G : téléporter le perso sous la caméra, molette : vitesse, clic droit + molette : zoom.", category: "staff", staffOnly: true },
  { command: "/jobmenu", text: "Gestion des métiers (admin / superadmin).", category: "staff", staffOnly: true },
  { command: "/feu [type] [flammes] [rayon] · /fumee [taille]", text: "Déclencher un incendie ou de la fumée pour une scène. Ouvert à tous dans le script : à garder pour les événements.", category: "staff", staffOnly: true },
  { command: "/stopfeux", text: "Éteindre tous les feux de la carte.", category: "staff", staffOnly: true },
  { command: "/pedkill [nombre] [niveau 1-5] · /pedkill_clear", text: "PNJ hostiles armés pour un entraînement. Ouvert à tous dans le script : ne pas diffuser.", category: "staff", staffOnly: true },
];

export type Guide = {
  id: string;
  title: string;
  who: string;
  steps: string[];
  href?: { label: string; url: string };
};

/** Utilisation des gros scripts du serveur, pas à pas. */
export const GUIDES: Guide[] = [
  {
    id: "911",
    title: "Appeler le 911",
    who: "Tous les joueurs",
    steps: [
      "Compose le 911 sur ton téléphone, ou tape /911 suivi d'un court message.",
      "Reste en ligne : un dispatcher décroche et te parle à la radio.",
      "Donne le postal affiché en bas de l'écran, ce que tu vois et s'il y a des blessés.",
      "Ton appel apparaît sur le terminal MDT : le dispatch envoie l'unité la plus proche.",
    ],
  },
  {
    id: "postal",
    title: "Se repérer avec les postals",
    who: "Tous les joueurs",
    steps: [
      "Chaque zone de la carte a un code (ex. 7D12, LAX11), affiché en bas de l'écran.",
      "/postal 7D12 trace l'itinéraire GPS ; /postal seul l'efface.",
      "En radio et dans les rapports, donne toujours le postal : c'est le même que sur le MDT.",
    ],
  },
  {
    id: "mdt",
    title: "Terminal MDT (dispatch)",
    who: "Dispatch, staff, agents LEO et AMR",
    steps: [
      "Sur Discord, /dispatch-account creer : ton identifiant et ton mot de passe s'affichent pour toi seul.",
      "Sur le site, ouvre le Terminal MDT et connecte-toi (session de 12 h).",
      "Appels 911, unités en service et carte en direct sont sur le même écran ; les appels vocaux tRadio ont une icône radio.",
      "Ligne de commande (F2) : ST 7A12 C6 change un statut, AS 7A12 7D12 affecte au postal, AIDE liste tout.",
    ],
    href: { label: "Ouvrir le terminal", url: "/patrouilles" },
  },
  {
    id: "academie",
    title: "Passer l'Académie",
    who: "Futurs policiers (LAPD, LASD, CHP)",
    steps: [
      "Deviens d'abord Membre CLK (candidature sur le site).",
      "Inscris-toi à une session Académie dans l'onglet Sessions.",
      "Pendant l'examen, /qcm rouvre ta feuille si tu l'as fermée.",
      "Une fois validé par les instructeurs, tu peux rejoindre un département de police.",
    ],
    href: { label: "Voir les sessions", url: "/sessions" },
  },
  {
    id: "incendie",
    title: "Intervention incendie",
    who: "LAFD",
    steps: [
      "Approche l'engin et /tuyau pour dérouler la ligne d'attaque, puis /lance pour la prendre.",
      "Raccorde l'engin à une bouche incendie avec /alimentation, et règle le débit avec /pompe.",
      "Feu important : /monitor pose une lance fixe ; /ari (J) avant d'entrer dans la fumée.",
      "Fin d'intervention : /stopfeu sur les foyers restants, puis réenroule tuyaux et alimentation.",
    ],
  },
  {
    id: "k9",
    title: "Travailler avec le K9",
    who: "Maîtres-chiens",
    steps: [
      "Pavé num. 7 : le chien te suit ; 4 : il s'assoit.",
      "Pavé num. 8 en visant un véhicule ou une personne : fouille.",
      "Pavé num. 9 en visant un suspect : attaque (uniquement si la situation le justifie).",
      "Pavé num. 5 : le chien monte ou descend du véhicule.",
    ],
  },
];

export type ServerPoint = { id: string; title: string; text: string; points: string[] };

/** « Explication du serveur » (haut de la page Astuces) : ce qu'est CLK et comment il fonctionne. */
export const SERVER_EXPLAINED: ServerPoint[] = [
  {
    id: "polsim",
    title: "Un serveur POLSIM",
    text: "CLK est axé sur la simulation policière (POLSIM) à Los Angeles : patrouilles, procédures et interventions jouées sérieusement.",
    points: ["Ouvert au RP médical (AMR, LAFD)", "Ouvert aux civils et aux autres styles de RP", "Un dispatch pour coordonner le tout"],
  },
  {
    id: "parcours",
    title: "Avant d'être LEO",
    text: "Personne n'entre directement dans la police : on commence civil, ou on passe par l'Académie (LPA) pour devenir policier.",
    points: ["Police (LAPD, LASD, CHP) : par l'Académie", "Secours (LAFD, AMR) et Dispatch : candidature directe une fois Membre CLK", "Tout commence par la candidature Membre CLK"],
  },
  {
    id: "entreprise",
    title: "Organisé comme une entreprise",
    text: "L'équipe de CLK fonctionne comme une entreprise, avec des pôles qui ont chacun leur mission.",
    points: ["Le pôle HR (ressources humaines) s'occupe des membres et du recrutement", "Les autres pôles se partagent l'organisation du serveur", "Une hiérarchie claire, du staff aux départements"],
  },
];
