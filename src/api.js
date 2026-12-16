// La connexion au tableau (le script Google de l'agent), ou les données de démonstration.
// Le lien d'installation porte l'adresse du script et la clé de l'app dans le « # » de l'adresse :
// ils restent sur l'appareil (localStorage) et ne sont jamais envoyés ailleurs qu'au script.

import { demo } from "./demo.js"

const CLE_STOCKAGE = "agent-twenty-uno"

export function lireConnexion() {
  try {
    const c = JSON.parse(localStorage.getItem(CLE_STOCKAGE) || "null")
    if (c && /^[A-Za-z0-9_-]{20,}$/.test(c.id) && typeof c.cle === "string" && c.cle.length >= 24) return c
  } catch {}
  return null
}

/** Lit « #u=…&k=… » (lien d'installation) ou un lien collé, l'enregistre et nettoie l'adresse. */
export function connexionDepuisLien(texte) {
  const s = String(texte || "")
  const partie = s.includes("#") ? s.slice(s.indexOf("#") + 1) : s
  const p = new URLSearchParams(partie)
  const id = p.get("u") || ""
  const cle = p.get("k") || ""
  if (!/^[A-Za-z0-9_-]{20,}$/.test(id) || cle.length < 24) return null
  const c = { id, cle }
  localStorage.setItem(CLE_STOCKAGE, JSON.stringify(c))
  return c
}

/** Le lien d'installation de cet appareil (pour le recoller dans l'app une fois installée). */
export function lienDeConnexion() {
  const c = lireConnexion()
  return c ? `${location.origin}${location.pathname}#u=${c.id}&k=${encodeURIComponent(c.cle)}` : ""
}

export function oublierConnexion() {
  localStorage.removeItem(CLE_STOCKAGE)
}

export const estDemo = () => new URLSearchParams(location.search).has("demo")

/** En développement seulement : « ?local » parle au faux tableau de test, sur cet ordinateur. */
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has("local")
export const estLocal = () => LOCAL

async function appeler(action, donnees = {}) {
  if (estDemo()) {
    const r = await demo.appeler(action, donnees)
    if (!r.ok) throw Object.assign(new Error(r.erreur), { refus: true })
    return r
  }
  const c = LOCAL ? { cle: "cle-de-test-locale-0123456789" } : lireConnexion()
  if (!c) throw new Error("App non connectée")
  const reponse = await fetch(LOCAL ? "http://127.0.0.1:4622/" : `https://script.google.com/macros/s/${c.id}/exec`, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action, cle: c.cle, ...donnees }),
    redirect: "follow",
  })
  if (!reponse.ok) throw new Error(`Le tableau ne répond pas (erreur ${reponse.status})`)
  const r = await reponse.json()
  if (!r.ok) throw Object.assign(new Error(r.erreur || "Erreur du tableau"), { refus: Boolean(r.refus) })
  return r
}

/** Des changements de l'espace de travail (voir espace.js) ; pour chacun : l'objet à jour, l'autre version (conflit) ou un refus. */
export const ecrireObjets = async (lot) => (await appeler("app_ecrire", { lot: lot.map(({ table, id, valeurs, trace, base, auteur }) => ({ table, id, valeurs, trace, base, auteur })) })).resultats
export const marquerVu = (auteur, date) => appeler("app_vu", { auteur, date })

// ─── Les données, en objets simples ──────────────────────────────────────────

const t = (v) => (v === null || v === undefined ? "" : String(v).trim())

export function versProspect(l) {
  return {
    id: t(l["ID"]),
    date: t(l["Date"]).slice(0, 10),
    note: Number(l["Note"]) || 0,
    nom: t(l["Nom"]),
    statut: t(l["Statut"]) || "À voir",
    avis: t(l["Avis"]),
    dernierContact: t(l["Dernier contact"]).slice(0, 10),
    relanceLe: t(l["Relance le"]).slice(0, 10),
    categorie: t(l["Catégorie"]),
    ville: t(l["Ville"]),
    distance: l["Distance (km)"] === "" || l["Distance (km)"] === undefined ? null : Number(l["Distance (km)"]),
    source: t(l["Source"]),
    pourquoi: t(l["Pourquoi"]),
    aSavoir: t(l["À savoir"]),
    siteActuel: t(l["Site actuel"]),
    avisGoogle: t(l["Avis Google"]),
    offre: t(l["Offre"]),
    budget: t(l["Budget"]),
    angle: t(l["Angle"]),
    canal: t(l["Canal"]),
    quand: t(l["Quand"]),
    email: t(l["E-mail"]),
    telephone: t(l["Téléphone"]),
    instagram: t(l["Instagram"]),
    dirigeant: t(l["Dirigeant"]),
    accroche: t(l["Accroche"]),
    message: t(l["Message"]),
    relance: t(l["Relance"]),
    site: t(l["Site"]),
    maps: t(l["Google Maps"]),
    sources: t(l["Sources"]),
    notes: t(l["Notes"]),
    qui: t(l["Qui"]),
    montant: l["Montant (€)"] === "" || l["Montant (€)"] === undefined ? null : Number(l["Montant (€)"]) || null,
  }
}

function versConsigne(c) {
  return { id: t(c["ID"]), date: t(c["Date"]), auteur: t(c["Auteur"]), texte: t(c["Texte"]), statut: t(c["Statut"]) || "Active", lueLe: t(c["Lue le"]), reponse: t(c["Réponse"]) }
}

// « 2027-03-06 », « 2027-03-06 00:00 » ou « 06/03/2027 » (saisi à la main dans le tableau) → « 2027-03-06 ».
function jourIso(v) {
  const iso = /^(\d{4}-\d{2}-\d{2})/.exec(v)
  if (iso) return iso[1]
  const fr = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v)
  return fr ? `${fr[3]}-${fr[2].padStart(2, "0")}-${fr[1].padStart(2, "0")}` : ""
}

function versRappel(r) {
  return {
    id: t(r["ID"]),
    titre: t(r["Titre"]),
    echeance: jourIso(t(r["Échéance"])),
    prevenir: Math.max(0, Math.round(Number(r["Prévenir (jours avant)"]) || 0)),
    note: t(r["Note"]),
    faitLe: jourIso(t(r["Fait le"])),
    auteur: t(r["Auteur"]),
  }
}
const versRappels = (liste) => (liste || []).map(versRappel).filter((r) => r.id && r.titre && r.echeance)

export async function charger() {
  const r = await appeler("app_lire")
  return {
    prospects: (r.prospects || []).map(versProspect).filter((p) => p.id && p.nom),
    todo: r.todo || null,
    journal: (r.journal || []).filter((j) => j && j.date).sort((a, b) => (a.date < b.date ? -1 : 1)),
    consignes: (r.consignes || []).map(versConsigne).filter((c) => c.id),
    rappels: versRappels(r.rappels),
    // Absent tant que le script du tableau n'a pas la version avec l'espace de travail.
    // « fiches » et « temps » sont arrivés plus tard : vides si le script ne les connaît pas encore.
    espace: r.espace ? { fiches: [], temps: [], ...r.espace } : null,
    reglages: r.reglages || { credits: 20, depuis: "2026-12-04" },
  }
}

const COLONNE = { statut: "Statut", avis: "Avis", qui: "Qui", montant: "Montant (€)", notes: "Notes" }

/** Change une ou plusieurs valeurs d'un prospect ; renvoie le prospect à jour. */
export async function noter(id, changements) {
  const valeurs = {}
  for (const [k, v] of Object.entries(changements)) if (COLONNE[k]) valeurs[COLONNE[k]] = v ?? ""
  const r = await appeler("app_noter", { id, valeurs })
  return versProspect(r.prospect)
}

export const cocherTache = (index, fait) => appeler("app_fait", { index, fait })
/** Retire une ligne de la prospection du jour pour vous deux, jusqu'à la prochaine tournée de l'agent. */
export const retirerTache = (index, retire) => appeler("app_retirer", { index, retire })
export const ajouterConsigne = async (texte, auteur) => (await appeler("app_consigne", { texte, auteur })).consignes.map(versConsigne)
export const retirerConsigne = async (id) => (await appeler("app_consigne_retirer", { id })).consignes.map(versConsigne)
export const recharger = async (credits) => (await appeler("app_credits", { credits })).reglages

/** Ajoute un rappel (sans id) ou modifie celui qui a cet id ; renvoie tous les rappels. */
export const enregistrerRappel = async ({ id, titre, echeance, prevenir, note }, auteur) =>
  versRappels((await appeler("app_rappel", { id: id || "", titre, echeance, prevenir, note, auteur })).rappels)
export const cocherRappel = async (id, fait) => versRappels((await appeler("app_rappel_fait", { id, fait })).rappels)
export const supprimerRappel = async (id) => versRappels((await appeler("app_rappel_supprimer", { id })).rappels)
