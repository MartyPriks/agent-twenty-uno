// Le temps passé. Chaque ligne de la table « temps » est une séance : qui, sur quel projet et quelle tâche, de quand à quand.
// Une séance sans fin, c'est un timer qui tourne. Un seul timer par personne : lancé sur l'ordi, il s'arrête sur le téléphone.

import * as E from "./espace.js"
import { jourParis } from "./outils.js"

export const MIN = 60_000
export const H = 3_600_000

// ─── Les réglages de chacun, gardés sur l'appareil ───────────────────────────

const CLE_REGLAGES = "agent-temps"
export const REGLAGES_DEFAUT = { demander: true, prevenir: 3, focus: 25, pause: 5, sessions: 4, arrondi: 0, son: true, voirAutre: true }
export function reglages() {
  try {
    return { ...REGLAGES_DEFAUT, ...JSON.parse(localStorage.getItem(CLE_REGLAGES) || "{}") }
  } catch {
    return { ...REGLAGES_DEFAUT }
  }
}
export const regler = (cle, valeur) => localStorage.setItem(CLE_REGLAGES, JSON.stringify({ ...reglages(), [cle]: valeur }))

// La session en cours sur cet appareil : le temps déjà passé avant une pause, et la pause elle-même.
const CLE_SESSION = "agent-temps-session"
export function session() {
  try {
    return JSON.parse(localStorage.getItem(CLE_SESSION) || "null")
  } catch {
    return null
  }
}
export const garderSession = (o) => (o ? localStorage.setItem(CLE_SESSION, JSON.stringify(o)) : localStorage.removeItem(CLE_SESSION))
/** Le temps de la session avant cette séance (les morceaux d'avant la pause). */
export const cumulDe = (x) => {
  const ses = session()
  return x && ses && ses.entree === x.id ? Number(ses.cumul) || 0 : 0
}

// ─── Durées et heures ────────────────────────────────────────────────────────

/** La durée d'une séance, en millisecondes. Celle qui tourne compte jusqu'à maintenant. */
export const duree = (x, maintenant = Date.now()) => Math.max(0, (x.fin ? Date.parse(x.fin) : maintenant) - Date.parse(x.debut)) || 0
export const total = (liste, maintenant = Date.now()) => liste.reduce((n, x) => n + duree(x, maintenant), 0)

/** « 45 min », « 2 h », « 2 h 05 ». */
export function hm(ms) {
  const m = Math.round(ms / MIN)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  const r = m % 60
  return r ? `${h} h ${String(r).padStart(2, "0")}` : `${h} h`
}
/** Le chiffre qui tourne : « 42:18 », puis « 1:42:18 ». */
export function chrono(ms) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const x = String(s % 60).padStart(2, "0")
  return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`
}
/** « 1 h 30 », « 1h30 », « 1:30 », « 90 », « 45 min », « 2 h » : en minutes (0 si rien de lisible). */
export function lireDuree(texte) {
  const t = String(texte || "").toLowerCase().replace(",", ".").replace(/\s+/g, " ").trim()
  let m = t.match(/^(\d+(?:\.\d+)?) ?h(?:eures?)? ?(\d{1,2})? ?(?:min)?$/)
  if (m) return Math.round(Number(m[1]) * 60 + Number(m[2] || 0))
  m = t.match(/^(\d+):(\d{1,2})$/)
  if (m) return Number(m[1]) * 60 + Number(m[2])
  m = t.match(/^(\d+) ?(?:min|mn|m|minutes?)?$/)
  return m ? Number(m[1]) : 0
}
const fmtHeure = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" })
/** « 09:12 », à l'heure de Paris. */
export const heure = (iso) => (iso ? fmtHeure.format(new Date(iso)) : "")
/** Le jour d'une séance (celui où elle a commencé), à Paris. */
export const jourDe = (iso) => jourParis(new Date(iso))

// ─── Ce qu'on lit dans les données ───────────────────────────────────────────

const lignes = (espace) => espace?.temps || []
/** Le timer qui tourne pour cette personne (le plus récent s'il y en a deux). */
export const enCours = (espace, qui) => lignes(espace).filter((x) => x.qui === qui && !x.fin).sort((a, b) => (a.debut < b.debut ? 1 : -1))[0] || null
/** Un projet est suivi tant qu'on n'a pas coupé le suivi. */
export const suivi = (p) => Boolean(p) && p.suiviTemps !== "non"
export const deTache = (espace, id) => lignes(espace).filter((x) => x.tache === id)
export const deProjet = (espace, id) => lignes(espace).filter((x) => x.projet === id)
/** Les séances commencées entre deux jours (compris). */
export const entre = (espace, de, a) => lignes(espace).filter((x) => {
  const j = jourDe(x.debut)
  return j >= de && j <= a
})
/** Le temps prévu (minutes) d'une liste de tâches, en millisecondes. */
export const prevuDe = (taches) => taches.reduce((n, t) => n + (Number(t.prevu) || 0), 0) * MIN

/** Tout ce qu'il faut savoir du temps d'un projet : passé, par qui, prévu, et ce que ça rapporte de l'heure. */
export function bilan(espace, p, maintenant = Date.now()) {
  const l = deProjet(espace, p.id)
  const passe = total(l, maintenant)
  const parQui = { Martin: total(l.filter((x) => x.qui === "Martin"), maintenant), Nino: total(l.filter((x) => x.qui === "Nino"), maintenant) }
  const prevues = E.tachesDe(espace, p.id).filter((t) => Number(t.prevu) > 0)
  const prevu = prevuDe(prevues)
  // Prévu contre réel : seulement sur les tâches qui ont un temps prévu.
  const ids = new Set(prevues.map((t) => t.id))
  const surPrevu = total(l.filter((x) => ids.has(x.tache)), maintenant)
  const heure = p.facturation === "heure"
  const taux = Number(p.tauxHeure) || 0
  const montant = Number(p.montant) || 0
  // Le vrai prix à l'heure n'a de sens qu'au forfait, avec un prix et au moins un quart d'heure de travail.
  const prixHeure = !heure && montant && passe >= 15 * MIN ? montant / (passe / H) : 0
  // L'objectif au forfait donne un budget d'heures : 2 400 € à 60 €/h, c'est 40 h.
  const budget = !heure && montant && taux ? (montant / taux) * H : 0
  return { l, passe, parQui, prevu, surPrevu, heure, taux, montant, prixHeure, budget }
}

/** « 06:30 » → l'instant ISO, pour un jour « aaaa-mm-jj » à l'heure de l'appareil. */
export const instant = (jour, hhmm) => new Date(`${jour}T${hhmm || "00:00"}:00`).toISOString()
/** Pour un champ date-heure : « 2026-12-16T18:30 », à l'heure de l'appareil. */
export function pourChamp(ms) {
  const d = new Date(ms)
  const z = (n) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`
}
