// L'app de Twenty Uno : l'espace de travail à deux et l'agent de prospection. État, affichage et actions.

import { actionsEspace } from "./actions-espace.js"
import { actionsProspection } from "./actions-prospection.js"
import { actionsTemps } from "./actions-temps.js"
import * as api from "./api.js"
import { brancher, enAttente, rejouer, nombreEnvois } from "./espace.js"
import { brancherCurseur } from "./curseur.js"
import { brancherGlisser } from "./glisser.js"
import { depenseDuJour, etatAgent, energie, phraseAgent, prochaineTournee } from "./calculs.js"
import { maintenantParis } from "./outils.js"
import { vueAgenda } from "./vues-agenda.js"
import { barre, etatEnvoi, lateral, nav, vueAujourdhui, vueFeuille, vueNotes, vueProjet, vueProjets } from "./vues-espace.js"
import { prospectDeTache, vueAgent, vueBienvenue, vueErreur, vueFiche, vueProspects } from "./vues.js"
import * as T from "./temps.js"
import { barreVisible, titreDe, vueTemps } from "./vues-temps.js"

const VUES = { aujourdhui: vueAujourdhui, projets: vueProjets, projet: vueProjet, notes: vueNotes, agenda: vueAgenda, temps: vueTemps, prospects: vueProspects, agent: vueAgent }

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
  feuille: null, // ajouter, modifier, passer le relais, chercher
  projet: localStorage.getItem("agent-projet") || "",
  note: "",
  notesProjet: "",
  // L'agenda : la vue (jour, semaine, mois ou rappels), le jour regardé ("" = aujourd'hui), et les filtres.
  agendaVue: localStorage.getItem("agent-agenda-vue") || "semaine",
  agendaJour: "",
  agendaQui: localStorage.getItem("agent-agenda-qui") || "tous",
  agendaProjet: "",
  // La page Temps : semaine ou mois, de qui, et combien de périodes en arrière.
  tempsPeriode: localStorage.getItem("agent-temps-periode") || "semaine",
  tempsQui: "tous",
  tempsDecalage: 0,
  // La page Projets : les prospects (avant leur oui), les vrais projets, ou les archives.
  projetsOnglet: localStorage.getItem("agent-projets-onglet") || "prospection",
  ouverts: {}, // ce qui est déplié
  etapesVides: {}, // par projet : les étapes ajoutées qui attendent leur première tâche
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

/** Ce qui est en train d'être tapé ne se perd pas quand l'écran se redessine. */
function garderSaisie(hote) {
  const actif = document.activeElement
  const focus = actif?.id && hote.contains(actif) ? { id: actif.id, debut: actif.selectionStart, fin: actif.selectionEnd } : null
  const saisies = [...hote.querySelectorAll("form[data-form] input[id], #champ-consigne, #champ-credits")].filter((c) => c.value && !c.dataset.ajout).map((c) => [c.id, c.value])
  return () => {
    for (const [id, valeur] of saisies) {
      const c = document.getElementById(id)
      if (c) c.value = valeur
    }
    const c = focus && document.getElementById(focus.id)
    if (!c) return
    c.focus({ preventScroll: true })
    try {
      if (focus.debut !== null && focus.debut !== undefined) c.setSelectionRange(focus.debut, focus.fin)
    } catch {}
  }
}

let dernierHtml = ""
// L'écran affiché, pour faire monter les blocs seulement quand on arrive sur un nouvel écran.
let ecranAvant = "", finEntree = 0
function entree(racine, pret) {
  const ecran = pret && s.donnees ? `${s.vue}:${s.projet || ""}` : ""
  clearTimeout(finEntree)
  racine.classList.toggle("entree", Boolean(ecran) && ecran !== ecranAvant)
  if (ecran !== ecranAvant) finEntree = setTimeout(() => racine.classList.remove("entree"), 1100)
  if (ecran && ecran !== ecranAvant) compter(racine)
  ecranAvant = ecran
}
/** Les grands chiffres des tuiles montent depuis zéro. */
function compter(racine) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
  racine.querySelectorAll("[data-compte]").forEach((el) => {
    const fin = Number(el.dataset.compte)
    if (!fin) return
    const debut = performance.now()
    const pas = (t) => {
      const k = Math.min(1, (t - debut) / 900)
      el.textContent = Math.round(fin * (1 - (1 - k) ** 3)).toLocaleString("fr-FR") + (el.dataset.suffixe || "")
      if (k < 1 && el.isConnected) requestAnimationFrame(pas)
    }
    el.textContent = `0${el.dataset.suffixe || ""}`
    requestAnimationFrame(pas)
  })
}
function rendre({ doux = false } = {}) {
  attente = false
  calculer()
  const racine = $("#app")
  const pret = s.connecte && s.moi
  if (doux && pret && s.donnees) {
    // Rien n'a changé à l'écran : on n'y touche pas.
    const html = `${s.erreur || ""}${(VUES[s.vue] || vueAujourdhui)(s)}${lateral(s)}`
    if (html === dernierHtml) return
  }
  const remettre = garderSaisie(racine)
  document.body.classList.toggle("avec-menu", Boolean(pret))
  document.body.classList.toggle("avec-timer", Boolean(pret && s.donnees && barreVisible(s)))
  if (!pret) racine.innerHTML = vueBienvenue(s)
  else if (!s.donnees) racine.innerHTML = `${barre(s)}${s.erreur ? vueErreur(s.erreur) : ""}<div class="grille"><div class="col-7 squelette" style="height:420px"></div><div class="col-5 pile"><div class="squelette" style="height:200px"></div><div class="squelette" style="height:200px"></div></div></div>`
  else racine.innerHTML = `${barre(s)}${s.erreur ? vueErreur(s.erreur) : ""}${(VUES[s.vue] || vueAujourdhui)(s)}`
  dernierHtml = pret && s.donnees ? `${s.erreur || ""}${(VUES[s.vue] || vueAujourdhui)(s)}${lateral(s)}` : ""
  entree(racine, pret)
  $("#lateral").innerHTML = pret ? lateral(s) : ""
  $("#nav").innerHTML = pret ? nav(s) : ""
  remettre()
  if (s.donnees && s.vue === "notes") espaceTravail.monterEditeur()
  rendreFiche()
  const fil = $("#fil")
  if (fil) fil.scrollTop = fil.scrollHeight
}

/** Des nouvelles arrivent du tableau : on attend que la personne ait fini de taper pour redessiner. */
let attente = false
const saisit = () => document.activeElement?.matches?.("input, textarea, select, [contenteditable=true]")
function rendreDoux() {
  calculer()
  afficherEnvoi()
  if (s.vue === "notes" && s.note && s.donnees?.espace && espaceTravail.rafraichirNote()) return
  if (saisit() || s.feuille || appui || document.body.classList.contains("glisse-agenda")) attente = true
  else rendre({ doux: true })
}
/** Redessiner pendant que le doigt appuie avalerait le clic : on attend qu'il soit relevé. */
let appui = false
const reprendre = () => setTimeout(() => attente && !saisit() && !s.feuille && !appui && rendre({ doux: true }), 200)
document.addEventListener("pointerdown", () => (appui = true), true)
for (const fin of ["pointerup", "pointercancel"]) document.addEventListener(fin, () => ((appui = false), reprendre()), true)
addEventListener("blur", () => (appui = false))
document.addEventListener("focusout", reprendre)

let envoiVisible = 0
function afficherEnvoi() {
  // Un envoi normal prend une seconde ou deux : on ne le signale que s'il dure.
  clearTimeout(envoiVisible)
  envoiVisible = setTimeout(() => document.querySelectorAll(".js-envoi").forEach((x) => (x.innerHTML = etatEnvoi())), etatEnvoi() ? 4000 : 0)
  if (s.vue === "notes") espaceTravail.etatNote()
}

function rendreFiche() {
  const hote = $("#fiche")
  const p = s.fiche && s.donnees?.prospects.find((x) => x.id === s.fiche)
  const contenu = p ? vueFiche(p, s) : s.feuille && s.donnees ? vueFeuille(s) : ""
  if (!contenu) {
    s.feuille = null
    hote.innerHTML = ""
    document.body.style.overflow = ""
    return
  }
  const cle = p ? `fiche${p.id}` : `${s.feuille.genre}${s.feuille.id || ""}`
  const avant = hote.querySelector(".feuille")
  const memeFeuille = avant?.dataset.cle === cle
  const defilement = memeFeuille ? avant.scrollTop : 0
  const remettre = garderSaisie(hote)
  hote.innerHTML = `<div class="voile" data-action="fermer" style="${avant ? "animation:none" : ""}"></div><div class="feuille" data-cle="${cle}" role="dialog" aria-modal="true" style="${avant ? "animation:none" : ""}">${contenu}</div>`
  hote.querySelector(".feuille").scrollTop = defilement
  if (memeFeuille) remettre()
  document.body.style.overflow = "hidden"
}

/** Un message court en bas de l'écran, avec un bouton si on peut agir (« Annuler »). */
function toast(texte, bouton) {
  document.querySelectorAll(".toast").forEach((t) => t.remove())
  const t = document.createElement("div")
  t.className = `toast ${bouton ? "avec-bouton" : ""}`
  t.setAttribute("role", "status")
  t.textContent = texte
  if (bouton) {
    const b = document.createElement("button")
    b.textContent = bouton.nom
    b.onclick = () => {
      t.remove()
      bouton.faire()
    }
    t.append(b)
  }
  document.body.appendChild(t)
  setTimeout(() => t.remove(), bouton ? 6000 : 2900)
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
    const avant = nombreEnvois()
    const donnees = await api.charger()
    dernierChargement = Date.now()
    // Un changement est parti pendant la lecture : ces données sont peut-être déjà vieilles, on relit.
    if (nombreEnvois() !== avant && s.donnees) return chargerDonnees(true)
    if (donnees.espace) rejouer(donnees.espace)
    s.donnees = donnees
    s.erreur = ""
    setTimeout(() => temps.verifierOubli(), 600)
    // Les projets d'avant qui sont encore des prospects passent en prospection (une fois, avec « Annuler »).
    if (donnees.espace) prospection.convertirAuto()
  } catch (e) {
    s.erreur = e.message === "Failed to fetch" ? "Pas de connexion au tableau. Vérifiez Internet, puis actualisez." : e.message
    if (!silencieux) console.error(e)
  }
  silencieux && s.donnees ? rendreDoux() : rendre()
}

/** Change d'écran. « rappels » et « suivi » sont d'anciens onglets, rangés dans Agenda et Prospects. */
function aller(vue) {
  if (vue === "rappels") {
    s.agendaVue = "rappels"
    vue = "agenda"
  }
  if (vue === "suivi") {
    s.filtre = "suivi"
    vue = "prospects"
  }
  s.vue = vue
  localStorage.setItem("agent-vue", vue)
  if (vue === "projet") localStorage.setItem("agent-projet", s.projet)
  s.fiche = s.feuille = null
  rendre()
  window.scrollTo({ top: 0 })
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
  Top: "Top ! L'agent en cherchera d'autres comme lui.",
  Bon: "Noté, merci.",
  Bof: "Noté. L'agent ajustera son tri.",
  "Pas pour nous": "Compris, il en tiendra compte à sa prochaine tournée.",
}

const actions = {
  vue(el) {
    espaceTravail.quitterNote()
    const vue = el.dataset.valeur
    if (el.dataset.filtre) s.filtre = el.dataset.filtre
    if (vue === "agenda") {
      s.agendaJour = ""
      if (s.agendaVue === "rappels") s.agendaVue = localStorage.getItem("agent-agenda-vue") || "semaine"
    }
    if (vue === "notes" && s.vue === "notes") s.note = ""
    aller(vue)
  },
  "vers-credits"() {
    if (s.vue !== "agent") aller("agent")
    $("#champ-credits")?.scrollIntoView({ block: "center" })
    $("#champ-credits")?.focus({ preventScroll: true })
  },
  prendre(el) {
    modifier(el.dataset.id, { qui: s.moi }, "C'est pour toi. L'autre le verra.")
  },
  filtre(el) {
    s.filtre = el.dataset.valeur
    rendre()
  },
  fiche(el, e) {
    e.preventDefault()
    s.feuille = null
    s.fiche = el.dataset.id
    rendreFiche()
  },
  fermer() {
    const fiche = s.feuille?.genre === "fiche"
    if (fiche) espaceTravail.enregistrerFiche()
    s.fiche = s.feuille = null
    rendreFiche()
    if (attente || fiche) rendre()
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
    modifier(p.id, changements, valeur === "Signé" ? "" : `Statut : ${valeur}`)
    if (valeur === "Signé") {
      if (s.donnees.espace) toast("Signé ! Bravo !", { nom: "Créer le projet", faire: () => espaceTravail.actions["projet-prospect"](el) })
      confettis()
    }
  },
  qui(el) {
    const p = prospect(el.dataset.id)
    modifier(p.id, { qui: p.qui === el.dataset.valeur ? "" : el.dataset.valeur })
  },
  async "todo-retirer"(el) {
    const i = Number(el.dataset.index)
    const t = s.donnees.todo?.taches.find((x) => x.index === i)
    if (!t) return
    const changer = async (retire) => {
      t.retire = retire
      rendre()
      try {
        await api.retirerTache(i, retire)
      } catch (e) {
        t.retire = !retire
        rendre()
        toast(`Pas enregistré : ${e.message}`)
      }
    }
    changer(true)
    toast("Mis de côté jusqu'à la prochaine tournée", { nom: "Annuler", faire: () => changer(false) })
  },
  async tache(el) {
    const i = Number(el.dataset.index)
    const t = s.donnees.todo?.taches.find((x) => x.index === i)
    if (!t) return
    t.fait = !t.fait
    rendre()
    if (t.fait) {
      // Un message envoyé : le suivi du prospect avance tout seul, et la relance se programme.
      const p = prospectDeTache(s.donnees.prospects, t)
      const contact = p && /^(envoyer|écrire|appeler|passer|relancer|contacter)/i.test(t.action)
      const statut = contact && p.statut === "À voir" ? "Contacté" : contact && p.statut === "Contacté" && /^relancer/i.test(t.action) ? "Relancé" : ""
      if (statut) {
        const avant = { statut: p.statut, qui: p.qui }
        modifier(p.id, { statut, qui: p.qui || s.moi })
        toast(`Bien joué ! ${p.nom} passe en « ${statut} ».`, { nom: "Annuler", faire: () => modifier(p.id, avant) })
      } else toast("Bien joué !")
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
      toast("Message copié")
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
      toast(`Envoyé. L'agent la lira ${prochaineTournee()}.`)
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
      toast("Fait ! Il ne reviendra plus dans l'e-mail.")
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
      toast(edition ? "Rappel modifié" : "Rappel ajouté. L'agent s'en chargera.")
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
    if (!(v > 0)) return toast("Indique ton solde en dollars, par exemple 12.30")
    try {
      s.donnees.reglages = await api.recharger(v + depenseDuJour(s.donnees.journal))
      rendre()
      toast("Énergie mise à jour")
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

const temps = actionsTemps({ s, rendre, rendreFiche, toast, aller, agir: (nom, el) => actions[nom](el) })
const prospection = actionsProspection({ s, rendre, rendreFiche, toast, aller, modifierProspect: modifier })
const espaceTravail = actionsEspace({ s, rendre, rendreFiche, toast, aller, temps, modifierProspect: modifier, prospection })
Object.assign(actions, espaceTravail.actions, temps.actions, prospection.actions)
brancherGlisser({ ranger: espaceTravail.ranger, deplacer: (id, sens) => actions["t-deplacer"]({ dataset: { id, valeur: sens } }) })
brancher({ donnees: () => s.donnees, moi: () => s.moi, etat: rendreDoux, toast, conflit: espaceTravail.conflit })

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]")
  if (!el) return
  const action = actions[el.dataset.action]
  if (action) action(el, e)
})
// Après les actions : la pilule des sélecteurs glisse vers le nouveau choix.
brancherCurseur()

// Au survol d'un bouton, le remplissage part de la souris.
document.addEventListener("pointerover", (e) => {
  const b = e.target.closest?.(".bouton")
  if (!b || e.pointerType === "touch") return
  const r = b.getBoundingClientRect()
  b.style.setProperty("--x", `${e.clientX - r.left}px`)
  b.style.setProperty("--y", `${e.clientY - r.top}px`)
})

// Notes et montant : enregistrés quand on quitte le champ.
document.addEventListener(
  "change",
  (e) => {
    const el = e.target.closest("[data-champ]")
    if (!el) return
    const p = prospect(el.dataset.id)
    if (!p) return
    if (el.dataset.champ === "notes" && el.value !== p.notes) modifier(p.id, { notes: el.value }, "Notes enregistrées")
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
  if (e.key === "Escape" && (s.fiche || s.feuille)) actions.fermer()
  if (e.key === "Enter" && e.target.matches?.("input[data-rappel]")) {
    e.preventDefault()
    actions["rappel-enregistrer"]()
  }
  if (e.key === "Enter" && !e.shiftKey && e.target.id === "champ-consigne") {
    e.preventDefault()
    actions.consigne()
  }
})

// Le timer : le chiffre qui tourne, le titre de l'onglet, le compte à rebours du focus, et l'oubli à rattraper.
const TITRE = document.title
let secondes = 0
setInterval(() => {
  const n = Date.now()
  document.querySelectorAll("[data-chrono]").forEach((el) => (el.textContent = T.chrono(n - Date.parse(el.dataset.chrono) + Number(el.dataset.cumul || 0))))
  document.querySelectorAll("[data-depuis]").forEach((el) => (el.textContent = T.hm(n - Date.parse(el.dataset.depuis))))
  const x = s.donnees?.espace && s.moi && T.enCours(s.donnees.espace, s.moi)
  document.title = x ? `${T.chrono(n - Date.parse(x.debut) + T.cumulDe(x))} · ${titreDe(s, x)}` : TITRE
  temps.tic()
  if (++secondes % 60 === 0 && !saisit()) temps.verifierOubli()
}, 1000)

// Au retour sur l'app, puis toutes les 2 minutes tant qu'elle est à l'écran : on voit vite ce que l'autre a fait.
const actualiser = (age) => !document.hidden && s.connecte && s.moi && !s.demo && Date.now() - dernierChargement > age && chargerDonnees(true)
document.addEventListener("visibilitychange", () => actualiser(20_000))
setInterval(() => actualiser(110_000), 120_000)

// Une nouvelle version est publiée : l'app se recharge toute seule quand on revient dessus. Si on est en train de s'en servir, elle le propose.
let version = ""
let versionProposee = ""
const occupe = () => saisit() || s.fiche || s.feuille || (s.vue === "notes" && s.note) || enAttente() || s.brouillonRappel.titre || [...document.querySelectorAll("form[data-form] input, #champ-consigne")].some((c) => c.value)
async function mettreAJour() {
  await Promise.all(["./", "build/main.js", "style.css"].map((f) => fetch(f, { cache: "reload" }))).catch(() => {})
  location.reload()
}
async function verifierVersion(auRetour) {
  if (document.hidden && version) return
  const r = await fetch("build/main.js", { method: "HEAD", cache: "no-store" }).catch(() => null)
  const v = r?.ok && r.headers.get("last-modified")
  if (!v) return
  version ||= v
  if (v === version) return
  if (auRetour && !occupe()) return mettreAJour()
  if (v === versionProposee || $(".toast")) return
  versionProposee = v
  toast("Nouvelle version de l'app", { nom: "Mettre à jour", faire: mettreAJour })
}
document.addEventListener("visibilitychange", () => verifierVersion(true))
setInterval(verifierVersion, 120_000)
verifierVersion()

// ─── Démarrage ───────────────────────────────────────────────────────────────

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault()
  invitation = e
  s.peutInstaller = true
  if (s.connecte && s.donnees) rendre()
})
window.addEventListener("appinstalled", () => localStorage.setItem("agent-astuce-installer", "1"))

// Le lien d'installation (#u=…&k=…) est déjà rangé par le petit script en tête de index.html.
s.connecte = s.demo || api.estLocal() || Boolean(api.lireConnexion())
if (s.demo && !s.moi) s.moi = "Martin"
if (s.vue === "rappels" || s.vue === "suivi") s.vue = s.vue === "rappels" ? "agenda" : "prospects"
rendre()
if (s.connecte && s.moi) chargerDonnees()

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {})
