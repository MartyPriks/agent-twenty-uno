// L'espace de travail à deux : projets, tâches, notes, agenda et fil.
// Tout s'affiche tout de suite, puis part vers le tableau dans l'ordre. Sans réseau, rien n'est perdu :
// les changements attendent dans l'appareil et partent dès que possible.

import * as api from "./api.js"
import { ecartJours, lundiDe, plusJours } from "./outils.js"
import { MODELES, PALIERS, TACHE_VENDU, TITRES } from "./parcours.js"

export { MODELES }

export const TABLES = ["projets", "taches", "notes", "agenda", "fil", "fiches", "temps"]
const PREFIXE = { projets: "p", taches: "t", notes: "n", agenda: "a", fil: "f", temps: "h" }

export function nouvelId(table) {
  const hasard = crypto.getRandomValues(new Uint8Array(10))
  return PREFIXE[table] + [...hasard].map((x) => "abcdefghijklmnopqrstuvwxyz0123456789"[x % 36]).join("")
}

// ─── La file d'envoi ─────────────────────────────────────────────────────────

const CLE_FILE = "agent-file"
let file = []
let enVol = [] // ce qui est en train de partir
let minuteur = 0
let envois = 0 // combien de changements sont déjà arrivés au tableau
let outils = { donnees: () => null, moi: () => "", etat() {}, toast() {}, conflit() {} }

export function brancher(o) {
  outils = o
  if (!api.estDemo()) {
    try {
      file = JSON.parse(localStorage.getItem(CLE_FILE) || "[]")
    } catch {
      file = []
    }
  }
  addEventListener("online", () => vider())
}
const garder = () => {
  if (!api.estDemo()) localStorage.setItem(CLE_FILE, JSON.stringify(file))
}
export const enAttente = () => file.length
export const nombreEnvois = () => envois

function appliquer(espace, op) {
  const liste = (espace[op.table] ||= [])
  let o = liste.find((x) => x.id === op.id)
  if (!o) {
    o = { id: op.id, creeLe: op.quand, auteur: op.auteur, modifieLe: "" }
    liste.push(o)
  }
  for (const [k, v] of Object.entries(op.valeurs)) o[k] = String(v ?? "")
  o.modifiePar = op.auteur
  if (op.valeurs.supprimeLe) espace[op.table] = liste.filter((x) => x.id !== op.id)
  return o
}

/** Les données fraîches du tableau, plus ce qui n'est pas encore parti. */
export function rejouer(espace) {
  for (const op of file) appliquer(espace, op)
  return espace
}

/** Crée ou modifie un objet. `trace` : la phrase qui s'ajoute au fil pour l'autre (« a terminé … »). */
export function ecrire(table, id, valeurs, { trace = "" } = {}) {
  const espace = outils.donnees()?.espace
  if (!espace) return null
  const avant = espace[table].find((x) => x.id === id)
  const op = { table, id, valeurs, trace, base: table === "notes" && avant ? avant.modifieLe : "", auteur: outils.moi(), quand: new Date().toISOString() }
  const objet = appliquer(espace, op)
  // Une note qu'on tape : on regroupe les enregistrements qui attendent encore.
  const dernier = file[file.length - 1]
  if (dernier && !enVol.includes(dernier) && dernier.table === table && dernier.id === id && dernier.auteur === op.auteur && !(dernier.trace && trace) && !("supprimeLe" in valeurs) && !("supprimeLe" in dernier.valeurs)) {
    Object.assign(dernier.valeurs, valeurs)
    dernier.trace ||= trace
  } else file.push(op)
  garder()
  // Au prochain tour : un projet et ses vingt tâches partent ensemble.
  clearTimeout(minuteur)
  minuteur = setTimeout(vider, 60)
  return objet
}

export const supprimer = (table, id, trace) => ecrire(table, id, { supprimeLe: "1" }, { trace })

/** Annule une suppression : l'objet revient tel qu'il était. */
export function restaurer(table, o) {
  const espace = outils.donnees()?.espace
  if (!espace) return
  if (!espace[table].some((x) => x.id === o.id)) espace[table].push(o)
  ecrire(table, o.id, { supprimeLe: "" })
}

async function vider() {
  if (enVol.length || !file.length) return
  clearTimeout(minuteur)
  enVol = file.slice(0, 30)
  let resultats
  try {
    resultats = await api.ecrireObjets(enVol)
  } catch (e) {
    enVol = []
    outils.etat()
    minuteur = setTimeout(vider, 12_000)
    return
  }
  const envoyes = enVol
  enVol = []
  file.splice(0, envoyes.length)
  envois += envoyes.length
  envoyes.forEach((op, i) => recevoir(op, resultats[i] || { ok: false, erreur: "pas de réponse" }))
  garder()
  outils.etat()
  vider()
}

function recevoir(op, r) {
  const espace = outils.donnees()?.espace
  if (!r.ok) return outils.toast(`Pas enregistré : ${r.erreur}`)
  if (!espace) return
  const suivants = file.filter((x) => x.table === op.table && x.id === op.id)
  if (r.conflit) {
    // L'autre a changé la même note entre-temps : on garde les deux, rien n'est écrasé.
    for (const x of suivants) file.splice(file.indexOf(x), 1)
    const mien = Object.assign({}, op.valeurs, ...suivants.map((x) => x.valeurs))
    const i = espace[op.table].findIndex((x) => x.id === op.id)
    if (i >= 0) espace[op.table][i] = r.objet
    outils.conflit(r.objet, mien)
    return
  }
  const o = espace[op.table].find((x) => x.id === op.id)
  if (o) {
    if (!suivants.length) Object.assign(o, r.objet)
    else o.modifieLe = r.objet.modifieLe
  }
  if (r.trace) espace.fil.push(r.trace)
  for (const x of suivants) if (x.base) x.base = r.objet.modifieLe
}

// ─── Projets ─────────────────────────────────────────────────────────────────

/** Où en est la vente, de 1 (prospect choisi) à 6 (vendu), lu dans les étapes cochées. Sert aux chiffres de la page Projets. */
export function niveauCalcule(a) {
  let n = 1
  for (const e of a.etapes) {
    const p = PALIERS[e.nom]
    if (p && (p[1] === "fini" ? e.faites === e.total : e.faites > 0)) n = Math.max(n, p[0])
  }
  if (a.taches.some((t) => t.faitLe && t.titre === TACHE_VENDU)) n = 6
  return n
}
/** Les anciens projets gardent leurs jalons cochés à la main : on prend le plus avancé des deux. */
export const niveau = (p, espace = outils.donnees()?.espace) => Math.max(jalonsFaits(p), espace ? niveauCalcule(avancement(espace, p.id)) : 0)

/** Avant les parcours, l'avancement d'un site se cochait à la main : six jalons, du choix du prospect à la vente.
 *  Le nombre de jalons franchis reste dans le champ « etape » du projet : un ancien projet ne recule jamais. */
export const JALONS = [
  "Prospect sélectionné pour développement",
  "Charte graphique récupérée, triée ou créée",
  "Site internet V1 développé (desktop + mobile)",
  "Site envoyé au client par mail",
  "Le client a répondu à l'e-mail",
  "Le site est vendu",
]
export const jalonsFaits = (p) => Math.min(JALONS.length, Math.max(0, Math.floor(Number(p.etape) || 0)))

/** Crée un projet et, d'un coup, toutes les tâches de son parcours. */
export function creerProjet({ nom, client = "", montant = "", contact = "", prospect = "", modele = "prospection", reponse = "" }, moi, aujourdhui) {
  const id = nouvelId("projets")
  // Un prospect commence « en prospection » : le vrai projet démarre à son oui.
  const phase = modele === "prospection" ? "prospection" : ""
  ecrire("projets", id, { nom, client, montant, contact, prospect, etape: "1", balle: moi, balleDepuis: aujourdhui, qui: "Les deux", phase, ...(reponse ? { reponse, reponseLe: aujourdhui } : {}) }, { trace: phase ? `a ajouté le prospect ${nom}` : `a créé le projet ${nom}` })
  let ordre = 0
  for (const [etape, taches] of Object.entries(MODELES[modele].etapes)) for (const titre of taches) ecrire("taches", nouvelId("taches"), { projet: id, titre, etape, ordre: ++ordre })
  return id
}

/** En cours : ni terminés, ni rangés dans les archives (les prospects en prospection comptent). */
export const projetsActifs = (espace) => [...espace.projets].filter((p) => !p.termineLe && p.phase !== "archive").sort((a, b) => (a.echeance || "9") < (b.echeance || "9") ? -1 : (a.echeance || "9") > (b.echeance || "9") ? 1 : a.creeLe < b.creeLe ? -1 : 1)

const rang = (t) => Number(t.ordre) || 9999
const parOrdre = (a, b) => rang(a) - rang(b) || (a.creeLe < b.creeLe ? -1 : 1)
export const tachesDe = (espace, projet) => espace.taches.filter((t) => t.projet === projet).sort(parOrdre)

/** L'avancement, calculé à partir des tâches cochées : rien à mettre à jour à la main.
 *  Chaque projet a ses propres étapes : le nom écrit dans ses tâches, dans l'ordre des tâches. Les tâches sans étape restent à part. */
export function avancement(espace, projet) {
  const taches = tachesDe(espace, projet)
  const noms = [...new Set(taches.map((t) => t.etape).filter(Boolean))]
  const etapes = noms.map((nom) => {
    const t = taches.filter((x) => x.etape === nom)
    return { nom, taches: t, total: t.length, faites: t.filter((x) => x.faitLe).length, debut: rang(t[0]), fin: Math.max(...t.map(rang)) }
  })
  const autres = taches.filter((t) => !t.etape)
  const reste = taches.filter((t) => !t.faitLe)
  const encours = etapes.find((e) => e.faites < e.total)
  const prochaine = encours?.taches.find((t) => !t.faitLe) || reste[0] || null
  return { taches, etapes, autres, encours, faites: taches.length - reste.length, total: taches.length, prochaine, reste }
}

/** Les étapes à montrer : celles des tâches, plus celles qu'on vient d'ajouter et qui attendent leur première tâche. */
export function etapesAvec(a, vides = []) {
  const neuves = vides.filter((v) => !a.etapes.some((e) => e.nom === v.nom)).map((v) => ({ nom: v.nom, taches: [], total: 0, faites: 0, debut: v.ordre, fin: v.ordre, neuve: true }))
  return [...a.etapes, ...neuves].sort((x, y) => x.debut - y.debut)
}

/** La place juste après l'étape « nom » (ou après la dernière), avant la suivante : pour une tâche en fin d'étape ou une nouvelle étape. */
export function rangApres(liste, nom = "") {
  const i = nom ? liste.findIndex((e) => e.nom === nom) : liste.length - 1
  if (i < 0) return 1
  const fin = liste[i].fin
  const suivante = liste[i + 1]?.debut
  return suivante > fin ? (fin + suivante) / 2 : fin + 1
}

/** Passe un projet sur un autre parcours. Les tâches écrites d'avance et pas encore faites sont remplacées
 *  (celles que le nouveau parcours a aussi restent, avec leur date et qui s'en occupe) ;
 *  celles déjà faites et celles ajoutées à la main restent (dans « Autres tâches » si leur étape n'existe plus). */
export function changerParcours(espace, projet, modele, trace) {
  const etapes = MODELES[modele].etapes
  const titres = new Set(Object.values(etapes).flat())
  let phrase = trace
  const dire = () => [phrase, (phrase = "")][0]
  const gardees = []
  for (const t of tachesDe(espace, projet)) {
    if (!t.faitLe && TITRES.has(t.titre) && !titres.has(t.titre)) supprimer("taches", t.id, dire())
    else gardees.push(t)
  }
  const placees = new Set()
  let ordre = 0
  for (const [etape, titres] of Object.entries(etapes)) {
    for (const titre of titres) {
      const deja = gardees.find((t) => t.titre === titre && !placees.has(t))
      if (deja) placees.add(deja) && ecrire("taches", deja.id, { etape, ordre: ++ordre }, { trace: dire() })
      else ecrire("taches", nouvelId("taches"), { projet, titre, etape, ordre: ++ordre }, { trace: dire() })
    }
    for (const t of gardees.filter((x) => x.etape === etape && !placees.has(x))) placees.add(t) && ecrire("taches", t.id, { ordre: ++ordre }, { trace: dire() })
  }
  for (const t of gardees.filter((x) => x.etape && !placees.has(x))) ecrire("taches", t.id, { etape: "", ordre: "" }, { trace: dire() })
}

// La fiche d'un prospect que vous avez trouvé vous-mêmes : une par projet, avec le même identifiant à la première lettre près.
export const CHAMPS_FICHE = ["activite", "site", "instagram", "siteActuel", "pourquoi", "aSavoir", "offre", "angle", "accroche", "message", "relance"]
export const idFiche = (projet) => `i${projet.slice(1)}`
export const ficheDe = (espace, projet) => espace.fiches.find((f) => f.id === idFiche(projet))
export function ecrireFiche(espace, projet, valeurs) {
  const nouvelle = !ficheDe(espace, projet.id)
  ecrire("fiches", idFiche(projet.id), { ...valeurs, ...(nouvelle ? { projet: projet.id } : {}) }, { trace: nouvelle ? `a rempli la fiche de ${projet.nom}` : "" })
}

/** Vendu : étape « Vendu » finie (ou dernier jalon franchi), acompte déjà reçu, ou prospect passé en « Signé ». Avant ça, le montant n'est qu'un CA potentiel. */
export const estVendu = (p, prospects) => niveau(p) === JALONS.length || Number(p.encaisse) > 0 || prospects.some((x) => x.id === p.prospect && x.statut === "Signé")
export const resteAEncaisser = (p, prospects) => (estVendu(p, prospects) ? Math.max(0, (Number(p.montant) || 0) - (Number(p.encaisse) || 0)) : 0)

/** Un lien par ligne : « Maquette https://… » ou juste l'adresse. */
export const liensDe = (p) =>
  String(p.liens || "").split("\n").flatMap((l) => {
    const m = /(https?:\/\/\S+)/.exec(l)
    if (!m) return []
    let hote = m[1]
    try {
      hote = new URL(m[1]).hostname.replace(/^www\./, "")
    } catch {}
    return [{ url: m[1], nom: l.replace(m[1], "").replace(/[\s:|–-]+$/, "").trim() || hote }]
  })

// ─── Ma journée, l'absence de l'autre ────────────────────────────────────────

export const pourMoi = (t, moi) => t.qui === moi || t.qui === "Les deux"

/** Les tâches à montrer : sans projet, ou d'un projet en cours (ni terminé, ni supprimé). */
export const tachesVisibles = (espace) => {
  const actifs = new Set(projetsActifs(espace).map((p) => p.id))
  return espace.taches.filter((t) => !t.projet || actifs.has(t.projet))
}

/** Mes tâches du jour : en retard ou pour aujourd'hui. Puis la prochaine de chaque projet dont j'ai la balle. */
export function maJournee(espace, moi, aujourdhui) {
  const actifs = new Map(projetsActifs(espace).map((p) => [p.id, p]))
  const parDate = (a, b) => (a.echeance < b.echeance ? -1 : a.echeance > b.echeance ? 1 : 0)
  const dues = tachesVisibles(espace).filter((t) => !t.faitLe && t.echeance && t.echeance <= aujourdhui && (pourMoi(t, moi) || !t.qui)).sort(parDate)
  const faites = espace.taches.filter((t) => t.faitLe === aujourdhui && t.faitPar === moi)
  const suite = []
  for (const p of actifs.values()) {
    if (p.balle !== moi || dues.some((t) => t.projet === p.id)) continue
    const t = tachesDe(espace, p.id).find((x) => !x.faitLe && (!x.qui || pourMoi(x, moi)) && !dues.includes(x) && !(x.echeance > aujourdhui))
    if (t) suite.push(t)
  }
  const sansDate = espace.taches.filter((t) => !t.projet && !t.faitLe && !t.echeance && (pourMoi(t, moi) || !t.qui))
  const rdv = espace.agenda.filter((a) => a.genre === "rdv" && a.date === aujourdhui && (!a.qui || pourMoi(a, moi))).sort((a, b) => (a.debut < b.debut ? -1 : 1))
  const clients = [...actifs.values()].filter((p) => p.balle === "Client" && p.balleDepuis && ecartJours(p.balleDepuis, aujourdhui) >= 5)
  return { dues, suite, sansDate, rdv, clients, faites }
}

export const autre = (moi) => (moi === "Nino" ? "Martin" : "Nino")

/** Ce que l'autre a fait depuis que j'ai cliqué sur « C'est vu » (ou depuis 3 jours la première fois). */
export function pendantAbsence(espace, reglages, moi) {
  const depuis = reglages?.vu?.[moi] || new Date(Date.now() - 3 * 86_400_000).toISOString()
  const neuf = espace.fil.filter((f) => f.auteur === autre(moi) && f.creeLe > depuis).sort((a, b) => (a.creeLe < b.creeLe ? 1 : -1))
  return { relais: neuf.filter((f) => f.genre !== "action"), actions: neuf.filter((f) => f.genre === "action"), total: neuf.length }
}

// ─── Agenda ──────────────────────────────────────────────────────────────────

export const MOMENTS = [["m", "Matin"], ["a", "Aprem"], ["s", "Soir"]]
const idDispo = (qui, date) => `ad${qui[0].toLowerCase()}${date.replace(/-/g, "")}`

/** Les moments où quelqu'un travaille ce jour-là : « ma » = matin et après-midi, « » = rien d'indiqué. */
export const dispoDe = (espace, qui, date) => espace.agenda.find((a) => a.id === idDispo(qui, date))?.titre || ""
export const ecrireDispo = (qui, date, titre) => ecrire("agenda", idDispo(qui, date), { genre: "dispo", date, qui, titre })

/** Les moments où vous travaillez tous les deux. */
export const ensemble = (espace, date) => MOMENTS.filter(([m]) => dispoDe(espace, "Martin", date).includes(m) && dispoDe(espace, "Nino", date).includes(m))

export const joursDeSemaine = (aujourdhui, decalage) => {
  const lundi = plusJours(lundiDe(aujourdhui), decalage * 7)
  return Array.from({ length: 7 }, (_, i) => plusJours(lundi, i))
}

/** Un fichier .ics, que l'iPhone, Google Agenda et Outlook savent ouvrir. */
export function ics(rdv) {
  const jour = rdv.date.replace(/-/g, "")
  const heure = (h) => `${jour}T${h.replace(":", "")}00`
  const plusUneHeure = (h) => `${String(Math.min(23, Number(h.slice(0, 2)) + 1)).padStart(2, "0")}${h.slice(2)}`
  const texte = (t) => String(t || "").replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n")
  const suivant = plusJours(rdv.date, 1).replace(/-/g, "")
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Twenty Uno//Agent//FR", "BEGIN:VEVENT",
    `UID:${rdv.id}@twenty-uno`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`,
    ...(rdv.debut ? [`DTSTART;TZID=Europe/Paris:${heure(rdv.debut)}`, `DTEND;TZID=Europe/Paris:${heure(rdv.fin > rdv.debut ? rdv.fin : plusUneHeure(rdv.debut))}`] : [`DTSTART;VALUE=DATE:${jour}`, `DTEND;VALUE=DATE:${suivant}`]),
    `SUMMARY:${texte(rdv.titre)}`, ...(rdv.lieu ? [`LOCATION:${texte(rdv.lieu)}`] : []), "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n")
}

// ─── Ajout rapide : « Maquette accueil @nino vendredi #galet » ───────────────

const sansAccent = (t) => String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"]

export function comprendre(texte, aujourdhui, projets = []) {
  const r = { titre: "", qui: "", date: "", debut: "", projet: "" }
  const garde = []
  const mots = String(texte).trim().split(/\s+/)
  for (let i = 0; i < mots.length; i++) {
    const mot = mots[i]
    const m = sansAccent(mot).replace(/’/g, "'").replace(/[,.;]$/, "")
    const avant = () => {
      // « pour vendredi », « à 14h », « le 12/12 » : le petit mot part avec la date.
      if (/^(a|le|pour|ce|vers|@)$/.test(sansAccent(garde[garde.length - 1] || ""))) garde.pop()
    }
    const qui = /^@(m|martin|n|nino|deux|nous|lesdeux)$/.exec(m)
    const date = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/.exec(m)
    const heure = /^(\d{1,2})h(\d{2})?$/.exec(m) || /^(\d{1,2}):(\d{2})$/.exec(m)
    const jour = JOURS.indexOf(m)
    if (qui) r.qui = qui[1][0] === "m" ? "Martin" : qui[1] === "n" || qui[1] === "nino" ? "Nino" : "Les deux"
    else if (m[0] === "#" && m.length > 2) {
      const p = projets.find((x) => sansAccent(x.nom).replace(/[^a-z0-9]/g, "").includes(m.slice(1).replace(/[^a-z0-9]/g, "")))
      if (p) r.projet = p.id
      else garde.push(mot)
    } else if (!r.date && (m === "aujourd'hui" || m === "demain" || m === "apres-demain")) {
      avant()
      r.date = plusJours(aujourdhui, m === "demain" ? 1 : m === "apres-demain" ? 2 : 0)
    } else if (!r.date && jour >= 0) {
      avant()
      const auj = new Date(`${aujourdhui}T12:00:00Z`).getUTCDay()
      r.date = plusJours(aujourdhui, (jour - auj + 7) % 7 || 7)
      if (sansAccent(mots[i + 1] || "") === "prochain") i++
    } else if (!r.date && date && Number(date[2]) >= 1 && Number(date[2]) <= 12 && Number(date[1]) >= 1 && Number(date[1]) <= 31) {
      avant()
      const iso = (a) => `${a}-${date[2].padStart(2, "0")}-${date[1].padStart(2, "0")}`
      const annee = date[3] ? (date[3].length === 2 ? `20${date[3]}` : date[3]) : aujourdhui.slice(0, 4)
      r.date = !date[3] && iso(annee) < aujourdhui ? iso(Number(annee) + 1) : iso(annee)
    } else if (!r.debut && heure && Number(heure[1]) < 24 && Number(heure[2] || 0) < 60) {
      avant()
      r.debut = `${heure[1].padStart(2, "0")}:${heure[2] || "00"}`
    } else garde.push(mot)
  }
  r.titre = garde.join(" ").replace(/\s+([,.;])/g, "$1").trim()
  if (r.debut && !r.date) r.date = aujourdhui
  return r
}

/** Tout ce qui contient ces mots : projets, tâches, notes, rendez-vous, prospects. */
export function chercher(donnees, texte) {
  const mots = sansAccent(texte).split(/\s+/).filter(Boolean)
  if (!mots.length) return []
  const ok = (...t) => {
    const s = sansAccent(t.join(" "))
    return mots.every((m) => s.includes(m))
  }
  const e = donnees.espace || { projets: [], taches: [], notes: [], agenda: [] }
  const nom = (id) => e.projets.find((p) => p.id === id)?.nom || ""
  return [
    ...e.projets.filter((p) => ok(p.nom, p.client, p.contact)).map((p) => ({ genre: "Projet", titre: p.nom, sous: p.client, action: "projet", id: p.id })),
    ...e.notes.filter((n) => ok(n.titre, n.texte)).map((n) => ({ genre: "Note", titre: n.titre || "Sans titre", sous: nom(n.projet), action: "note", id: n.id })),
    ...tachesVisibles(e).filter((t) => !t.faitLe && ok(t.titre)).map((t) => ({ genre: "Tâche", titre: t.titre, sous: nom(t.projet), action: "ouvrir", id: t.id })),
    ...e.agenda.filter((a) => a.genre === "rdv" && ok(a.titre, a.lieu)).map((a) => ({ genre: "RDV", titre: a.titre, sous: a.date.split("-").reverse().join("/"), action: "ouvrir", id: a.id })),
    ...donnees.prospects.filter((p) => ok(p.nom, p.ville, p.categorie, p.notes)).map((p) => ({ genre: "Prospect", titre: p.nom, sous: `${p.ville} · ${p.statut}`, action: "fiche", id: p.id })),
  ].slice(0, 14)
}
