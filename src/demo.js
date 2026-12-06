// Données fictives pour voir l'app sans tableau (adresse de l'app suivie de « ?demo »).
// Tous les noms sont inventés.

import { jourParis } from "./outils.js"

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
  "Quand": o.quand || "Mardi ou mercredi, en fin de matinée", "E-mail": o.email || "", "Téléphone": "", "Instagram": o.insta || "",
  "Dirigeant": "", "Accroche": o.accroche || "Une idée pour votre site", "Message": o.message ||
    "Bonjour,\n\nNous sommes Martin et Nino, un petit studio web à Annecy. En passant sur votre site, on a remarqué qu'il n'était pas très à l'aise sur mobile, alors que la plupart de vos clients vous cherchent depuis leur téléphone.\n\nOn aimerait vous montrer en 15 minutes ce qu'on pourrait faire.\n\nMartin & Nino",
  "Relance": "", "Site": "https://exemple.fr", "Google Maps": "https://maps.google.com", "Sources": "", "Notes": o.notes || "",
  "Qui": o.qui || "", "Montant (€)": o.montant || "",
})

const prospects = [
  P({ id: "d1", date: jour(0), note: 88, nom: "Fleurs de Minuit", cat: "Fleuriste", ville: "Annecy", km: 2, pourquoi: "Site Wix de 2017, illisible sur téléphone, pas de commande en ligne alors que les bouquets du jour partent vite sur Instagram (4 200 abonnés).", offre: "Site vitrine avec commande de bouquets", budget: "1 500–3 500 €", angle: "Leur Instagram est superbe, leur site ne lui ressemble pas.", site: "Wix · pas adapté au mobile · © 2017", avisG: "4,8 ★ (212 avis)", canal: "Sur place", quand: "Mardi, 14h–16h, moment calme" }),
  P({ id: "d2", date: jour(0), note: 82, nom: "Grain Filant — torréfacteur", cat: "Torréfacteur", ville: "Chambéry", km: 46, pourquoi: "Torréfaction artisanale qui vend en boutique et aux restaurants, mais rien en ligne. Leur page Facebook annonce une box mensuelle.", offre: "Petit e-commerce avec abonnement", budget: "à partir de 4 000 €", angle: "Leur box mensuelle mérite un vrai abonnement en ligne.", site: "Pas de vrai site : page Facebook", avisG: "4,9 ★ (96 avis)", insta: "https://instagram.com" }),
  P({ id: "d3", date: jour(0), note: 76, nom: "Studio Souffle Lent — yoga", cat: "Studio de yoga", ville: "Aix-les-Bains", km: 31, pourquoi: "Planning en PDF, réservations par SMS. Trois profs, cours complets le soir.", offre: "Site avec planning filtrable et réservation", budget: "3 500–6 000 €", angle: "Un planning clair et la réservation en ligne, sans SMS.", avisG: "5,0 ★ (58 avis)" }),
  P({ id: "d4", date: jour(0), note: 71, nom: "Galerie Plume d'Eau", cat: "Galerie d'art", ville: "Talloires", km: 13, pourquoi: "Galerie ouverte en mai, seulement une page Instagram. Expositions qui changent chaque mois.", offre: "Site vitrine avec agenda des expositions", budget: "1 500–3 500 €", angle: "Une nouvelle galerie qui n'a pas encore de site.", source: "Veille web" }),
  P({ id: "d5", date: jour(-1), note: 84, nom: "Marmotte Nomade", cat: "Marque de vêtements", ville: "Grenoble", km: 89, pourquoi: "Jeune marque de vêtements outdoor lancée sur Ulule (312 contributeurs). Boutique Shopify par défaut, sans identité.", offre: "Boutique en ligne sur mesure", budget: "à partir de 4 000 €", angle: "La campagne a prouvé l'intérêt, la boutique doit suivre.", source: "Veille web", avis: "Top", qui: "Nino" }),
  P({ id: "d6", date: jour(-1), note: 69, nom: "Fromagerie du Col Bleu", cat: "Fromagerie", ville: "Thônes", km: 14, pourquoi: "Site de 2014, horaires faux sur Google, pas de click & collect.", offre: "Refonte du site vitrine", budget: "1 500–3 500 €", angle: "Leurs horaires faux leur coûtent des clients.", avis: "Bon" }),
  P({ id: "d7", date: jour(-3), note: 79, nom: "Bloc Nuage", cat: "Salle d'escalade", ville: "Annemasse", km: 38, pourquoi: "Ouverture d'une deuxième salle annoncée, site très lent (31/100 sur mobile).", offre: "Site multi-salles avec réservation", budget: "3 500–6 000 €", angle: "La deuxième salle est le bon moment pour refaire le site.", statut: "Contacté", contact: jour(-2), avis: "Top", qui: "Martin" }),
  P({ id: "d8", date: jour(-4), note: 73, nom: "Cave des Trois Lunes", cat: "Caviste", ville: "Annecy", km: 1, pourquoi: "Dégustations le jeudi annoncées seulement en vitrine.", offre: "Site vitrine avec agenda", budget: "1 500–3 500 €", angle: "Remplir leurs dégustations du jeudi.", statut: "RDV", contact: jour(-3), avis: "Bon", qui: "Les deux" }),
  P({ id: "d9", date: jour(-6), note: 81, nom: "Bol Lunaire — ramen", cat: "Restaurant", ville: "Lyon Croix-Rousse", km: 112, pourquoi: "Carte en photo floue, pas de réservation.", offre: "Site vitrine avec réservation", budget: "1 500–3 500 €", angle: "Leur file d'attente dit tout.", statut: "Devis envoyé", contact: jour(-5), avis: "Top", qui: "Martin", montant: 3200 }),
  P({ id: "d10", date: jour(-8), note: 86, nom: "Galet Doux céramique", cat: "Céramiste", ville: "Annecy", km: 3, pourquoi: "Ateliers complets des semaines à l'avance, inscriptions par message.", offre: "Site avec réservation d'ateliers", budget: "1 500–3 500 €", angle: "Arrêter de gérer les inscriptions à la main.", statut: "Signé", contact: jour(-7), avis: "Top", qui: "Nino", montant: 2800 }),
  P({ id: "d11", date: jour(-9), note: 62, nom: "Pizzeria Nuvola Rossa", cat: "Restaurant", ville: "Rumilly", km: 17, pourquoi: "Site correct mais carte périmée.", offre: "Mise à jour", budget: "1 500 €", angle: "", statut: "Perdu", contact: jour(-8), avis: "Pas pour nous", qui: "Martin", notes: "Le site est déjà fait par un proche." }),
  P({ id: "d12", date: jour(-2), note: 74, nom: "Atelier Pédale Douce", cat: "Atelier vélo", ville: "Seynod", km: 5, pourquoi: "Réparations sur rendez-vous par téléphone uniquement.", offre: "Site avec prise de rendez-vous", budget: "1 500–3 500 €", angle: "Libérer leur téléphone.", statut: "Contacté", contact: jour(-1), avis: "Bon", qui: "Nino" }),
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
    { index: 2, fait: false, moment: "Dans la journée", action: "Relancer Bloc Nuage", canal: "E-mail", duree: "5 min", angle: "", message: "Bonjour, je me permets de revenir vers vous…", contact: "", lien: "" },
    { index: 3, fait: false, moment: "En fin de journée", action: "Écrire sur Instagram à Galerie Plume d'Eau", canal: "Instagram", duree: "5 min", angle: "", message: "", contact: "", lien: "" },
  ],
}

const rappels = [
  { "ID": "r1", "Titre": "Renouveler le nom de domaine de Galet Doux", "Échéance": jour(-2), "Prévenir (jours avant)": 14, "Note": "Chez le registraire du client : vérifier que le renouvellement automatique est bien actif.", "Fait le": "", "Créé le": `${jour(-40)} 10:12`, "Auteur": "Nino" },
  { "ID": "r2", "Titre": "Envoyer la facture de solde à Bol Lunaire", "Échéance": jour(4), "Prévenir (jours avant)": 7, "Note": "", "Fait le": "", "Créé le": `${jour(-6)} 17:30`, "Auteur": "Martin" },
  { "ID": "r3", "Titre": "Renouveler le jeton d'accès GitHub", "Échéance": jour(90), "Prévenir (jours avant)": 10, "Note": "Le régénérer sur https://github.com/settings/tokens avec la même note et le même droit.", "Fait le": "", "Créé le": `${jour(0)} 11:02`, "Auteur": "Martin" },
  { "ID": "r4", "Titre": "Payer l'hébergement du site de Fleurs de Minuit", "Échéance": jour(-12), "Prévenir (jours avant)": 7, "Note": "", "Fait le": jour(-13), "Créé le": `${jour(-30)} 09:40`, "Auteur": "Martin" },
]

let reglages = { credits: 19.3, depuis: jour(-9) }

export const demo = {
  async appeler(action, d) {
    await new Promise((r) => setTimeout(r, 250))
    if (action === "app_lire") return { ok: true, prospects: structuredClone(prospects), todo: structuredClone(todo), journal: structuredClone(journal), consignes: structuredClone(consignes), rappels: structuredClone(rappels), reglages }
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
    if (action === "app_consigne") {
      consignes.push({ "ID": "c" + Date.now(), "Date": `${jour(0)} ${new Date().toTimeString().slice(0, 5)}`, "Auteur": d.auteur, "Texte": d.texte, "Statut": "Active", "Lue le": "", "Réponse": "" })
      return { ok: true, consignes: structuredClone(consignes) }
    }
    if (action === "app_consigne_retirer") {
      consignes.find((c) => c.ID === d.id).Statut = "Archivée"
      return { ok: true, consignes: structuredClone(consignes) }
    }
    if (action === "app_credits") {
      reglages = { credits: d.credits, depuis: jour(0) }
      return { ok: true, reglages }
    }
    return { ok: false, erreur: "action inconnue" }
  },
}
