// L'app de l'agent de prospection Twenty Uno : état, affichage et actions.

import * as api from "./api.js"
import { etatAgent, energie, PHRASES_CLIC, phraseAgent, prochaineTournee } from "./calculs.js"
import { maintenantParis } from "./outils.js"
import { barre, nav, vueAgent, vueAujourdhui, vueBienvenue, vueErreur, vueFiche, vueProspects, vueRappels, vueSuivi } from "./vues.js"

const s = {
  vue: localStorage.getItem("agent-vue") || "aujourdhui",
  filtre: "a-noter",
  moi: localStorage.getItem("agent-moi") || "",
  objectif: Number(localStorage.getItem("agent-objectif")) || 10,
  demo: api.estDemo(),
  connecte: false,
  donnees: null,
  erreur: "",
  fiche: null,
  journalOuvert: null,
  agent: { etat: "eveille", libelle: "" },
  phrase: "",
  aujourdhui: "",
  jourSemaine: 1,
  dernierJour: "",
  peutInstaller: false,
  // Rappels : celui qu'on modifie (null = nouveau), et ce qui est tapé dans le formulaire (gardé si l'écran se redessine).
  rappelEdite: null,
  brouillonRappel: { titre: "", echeance: "", prevenir: 7, note: "" },
  rappelEnCours: false,
}

const BROUILLON_VIDE = { titre: "", echeance: "", prevenir: 7, note: "" }

let mascotte = null
let invitation = null // l'invitation à installer l'app (Chrome sur Android)
let dernierChargement = 0
const $ = (sel) => document.querySelector(sel)

// ─── Affichage ───────────────────────────────────────────────────────────────

function calculer() {
  const m = maintenantParis()
  s.aujourdhui = m.date
  s.jourSemaine = m.jour
  if (!s.donnees) return
  const e = energie(s.donnees.journal, s.donnees.reglages)
  s.agent = etatAgent({ journal: s.donnees.journal, energie: e })
  s.phrase = phraseAgent({ journal: s.donnees.journal, energie: e, prospects: s.donnees.prospects, etat: s.agent.etat })
  s.dernierJour = s.donnees.prospects.reduce((d, p) => (p.date > d ? p.date : d), "")
}

function rendre() {
  calculer()
  const racine = $("#app")
  if (!s.connecte || !s.moi) {
    racine.innerHTML = vueBienvenue(s)
    $("#nav").innerHTML = ""
  } else if (!s.donnees) {
    racine.innerHTML = `${barre(s)}${s.erreur ? vueErreur(s.erreur) : ""}<div class="grille"><div class="col-7 squelette" style="height:520px"></div><div class="col-5 pile"><div class="squelette" style="height:180px"></div><div class="squelette" style="height:180px"></div></div></div>`
    $("#nav").innerHTML = nav(s)
  } else {
    const vues = { aujourdhui: vueAujourdhui, prospects: vueProspects, suivi: vueSuivi, rappels: vueRappels, agent: vueAgent }
    racine.innerHTML = `${barre(s)}${s.erreur ? vueErreur(s.erreur) : ""}${(vues[s.vue] || vueAujourdhui)(s)}`
    $("#nav").innerHTML = nav(s)
  }
  rendreFiche()
  placerMascotte()
  const fil = $("#fil")
  if (fil) fil.scrollTop = fil.scrollHeight
}

function rendreFiche() {
  const hote = $("#fiche")
  const p = s.fiche && s.donnees?.prospects.find((x) => x.id === s.fiche)
  if (!p) {
    hote.innerHTML = ""
    document.body.style.overflow = ""
    return
  }
  const dejaOuverte = hote.querySelector(".feuille")
  const defilement = dejaOuverte?.scrollTop ?? 0
  hote.innerHTML = `<div class="voile" data-action="fermer"></div><div class="feuille" role="dialog" aria-modal="true" style="${dejaOuverte ? "animation:none" : ""}">${vueFiche(p, s)}</div>`
  if (dejaOuverte) hote.querySelector(".feuille").scrollTop = defilement
  document.body.style.overflow = "hidden"
}

async function placerMascotte() {
  const slot = document.querySelector(".mascotte-slot")
  if (!slot) return
  if (!mascotte) {
    const { Mascotte } = await import("./mascotte.js")
    if (!mascotte) mascotte = new Mascotte({ surClic: parlerAuClic })
  }
  mascotte.monter(document.querySelector(".mascotte-slot"))
  mascotte.setEtat(s.connecte && s.moi && s.donnees ? s.agent.etat : "eveille")
}

let phraseClic = 0
function parlerAuClic() {
  const bulle = $("#bulle-agent")
  if (!bulle) return
  bulle.innerHTML = PHRASES_CLIC[phraseClic++ % PHRASES_CLIC.length]
  bulle.style.animation = "none"
  void bulle.offsetWidth
  bulle.style.animation = ""
}

export function toast(texte) {
  document.querySelectorAll(".toast").forEach((t) => t.remove())
  const t = document.createElement("div")
  t.className = "toast"
  t.textContent = texte
  document.body.appendChild(t)
  setTimeout(() => t.remove(), 2900)
}

function confettis() {
  const couleurs = ["#2d6bff", "#ff7a2f", "#8e7cff", "#1fa971", "#ffd84d", "#ff9ab5"]
  for (let i = 0; i < 90; i++) {
    const c = document.createElement("i")
    c.className = "confetti"
    c.style.left = Math.random() * 100 + "vw"
    c.style.background = couleurs[i % couleurs.length]
    c.style.setProperty("--dx", (Math.random() - 0.5) * 220 + "px")
    c.style.setProperty("--r", (Math.random() - 0.5) * 1440 + "deg")
    c.style.animationDuration = 1.8 + Math.random() * 1.6 + "s"
    c.style.animationDelay = Math.random() * 0.4 + "s"
    document.body.appendChild(c)
    setTimeout(() => c.remove(), 4200)
  }
}

// ─── Données ─────────────────────────────────────────────────────────────────

async function chargerDonnees(silencieux = false) {
  if (!s.connecte) return
  try {
    s.donnees = await api.charger()
    s.erreur = ""
    dernierChargement = Date.now()
  } catch (e) {
    s.erreur = e.message === "Failed to fetch" ? "Pas de connexion au tableau. Vérifiez Internet, puis actualisez." : e.message
    if (!silencieux) console.error(e)
  }
  rendre()
}

function prospect(id) {
  return s.donnees.prospects.find((p) => p.id === id)
}

/** Change un prospect tout de suite à l'écran, puis dans le tableau (et revient en arrière si ça échoue). */
async function modifier(id, changements, message) {
  const p = prospect(id)
  if (!p) return
  const avant = { ...p }
  Object.assign(p, changements)
  if (changements.statut === "Contacté" || changements.statut === "Relancé") p.dernierContact = s.aujourdhui
  rendre()
  if (message) toast(message)
  try {
    const maj = await api.noter(id, changements)
    Object.assign(p, maj)
    rendre()
  } catch (e) {
    Object.assign(p, avant)
    rendre()
    toast(`Pas enregistré : ${e.message}`)
  }
}

// ─── Actions ─────────────────────────────────────────────────────────────────

const MOTS_AVIS = {
  Top: "🔥 Top ! L'agent en cherchera d'autres comme lui.",
  Bon: "👍 Noté, merci.",
  Bof: "😐 Noté. L'agent ajustera son tri.",
  "Pas pour nous": "🙅 Compris, il en tiendra compte à sa prochaine tournée.",
}

const actions = {
  vue(el) {
    s.vue = el.dataset.valeur
    if (el.dataset.filtre) s.filtre = el.dataset.filtre
    localStorage.setItem("agent-vue", s.vue)
    s.fiche = null
    rendre()
    window.scrollTo({ top: 0, behavior: "smooth" })
  },
  filtre(el) {
    s.filtre = el.dataset.valeur
    rendre()
  },
  fiche(el, e) {
    e.preventDefault()
    s.fiche = el.dataset.id
    rendreFiche()
  },
  fermer() {
    s.fiche = null
    rendreFiche()
  },
  avis(el, e) {
    e.stopPropagation()
    const p = prospect(el.dataset.id)
    const valeur = p.avis === el.dataset.valeur ? "" : el.dataset.valeur
    modifier(p.id, { avis: valeur }, valeur ? MOTS_AVIS[valeur] : "Avis retiré")
  },
  statut(el) {
    const valeur = el.dataset.valeur
    const p = prospect(el.dataset.id)
    if (p.statut === valeur) return
    const changements = { statut: valeur }
    if (!p.qui && valeur !== "À voir" && s.moi) changements.qui = s.moi
    modifier(p.id, changements, valeur === "Signé" ? "🎉 Signé ! Bravo !" : `Statut : ${valeur}`)
    if (valeur === "Signé") {
      confettis()
      mascotte?.fete()
    }
  },
  qui(el) {
    const p = prospect(el.dataset.id)
    modifier(p.id, { qui: p.qui === el.dataset.valeur ? "" : el.dataset.valeur })
  },
  async tache(el) {
    const i = Number(el.dataset.index)
    const t = s.donnees.todo?.taches.find((x) => x.index === i)
    if (!t) return
    t.fait = !t.fait
    rendre()
    if (t.fait) {
      toast("✅ Bien joué !")
      mascotte?.saute(0.7)
    }
    try {
      await api.cocherTache(i, t.fait)
    } catch (e) {
      t.fait = !t.fait
      rendre()
      toast(`Pas enregistré : ${e.message}`)
    }
  },
  async copier(el, e) {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(el.dataset.texte || "")
      toast("📋 Message copié")
    } catch {
      toast("Copie impossible sur cet appareil")
    }
  },
  suggestion(el) {
    const champ = $("#champ-consigne")
    champ.value = el.dataset.texte
    champ.focus()
  },
  async consigne() {
    const champ = $("#champ-consigne")
    const texte = champ.value.trim()
    if (!texte) return
    champ.value = ""
    try {
      s.donnees.consignes = await api.ajouterConsigne(texte, s.moi)
      rendre()
      toast(`💬 Envoyé. L'agent la lira ${prochaineTournee()}.`)
      mascotte?.saute(0.6)
    } catch (e) {
      champ.value = texte
      toast(`Pas envoyé : ${e.message}`)
    }
  },
  async "consigne-retirer"(el) {
    try {
      s.donnees.consignes = await api.retirerConsigne(el.dataset.id)
      rendre()
      toast("Consigne retirée")
    } catch (e) {
      toast(`Impossible : ${e.message}`)
    }
  },
  async "rappel-fait"(el) {
    const r = s.donnees.rappels.find((x) => x.id === el.dataset.id)
    if (!r) return
    const avant = r.faitLe
    r.faitLe = avant ? "" : s.aujourdhui
    rendre()
    if (r.faitLe) {
      toast("✅ Fait ! Il ne reviendra plus dans l'e-mail.")
      mascotte?.saute(0.7)
    }
    try {
      s.donnees.rappels = await api.cocherRappel(r.id, Boolean(r.faitLe))
      rendre()
    } catch (e) {
      r.faitLe = avant
      rendre()
      toast(`Pas enregistré : ${e.message}`)
    }
  },
  "rappel-modifier"(el) {
    const r = s.donnees.rappels.find((x) => x.id === el.dataset.id)
    if (!r) return
    s.rappelEdite = r.id
    s.brouillonRappel = { titre: r.titre, echeance: r.echeance, prevenir: r.prevenir, note: r.note }
    rendre()
    $("#formulaire-rappel")?.scrollIntoView({ behavior: "smooth", block: "start" })
    $("#rappel-titre")?.focus({ preventScroll: true })
  },
  "rappel-nouveau"() {
    $("#formulaire-rappel")?.scrollIntoView({ behavior: "smooth", block: "start" })
    $("#rappel-titre")?.focus({ preventScroll: true })
  },
  "rappel-annuler"() {
    s.rappelEdite = null
    s.brouillonRappel = { ...BROUILLON_VIDE }
    rendre()
  },
  async "rappel-enregistrer"() {
    if (s.rappelEnCours) return
    const b = s.brouillonRappel
    const titre = b.titre.trim()
    if (!titre) return toast("Écris d'abord ce qu'il ne faut pas oublier")
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.echeance)) return toast("Choisis la date d'échéance")
    const prevenir = Math.max(0, Math.min(365, Math.round(Number(b.prevenir) || 0)))
    const edition = Boolean(s.rappelEdite)
    s.rappelEnCours = true
    try {
      s.donnees.rappels = await api.enregistrerRappel({ id: s.rappelEdite, titre, echeance: b.echeance, prevenir, note: b.note.trim() }, s.moi)
      s.rappelEdite = null
      s.brouillonRappel = { ...BROUILLON_VIDE }
      rendre()
      toast(edition ? "Rappel modifié" : "🔔 Rappel ajouté. L'agent s'en chargera.")
      if (!edition) mascotte?.saute(0.6)
    } catch (e) {
      toast(`Pas enregistré : ${e.message}`)
    } finally {
      s.rappelEnCours = false
    }
  },
  async "rappel-supprimer"(el) {
    const r = s.donnees.rappels.find((x) => x.id === el.dataset.id)
    if (!r || !confirm(`Supprimer le rappel « ${r.titre} » ?`)) return
    try {
      s.donnees.rappels = await api.supprimerRappel(r.id)
      s.rappelEdite = null
      s.brouillonRappel = { ...BROUILLON_VIDE }
      rendre()
      toast("Rappel supprimé")
    } catch (e) {
      toast(`Impossible : ${e.message}`)
    }
  },
  journal(el) {
    s.journalOuvert = s.journalOuvert === el.dataset.valeur ? null : el.dataset.valeur
    rendre()
  },
  moi(el) {
    s.moi = el.dataset.valeur
    localStorage.setItem("agent-moi", s.moi)
    rendre()
    if (!s.donnees) chargerDonnees()
  },
  objectif(el) {
    s.objectif = Number(el.dataset.valeur)
    localStorage.setItem("agent-objectif", String(s.objectif))
    rendre()
  },
  async credits() {
    const v = Number($("#champ-credits").value)
    if (!(v >= 0)) return toast("Indiquez un montant en dollars")
    try {
      s.donnees.reglages = await api.recharger(v)
      rendre()
      toast("⚡ Énergie mise à jour")
      mascotte?.saute(1)
    } catch (e) {
      toast(`Impossible : ${e.message}`)
    }
  },
  rafraichir() {
    toast("Actualisation…")
    chargerDonnees()
  },
  connecter() {
    const c = api.connexionDepuisLien($("#champ-lien").value)
    if (!c) return toast("Ce lien ne marche pas. Demande le lien d'installation à Martin.")
    s.connecte = true
    rendre()
    chargerDonnees()
  },
  async coller() {
    try {
      $("#champ-lien").value = await navigator.clipboard.readText()
      actions.connecter()
    } catch {
      toast("Colle le lien dans le champ (appui long, puis Coller).")
    }
  },
  async "copier-lien"() {
    try {
      await navigator.clipboard.writeText(api.lienDeConnexion())
      toast("Lien copié. Maintenant : Partager, puis « Sur l'écran d'accueil ».")
    } catch {
      toast("Copie impossible. Rouvre le lien d'installation depuis ton message.")
    }
  },
  async installer() {
    if (!invitation) return
    invitation.prompt()
    const { outcome } = await invitation.userChoice
    invitation = null
    s.peutInstaller = false
    if (outcome === "accepted") localStorage.setItem("agent-astuce-installer", "1")
    rendre()
  },
  "astuce-fermer"() {
    localStorage.setItem("agent-astuce-installer", "1")
    rendre()
  },
  deconnecter() {
    if (!confirm("Déconnecter cet appareil ? Il faudra rouvrir le lien d'installation.")) return
    api.oublierConnexion()
    localStorage.removeItem("agent-moi")
    location.reload()
  },
}

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]")
  if (!el) return
  const action = actions[el.dataset.action]
  if (action) action(el, e)
})

// Notes et montant : enregistrés quand on quitte le champ.
document.addEventListener(
  "change",
  (e) => {
    const el = e.target.closest("[data-champ]")
    if (!el) return
    const p = prospect(el.dataset.id)
    if (!p) return
    if (el.dataset.champ === "notes" && el.value !== p.notes) modifier(p.id, { notes: el.value }, "📝 Notes enregistrées")
    if (el.dataset.champ === "montant") modifier(p.id, { montant: el.value === "" ? "" : Number(el.value) }, "Montant enregistré")
  },
  true,
)

// Le formulaire des rappels : ce qui est tapé est gardé dans l'état.
document.addEventListener("input", (e) => {
  const champ = e.target.dataset?.rappel
  if (champ) s.brouillonRappel[champ] = e.target.value
})

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && s.fiche) actions.fermer()
  if (e.key === "Enter" && e.target.matches?.("input[data-rappel]")) {
    e.preventDefault()
    actions["rappel-enregistrer"]()
  }
  if (e.key === "Enter" && !e.shiftKey && e.target.id === "champ-consigne") {
    e.preventDefault()
    actions.consigne()
  }
})

// Au retour sur l'app, on actualise si les données ont plus de 5 minutes.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && s.connecte && Date.now() - dernierChargement > 5 * 60_000) chargerDonnees(true)
})
setInterval(() => {
  if (!document.hidden && s.connecte) chargerDonnees(true)
}, 15 * 60_000)

// ─── Démarrage ───────────────────────────────────────────────────────────────

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault()
  invitation = e
  s.peutInstaller = true
  if (s.connecte && s.donnees) rendre()
})
window.addEventListener("appinstalled", () => localStorage.setItem("agent-astuce-installer", "1"))

// Le lien d'installation (#u=…&k=…) est déjà rangé par le petit script en tête de index.html.
s.connecte = s.demo || Boolean(api.lireConnexion())
if (s.demo && !s.moi) s.moi = "Martin"
rendre()
if (s.connecte && s.moi) chargerDonnees()

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {})
