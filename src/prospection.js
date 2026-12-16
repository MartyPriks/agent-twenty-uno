// La prospection : tout ce qui se passe avant le oui d'un prospect.
// Un prospect a la même fiche du début à la fin. Sa « phase » dit où il en est :
//   « prospection » (étude, maquette, prise de contact, réponse), vide (le vrai projet, après le oui), « archive » (non, plus tard, sans réponse).
// Les relances sont de vraies tâches, avec une date : elles arrivent toutes seules dans « À ne pas oublier ».

import * as E from "./espace.js"
import { ecartJours, plusJours } from "./outils.js"
import { ETAPES, JOURS_RELANCE, JOURS_SANS_REPONSE, MODELES, RELANCES, TACHE_ENVOI, TITRES } from "./parcours.js"

export const enProspection = (p) => p?.phase === "prospection"
export const estArchive = (p) => p?.phase === "archive"

/** Un jour de semaine : une relance qui tombe un samedi ou un dimanche passe au lundi. */
export function ouvre(date) {
  const j = new Date(`${date}T12:00:00Z`).getUTCDay()
  return j === 6 ? plusJours(date, 2) : j === 0 ? plusJours(date, 1) : date
}

/** Où en est l'attente : l'e-mail, les relances, et le jour où l'app demande quoi faire. Rien tant que l'e-mail n'est pas parti. */
export function attente(espace, p, aujourdhui) {
  const taches = E.tachesDe(espace, p.id)
  const envoi = taches.find((t) => t.titre === TACHE_ENVOI)
  if (!envoi?.faitLe) return null
  const relances = taches.filter((t) => RELANCES.includes(t.titre))
  const prochaine = relances.find((t) => !t.faitLe) || null
  const derniere = relances[relances.length - 1]
  const base = derniere?.faitLe || derniere?.echeance || ouvre(plusJours(envoi.faitLe, JOURS_RELANCE[JOURS_RELANCE.length - 1]))
  // « Encore une semaine » repousse la question : on attend alors jusqu'à reponseLe.
  const demanderLe = [ouvre(plusJours(base, JOURS_SANS_REPONSE)), p.reponseLe || ""].sort().pop()
  return {
    envoi,
    envoiLe: envoi.faitLe,
    jours: ecartJours(envoi.faitLe, aujourdhui),
    relances,
    prochaine,
    aRelancer: prochaine?.echeance && prochaine.echeance <= aujourdhui ? prochaine : null,
    demanderLe,
    demander: !prochaine && aujourdhui >= demanderLe,
  }
}

/** Les dates des relances : J+5 puis J+12 après `jour` (le jour de l'e-mail, ou celui où on rouvre). */
export function poserRelances(espace, p, jour, qui) {
  E.tachesDe(espace, p.id)
    .filter((t) => RELANCES.includes(t.titre) && !t.faitLe)
    .forEach((t, k) => E.ecrire("taches", t.id, { echeance: ouvre(plusJours(jour, JOURS_RELANCE[Math.min(k, JOURS_RELANCE.length - 1)])), ...(t.qui || !qui ? {} : { qui }) }))
}

// ─── Les sorties ─────────────────────────────────────────────────────────────

/** Il a dit oui : les relances pas faites partent, les étapes du vrai projet arrivent à la suite. */
export function oui(espace, p, suite, aujourdhui, montant) {
  E.ecrire("projets", p.id, { phase: "", reponse: "oui", motif: "", reponseLe: aujourdhui, ...(montant !== undefined ? { montant } : {}) }, { trace: `a lancé le projet ${p.nom} : le prospect a dit oui` })
  const taches = E.tachesDe(espace, p.id)
  for (const t of taches) if (RELANCES.includes(t.titre) && !t.faitLe) E.supprimer("taches", t.id)
  let ordre = Math.max(0, ...taches.map((t) => Number(t.ordre) || 0))
  for (const [etape, titres] of Object.entries(MODELES[suite].etapes))
    for (const titre of titres) if (!taches.some((t) => t.titre === titre)) E.ecrire("taches", E.nouvelId("taches"), { projet: p.id, titre, etape, ordre: ++ordre })
}

/** Non, plus tard ou sans réponse : dans les archives, avec la raison. Rien n'est supprimé. */
export function ranger(p, reponse, motif, aujourdhui) {
  const phrase = { non: `a rangé ${p.nom} dans les archives : il a dit non`, "plus tard": `a rangé ${p.nom} dans les archives, à recontacter plus tard`, "sans réponse": `a rangé ${p.nom} dans les archives : pas de réponse` }[reponse]
  E.ecrire("projets", p.id, { phase: "archive", reponse, motif, reponseLe: aujourdhui }, { trace: phrase })
}

/** On le reprend : retour en prospection. Les relances pas faites repartent d'aujourd'hui ; si elles sont toutes faites, on attend une semaine avant de redemander. */
export function rouvrir(espace, p, aujourdhui, moi) {
  E.ecrire("projets", p.id, { phase: "prospection", reponse: "", motif: "", reponseLe: plusJours(aujourdhui, JOURS_SANS_REPONSE) }, { trace: `a repris le prospect ${p.nom}` })
  if (attente(espace, p, aujourdhui)?.prochaine) poserRelances(espace, p, aujourdhui, moi)
}

/** « Encore une semaine » : l'app redemandera dans 7 jours. */
export const attendre = (p, aujourdhui) => E.ecrire("projets", p.id, { reponseLe: plusJours(aujourdhui, JOURS_SANS_REPONSE) }, { trace: `attend encore une semaine la réponse de ${p.nom}` })

// ─── Les projets d'avant ─────────────────────────────────────────────────────

const AVANT_LE_OUI = new Set(Object.values(ETAPES.PROSPECTION).flat())

/** Les projets d'avant qui sont encore des prospects : reliés à un prospect, pas vendus, et rien de fait après la prise de contact. */
export function aConvertir(espace, prospects) {
  return espace.projets.filter((p) => {
    if (p.phase || p.reponse || p.termineLe) return false
    const agent = prospects.find((x) => x.id === p.prospect)
    if (!agent && !E.ficheDe(espace, p.id)) return false
    if (agent && ["RDV", "Devis envoyé", "Signé"].includes(agent.statut)) return false
    if (E.estVendu(p, prospects) || E.niveau(p, espace) >= 5) return false
    return E.tachesDe(espace, p.id).every((t) => !t.faitLe || AVANT_LE_OUI.has(t.titre) || !TITRES.has(t.titre))
  })
}

/** Remet un projet en prospection : le parcours de prospection, en gardant ce qui est fait. Si l'e-mail est parti, les relances prennent leur date. */
export function convertir(espace, p, trace = "") {
  E.ecrire("projets", p.id, { phase: "prospection", reponse: "", motif: "", reponseLe: "" }, { trace })
  E.changerParcours(espace, p.id, "prospection", "")
  const envoi = E.tachesDe(espace, p.id).find((t) => t.titre === TACHE_ENVOI && t.faitLe)
  if (envoi) poserRelances(espace, p, envoi.faitLe, envoi.faitPar)
}

// ─── Annuler ─────────────────────────────────────────────────────────────────

const CHAMPS_P = ["phase", "reponse", "motif", "reponseLe", "montant"]
const CHAMPS_T = ["etape", "ordre", "echeance", "qui"]

/** Une photo de projets et de leurs tâches, pour tout remettre comme avant. */
export const photo = (espace, ids) => ({
  projets: espace.projets.filter((p) => ids.includes(p.id)).map((p) => ({ ...p })),
  taches: espace.taches.filter((t) => ids.includes(t.projet)).map((t) => ({ ...t })),
})
export function revenir(espace, ph) {
  const ids = ph.projets.map((p) => p.id)
  const avant = new Set(ph.taches.map((t) => t.id))
  for (const t of espace.taches.filter((x) => ids.includes(x.projet) && !avant.has(x.id))) E.supprimer("taches", t.id)
  for (const t of ph.taches) {
    const ici = espace.taches.find((x) => x.id === t.id)
    if (!ici) E.restaurer("taches", t)
    const v = Object.fromEntries(CHAMPS_T.filter((c) => (ici?.[c] || "") !== (t[c] || "")).map((c) => [c, t[c] || ""]))
    if (ici && Object.keys(v).length) E.ecrire("taches", t.id, v)
  }
  for (const p of ph.projets) E.ecrire("projets", p.id, Object.fromEntries(CHAMPS_P.map((c) => [c, p[c] || ""])))
}

// ─── Les chiffres ────────────────────────────────────────────────────────────

/** Les 30 derniers jours : maquettes envoyées, réponses, oui, et les relances du jour. */
export function chiffres(espace, aujourdhui) {
  const depuis = plusJours(aujourdhui, -30)
  const ids = new Set(espace.taches.filter((t) => t.titre === TACHE_ENVOI && t.faitLe >= depuis).map((t) => t.projet))
  const projets = espace.projets.filter((p) => ids.has(p.id))
  const combien = (r) => projets.filter((p) => p.reponse === r).length
  const prospects = espace.projets.filter(enProspection).map((p) => attente(espace, p, aujourdhui)).filter(Boolean)
  return {
    envoyes: projets.length,
    reponses: projets.filter((p) => ["oui", "non", "plus tard"].includes(p.reponse)).length,
    oui: combien("oui"),
    non: combien("non"),
    sansReponse: combien("sans réponse"),
    aRelancer: prospects.filter((a) => a.aRelancer).length,
    aDecider: prospects.filter((a) => a.demander).length,
  }
}

/** Les prospects sans réponse après toutes les relances : l'app demande quoi faire. */
export const aDecider = (espace, aujourdhui) => espace.projets.filter((p) => enProspection(p) && attente(espace, p, aujourdhui)?.demander)

/** Au oui : vitrine ou boutique, deviné d'après ce que l'agent ou vous avez noté. */
export function suiteDevinee(espace, p, prospects) {
  const texte = [prospects.find((x) => x.id === p.prospect)?.offre, E.ficheDe(espace, p.id)?.offre].join(" ")
  return /boutique|e-commerce|vente en ligne|shop/i.test(texte) ? "boutique" : "vitrine"
}
