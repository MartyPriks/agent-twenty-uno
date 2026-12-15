// Ce que l'app calcule à partir du tableau et du journal de l'agent.

import { budgetMoyen, ecartJours, lundiDe, maintenantParis } from "./outils.js"

export const BASE = { nom: "Annecy", lat: 45.8992, lng: 6.1294 }

/** Les villes que l'agent parcourt (config.json de l'agent), pour le radar. */
export const VILLES = [["Annecy", 45.8992, 6.1294], ["Rumilly", 45.866, 5.944], ["Thônes", 45.881, 6.325], ["Annemasse", 46.1934, 6.2342], ["Cluses", 46.0606, 6.5794], ["Sallanches", 45.9364, 6.6319], ["Megève", 45.8567, 6.6175], ["Aix-les-Bains", 45.688, 5.915], ["Chambéry", 45.5646, 5.9178], ["Albertville", 45.6755, 6.3925], ["Thonon-les-Bains", 46.3705, 6.4797], ["Évian-les-Bains", 46.4008, 6.5897], ["Chamonix-Mont-Blanc", 45.9237, 6.8694], ["Bourg-Saint-Maurice", 45.6186, 6.7694], ["Grenoble", 45.1885, 5.7245], ["Voiron", 45.3643, 5.5893], ["Bourgoin-Jallieu", 45.586, 5.274], ["Vienne", 45.5254, 4.8746], ["Lyon Presqu'île", 45.7605, 4.8335], ["Lyon Croix-Rousse", 45.7747, 4.8312], ["Lyon Brotteaux Part-Dieu", 45.7658, 4.855], ["Lyon Guillotière", 45.75, 4.844], ["Villeurbanne", 45.7719, 4.8902], ["Villefranche-sur-Saône", 45.9897, 4.7186], ["Bourg-en-Bresse", 46.2052, 5.2255], ["Oyonnax", 46.2561, 5.6556], ["Saint-Étienne", 45.4397, 4.3872], ["Roanne", 46.0365, 4.0682], ["Valence", 44.9334, 4.8924], ["Romans-sur-Isère", 45.0434, 5.0517], ["Montélimar", 44.5581, 4.7509], ["Annonay", 45.2397, 4.6707], ["Aubenas", 44.6203, 4.3897], ["Clermont-Ferrand", 45.7772, 3.087], ["Vichy", 46.1277, 3.4254], ["Moulins", 46.5646, 3.3326], ["Montluçon", 46.3401, 2.6034], ["Aurillac", 44.9264, 2.4397], ["Le Puy-en-Velay", 45.0434, 3.885]]

/** Position en km depuis Annecy (est, nord). */
export function versKm(lat, lng) {
  return { x: (lng - BASE.lng) * Math.cos((BASE.lat * Math.PI) / 180) * 111.32, y: (lat - BASE.lat) * 110.57 }
}

/** Le journal d'aujourd'hui (le dernier, si l'agent a tourné plusieurs fois dans la journée). */
export function journalDuJour(journal, aujourdhui) {
  return journal.filter((j) => j.date === aujourdhui).pop() || null
}
export const dernierJournal = (journal) => journal[journal.length - 1] || null

/** Les jours où l'agent tourne, à 6 h 17 : lundi, mercredi, vendredi (comme dans son workflow GitHub). */
const JOURS_TOURNEE = [1, 3, 5]

/** Quand l'agent repart : « ce matin », « demain matin » ou « mercredi matin ». */
export function prochaineTournee(m = maintenantParis()) {
  const avant = m.heure * 60 + m.minute < 6 * 60 + 17
  if (JOURS_TOURNEE.includes(m.jour) && avant) return "ce matin"
  let dans = 1
  while (!JOURS_TOURNEE.includes((m.jour + dans) % 7)) dans++
  return dans === 1 ? "demain matin" : `${["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"][(m.jour + dans) % 7]} matin`
}

/** Les 20 $ achetés le 4 décembre 2026, moins l'essai de ce jour-là. Sert tant qu'aucun solde n'a été saisi. */
const CREDITS_DEPART = 19.3

/** Ce que l'agent a déjà dépensé aujourd'hui : un solde saisi maintenant en tient déjà compte. */
export const depenseDuJour = (journal) => journal.filter((j) => j.date === maintenantParis().date).reduce((n, j) => n + (Number(j.usd) || 0), 0)

/** Les crédits Claude restants, d'après ce que l'agent a dépensé depuis la dernière recharge. */
export function energie(journal, reglages) {
  const credits = Number(reglages?.credits) || CREDITS_DEPART
  const depuis = reglages?.depuis || "2000-01-01"
  const depense = journal.filter((j) => j.date >= depuis).reduce((n, j) => n + (Number(j.usd) || 0), 0)
  const reste = Math.max(0, credits - depense)
  const recents = journal.slice(-10).map((j) => Number(j.usd) || 0).filter((x) => x > 0)
  // La valeur du milieu : une journée de tests ne fausse pas l'estimation.
  const parMatin = recents.length >= 4 ? [...recents].sort((a, b) => a - b)[Math.floor(recents.length / 2)] : 1.3
  return { credits, depense, reste, pct: credits ? reste / credits : 0, parMatin, matins: Math.floor(reste / parMatin) }
}

/** L'humeur de la mascotte. */
export function etatAgent({ journal, energie: e }) {
  const m = maintenantParis()
  const duJour = journalDuJour(journal, m.date)
  const weekend = m.jour === 0 || m.jour === 6
  const minutes = m.heure * 60 + m.minute
  if (e.pct < 0.12) return { etat: "fatigue", libelle: "À recharger" }
  if (weekend) return { etat: "dort", libelle: "Week-end" }
  if (minutes < 6 * 60 + 15 || minutes >= 22 * 60) return { etat: "dort", libelle: "Dort" }
  if (!duJour && JOURS_TOURNEE.includes(m.jour) && minutes < 7 * 60 + 30) return { etat: "cherche", libelle: "En train de chercher" }
  if (duJour && duJour.prospects?.length) return { etat: "content", libelle: "Tournée finie" }
  return { etat: "eveille", libelle: duJour ? "Tournée finie" : "En pause" }
}

/** Ce que dit la mascotte dans sa bulle. */
export function phraseAgent({ journal, energie: e, prospects, etat }) {
  const m = maintenantParis()
  const duJour = journalDuJour(journal, m.date)
  if (!journal.length) {
    const n = prospects.length
    return n
      ? `J'ai déjà trouvé <b>${n} prospect${n > 1 ? "s" : ""}</b>. Dès ma prochaine tournée de <b>6 h 17</b>, vous verrez ici tout ce que je fais.`
      : "Salut ! Ma première tournée part à <b>6 h 17</b>. Vous verrez ici tout ce que je fais."
  }
  if (etat === "fatigue") return `Il me reste <b>${Math.round(e.pct * 100)} %</b> d'énergie. Pensez à recharger mes crédits Claude, sinon je m'arrête.`
  if (duJour) {
    const n = duJour.prospects?.length || 0
    const meilleur = [...(duJour.prospects || [])].sort((a, b) => b.note - a.note)[0]
    if (!n) return `J'ai regardé <b>${duJour.etapes?.trouves ?? 0} lieux</b> ce matin, mais aucun ne valait le coup. Je retente ${prochaineTournee()}.`
    return `J'ai regardé <b>${duJour.etapes?.trouves ?? 0} lieux</b> ce matin et <b>${n}</b> m'ont plu. Mon préféré : <b>${meilleur.nom}</b> (${meilleur.note}/100).`
  }
  if (etat === "cherche") return "Je suis en pleine tournée… Revenez vers <b>7 h 30</b>, le récap sera prêt."
  const aNoter = prospects.filter((p) => p.statut === "À voir" && !p.avis).length
  if (m.jour === 0 || m.jour === 6) return `C'est le week-end, je recharge mes batteries. Retour <b>lundi à 6 h 17</b>.${aNoter ? ` Il reste ${aNoter} prospect${aNoter > 1 ? "s" : ""} à noter, si vous avez 5 minutes.` : ""}`
  if (etat === "dort") return `Zzz… Je repars ${prochaineTournee()} à <b>6 h 17</b>.`
  return aNoter ? `Il reste <b>${aNoter} prospect${aNoter > 1 ? "s" : ""}</b> à noter. Chaque avis m'aide à mieux choisir.` : `Tout est noté, merci ! Je repars ${prochaineTournee()} à <b>6 h 17</b>.`
}

export const PHRASES_CLIC = [
  "Hé, ça chatouille !",
  "Un « Top » sur un prospect, et je vous en trouve d'autres comme lui.",
  "Écrivez-moi une consigne, je la lis avant ma prochaine tournée.",
  "Je suis fait de velours et de bonnes intentions.",
  "Les « Pas pour nous » m'aident autant que les « Top ».",
  "Psst… Le meilleur moment pour passer voir un commerçant, c'est souvent en milieu d'après-midi.",
]

export const ACTIFS = ["À voir", "Contacté", "Relancé", "RDV", "Devis envoyé"]
export const COLONNES_SUIVI = [
  { nom: "À voir", statuts: ["À voir"] },
  { nom: "Contacté", statuts: ["Contacté", "Relancé"] },
  { nom: "RDV", statuts: ["RDV"] },
  { nom: "Devis envoyé", statuts: ["Devis envoyé"] },
  { nom: "Signé", statuts: ["Signé"] },
]

export const valeurProspect = (p) => p.montant || budgetMoyen(p.budget)

/** Ce qu'une fiche prospect remplit toute seule dans un projet. Le montant est une estimation, tirée de son budget. */
export const projetDepuisProspect = (p) => ({
  nom: p.nom.slice(0, 120),
  client: p.dirigeant.slice(0, 120),
  montant: String(Math.round(valeurProspect(p)) || ""),
  contact: [p.dirigeant, p.telephone, p.email].filter(Boolean).join(" · ").slice(0, 300),
  modele: /boutique|e-commerce|vente en ligne/i.test(p.offre) ? "boutique" : "maquette",
})

export function chiffresSuivi(prospects, aujourdhui) {
  const contactes = prospects.filter((p) => ["Contacté", "Relancé", "RDV", "Devis envoyé", "Signé", "Perdu"].includes(p.statut))
  const reponses = prospects.filter((p) => ["RDV", "Devis envoyé", "Signé"].includes(p.statut))
  const enJeu = prospects.filter((p) => ["RDV", "Devis envoyé"].includes(p.statut))
  const signes = prospects.filter((p) => p.statut === "Signé")
  const lundi = lundiDe(aujourdhui)
  const semaine = prospects.filter((p) => p.dernierContact && p.dernierContact >= lundi)
  return {
    contactes: contactes.length,
    reponses: reponses.length,
    tauxReponse: contactes.length ? reponses.length / contactes.length : 0,
    enJeu: enJeu.reduce((n, p) => n + valeurProspect(p), 0),
    nbEnJeu: enJeu.length,
    signe: signes.reduce((n, p) => n + valeurProspect(p), 0),
    nbSignes: signes.length,
    contactsSemaine: semaine.length,
    rdvSemaine: semaine.filter((p) => ["RDV", "Devis envoyé", "Signé"].includes(p.statut)).length,
  }
}

export function duo(prospects, aujourdhui) {
  const lundi = lundiDe(aujourdhui)
  const pour = (qui) => {
    const siens = prospects.filter((p) => p.qui === qui || p.qui === "Les deux")
    return {
      enCours: siens.filter((p) => ["Contacté", "Relancé", "RDV", "Devis envoyé"].includes(p.statut)).length,
      semaine: siens.filter((p) => p.dernierContact && p.dernierContact >= lundi).length,
      signes: siens.filter((p) => p.statut === "Signé").length,
    }
  }
  return { Martin: pour("Martin"), Nino: pour("Nino") }
}

/** Ce que l'agent apprend de vos avis, par type d'établissement. */
export function gouts(prospects) {
  const parCat = new Map()
  for (const p of prospects) {
    if (!p.avis) continue
    const cle = p.categorie || "Autre"
    const g = parCat.get(cle) || { nom: cle, Top: 0, Bon: 0, Bof: 0, "Pas pour nous": 0, total: 0 }
    g[p.avis] = (g[p.avis] || 0) + 1
    g.total++
    parCat.set(cle, g)
  }
  return [...parCat.values()]
    .map((g) => ({ ...g, score: (g.Top * 2 + g.Bon - g.Bof - g["Pas pour nous"] * 2) / g.total }))
    .sort((a, b) => b.total - a.total || b.score - a.score)
}

export function compteAvis(prospects) {
  const c = { Top: 0, Bon: 0, Bof: 0, "Pas pour nous": 0 }
  for (const p of prospects) if (c[p.avis] !== undefined) c[p.avis]++
  return c
}

export const aNoter = (prospects) => prospects.filter((p) => p.statut === "À voir" && !p.avis)

export function trierProspects(liste) {
  return [...liste].sort((a, b) => (a.date === b.date ? b.note - a.note : a.date < b.date ? 1 : -1))
}

export function relanceDue(p, aujourdhui) {
  return ["Contacté", "Relancé"].includes(p.statut) && p.relanceLe && ecartJours(p.relanceLe, aujourdhui) >= 0
}

// ─── Rappels ─────────────────────────────────────────────────────────────────

/** Les rappels, rangés : en retard, à venir (par date), faits (les plus récents d'abord). `dans` = jours avant l'échéance. */
export function rangerRappels(rappels, aujourdhui) {
  const avecDelai = (rappels || []).map((r) => ({ ...r, dans: ecartJours(aujourdhui, r.echeance), alerte: !r.faitLe && ecartJours(aujourdhui, r.echeance) <= r.prevenir }))
  const parDate = (a, b) => (a.echeance < b.echeance ? -1 : a.echeance > b.echeance ? 1 : 0)
  return {
    retard: avecDelai.filter((r) => !r.faitLe && r.dans < 0).sort(parDate),
    aVenir: avecDelai.filter((r) => !r.faitLe && r.dans >= 0).sort(parDate),
    faits: avecDelai.filter((r) => r.faitLe).sort((a, b) => (a.faitLe < b.faitLe ? 1 : -1)),
  }
}

/** Les rappels que l'agent met dans l'e-mail du matin : en retard, ou à moins de « prévenir » jours. */
export const rappelsDus = (rappels, aujourdhui) => {
  const r = rangerRappels(rappels, aujourdhui)
  return [...r.retard, ...r.aVenir.filter((x) => x.alerte)]
}

/** « en retard de 2 jours », « aujourd'hui », « demain », « dans 6 jours ». */
export function quandRappel(dans) {
  if (dans < 0) return `en retard de ${-dans} jour${dans < -1 ? "s" : ""}`
  if (dans === 0) return "aujourd'hui"
  if (dans === 1) return "demain"
  return `dans ${dans} jours`
}
