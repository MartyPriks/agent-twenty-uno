// Données fictives pour voir l'app sans tableau (adresse de l'app suivie de « ?demo »).
// Tous les noms sont inventés.

import { jourParis } from "./outils.js"
import { ETAPES } from "./parcours.js"

const jour = (decalage) => {
  const d = new Date()
  d.setDate(d.getDate() + decalage)
  return jourParis(d)
}

const P = (o) => ({
  "ID": o.id, "Date": o.date, "Note": o.note, "Nom": o.nom, "Statut": o.statut || "À voir", "Avis": o.avis || "",
  "Dernier contact": o.contact || "", "Relance le": "", "Catégorie": o.cat, "Ville": o.ville, "Distance (km)": o.km,
  "Source": o.source || "Google Maps", "Pourquoi": o.pourquoi, "À savoir": o.savoir || "", "Site actuel": o.site || "",
  "Avis Google": o.avisG || "", "Offre": o.offre, "Budget": o.budget, "Angle": o.angle, "Canal": o.canal || "E-mail",
  "Quand": o.quand || "Mardi ou mercredi, en fin de matinée", "E-mail": o.email || "", "Téléphone": o.tel || "", "Instagram": o.insta || "",
  "Dirigeant": o.dirigeant || "", "Accroche": o.accroche || "Une idée pour votre site", "Message": o.message ||
    "Bonjour,\n\nNous sommes Martin et Nino, un petit studio web à Annecy. En passant sur votre site, on a remarqué qu'il n'était pas très à l'aise sur mobile, alors que la plupart de vos clients vous cherchent depuis leur téléphone.\n\nOn aimerait vous montrer en 15 minutes ce qu'on pourrait faire.\n\nMartin & Nino",
  "Relance": o.relance || "Bonjour,\n\nJe me permets de revenir vers vous : avez-vous pu jeter un œil à la maquette de votre page d'accueil ? Je peux vous la montrer en 10 minutes, quand vous voulez.\n\nBelle journée,\nMartin et Nino", "Site": "https://exemple.fr", "Google Maps": "https://maps.google.com", "Sources": "", "Notes": o.notes || "",
  "Qui": o.qui || "", "Montant (€)": o.montant || "",
})

const prospects = [
  P({ id: "d1", date: jour(0), note: 88, nom: "Fleurs de Minuit", cat: "Fleuriste", ville: "Annecy", km: 2, pourquoi: "Site Wix de 2017, illisible sur téléphone, pas de commande en ligne alors que les bouquets du jour partent vite sur Instagram (4 200 abonnés).", offre: "Site vitrine avec commande de bouquets", budget: "1 500–3 500 €", angle: "Leur Instagram est superbe, leur site ne lui ressemble pas.", site: "Wix · pas adapté au mobile · © 2017", avisG: "4,8 ★ (212 avis)", canal: "Sur place", quand: "Mardi, 14h–16h, moment calme" }),
  P({ id: "d2", date: jour(0), note: 82, nom: "Grain Filant — torréfacteur", cat: "Torréfacteur", ville: "Chambéry", km: 46, pourquoi: "Torréfaction artisanale qui vend en boutique et aux restaurants, mais rien en ligne. Leur page Facebook annonce une box mensuelle.", offre: "Petit e-commerce avec abonnement", budget: "à partir de 4 000 €", angle: "Leur box mensuelle mérite un vrai abonnement en ligne.", site: "Pas de vrai site : page Facebook", avisG: "4,9 ★ (96 avis)", insta: "https://instagram.com", statut: "Contacté", contact: jour(0) }),
  P({ id: "d3", date: jour(0), note: 76, nom: "Studio Souffle Lent — yoga", cat: "Studio de yoga", ville: "Aix-les-Bains", km: 31, pourquoi: "Planning en PDF, réservations par SMS. Trois profs, cours complets le soir.", offre: "Site avec planning filtrable et réservation", budget: "3 500–6 000 €", angle: "Un planning clair et la réservation en ligne, sans SMS.", avisG: "5,0 ★ (58 avis)", statut: "Perdu", contact: jour(-14) }),
  P({ id: "d4", date: jour(0), note: 71, nom: "Galerie Plume d'Eau", cat: "Galerie d'art", ville: "Talloires", km: 13, pourquoi: "Galerie ouverte en mai, seulement une page Instagram. Expositions qui changent chaque mois.", offre: "Site vitrine avec agenda des expositions", budget: "1 500–3 500 €", angle: "Une nouvelle galerie qui n'a pas encore de site.", source: "Veille web" }),
  P({ id: "d5", date: jour(-1), note: 84, nom: "Marmotte Nomade", cat: "Marque de vêtements", ville: "Grenoble", km: 89, pourquoi: "Jeune marque de vêtements outdoor lancée sur Ulule (312 contributeurs). Boutique Shopify par défaut, sans identité.", offre: "Boutique en ligne sur mesure", budget: "à partir de 4 000 €", angle: "La campagne a prouvé l'intérêt, la boutique doit suivre.", source: "Veille web", avis: "Top", qui: "Nino", dirigeant: "Salomé Brévent, fondatrice", email: "salome@exemple.fr", insta: "https://instagram.com", site: "Shopify, thème par défaut · lent sur mobile", savoir: "Nouvelle collection annoncée pour le printemps.", accroche: "Marmotte Nomade : une boutique à la hauteur de la campagne", relance: "Bonjour Salomé,\n\nJe me permets de revenir vers vous : on a préparé une première version de votre boutique. Je vous l'envoie ?\n\nMartin & Nino" }),
  P({ id: "d6", date: jour(-1), note: 69, nom: "Fromagerie du Col Bleu", cat: "Fromagerie", ville: "Thônes", km: 14, pourquoi: "Site de 2014, horaires faux sur Google, pas de click & collect.", offre: "Refonte du site vitrine", budget: "1 500–3 500 €", angle: "Leurs horaires faux leur coûtent des clients.", avis: "Bon" }),
  P({ id: "d7", date: jour(-3), note: 79, nom: "Bloc Nuage", cat: "Salle d'escalade", ville: "Annemasse", km: 38, pourquoi: "Ouverture d'une deuxième salle annoncée, site très lent (31/100 sur mobile).", offre: "Site multi-salles avec réservation", budget: "3 500–6 000 €", angle: "La deuxième salle est le bon moment pour refaire le site.", avis: "Top", qui: "Martin", statut: "Contacté", contact: jour(-5) }),
  P({ id: "d8", date: jour(-4), note: 73, nom: "Cave des Trois Lunes", cat: "Caviste", ville: "Annecy", km: 1, pourquoi: "Dégustations le jeudi annoncées seulement en vitrine.", offre: "Site vitrine avec agenda", budget: "1 500–3 500 €", angle: "Remplir leurs dégustations du jeudi.", statut: "RDV", contact: jour(-3), avis: "Bon", qui: "Les deux" }),
  P({ id: "d9", date: jour(-6), note: 81, nom: "Bol Lunaire — ramen", cat: "Restaurant", ville: "Lyon Croix-Rousse", km: 112, pourquoi: "Carte en photo floue, pas de réservation.", offre: "Site vitrine avec réservation", budget: "1 500–3 500 €", angle: "Leur file d'attente dit tout.", statut: "Devis envoyé", contact: jour(-5), avis: "Top", qui: "Martin", montant: 3200 }),
  P({ id: "d10", date: jour(-8), note: 86, nom: "Galet Doux céramique", cat: "Céramiste", ville: "Annecy", km: 3, pourquoi: "Ateliers complets des semaines à l'avance, inscriptions par message.", offre: "Site avec réservation d'ateliers", budget: "1 500–3 500 €", angle: "Arrêter de gérer les inscriptions à la main.", statut: "Signé", contact: jour(-7), avis: "Top", qui: "Nino", montant: 2800 }),
  P({ id: "d11", date: jour(-9), note: 62, nom: "Pizzeria Nuvola Rossa", cat: "Restaurant", ville: "Rumilly", km: 17, pourquoi: "Site correct mais carte périmée.", offre: "Mise à jour", budget: "1 500 €", angle: "", statut: "Perdu", contact: jour(-8), avis: "Pas pour nous", qui: "Martin", notes: "Le site est déjà fait par un proche." }),
  P({ id: "d12", date: jour(-2), note: 74, nom: "Atelier Pédale Douce", cat: "Atelier vélo", ville: "Seynod", km: 5, pourquoi: "Réparations sur rendez-vous par téléphone uniquement.", offre: "Site avec prise de rendez-vous", budget: "1 500–3 500 €", angle: "Libérer leur téléphone.", avis: "Bon", qui: "Nino", statut: "Relancé", contact: jour(-9) }),
]

const villes = [
  ["Annecy", 45.8992, 6.1294], ["Chambéry", 45.5646, 5.9178], ["Aix-les-Bains", 45.688, 5.915], ["Grenoble", 45.1885, 5.7245],
  ["Lyon Croix-Rousse", 45.7747, 4.8312], ["Thônes", 45.881, 6.325], ["Annemasse", 46.1934, 6.2342], ["Valence", 44.9334, 4.8924],
  ["Clermont-Ferrand", 45.7772, 3.087], ["Rumilly", 45.866, 5.944], ["Saint-Étienne", 45.4397, 4.3872], ["Megève", 45.8567, 6.6175],
]
const q = ["fleuriste", "torréfacteur café", "studio de yoga pilates", "caviste", "salle d'escalade", "fromagerie", "céramiste", "restaurant"]

const journal = []
for (let i = 9; i >= 0; i--) {
  const d = new Date()
  d.setDate(d.getDate() - i)
  if (d.getDay() === 0 || d.getDay() === 6) continue
  const date = jourParis(d)
  const r = [0, 1, 2].map((k) => {
    const v = villes[(i * 3 + k) % villes.length]
    const trouves = 12 + ((i * 7 + k * 5) % 9)
    return { q: q[(i + k) % q.length], ville: v[0], lat: v[1], lng: v[2], trouves, nouveaux: Math.max(2, trouves - 4 - k * 2) }
  })
  const du = prospects.filter((p) => p.Date === date)
  journal.push({
    date, debut: `${date}T05:17:00Z`, fin: `${date}T05:31:00Z`, mode: "auto", veille: d.getDay() === 1,
    recherches: r,
    etapes: { trouves: r.reduce((n, x) => n + x.trouves, 0), nouveaux: r.reduce((n, x) => n + x.nouveaux, 0), reserve: 4, sitesLus: 31, tries: 25, gardes: 5, enquetes: 5, retenus: du.length || 4, ecartes: 1, pistes: d.getDay() === 1 ? 6 : 0 },
    usd: 0.58 + ((i * 13) % 20) / 100, recherchesWeb: 14,
    prospects: du.map((p) => ({ id: p.ID, nom: p.Nom, note: p.Note, ville: p.Ville, categorie: p["Catégorie"], source: p.Source })),
    consignes: 1, remarques: [],
  })
}

const consignes = [
  { "ID": "c1", "Date": `${jour(-3)} 18:42`, "Auteur": "Nino", "Texte": "Plus de marques de vêtements et de startups, on adore ce genre de projets.", "Statut": "Active", "Lue le": `${jour(-2)} 06:21`, "Réponse": "Compris ! Je donne plus de poids aux jeunes marques et aux startups dans mon tri, et j'en cherche en priorité dans la veille du lundi." },
  { "ID": "c2", "Date": `${jour(0)} 09:10`, "Auteur": "Martin", "Texte": "Évite les pizzerias, ils ont presque tous déjà quelqu'un.", "Statut": "Active", "Lue le": "", "Réponse": "" },
]

const todo = {
  titre: "To-do du jour",
  resume: "Deux visites à Annecy, un e-mail au torréfacteur de Chambéry, et une relance pour la salle d'escalade.",
  conseil: "Passez chez Fleurs de Minuit avant 16h : c'est leur moment calme.",
  taches: [
    { index: 0, fait: false, moment: "Entre 14h et 16h", action: "Passer voir Fleurs de Minuit", canal: "Sur place", duree: "20 min", angle: "Leur Instagram est superbe, leur site ne lui ressemble pas.", message: "Montrer la maquette mobile sur le téléphone.", contact: "", lien: "" },
    { index: 1, fait: true, moment: "Dès ce matin", action: "Envoyer un e-mail à Grain Filant — torréfacteur", canal: "E-mail", duree: "5 min", angle: "Leur box mensuelle mérite un vrai abonnement en ligne.", message: "Bonjour…", contact: "contact@exemple.fr", lien: "mailto:contact@exemple.fr" },
    { index: 2, fait: false, moment: "Dans la journée", action: "Relancer Bloc Nuage, la salle d'escalade", canal: "E-mail", duree: "5 min", angle: "", message: "Bonjour, je me permets de revenir vers vous…", contact: "", lien: "" },
    { index: 3, fait: false, moment: "En fin de journée", action: "Écrire sur Instagram à Galerie Plume d'Eau", canal: "Instagram", duree: "5 min", angle: "", message: "", contact: "", lien: "" },
  ],
}

const rappels = [
  { "ID": "r1", "Titre": "Renouveler le nom de domaine de Galet Doux", "Échéance": jour(-2), "Prévenir (jours avant)": 14, "Note": "Chez le registraire du client : vérifier que le renouvellement automatique est bien actif.", "Fait le": "", "Créé le": `${jour(-40)} 10:12`, "Auteur": "Nino" },
  { "ID": "r2", "Titre": "Envoyer la facture de solde à Bol Lunaire", "Échéance": jour(4), "Prévenir (jours avant)": 7, "Note": "", "Fait le": "", "Créé le": `${jour(-6)} 17:30`, "Auteur": "Martin" },
  { "ID": "r3", "Titre": "Renouveler le jeton d'accès GitHub", "Échéance": jour(90), "Prévenir (jours avant)": 10, "Note": "Le régénérer sur https://github.com/settings/tokens avec la même note et le même droit.", "Fait le": "", "Créé le": `${jour(0)} 11:02`, "Auteur": "Martin" },
  { "ID": "r5", "Titre": "Recontacter Atelier Brindille", "Échéance": jour(60), "Prévenir (jours avant)": 3, "Note": "Elle avait dit « plus tard ». Sa fiche est dans Projets › Archives.", "Fait le": "", "Créé le": `${jour(-4)} 15:20`, "Auteur": "Nino" },
  { "ID": "r4", "Titre": "Payer l'hébergement du site de Fleurs de Minuit", "Échéance": jour(-12), "Prévenir (jours avant)": 7, "Note": "", "Fait le": jour(-13), "Créé le": `${jour(-30)} 09:40`, "Auteur": "Martin" },
]

// ─── L'espace de travail à deux ───

const quand = (j, h = "10:00") => new Date(`${jour(j)}T${h}:00`).toISOString()
const O = (id, o, j = -3, auteur = "Nino") => ({ id, creeLe: quand(j), auteur, modifieLe: quand(j), modifiePar: auteur, supprimeLe: "", ...o })
let numero = 0
const T = (projet, etape, titre, o = {}) => O(`tdemo${String(++numero).padStart(5, "0")}`, { projet, etape, titre, ordre: String(numero), qui: "", echeance: "", faitLe: "", faitPar: "", ...o })
const fait = (j, par) => ({ faitLe: jour(j), faitPar: par })
const G = "pdemogalet", B = "pdemobollu", V = "pdemovelos", M = "pdemomarmo", C = "pdemopista"
// En prospection (avant le oui), dans les archives, et un ancien projet resté sur « Cadrage » alors que le prospect n'a pas répondu.
const N = "pdemonuage", GF = "pdemograin", FL = "pdemofleurs", PE = "pdemoplume", PD = "pdemopedale", FC = "pdemocolbleu"
const SL = "pdemosouffle", NR = "pdemonuvola", AB = "pdemobrindi"
const { PROSPECTION, VITRINE, COMMANDE } = ETAPES
const SANS_RELANCE_2 = { ...PROSPECTION, Réponse: PROSPECTION.Réponse.slice(0, 1) }
/** Toutes les tâches d'un parcours : les « faites » premières cochées, un jour chacune, la dernière le jour `fin` ; quelques-unes confiées à l'un de vous. */
const parcours = (projet, etapes, faites, par, details = {}, fin = -1) =>
  Object.entries(etapes).flatMap(([etape, titres]) => titres.map((titre) => [etape, titre])).map(([etape, titre], i) =>
    T(projet, etape, titre, { ...(i < faites ? fait(fin + 1 + i - faites, par[i % par.length]) : {}), ...details[titre] }))
const ENVOI = "Envoyer l'e-mail avec le lien de la maquette"
const [R1, R2] = PROSPECTION.Réponse

const espace = {
  projets: [
    O(G, { nom: "Galet Doux céramique", etape: "1", client: "Inès Valmorin", balle: "Martin", balleDepuis: jour(-1), qui: "Les deux", echeance: jour(18), montant: "2800", encaisse: "1120", contact: "Inès · 06 00 00 00 00 · ines@exemple.fr", liens: "Maquette https://www.figma.com\nPhotos du client https://drive.google.com", prospect: "d10", termineLe: "", reponse: "oui", reponseLe: jour(-20), facturation: "forfait", tauxHeure: "60" }, -16),
    O(B, { nom: "Bol Lunaire", etape: "6", client: "Kenji et Louise", balle: "Client", balleDepuis: jour(-6), qui: "Martin", echeance: jour(32), montant: "3200", encaisse: "0", contact: "bonjour@exemple.fr", liens: "", prospect: "d9", termineLe: "", facturation: "forfait", tauxHeure: "60" }, -6, "Martin"),
    O(C, { nom: "Café Pistache · retouches", etape: "", client: "Café Pistache", balle: "Nino", balleDepuis: jour(-2), qui: "Nino", echeance: "", montant: "", encaisse: "", contact: "", liens: "", prospect: "", termineLe: "", facturation: "heure", tauxHeure: "60" }, -20),
    O(M, { nom: "Marmotte Nomade", etape: "1", client: "Salomé Brévent, fondatrice", balle: "Nino", balleDepuis: jour(-1), qui: "Les deux", echeance: "", montant: "4000", encaisse: "", contact: "Salomé Brévent, fondatrice · salome@exemple.fr", liens: "", prospect: "d5", termineLe: "", phase: "prospection" }, -6),
    O(V, { nom: "Twenty Uno : nos réseaux", etape: "1", client: "", balle: "Nino", balleDepuis: jour(0), qui: "Nino", echeance: "", montant: "", encaisse: "", contact: "", liens: "", prospect: "", termineLe: "" }, -2),
    O(N, { nom: "Bloc Nuage", etape: "1", client: "", balle: "Martin", balleDepuis: jour(-5), qui: "Martin", montant: "4500", contact: "", liens: "Maquette https://exemple.fr", prospect: "d7", phase: "prospection" }, -12, "Martin"),
    O(GF, { nom: "Grain Filant — torréfacteur", etape: "1", client: "", balle: "Nino", balleDepuis: jour(0), qui: "Nino", montant: "2400", contact: "", liens: "", prospect: "d2", phase: "prospection" }, -6),
    O(FL, { nom: "Fleurs de Minuit", etape: "1", client: "", balle: "Martin", balleDepuis: jour(-1), qui: "Martin", montant: "2400", contact: "", liens: "", prospect: "d1", phase: "prospection" }, -5, "Martin"),
    O(PE, { nom: "Galerie Plume d'Eau", etape: "1", client: "", balle: "Nino", balleDepuis: jour(-1), qui: "Nino", montant: "1800", contact: "", liens: "", prospect: "d4", phase: "prospection" }, -3),
    O(PD, { nom: "Atelier Pédale Douce", etape: "1", client: "", balle: "Martin", balleDepuis: jour(-9), qui: "Martin", montant: "2000", contact: "", liens: "", prospect: "d12", phase: "prospection" }, -28, "Martin"),
    // Resté sur le parcours « Le client nous contacte » alors qu'il n'a jamais répondu : l'app le remet en prospection à l'ouverture.
    O(FC, { nom: "Fromagerie du Col Bleu", etape: "1", client: "", balle: "Nino", balleDepuis: jour(-4), qui: "Nino", montant: "2400", contact: "", liens: "", prospect: "d6" }, -4),
    O(SL, { nom: "Studio Souffle Lent — yoga", etape: "1", client: "", balle: "Martin", qui: "Martin", montant: "2000", prospect: "d3", phase: "archive", reponse: "non", motif: "Pas le budget", reponseLe: jour(-10) }, -30, "Martin"),
    O(NR, { nom: "Pizzeria Nuvola Rossa", etape: "1", client: "", balle: "Nino", qui: "Nino", montant: "1500", prospect: "d11", phase: "archive", reponse: "sans réponse", motif: "", reponseLe: jour(-8) }, -35),
    O(AB, { nom: "Atelier Brindille", etape: "1", client: "Claire", balle: "Nino", qui: "Nino", montant: "1800", prospect: "", phase: "archive", reponse: "plus tard", motif: jour(60), reponseLe: jour(-4) }, -20),
  ],
  fiches: [O("idemobrindi", { projet: AB, activite: "Papeterie · Chambéry", site: "exemple.fr", instagram: "", siteActuel: "Pas de site, seulement Instagram.", pourquoi: "", aSavoir: "Elle déménage la boutique en mars.", offre: "Site vitrine", angle: "", accroche: "", message: "", relance: "" }, -20)],
  taches: [
    // Galet Doux : vendu, on est en train de livrer.
    ...parcours(G, { ...SANS_RELANCE_2, ...VITRINE }, 14, ["Martin", "Nino"], { "Fixer la date de mise en ligne avec le client": { prevu: "15" }, "Récupérer les textes, les photos et l'accès au nom de domaine": { prevu: "60" }, "Maquettes des autres pages": { qui: "Martin", echeance: jour(0), prevu: "420" }, "Construire les pages": { qui: "Nino", echeance: jour(4), prevu: "600" }, "Tester sur téléphone, tablette et ordinateur, formulaire compris": { qui: "Les deux", prevu: "90" } }),
    T(G, "Livrer", "Shooting des pièces dans l'atelier", { qui: "Nino", echeance: jour(2) }),
    // Confiée par Nino hier : l'agenda la marque « Nouveau » pour Martin.
    O("tdemonouv01", { projet: G, etape: "", titre: "Préparer les visuels de la page d'accueil", ordre: "", qui: "Martin", echeance: jour(3), faitLe: "", faitPar: "" }, -1, "Nino"),
    T(B, "Cadrage", "Appel de cadrage : objectif du site, pages, exemples qu'il aime", fait(-7, "Martin")), T(B, "Cadrage", "Envoyer le devis", fait(-6, "Martin")), T(B, "Cadrage", "Devis signé et acompte encaissé"), T(B, "Contenus", "Récupérer la carte et les photos"), T(B, "Design", "Maquette de l'accueil, ordinateur et téléphone"),
    // Marmotte Nomade : la maquette est prête, il reste à écrire au prospect.
    ...parcours(M, PROSPECTION, 5, ["Nino"], { "Relire le message prêt et l'adapter": { qui: "Martin", echeance: jour(0) }, "Envoyer l'e-mail avec le lien de la maquette": { qui: "Martin", echeance: jour(1) } }),
    T(C, "", "Changer les photos du menu", { qui: "Nino", ...fait(0, "Nino") }), T(C, "", "Mettre à jour les horaires d'hiver", { qui: "Nino", ...fait(-6, "Nino") }), T(C, "", "Ajouter la carte des desserts", { qui: "Nino", echeance: jour(2) }),
    // En prospection : l'e-mail est parti il y a 5 jours, c'est le jour de la première relance.
    ...parcours(N, PROSPECTION, 7, ["Martin", "Nino"], { [R1]: { qui: "Martin", echeance: jour(0) }, [R2]: { qui: "Martin", echeance: jour(7) } }, -5),
    // L'e-mail part ce matin : relances dans 5 et 12 jours.
    ...parcours(GF, PROSPECTION, 7, ["Nino"], { [R1]: { qui: "Nino", echeance: jour(5) }, [R2]: { qui: "Nino", echeance: jour(12) } }, 0),
    ...parcours(FL, PROSPECTION, 6, ["Martin", "Nino"], { [ENVOI]: { qui: "Martin", echeance: jour(0) } }),
    ...parcours(PE, PROSPECTION, 4, ["Nino"], { "Mettre la maquette en ligne sur un lien": { qui: "Nino", echeance: jour(1) } }),
    // Deux relances, toujours rien : l'app demande s'il faut archiver.
    ...parcours(PD, PROSPECTION, 9, ["Martin"], { [ENVOI]: fait(-21, "Martin"), [R1]: fait(-16, "Martin"), [R2]: fait(-9, "Martin") }, -9),
    ...parcours(FC, COMMANDE, 0, ["Nino"]),
    ...parcours(SL, SANS_RELANCE_2, 8, ["Martin"], {}, -12),
    ...parcours(NR, PROSPECTION, 9, ["Nino"], {}, -15),
    ...parcours(AB, PROSPECTION, 7, ["Nino"], {}, -6),
    T(V, "", "Trois posts avant / après pour Instagram", { qui: "Nino", echeance: jour(3) }), T(V, "", "Choisir les projets à montrer", { qui: "Les deux", echeance: jour(1) }),
    T("", "", "Envoyer la facture d'acompte au comptable", { qui: "Martin", echeance: jour(-1) }), T("", "", "Trouver un imprimeur pour les cartes de visite", { qui: "Martin" }), T("", "", "Répondre à la galerie Plume d'Eau", { qui: "Martin", ...fait(0, "Martin") }),
  ],
  temps: [],
  notes: [
    O("ndemobrief1", { projet: G, titre: "Brief Galet Doux", epingle: "1", texte: "# Ce qu'elle veut\nArrêter de gérer les inscriptions aux ateliers par message.\nUn site calme, beaucoup de blanc, ses photos en grand.\n\n# À demander\n- [x] Les dates des ateliers jusqu'à mars\n- [x] Le logo en vectoriel\n- [ ] Les conditions d'annulation\n\n---\n## Sites qu'elle aime\n- https://www.kinfolk.com\n- Les pages produit très simples, une photo par écran" }, -4),
    O("ndemoappel1", { projet: B, titre: "Appel avec Kenji", epingle: "", texte: "Ils refusent 15 tables le samedi soir.\n- [ ] Voir si la réservation peut gérer deux services\n- [ ] Proposer une liste d'attente" }, -6, "Martin"),
    O("ndemoidees1", { projet: "", titre: "Idées pour nous", epingle: "", texte: "- Offrir un mini-audit de 3 lignes à chaque prospect visité\n- Une page « nos tarifs » claire\n- Demander deux contacts à chaque client content" }, -1),
  ],
  agenda: [
    O("ademoappel1", { genre: "rdv", date: jour(0), debut: "16:00", fin: "16:30", titre: "Point maquette avec Inès", qui: "Les deux", projet: G, lieu: "Visio" }),
    O("ademoappel2", { genre: "rdv", date: jour(2), debut: "14:30", fin: "15:30", titre: "RDV Cave des Trois Lunes", qui: "Martin", projet: "", lieu: "Vieille ville, Annecy" }, -1, "Martin"),
    O("ademoappel3", { genre: "rdv", date: jour(1), debut: "10:00", fin: "11:00", titre: "Visio avec Salomé", qui: "Nino", projet: M, lieu: "Visio" }, -1, "Nino"),
    ...[-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4].flatMap((j) => [["Martin", ["ma", "", "mas", "a", "ma"][Math.abs(j) % 5]], ["Nino", ["as", "ma", "s", "ma", ""][Math.abs(j) % 5]]].filter(([, t]) => t).map(([qui, titre]) => O(`ad${qui[0].toLowerCase()}${jour(j).replace(/-/g, "")}`, { genre: "dispo", date: jour(j), qui, titre, debut: "", fin: "", projet: "", lieu: "" }))),
  ],
  fil: [
    O("fdemo00001", { genre: "action", projet: G, texte: "a terminé « Récupérer les textes et les photos »" }, -2),
    O("fdemo00002", { genre: "action", projet: G, texte: "a passé la balle à Martin sur Galet Doux céramique" }, -1),
    O("fdemo00003", { genre: "relais", projet: "", texte: "Les photos d'Inès sont dans le Drive, elles sont superbes.\n\nPour la suite :\n- Galet Doux : tu peux attaquer la maquette de l'accueil\n- Je m'occupe du nom de domaine mercredi" }, -1),
    O("fdemo00004", { genre: "message", projet: G, texte: "Elle préfère le beige au gris pour les fonds de photos." }, -1),
  ],
}

// Le temps passé des deux dernières semaines, et deux timers qui tournent : celui de Martin et celui de Nino.
const idTache = (projet, debut) => espace.taches.find((t) => t.projet === projet && t.titre.startsWith(debut))?.id || ""
const SEANCES = [
  [-9, "Martin", G, "Maquette de l'accueil", "09:30", 150], [-9, "Nino", G, "Récupérer son logo", "14:00", 60], [-8, "Martin", B, "Appel de cadrage", "10:00", 70], [-8, "Nino", V, "Choisir les projets", "15:00", 45],
  [-7, "Martin", B, "Envoyer le devis", "09:15", 95], [-7, "Nino", G, "Récupérer les textes", "11:00", 80], [-6, "Nino", C, "Mettre à jour les horaires", "10:00", 50], [-6, "Martin", G, "Fixer la date", "16:00", 20],
  [-5, "Martin", G, "Maquettes des autres pages", "09:00", 160], [-5, "Nino", G, "Construire les pages", "14:00", 210], [-4, "Martin", G, "Maquettes des autres pages", "09:30", 140], [-4, "Nino", V, "Trois posts", "10:30", 90],
  [-3, "Martin", B, "", "14:00", 110], [-3, "Nino", G, "Construire les pages", "09:00", 180], [-2, "Martin", M, "Analyser son site", "09:30", 75], [-2, "Nino", C, "Changer les photos", "16:00", 40],
  [-1, "Martin", G, "Maquettes des autres pages", "09:30", 125], [-1, "Nino", G, "Construire les pages", "14:00", 160], [-1, "Martin", B, "Devis signé", "15:00", 50], [0, "Nino", C, "Changer les photos", "10:05", 60],
  [0, "Martin", M, "Relire le message prêt", "08:40", 30], [-2, "Nino", V, "Trois posts", "11:00", 45], [-1, "Martin", "", "", "08:30", 25],
  [-10, "Martin", N, "Analyser son site", "09:00", 50], [-8, "Nino", N, "Maquette de l'accueil", "14:00", 140], [-3, "Nino", PE, "Maquette de l'accueil", "10:00", 95],
]
for (const [j, qui, projet, tache, debut, minutes] of SEANCES) {
  const d = new Date(`${jour(j)}T${debut}:00`)
  espace.temps.push(O(`hdemo${String(espace.temps.length + 1).padStart(5, "0")}`, { projet, tache: tache ? idTache(projet, tache) : "", qui, debut: d.toISOString(), fin: new Date(d.getTime() + minutes * 60_000).toISOString(), note: "" }, j, qui))
}
const ilYaMinutes = (n) => new Date(Date.now() - n * 60_000).toISOString()
espace.temps.push(O("hdemoencours1", { projet: G, tache: idTache(G, "Maquettes des autres pages"), qui: "Martin", debut: ilYaMinutes(42), fin: "", note: "" }, 0, "Martin"))
espace.temps.push(O("hdemoencours2", { projet: B, tache: idTache(B, "Devis signé"), qui: "Nino", debut: ilYaMinutes(38), fin: "", note: "" }, 0, "Nino"))

function ecrireDemo({ table, id, valeurs, trace, auteur }) {
  const maintenant = new Date().toISOString()
  let o = espace[table].find((x) => x.id === id)
  if (!o) espace[table].push((o = { id, creeLe: maintenant, auteur, supprimeLe: "" }))
  Object.assign(o, valeurs, { modifieLe: maintenant, modifiePar: auteur })
  const t = trace ? { id: "f" + Math.random().toString(36).slice(2, 12), genre: "action", projet: table === "projets" ? id : o.projet || "", texte: trace, creeLe: maintenant, auteur, modifieLe: maintenant } : null
  if (t) espace.fil.push(t)
  return { ok: true, objet: { ...o }, trace: t }
}
const espaceVisible = () => Object.fromEntries(Object.entries(espace).map(([t, l]) => [t, structuredClone(l.filter((o) => !o.supprimeLe))]))

let reglages = { credits: 19.3, depuis: jour(-9), vu: { Martin: quand(-3), Nino: quand(-3) } }

export const demo = {
  async appeler(action, d) {
    await new Promise((r) => setTimeout(r, 250))
    if (action === "app_lire") return { ok: true, prospects: structuredClone(prospects), todo: structuredClone(todo), journal: structuredClone(journal), consignes: structuredClone(consignes), rappels: structuredClone(rappels), espace: espaceVisible(), reglages: structuredClone(reglages) }
    if (action === "app_ecrire") return { ok: true, resultats: d.lot.map(ecrireDemo) }
    if (action === "app_vu") {
      reglages.vu[d.auteur] = d.date
      return { ok: true }
    }
    if (action === "app_rappel") {
      if (!d.titre || !/^\d{4}-\d{2}-\d{2}$/.test(d.echeance)) return { ok: false, erreur: "titre ou date manquant" }
      const valeurs = { "Titre": d.titre, "Échéance": d.echeance, "Prévenir (jours avant)": d.prevenir, "Note": d.note }
      if (d.id) Object.assign(rappels.find((r) => r.ID === d.id), valeurs)
      else rappels.push({ "ID": "r" + Date.now(), ...valeurs, "Fait le": "", "Créé le": jour(0), "Auteur": d.auteur })
      return { ok: true, rappels: structuredClone(rappels) }
    }
    if (action === "app_rappel_fait") {
      rappels.find((r) => r.ID === d.id)["Fait le"] = d.fait ? jour(0) : ""
      return { ok: true, rappels: structuredClone(rappels) }
    }
    if (action === "app_rappel_supprimer") {
      rappels.splice(rappels.findIndex((r) => r.ID === d.id), 1)
      return { ok: true, rappels: structuredClone(rappels) }
    }
    if (action === "app_noter") {
      const p = prospects.find((x) => x.ID === d.id)
      Object.assign(p, d.valeurs)
      if (d.valeurs.Statut === "Contacté" || d.valeurs.Statut === "Relancé") p["Dernier contact"] = jour(0)
      return { ok: true, prospect: structuredClone(p) }
    }
    if (action === "app_fait") {
      todo.taches[d.index].fait = d.fait
      return { ok: true }
    }
    if (action === "app_retirer") {
      todo.taches[d.index].retire = Boolean(d.retire)
      return { ok: true }
    }
    if (action === "app_consigne") {
      consignes.push({ "ID": "c" + Date.now(), "Date": `${jour(0)} ${new Date().toTimeString().slice(0, 5)}`, "Auteur": d.auteur, "Texte": d.texte, "Statut": "Active", "Lue le": "", "Réponse": "" })
      return { ok: true, consignes: structuredClone(consignes) }
    }
    if (action === "app_consigne_retirer") {
      consignes.find((c) => c.ID === d.id).Statut = "Archivée"
      return { ok: true, consignes: structuredClone(consignes) }
    }
    if (action === "app_credits") {
      reglages = { ...reglages, credits: d.credits, depuis: jour(0) }
      return { ok: true, reglages }
    }
    return { ok: false, erreur: "action inconnue" }
  },
}
