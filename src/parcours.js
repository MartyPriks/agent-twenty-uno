// Les parcours prêts à l'emploi : les étapes d'un projet et leurs tâches, à cocher.
// Chaque projet part d'un parcours, puis vit sa vie : étapes renommées, ajoutées, retirées, tâches en plus.

// Avant le oui : on étudie le prospect, on lui fait l'accueil, on le contacte, puis on attend sa réponse.
// Le vrai projet ne démarre qu'à son oui (voir SUITES).
const PROSPECTION = {
  Étude: ["Analyser son site actuel : ce qui freine, surtout sur téléphone", "Noter trois arguments UX/UI pour lui", "Récupérer son logo, ses couleurs et ses photos"],
  Maquette: ["Maquette de l'accueil, ordinateur et téléphone", "Mettre la maquette en ligne sur un lien"],
  "Prise de contact": ["Relire le message prêt et l'adapter", "Envoyer l'e-mail avec le lien de la maquette"],
  Réponse: ["Première relance", "Deuxième relance : appel, Instagram ou passage"],
}
// Après le oui : un site vitrine.
const VITRINE = {
  Proposition: ["Appel : ses besoins, les pages, ce qu'il aime", "Envoyer le devis, avec les arguments UX/UI"],
  Vendu: ["Devis signé", "Acompte encaissé"],
  Livrer: ["Fixer la date de mise en ligne avec le client", "Récupérer les textes, les photos et l'accès au nom de domaine", "Maquettes des autres pages", "Construire les pages", "Tester sur téléphone, tablette et ordinateur, formulaire compris", "Titres, descriptions, mentions légales et cookies", "Validation finale du client, par écrit", "Brancher le nom de domaine et rediriger les anciennes adresses", "Déclarer le site à Google (Search Console)", "Facturer et encaisser le solde", "Montrer au client comment modifier son site", "Créer le rappel de renouvellement du domaine", "Demander un avis, et deux contacts à appeler de sa part"],
}
// Après le oui, une boutique : le site vitrine, plus ce qu'il faut pour vendre en ligne.
const BOUTIQUE = structuredClone(VITRINE)
BOUTIQUE.Proposition.splice(1, 0, "Choisir le paiement, la livraison et la gestion du stock")
BOUTIQUE.Livrer.splice(2, 0, "Récupérer le catalogue : photos, prix, stocks")
BOUTIQUE.Livrer.splice(7, 0, "Conditions de vente et droit de rétractation", "Passer une vraie commande de test, puis la rembourser")

// Quand le client vient à nous : le devis d'abord, puis la fabrication.
const COMMANDE = {
  Cadrage: ["Appel de cadrage : objectif du site, pages, exemples qu'il aime", "Envoyer le devis", "Devis signé et acompte encaissé", "Fixer la date de mise en ligne avec le client"],
  Contenus: ["Envoyer au client la liste de ce qu'il nous faut (textes, photos, logo)", "Récupérer les textes et les photos", "Récupérer l'accès au nom de domaine"],
  Design: ["Maquette de l'accueil, ordinateur et téléphone", "Retour du client sur l'accueil", "Maquettes des autres pages"],
  Développement: ["Construire les pages", "Tester sur téléphone, tablette et ordinateur", "Tester le formulaire de contact pour de vrai", "Titres, descriptions et image de partage", "Mentions légales et cookies"],
  "Mise en ligne": ["Validation finale du client, par écrit", "Brancher le nom de domaine et vérifier le cadenas", "Rediriger les anciennes adresses du site", "Déclarer le site à Google (Search Console)"],
  Suivi: ["Facturer et encaisser le solde", "Montrer au client comment modifier son site", "Créer le rappel de renouvellement du domaine", "Demander un avis, et deux contacts à appeler de sa part"],
}

// L'ancien parcours « Maquette d'abord » (jusqu'au 16 décembre 2026) : ses tâches restent reconnues quand on change de parcours.
const ANCIEN = {
  Préparer: PROSPECTION.Étude,
  "Maquette de l'accueil": PROSPECTION.Maquette,
  "Premier contact": PROSPECTION["Prise de contact"],
  Proposition: ["Le client a répondu", "Appel : ses besoins, les pages, ce qu'il aime", "Envoyer le devis, avec les arguments UX/UI", "Choisir le paiement, la livraison et la gestion du stock"],
}

/** « creation » : proposé à la création d'un projet. « suite » : proposé pour un vrai projet (après le oui, ou un client venu à nous). */
export const MODELES = {
  prospection: { nom: "Prospect : maquette d'abord", aide: "On l'étudie, on lui fait l'accueil, on le contacte. Le vrai projet démarre à son oui.", etapes: PROSPECTION, creation: true },
  commande: { nom: "Le client nous contacte", aide: "Le devis d'abord, puis la fabrication.", etapes: COMMANDE, creation: true, suite: true },
  vitrine: { nom: "Site vitrine", aide: "Après le oui : la proposition, la vente, la livraison.", etapes: VITRINE, suite: true },
  boutique: { nom: "Boutique", aide: "Après le oui, avec la vente en ligne.", etapes: BOUTIQUE, suite: true },
  vide: { nom: "Page blanche", aide: "Aucune tâche : vous construisez tout.", etapes: {}, creation: true, suite: true },
}
/** Ce qu'on peut lancer au oui d'un prospect. */
export const SUITES = ["vitrine", "boutique"]
export const ETAPES_PROSPECTION = Object.keys(PROSPECTION)

/** Toutes les tâches écrites d'avance : celles qu'un changement de parcours peut remplacer. */
export const TITRES = new Set([...Object.values(MODELES), { etapes: ANCIEN }].flatMap((m) => Object.values(m.etapes).flat()))

/** Où en est la vente, de 1 (prospect choisi) à 6 (vendu), selon les étapes : [niveau, « fini » ou « commence »]. */
export const PALIERS = { Étude: [2, "fini"], Préparer: [2, "fini"], Maquette: [3, "fini"], "Maquette de l'accueil": [3, "fini"], "Prise de contact": [4, "fini"], "Premier contact": [4, "fini"], Proposition: [5, "commence"], Vendu: [6, "fini"] }
/** Le parcours « Le client nous contacte » n'a pas d'étape Vendu : c'est cette tâche qui le dit. */
export const TACHE_VENDU = "Devis signé et acompte encaissé"

/** Cochée, elle lance l'attente : les relances prennent leur date. */
export const TACHE_ENVOI = PROSPECTION["Prise de contact"][1]
export const RELANCES = PROSPECTION.Réponse
/** Les relances, en jours après l'e-mail (un week-end passe au lundi). Une semaine après la dernière, l'app demande quoi faire. */
export const JOURS_RELANCE = [5, 12]
export const JOURS_SANS_REPONSE = 7
/** Pourquoi il a dit non, en un toucher. */
export const MOTIFS = ["Pas le budget", "Pas le moment", "Il a déjà quelqu'un", "Pas intéressé", "On laisse tomber", "Autre"]
/** Pour les données de démo. */
export const ETAPES = { PROSPECTION, VITRINE, BOUTIQUE, COMMANDE }
