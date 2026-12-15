// Les parcours prêts à l'emploi : les étapes d'un projet et leurs tâches, à cocher.
// Chaque projet part d'un parcours, puis vit sa vie : étapes renommées, ajoutées, retirées, tâches en plus.

// Le parcours habituel avec un prospect : la maquette de l'accueil d'abord, la proposition ensuite.
const MAQUETTE = {
  Préparer: ["Analyser son site actuel : ce qui freine, surtout sur téléphone", "Récupérer son logo, ses couleurs et ses photos", "Noter trois arguments UX/UI pour lui"],
  "Maquette de l'accueil": ["Maquette de l'accueil, ordinateur et téléphone", "Mettre la maquette en ligne sur un lien"],
  "Premier contact": ["Relire le message prêt et l'adapter", "Envoyer l'e-mail avec le lien de la maquette"],
  Proposition: ["Le client a répondu", "Appel : ses besoins, les pages, ce qu'il aime", "Envoyer le devis, avec les arguments UX/UI"],
  Vendu: ["Devis signé", "Acompte encaissé"],
  Livrer: ["Fixer la date de mise en ligne avec le client", "Récupérer les textes, les photos et l'accès au nom de domaine", "Maquettes des autres pages", "Construire les pages", "Tester sur téléphone, tablette et ordinateur, formulaire compris", "Titres, descriptions, mentions légales et cookies", "Validation finale du client, par écrit", "Brancher le nom de domaine et rediriger les anciennes adresses", "Déclarer le site à Google (Search Console)", "Facturer et encaisser le solde", "Montrer au client comment modifier son site", "Créer le rappel de renouvellement du domaine", "Demander un avis, et deux contacts à appeler de sa part"],
}
// Quand le client vient à nous : le devis d'abord, puis la fabrication.
const COMMANDE = {
  Cadrage: ["Appel de cadrage : objectif du site, pages, exemples qu'il aime", "Envoyer le devis", "Devis signé et acompte encaissé", "Fixer la date de mise en ligne avec le client"],
  Contenus: ["Envoyer au client la liste de ce qu'il nous faut (textes, photos, logo)", "Récupérer les textes et les photos", "Récupérer l'accès au nom de domaine"],
  Design: ["Maquette de l'accueil, ordinateur et téléphone", "Retour du client sur l'accueil", "Maquettes des autres pages"],
  Développement: ["Construire les pages", "Tester sur téléphone, tablette et ordinateur", "Tester le formulaire de contact pour de vrai", "Titres, descriptions et image de partage", "Mentions légales et cookies"],
  "Mise en ligne": ["Validation finale du client, par écrit", "Brancher le nom de domaine et vérifier le cadenas", "Rediriger les anciennes adresses du site", "Déclarer le site à Google (Search Console)"],
  Suivi: ["Facturer et encaisser le solde", "Montrer au client comment modifier son site", "Créer le rappel de renouvellement du domaine", "Demander un avis, et deux contacts à appeler de sa part"],
}
// Une boutique : le parcours maquette d'abord, plus ce qu'il faut pour vendre en ligne.
const BOUTIQUE = structuredClone(MAQUETTE)
BOUTIQUE.Proposition.splice(2, 0, "Choisir le paiement, la livraison et la gestion du stock")
BOUTIQUE.Livrer.splice(2, 0, "Récupérer le catalogue : photos, prix, stocks")
BOUTIQUE.Livrer.splice(7, 0, "Conditions de vente et droit de rétractation", "Passer une vraie commande de test, puis la rembourser")

export const MODELES = {
  maquette: { nom: "Maquette d'abord", aide: "On envoie la maquette de l'accueil, puis on propose.", etapes: MAQUETTE },
  commande: { nom: "Le client nous contacte", aide: "Le devis d'abord, puis la fabrication.", etapes: COMMANDE },
  boutique: { nom: "Boutique", aide: "Maquette d'abord, avec la vente en ligne.", etapes: BOUTIQUE },
  vide: { nom: "Page blanche", aide: "Aucune tâche : vous construisez tout.", etapes: {} },
}

/** Toutes les tâches écrites d'avance : celles qu'un changement de parcours peut remplacer. */
export const TITRES = new Set(Object.values(MODELES).flatMap((m) => Object.values(m.etapes).flat()))

/** Où en est la vente, de 1 (prospect choisi) à 6 (vendu), selon les étapes : [niveau, « fini » ou « commence »]. */
export const PALIERS = { Préparer: [2, "fini"], "Maquette de l'accueil": [3, "fini"], "Premier contact": [4, "fini"], Proposition: [5, "commence"], Vendu: [6, "fini"] }
/** Le parcours « Le client nous contacte » n'a pas d'étape Vendu : c'est cette tâche qui le dit. */
export const TACHE_VENDU = "Devis signé et acompte encaissé"
