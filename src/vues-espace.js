// Les écrans de l'espace de travail : navigation, Aujourd'hui, Projets, Notes, Agenda, ajout rapide, recherche.

import { aNoter, chiffresSuivi, energie, quandRappel, rappelsDus, valeurProspect } from "./calculs.js"
import { casesDe, BOUTONS, extrait } from "./editeur.js"
import * as E from "./espace.js"
import { dateAvecAnnee, dateCourte, dateLongue, ecartJours, esc, escLiens, euros, ilYa, jourParis, pluriel, plusJours } from "./outils.js"
import { avatar, carteCoupDeCoeur, carteEnergie, carteInstaller, carteTodo, classeNote, I, infosProspect, liensProspect, messagesProspect, puceStatut, salut } from "./vues.js"
import * as P from "./prospection.js"
import { apresLeOui, carteADecider, carteArchive, carteAttente, comptesProjets, feuilleNon, feuilleOui, feuillePlusTard, ongletsProjets, vueArchives, vueEnProspection } from "./vues-prospection.js"
import { blocTache, boutonTimer, carteTempsProjet, feuilleTemps, ligneAujourdhui, LIRE, puceEtape, puceTemps, reglagesProjet, STOP, timerMenu, timerTel, tourneSur } from "./vues-temps.js"

const PERSONNES = ["Martin", "Nino", "Les deux"]
const icone = (svg, n = 18) => svg.replace("<svg", `<svg width="${n}" height="${n}"`)
const nomProjet = (s, id) => s.donnees.espace.projets.find((p) => p.id === id)?.nom || ""

// ─── Navigation ──────────────────────────────────────────────────────────────

const ONGLETS = [["aujourdhui", "jour", "Aujourd'hui"], ["projets", "projets", "Projets"], ["notes", "notes", "Notes"], ["agenda", "agenda", "Agenda"], ["temps", "horloge", "Temps"], ["prospects", "prospects", "Prospects"], ["agent", "agent", "Agent"]]
/** Sur téléphone, cinq onglets : le temps s'ouvre par sa barre, par Aujourd'hui et par l'horloge en haut. */
const ONGLETS_TEL = ONGLETS.filter(([v]) => !["temps", "agent"].includes(v))

function badges(s) {
  if (!s.donnees) return {}
  return { aujourdhui: aFaire(s), prospects: aNoter(s.donnees.prospects).length }
}
/** Le même nombre partout : tâches du jour ou en retard, rendez-vous, clients à relancer, rappels arrivés à échéance. */
function aFaire(s) {
  const { espace, rappels } = s.donnees
  const j = espace && E.maJournee(espace, s.moi, s.aujourdhui)
  return (j ? j.dues.length + j.rdv.length + j.clients.length + P.aDecider(espace, s.aujourdhui).length : 0) + rappelsDus(rappels, s.aujourdhui).filter((r) => r.dans <= 0).length
}
const ongletActif = (s) => (s.vue === "projet" ? "projets" : s.vue)
const bouton = (s, b, [vue, ico, nom]) =>
  `<button data-action="vue" data-valeur="${vue}" class="${ongletActif(s) === vue ? "actif" : ""}" ${ongletActif(s) === vue ? 'aria-current="page"' : ""}>${I[ongletActif(s) === vue ? `${ico}:plein` : ico] || I[ico]}<span class="libelle">${nom}</span>${b[vue] ? `<span class="badge">${b[vue]}</span>` : ""}</button>`

const logo = '<div class="logo"><span class="points"><i></i><i></i></span>agent <small>· twenty uno</small></div>'
/** Ce qui n'est pas encore arrivé au tableau. Rien à l'écran quand tout est enregistré. */
export const etatEnvoi = () => (E.enAttente() ? `<span class="envoi" title="Gardé sur cet appareil, envoyé dès que possible">${pluriel(E.enAttente(), "changement")} à envoyer</span>` : "")

export function lateral(s) {
  const b = badges(s)
  const projets = s.donnees?.espace ? E.projetsActifs(s.donnees.espace) : []
  return `${logo}
    <button class="chercher" data-action="chercher">${icone(I.loupe, 17)}<span>Chercher</span><kbd>⌘K</kbd></button>
    <button class="bouton petit ajouter" data-action="ajouter">${icone(I.plus, 16)} Ajouter</button>
    <nav class="menu" aria-label="Menu">${ONGLETS.map((o) => bouton(s, b, o)).join("")}</nav>
    ${projets.length ? `<div class="menu-titre">En cours</div><div class="menu-projets">${projets.slice(0, 8).map((p) => `<button data-action="projet" data-id="${esc(p.id)}" class="${s.vue === "projet" && s.projet === p.id ? "actif" : ""}" style="--pastille:var(--${teinteProjet(E.avancement(s.donnees.espace, p.id)).c}-vif)"><span>${esc(p.nom)}</span>${balleCourte(p)}</button>`).join("")}</div>` : ""}
    <div class="menu-bas">${timerMenu(s)}<span class="js-envoi">${etatEnvoi()}</span>
      <div class="menu-moi">${avatar(s.moi, "petit")}<span>${esc(s.moi)}</span>${s.demo ? '<span class="demo-bandeau">Démo</span>' : ""}<button class="rond mini-rond" data-action="rafraichir" title="Actualiser" aria-label="Actualiser">${I.rafraichir}</button></div>
    </div>`
}

export function barre(s) {
  return `<header class="barre">${logo}
    <div class="barre-droite">
      <span class="js-envoi">${etatEnvoi()}</span>
      ${s.demo ? '<span class="demo-bandeau">Démo</span>' : ""}
      ${s.donnees?.espace ? `<button class="rond ${s.vue === "temps" ? "actif" : ""}" data-action="vue" data-valeur="temps" aria-label="Le temps">${I.horloge}</button>` : ""}
      <button class="rond" data-action="chercher" aria-label="Chercher">${I.loupe}</button>
      <button data-action="vue" data-valeur="agent" aria-label="L'agent et les réglages">${avatar(s.moi)}</button>
    </div>
  </header>`
}

/** Sur téléphone et tablette. L'agent et les réglages sont derrière la photo, en haut à droite. */
export function nav(s) {
  const b = badges(s)
  return `${timerTel(s)}<button class="plus-flottant" data-action="ajouter" aria-label="Ajouter">${I.plus}</button>
    <nav class="nav" aria-label="Menu">${ONGLETS_TEL.map((o) => bouton(s, b, o)).join("")}</nav>`
}

// ─── Morceaux ────────────────────────────────────────────────────────────────

export const texteJour = (date, aujourdhui, n = ecartJours(aujourdhui, date)) =>
  n === 0 ? "aujourd'hui" : n === 1 ? "demain" : n === -1 ? "hier" : n > 1 && n < 7 ? dateCourte(date).split(" ")[0].replace(".", "") + " " + Number(date.slice(8)) : dateAvecAnnee(date, aujourdhui)
function echeance(date, aujourdhui) {
  if (!date) return ""
  const n = ecartJours(aujourdhui, date)
  return `<span class="quand ${n < 0 ? "retard" : n === 0 ? "jour-meme" : ""}">${esc(texteJour(date, aujourdhui, n))}</span>`
}
/** Le jour d'une tâche, en petite pastille : jaune aujourd'hui, rouge en retard. */
function puceJour(date, aujourdhui) {
  if (!date) return ""
  const n = ecartJours(aujourdhui, date)
  const texte = texteJour(date, aujourdhui, n)
  return `<span class="jour-puce ${n < 0 ? "retard" : n === 0 ? "auj" : ""}">${esc(texte[0].toUpperCase() + texte.slice(1))}</span>`
}

function ligneTache(t, s, { projet = true } = {}) {
  const meta = [projet && t.projet ? esc(nomProjet(s, t.projet)) : "", t.faitLe ? `fait ${esc(ilYa(t.faitLe, s.aujourdhui))}${t.faitPar ? ` par ${esc(t.faitPar)}` : ""}` : ""].filter(Boolean).join(" · ")
  const jour = t.faitLe ? "" : puceJour(t.echeance, s.aujourdhui)
  return `<div class="ligne tache-p ${t.faitLe ? "faite" : ""} ${tourneSur(s, t) ? "tourne" : ""}">
    <button class="case" data-action="t-cocher" data-id="${esc(t.id)}" aria-label="${t.faitLe ? "Pas encore fait" : "Fait"} : ${esc(t.titre)}">${I.coche}</button>
    <button class="ligne-corps" data-action="ouvrir" data-genre="tache" data-id="${esc(t.id)}"><span class="ligne-titre">${esc(t.titre)}</span>${meta ? `<span class="ligne-meta">${meta}</span>` : ""}${jour ? `<span class="jour-dans">${jour}</span>` : ""}</button>
    ${jour}${t.qui ? avatar(t.qui, "petit") : ""}${boutonTimer(s, t)}
  </div>`
}
/** Une pastille de jour pour un rappel : « Dans 4 jours », « En retard de 2 jours »… */
const puceRappel = (r) => `<span class="jour-puce ${r.dans < 0 ? "retard" : r.dans === 0 ? "auj" : ""}">${esc(quandRappel(r.dans).replace(/^./, (c) => c.toUpperCase()))}</span>`

const depuisBalle = (p, aujourdhui) => (p.balleDepuis ? ecartJours(p.balleDepuis, aujourdhui) : 0)
const balleCourte = (p) => (p.balle === "Client" ? '<span class="avatar client petit" title="Chez le client">C</span>' : p.balle ? avatar(p.balle, "petit") : "")
const balle = (p, s) => {
  const n = depuisBalle(p, s.aujourdhui)
  return p.balle ? `<span class="puce balle ${p.balle === "Client" && n >= 5 ? "orange" : ""}">${balleCourte(p)} ${p.balle === "Client" ? "Chez le client" : `À ${esc(p.balle)} de jouer`}${n ? ` · ${n} j` : ""}</span>` : ""
}
/** La couleur et l'icône d'une étape, d'après son nom (texte libre). Sinon, la palette dans l'ordre des étapes. */
const TEINTES = [
  [/[ée]tude|veille|analyse/i, "pierre", "loupe"],
  [/r[ée]ponse|attente/i, "orange", "sablier"],
  [/prise de contact/i, "bleu", "mail"],
  [/cadrage|brief|appel|d[ée]couverte|rendez|rdv|devis|contact/i, "lilas", "cadrage"],
  [/maquette|design|graphi|wireframe|identit[ée]|logo/i, "rose", "maquette"],
  [/d[ée]v|int[ée]gr|code|site|technique|mobile/i, "bleu", "code"],
  [/contenu|texte|photo|r[ée]daction|image|vid[ée]o|post|r[ée]seau/i, "jaune", "contenu"],
  [/ligne|lancement|livr|publi|mise en/i, "vert", "livraison"],
  [/paiement|factur|acompte|solde|encaiss/i, "orange", "euro"],
  [/suivi|maintenance|apr[èe]s|bilan|retour/i, "pierre", "coeur"],
]
const ORDRE_TEINTES = ["lilas", "rose", "bleu", "jaune", "vert", "orange"]
export function teinte(nom = "", k = 0) {
  const t = TEINTES.find(([re]) => re.test(nom))
  return t ? { c: t[1], i: t[2] } : { c: ORDRE_TEINTES[k % ORDRE_TEINTES.length], i: "drapeau" }
}
/** La teinte d'un projet : celle de son étape en cours (menthe quand tout est fait, pierre sans tâche). */
export function teinteProjet(a) {
  if (!a.total) return { c: "pierre", i: "liste" }
  if (!a.encours) return { c: "vert", i: "fait" }
  return teinte(a.encours.nom, a.etapes.indexOf(a.encours))
}

const section = (titre, contenu, compte = "") => (contenu ? `<div class="groupe"><div class="groupe-titre">${titre}${compte ? `<span>${compte}</span>` : ""}</div>${contenu}</div>` : "")
const repli = (s, cle, titre, contenu) =>
  `<div class="groupe"><button class="groupe-titre repli ${s.ouverts[cle] ? "ouvert" : ""}" data-action="deplier" data-valeur="${esc(cle)}" aria-expanded="${Boolean(s.ouverts[cle])}">${titre}</button>${s.ouverts[cle] ? contenu : ""}</div>`

/** Tant que le script du tableau n'a pas la nouvelle version. */
export const vueBientot = () => '<div class="carte"><div class="titre-carte">Presque prêt</div><p class="sous">Les projets, les notes et l\'agenda s\'ouvriront ici dès que le script du tableau Google sera mis à jour.</p></div>'

// ─── Aujourd'hui ─────────────────────────────────────────────────────────────

/** Une tuile de couleur avec un grand chiffre, comme sur la planche. Le chiffre monte depuis zéro à l'arrivée sur l'écran. */
export const tuile = ({ couleur, nom, ico, valeur, suffixe = "", sur = "", detail = "", action = "" }) =>
  `<${action ? `button ${action}` : "div"} class="tuile-chiffre ${couleur}"><span class="haut">${nom}<span class="rond">${icone(I[ico], 18)}</span></span><span><span class="valeur"><span data-compte="${valeur}" data-suffixe="${suffixe}">${Number(valeur).toLocaleString("fr-FR")}${suffixe}</span>${sur ? `<small>${sur}</small>` : ""}</span>${detail ? `<span class="detail">${detail}</span>` : ""}</span></${action ? "button" : "div"}>`

function carteHero(s, nombre, j) {
  const reste = nombre ? `${nombre} chose${nombre > 1 ? "s" : ""} à faire.` : "rien d'urgent."
  const c = chiffresSuivi(s.donnees.prospects, s.aujourdhui)
  const prochain = j.rdv.find((r) => r.debut) || j.rdv[0]
  const noter = aNoter(s.donnees.prospects).length
  return `<div class="carte hero">
    <div class="surtitre">${esc(dateLongue(s.aujourdhui))}</div>
    <h1 class="grand">${salut(s)}<b>${reste}</b></h1>
    <div class="hero-agent"><span class="rond">${icone(I["agent:plein"], 20)}</span><p>${s.phrase}</p></div>
    <div class="tuiles-chiffres">
      ${tuile({ couleur: "citron", nom: "À faire", ico: "liste", valeur: j.dues.length, detail: j.dues.length ? "aujourd'hui ou en retard" : "rien en retard" })}
      ${tuile({ couleur: "lilas", nom: "Rendez-vous", ico: "agenda", valeur: j.rdv.length, detail: prochain ? `${prochain.debut ? `à ${esc(prochain.debut)}` : "aujourd'hui"}` : "aucun aujourd'hui", action: 'data-action="vue" data-valeur="agenda"' })}
      ${tuile({ couleur: "orange", nom: "À noter", ico: "prospects", valeur: noter, detail: noter ? "prospects de l'agent" : "tout est noté", action: 'data-action="vue" data-valeur="prospects"' })}
      ${tuile({ couleur: "noir", nom: "Contacts", ico: "message", valeur: c.contactsSemaine, sur: `/${s.objectif}`, detail: "cette semaine" })}
    </div>
    ${ligneAujourdhui(s)}
  </div>`
}

function carteAbsence(s) {
  const { espace, reglages } = s.donnees
  const lui = E.autre(s.moi)
  const a = E.pendantAbsence(espace, reglages, s.moi)
  const moments = E.MOMENTS.filter(([m]) => E.dispoDe(espace, lui, s.aujourdhui).includes(m)).map(([, n]) => n.toLowerCase())
  const commun = E.ensemble(espace, s.aujourdhui).map(([, n]) => n.toLowerCase())
  const heure = (f) => `${ilYa(jourParis(new Date(f.creeLe)), s.aujourdhui)} à ${new Date(f.creeLe).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })}`
  const actions = s.ouverts.absence ? a.actions : a.actions.slice(0, 5)
  return `<div class="carte absence ${a.total ? "neuf" : ""}">
    <div class="surtitre">${a.total ? "Pendant ton absence" : `Du côté de ${lui}`}</div>
    ${a.relais.map((f) => `<div class="relais ${esc(f.auteur)}">${avatar(f.auteur, "petit")}<div><div class="relais-texte">${escLiens(f.texte)}</div><div class="ligne-meta">${f.projet ? `${esc(nomProjet(s, f.projet))} · ` : ""}${esc(heure(f))}</div></div></div>`).join("")}
    ${actions.length ? `<ul class="actions-lui">${actions.map((f) => `<li>${esc(lui)} ${esc(f.texte)}</li>`).join("")}</ul>` : ""}
    ${a.actions.length > actions.length ? `<button class="lien" data-action="deplier" data-valeur="absence">Voir les ${a.actions.length - actions.length} autres</button>` : ""}
    ${a.total ? "" : `<p class="sous">Rien de neuf depuis ton dernier passage.</p>`}
    <p class="sous presence">${avatar(lui, "petit")} <span>${moments.length ? `Aujourd'hui, ${lui} bosse : ${moments.join(", ")}.${commun.length ? ` <b>À deux : ${commun.join(", ")}.</b>` : ""}` : `${lui} n'a pas indiqué ses horaires du jour.`}</span></p>
    <div class="rangee">${a.total ? '<button class="bouton petit" data-action="vu">C\'est vu</button>' : ""}<button class="bouton petit clair" data-action="ouvrir" data-genre="relais">Passer le relais</button></div>
  </div>`
}

function carteJournee(s, j, rappels) {
  const rdv = j.rdv.length ? `<div class="rdv-projet">${j.rdv.map((r) => `<button class="rdv-carte" data-action="ouvrir" data-genre="rdv" data-id="${esc(r.id)}"><span class="rdv-date heure"><b>${esc(r.debut || "Jour")}</b></span><span><b>${esc(r.titre)}</b><small>${[r.lieu, nomProjet(s, r.projet)].filter(Boolean).map(esc).join(" · ")}</small></span>${r.qui ? avatar(r.qui, "petit") : ""}</button>`).join("")}</div>` : ""
  const rap = rappels.map((r) => `<div class="ligne tache-p"><button class="case" data-action="rappel-fait" data-id="${esc(r.id)}" aria-label="Fait : ${esc(r.titre)}">${I.coche}</button><button class="ligne-corps" data-action="vue" data-valeur="rappels"><span class="ligne-titre">${esc(r.titre)}</span><span class="jour-dans">${puceRappel(r)}</span></button>${puceRappel(r)}</div>`).join("")
  const clients = j.clients.map((p) => `<div class="ligne tache-p"><button class="case" data-action="client-relance" data-id="${esc(p.id)}" aria-label="Client relancé : ${esc(p.nom)}">${I.coche}</button><button class="ligne-corps" data-action="projet" data-id="${esc(p.id)}"><span class="ligne-titre">Relancer le client de ${esc(p.nom)}</span><span class="ligne-meta">La balle est chez lui depuis ${depuisBalle(p, s.aujourdhui)} jours</span></button></div>`).join("")
  const vide = !rdv && !rap && !clients && !j.dues.length && !j.suite.length && !j.sansDate.length
  return `<div class="carte journee"><div class="surtitre">Ma journée</div>
    <form class="ajout-ligne" data-form="jour"><input class="champ" id="ajout-jour" autocomplete="off" enterkeyhint="done" maxlength="300" placeholder="Ajouter : maquette @${E.autre(s.moi).toLowerCase()} vendredi"><button class="rond" aria-label="Ajouter">${I.plus}</button></form>
    ${section("Rendez-vous", rdv)}
    ${section("À faire", j.dues.map((t) => ligneTache(t, s)).join("") + clients)}
    ${section("À ne pas oublier", rap)}
    ${section("Ensuite, sur tes projets", j.suite.map((t) => ligneTache(t, s)).join(""))}
    ${vide ? '<p class="vide">Rien de prévu. Profites-en pour avancer sur un projet ou contacter un prospect.</p>' : ""}
    ${section("Quand tu peux", j.sansDate.slice(0, 4).map((t) => ligneTache(t, s)).join(""))}
    ${j.sansDate.length > 4 ? repli(s, "sansDate", `Les ${j.sansDate.length - 4} autres sans date`, j.sansDate.slice(4).map((t) => ligneTache(t, s)).join("")) : ""}
    ${j.faites.length ? repli(s, "faites", `Fait aujourd'hui (${j.faites.length})`, j.faites.map((t) => ligneTache(t, s)).join("")) : ""}
  </div>`
}

export function vueAujourdhui(s) {
  const { espace } = s.donnees
  const rappels = rappelsDus(s.donnees.rappels, s.aujourdhui)
  const j = espace ? E.maJournee(espace, s.moi, s.aujourdhui) : { dues: [], suite: [], sansDate: [], rdv: [], clients: [], faites: [] }
  const bas = energie(s.donnees.journal, s.donnees.reglages).pct < 0.25
  return `<div class="grille">
    ${carteInstaller(s)}
    <div class="col-7 pile fondue">${carteHero(s, aFaire(s), j)}${espace ? carteJournee(s, j, rappels) + carteADecider(s) : ""}${carteTodo(s)}</div>
    <div class="col-5 pile fondue">${espace ? carteAbsence(s) : vueBientot()}${bas ? carteEnergie(s) : ""}${carteCoupDeCoeur(s)}</div>
  </div>`
}

// ─── Projets ─────────────────────────────────────────────────────────────────

const signesSansProjet = (s) => s.donnees.prospects.filter((p) => p.statut === "Signé" && !s.donnees.espace.projets.some((x) => x.prospect === p.id))

function carteProjet(p, s) {
  const a = E.avancement(s.donnees.espace, p.id)
  const reste = E.resteAEncaisser(p, s.donnees.prospects)
  const i = a.encours ? a.etapes.indexOf(a.encours) : -1
  const t = teinteProjet(a)
  const haut = !a.total ? "Pas encore de tâche" : i >= 0 ? `Étape ${i + 1} sur ${a.etapes.length}` : "Tout est fait"
  const points = a.etapes.map((e, k) => (k === i ? `<span class="ici">${icone(I[teinte(e.nom, k).i], 15)}${esc(e.nom)}</span>` : `<i class="${e.total && e.faites === e.total ? "fait" : ""}" title="${esc(e.nom)}"></i>`)).join("")
  return `<button class="carte projet teinte ${t.c}" data-action="projet" data-id="${esc(p.id)}">
    <span class="projet-haut"><span class="puce blanche">${haut}</span>${p.qui ? avatar(p.qui, "petit") : ""}</span>
    <span><span class="projet-nom">${esc(p.nom)}</span>${p.client ? `<span class="prospect-lieu">${esc(p.client)}</span>` : ""}</span>
    ${a.etapes.length ? `<span class="points">${points}</span>` : ""}
    ${a.prochaine ? `<span class="projet-suite"><small>Prochaine tâche</small>${esc(a.prochaine.titre)}</span>` : ""}
    <span class="puces">${balle(p, s)}${p.echeance ? `<span class="puce">${icone(I.livraison, 14)} ${echeance(p.echeance, s.aujourdhui)}</span>` : ""}${reste ? `<span class="puce">${icone(I.euro, 14)} ${euros(reste)} à encaisser</span>` : ""}</span>
  </button>`
}

/** Les résultats de la prospection, d'un coup d'œil : sites envoyés, retours, ventes, et ce que ça peut rapporter. */
function carteResultats(s) {
  const { espace, prospects } = s.donnees
  // Un prospect relié à un projet compte dans le projet, pas une deuxième fois dans « en discussion ».
  const c = chiffresSuivi(prospects.filter((x) => !espace.projets.some((p) => p.prospect === x.id)), s.aujourdhui)
  // Un site signé compte une seule fois : par le montant de son projet s'il existe, sinon par celui de sa fiche prospect.
  const signeEnCours = E.projetsActifs(espace).filter((p) => !P.enProspection(p)).reduce((n, p) => n + (Number(p.montant) || 0), 0) + signesSansProjet(s).reduce((n, p) => n + valeurProspect(p), 0)
  const potentiel = c.enJeu + signeEnCours
  const avec = (n) => espace.projets.filter((p) => E.niveau(p, espace) >= n)
  const developpes = avec(3).length // site V1 fini (jalon 3), envoyé ou non
  const envoyes = avec(4).length // site envoyé au client (jalon 4)
  const retours = avec(5).length // le client a répondu à l'e-mail (jalon 5)
  const vendus = avec(6) // le site est vendu (jalon 6)
  const caVendu = vendus.reduce((n, p) => n + (Number(p.montant) || 0), 0)
  return `<div class="stats-projets tuiles-chiffres" aria-label="Résultats de la prospection">
    ${tuile({ couleur: "bleu", nom: "Sites envoyés", ico: "envoi", valeur: envoyes, detail: developpes ? `sur ${developpes} site${developpes > 1 ? "s" : ""} développé${developpes > 1 ? "s" : ""}` : "aucun site développé pour l'instant" })}
    ${tuile({ couleur: "lilas", nom: "Retours clients", ico: "message", valeur: retours, detail: envoyes >= 10 ? `${Math.round((retours / envoyes) * 100)} % des sites envoyés` : `sur ${pluriel(envoyes, "site")} envoyé${envoyes > 1 ? "s" : ""}` })}
    ${tuile({ couleur: "vert", nom: "Sites vendus", ico: "balle", valeur: vendus.length, detail: vendus.length ? `${euros(caVendu)} vendus` : "pas encore de vente" })}
    ${tuile({ couleur: "noir", nom: "CA potentiel", ico: "euro", valeur: potentiel, suffixe: " €", detail: `${euros(c.enJeu)} en discussion · ${euros(signeEnCours)} en projets` })}
  </div>`
}

export function vueProjets(s) {
  const { espace } = s.donnees
  if (!espace) return vueBientot()
  const actifs = E.projetsActifs(espace).filter((p) => !P.enProspection(p))
  const finis = espace.projets.filter((p) => p.termineLe && !P.estArchive(p)).sort((a, b) => (a.termineLe < b.termineLe ? 1 : -1))
  const du = espace.projets.reduce((n, p) => n + E.resteAEncaisser(p, s.donnees.prospects), 0)
  const signes = signesSansProjet(s)
  // En haut, trois onglets : les prospects (avant leur oui), les vrais projets, les archives.
  const tete = `<div class="tete pr-tete"><div><h2 class="section">Les <b>projets</b></h2>${du ? `<p class="sous">${euros(du)} à encaisser</p>` : ""}</div>${ongletsProjets(s, comptesProjets(espace))}<button class="bouton petit" data-action="ajouter" data-valeur="projet">${icone(I.plus, 16)} ${s.projetsOnglet === "prospection" ? "Nouveau prospect" : "Nouveau projet"}</button></div>`
  if (s.projetsOnglet === "prospection") return tete + vueEnProspection(s)
  if (s.projetsOnglet === "archives") return tete + vueArchives(s)
  return `${tete}
    ${carteResultats(s)}
    ${signes.map((p) => `<div class="carte bandeau"><span><b>${esc(p.nom)}</b> a signé. On ouvre son projet ?</span><button class="bouton petit" data-action="projet-prospect" data-id="${esc(p.id)}">Créer le projet</button></div>`).join("")}
    ${actifs.length ? `<div class="cartes">${actifs.map((p) => carteProjet(p, s)).join("")}</div>` : `<div class="carte"><div class="titre-carte">Aucun projet en cours</div><p class="sous">Crées-en un : choisis un parcours tout prêt, la maquette de l'accueil d'abord ou le devis d'abord. Il n'y a plus qu'à cocher.</p></div>`}
    ${finis.length ? `<div style="margin-top:22px">${repli(s, "finis", `Terminés (${finis.length})`, `<div class="cartes">${finis.map((p) => carteProjet(p, s)).join("")}</div>`)}</div>` : ""}`
}

const auto = (table, o, col, extra = "") => `data-table="${table}" data-id="${esc(o.id)}" data-col="${col}" id="${table}-${col}" ${extra}`
const segment = (table, o, col, valeurs) => `<div class="segment">${valeurs.map(([v, nom]) => `<button type="button" data-action="regler" data-table="${table}" data-id="${esc(o.id)}" data-col="${col}" data-valeur="${esc(v)}" class="${(o[col] || "") === v ? "actif" : ""}">${nom}</button>`).join("")}</div>`

function filProjet(p, s) {
  const tout = s.donnees.espace.fil.filter((f) => f.projet === p.id).sort((a, b) => (a.creeLe < b.creeLe ? 1 : -1))
  const montres = s.ouverts.fil ? tout : tout.slice(0, 8)
  return `<div class="carte fil-projet"><div class="surtitre">Le fil du projet</div>
    <form class="ajout-ligne" data-form="fil"><input class="champ" id="ajout-fil" autocomplete="off" enterkeyhint="send" maxlength="2000" placeholder="Un mot pour ${E.autre(s.moi)}…"><button class="rond" aria-label="Envoyer">${I.haut}</button></form>
    ${montres.map((f) => (f.genre === "action" ? `<div class="fil-action">${esc(f.auteur)} ${esc(f.texte)} <span>· ${esc(ilYa(jourParis(new Date(f.creeLe)), s.aujourdhui))}</span></div>` : `<div class="relais ${esc(f.auteur)}">${avatar(f.auteur, "petit")}<div><div class="relais-texte">${escLiens(f.texte)}</div><div class="ligne-meta">${esc(ilYa(jourParis(new Date(f.creeLe)), s.aujourdhui))}</div></div></div>`)).join("") || '<p class="vide">Rien pour l\'instant.</p>'}
    ${tout.length > montres.length ? '<button class="lien" data-action="deplier" data-valeur="fil">Tout voir</button>' : ""}
  </div>`
}

/** Les prospects qu'on peut relier à un projet : les derniers trouvés d'abord, sans les refusés ni ceux qui ont déjà leur projet. */
function choixProspect(s, choisi = "", vide = "Aucun") {
  const { prospects, espace } = s.donnees
  const libres = prospects
    .filter((p) => p.id === choisi || (!espace.projets.some((x) => x.prospect === p.id) && !["Perdu", "Ne plus contacter"].includes(p.statut) && p.avis !== "Pas pour nous"))
    .sort((a, b) => (a.date === b.date ? b.note - a.note : a.date < b.date ? 1 : -1))
  const groupe = (p) => (p.date === s.dernierJour ? 0 : ["Top", "Bon"].includes(p.avis) ? 1 : 2)
  const noms = [s.dernierJour === s.aujourdhui ? "Trouvés ce matin" : "Dernière tournée", "Vos Top et Bon", "Les autres"]
  const option = (p) => `<option value="${esc(p.id)}" ${p.id === choisi ? "selected" : ""}>${esc([p.nom, p.categorie].filter(Boolean).join(" · "))}</option>`
  return `<option value="">${vide}</option>${choisi && !libres.some((p) => p.id === choisi) ? `<option value="${esc(choisi)}" selected>Prospect retiré du tableau</option>` : ""}${noms
    .map((nom, i) => [nom, libres.filter((p) => groupe(p) === i)])
    .map(([nom, liste]) => (liste.length ? `<optgroup label="${nom}">${liste.map(option).join("")}</optgroup>` : ""))
    .join("")}`
}
const resumeProspect = (x) => `${x.note ? `<div class="note ${classeNote(x.note)}">${x.note}</div>` : ""}<div class="prospect-resume"><div class="prospect-nom">${esc(x.nom)}</div><div class="prospect-lieu">${esc([x.categorie, x.ville].filter(Boolean).join(" · "))}</div></div>`

/** « exemple.fr » ou « @marque », tapés à la main → une adresse qui s'ouvre. */
const adresse = (v = "") => (/^https?:\/\//i.test(v) ? v : /^\S+\.\S{2,}$/.test(v) ? `https://${v}` : "")
const instagram = (v = "") => (/^@?[\w.]+$/.test(v) && !/instagram\.com/i.test(v) ? `https://www.instagram.com/${v.replace("@", "")}` : adresse(v))

/** La fiche remplie par vous, sous la même forme qu'un prospect de l'agent. L'e-mail et le téléphone viennent du contact du projet. */
function prospectMaison(p, s) {
  const f = E.ficheDe(s.donnees.espace, p.id)
  if (!f || !E.CHAMPS_FICHE.some((c) => f[c])) return null
  const contact = p.contact || ""
  return {
    ...Object.fromEntries(E.CHAMPS_FICHE.map((c) => [c, f[c] || ""])),
    nom: p.nom,
    categorie: f.activite,
    site: adresse(f.site?.trim()),
    instagram: instagram(f.instagram?.trim()),
    email: /[^\s<>·,;:()]+@[^\s<>·,;:()]+\.[a-z]{2,}/i.exec(contact)?.[0] || "",
    telephone: /(?:\+\d{2}|0\d)(?:[ .-]?\d){7,11}/.exec(contact)?.[0] || "",
  }
}

/** Les infos du prospect, dans son projet : celles de l'agent, ou les vôtres. Repliées sur téléphone et une fois le site vendu. */
function cartesProspect(p, s) {
  const agent = p.prospect && s.donnees.prospects.find((x) => x.id === p.prospect)
  const maison = prospectMaison(p, s)
  const carte = (x, titre, bouton, cle, suite = "") => {
    const ouvert = Boolean(s.ouverts[cle])
    const liens = liensProspect(x)
    return `<div class="carte prospect-lie"><div class="surtitre">${titre} ${bouton}</div>
      <div class="prospect-haut">${resumeProspect(x)}${x.statut ? puceStatut(x.statut) : ""}</div>
      ${liens ? `<div class="liens">${liens}</div>` : ""}
      ${ouvert ? `<div class="prospect-details"><div>${infosProspect(x)}</div><div>${messagesProspect(x, false)}${suite}</div></div>` : ""}
      <button class="lien" data-action="deplier" data-valeur="${esc(cle)}" data-etat="${ouvert ? 1 : ""}" aria-expanded="${ouvert}">${ouvert ? "Replier" : "Voir les infos et le message"}</button>
    </div>`
  }
  const remplir = (nom, classe) => `<button class="${classe}" data-action="ouvrir" data-genre="fiche" data-id="${esc(p.id)}">${nom}</button>`
  if (!agent && !maison)
    return `<div class="carte prospect-lie prospect-vide"><div><div class="titre-carte">Qui est le prospect ?</div><p class="sous">Son site actuel, ce que vous savez de lui, le message à envoyer.</p></div>
      <div class="rangee"><select class="champ" aria-label="Choisir un prospect trouvé par l'agent" ${auto("projets", p, "prospect")}>${choixProspect(s, p.prospect, "Choisir un prospect de l'agent")}</select>${remplir("Remplir nous-mêmes", "bouton petit clair")}</div></div>`
  return `${agent ? carte(agent, "Le prospect, par l'agent", `<button class="lien" data-action="fiche" data-id="${esc(agent.id)}">Avis et suivi</button>`, `prospect${p.id}`, agent.notes ? `<div class="bloc"><h4>Vos notes</h4><p>${escLiens(agent.notes)}</p></div>` : "") : ""}${maison ? carte(maison, agent ? "Vos infos" : "Le prospect", remplir("Modifier", "lien"), `fiche${p.id}`, maison.message || agent ? "" : `<div class="bloc"><h4>Le message à envoyer</h4><p class="sous" style="margin-bottom:12px">Pas encore écrit.</p>${remplir("Écrire le message", "bouton petit clair")}</div>`) : ""}`
}

/** La fiche à remplir. Chaque champ s'enregistre tout seul. */
function feuilleFiche(s, p) {
  const f = { id: E.idFiche(p.id), ...E.ficheDe(s.donnees.espace, p.id) }
  const ligne = (col, nom, aide, extra = "") => `<label class="etiquette" for="fiches-${col}">${nom}</label><input class="champ" autocomplete="off" ${auto("fiches", f, col, `maxlength="300" ${extra}`)} placeholder="${esc(aide)}" value="${esc(f[col])}">`
  const texte = (col, nom, aide, lignes = 3) => `<label class="etiquette" for="fiches-${col}">${nom}</label><textarea class="champ" rows="${lignes}" ${auto("fiches", f, col, 'maxlength="8000"')} placeholder="${esc(aide)}">${esc(f[col])}</textarea>`
  return `${teteFeuille(esc(p.nom))}
    <div class="bloc"><h4>Le prospect</h4>${ligne("activite", "Activité et ville", "Céramiste · Annecy")}${ligne("site", "Adresse de leur site", "exemple.fr", 'inputmode="url" autocapitalize="off"')}${ligne("instagram", "Instagram", "@marque", 'autocapitalize="off"')}${texte("siteActuel", "Leur site aujourd'hui", "Vieux, lent sur téléphone, pas de vente en ligne…", 2)}</div>
    <div class="bloc"><h4>Pourquoi et comment</h4>${texte("pourquoi", "Pourquoi lui", "Ce qui vous a plu, ce qu'un nouveau site lui apporterait")}${texte("aSavoir", "À savoir", "Actualité, taille, personne à connaître…", 2)}${texte("offre", "À proposer", "Boutique en ligne, site vitrine…", 2)}${texte("angle", "Comment l'aborder", "Par qui passer, de quoi lui parler", 2)}</div>
    <div class="bloc"><h4>Les messages</h4>${ligne("accroche", "Objet de l'e-mail", "Une idée pour votre site")}${texte("message", "Le message", "Bonjour…", 9)}${texte("relance", "Message de relance", "Bonjour, je me permets de revenir vers vous…", 5)}</div>
    <button class="bouton" data-action="fermer" style="width:100%">C'est bon</button>`
}

/** La clé de la carte prospect qui contient un message prêt à envoyer, ou rien. */
function messagePret(p, s) {
  const agent = p.prospect && s.donnees.prospects.find((x) => x.id === p.prospect)
  if (agent?.message) return `prospect${p.id}`
  return prospectMaison(p, s)?.message ? `fiche${p.id}` : ""
}

/** Une tâche du projet : la case, le titre, le jour en pastille et qui s'en occupe. */
function tacheProjet(t, s, glisser) {
  const fait = t.faitLe ? `fait ${esc(ilYa(t.faitLe, s.aujourdhui))}${t.faitPar ? ` par ${esc(t.faitPar)}` : ""}` : ""
  const jour = t.faitLe ? "" : puceJour(t.echeance, s.aujourdhui)
  const temps = puceTemps(s, t)
  return `<div class="ligne tache-p ${t.faitLe ? "faite" : ""} ${tourneSur(s, t) ? "tourne" : ""}" data-id="${esc(t.id)}">
    ${glisser ? `<button type="button" class="poignee" data-id="${esc(t.id)}" aria-label="Déplacer : ${esc(t.titre)} (flèches haut et bas)" title="Glisser pour déplacer">${I.poignee}</button>` : ""}
    <button class="case" data-action="t-cocher" data-id="${esc(t.id)}" aria-label="${t.faitLe ? "Pas encore fait" : "Fait"} : ${esc(t.titre)}">${I.coche}</button>
    <button class="ligne-corps" data-action="ouvrir" data-genre="tache" data-id="${esc(t.id)}"><span class="ligne-titre">${esc(t.titre)}</span>${fait ? `<span class="ligne-meta">${fait}</span>` : jour ? `<span class="jour-dans">${jour}</span>` : ""}${temps ? `<span class="tm-dans">${temps}</span>` : ""}</button>
    ${jour}${temps}${t.qui ? avatar(t.qui, "petit") : ""}${boutonTimer(s, t)}
  </div>`
}
const ajoutTache = (nom, id) => `<form class="ajout-ligne discret" data-form="tache" data-etape="${esc(nom)}"><input class="champ" id="${id}" autocomplete="off" enterkeyhint="done" maxlength="300" placeholder="+ Ajouter une tâche" aria-label="Ajouter une tâche${nom ? ` à l'étape ${esc(nom)}` : ""}"></form>`

/** Le haut de la page : le nom, les trois chiffres qui comptent, la barre des étapes et la balle. */
function teteProjet(p, s, a, etapes, i) {
  const agent = p.prospect && s.donnees.prospects.find((x) => x.id === p.prospect)
  const sous = [p.client, agent ? [agent.categorie, agent.ville].filter(Boolean).join(", ") : E.ficheDe(s.donnees.espace, p.id)?.activite].filter(Boolean)
  const vendu = E.estVendu(p, s.donnees.prospects)
  const n = p.echeance ? ecartJours(s.aujourdhui, p.echeance) : 0
  const chiffre = (classe, valeur, nom) => `<div class="chiffre ${classe}"><b>${valeur}</b><span>${nom}</span></div>`
  const pct = a.total ? Math.round((a.faites / a.total) * 100) : 0
  const avantOui = P.enProspection(p) || P.estArchive(p)
  const at = avantOui && P.attente(s.donnees.espace, p, s.aujourdhui)
  return `<div class="carte projet-tete">
    <div class="projet-tete-haut">
      <div class="projet-tete-titre">
        <label class="titre-projet" title="Clique pour changer le nom du projet">
          <input class="titre-saisie" aria-label="Nom du projet" ${auto("projets", p, "nom", 'maxlength="120" placeholder="Nom du projet" autocomplete="off" enterkeyhint="done"')} value="${esc(p.nom)}">
          <span class="titre-crayon" aria-hidden="true">${icone(I.crayon, 16)}</span>
        </label>
        ${sous.length ? `<p class="sous">${esc(sous.join(" · "))}</p>` : ""}
      </div>
      <div class="chiffres">
        ${chiffre("citron", `${a.faites}<small>/${a.total}</small>`, a.total ? `tâches faites · ${pct} %` : "tâches")}
        ${avantOui
          ? // Avant le oui : le prix n'est qu'une idée, et ce qui compte, c'est depuis quand on attend.
            `${chiffre("lilas", p.montant ? esc(euros(p.montant)) : "—", "envisagé · compte au oui")}${at ? chiffre(at.demander || at.aRelancer ? "orange" : "jaune", `J+${at.jours}`, `e-mail envoyé · ${esc(dateCourte(at.envoiLe))}`) : chiffre("pointille", "—", "pas encore contacté")}`
          : `${chiffre(vendu ? "vert" : "lilas", p.montant ? esc(euros(p.montant)) : "—", vendu ? (Number(p.encaisse) ? `vendu · ${esc(euros(p.encaisse))} reçus` : "vendu") : "possible")}
        ${chiffre(!p.echeance ? "pointille" : n < 0 ? "rouge" : n <= 7 ? "jaune" : "orange", !p.echeance ? "—" : n === 0 ? "Jour J" : n > 0 ? `J-${n}` : `J+${-n}`, p.echeance ? `livraison · ${esc(dateCourte(p.echeance))}` : "livraison")}`}
      </div>
    </div>
    ${etapes.length ? `<div class="pastilles">${etapes.map((e, k) => {
      const etat = e.total && e.faites === e.total ? "fait" : k === i ? "ici" : ""
      const lien = k ? `<i class="lien ${etat === "fait" || k <= i ? "fait" : ""}" aria-hidden="true"></i>` : ""
      return `${lien}<button class="p ${etat}" data-action="etape-voir" data-valeur="${esc(e.nom)}" data-nom="${esc(e.nom)} · ${e.faites}/${e.total}" aria-label="Étape ${k + 1}, ${esc(e.nom)} : ${e.faites} sur ${e.total}">${etat === "fait" ? icone(I.coche, 15) : icone(I[teinte(e.nom, k).i], 17)}${etat === "ici" ? `<b>${esc(e.nom)}</b>` : ""}</button>`
    }).join("")}</div>
    <p class="pb-texte">${P.enProspection(p) ? '<span class="puce orange pr-phase">En prospection</span> ' : P.estArchive(p) ? '<span class="puce pierre pr-phase">Archives</span> ' : ""}${i >= 0 ? `Étape ${i + 1} sur ${etapes.length} · <b>${esc(etapes[i].nom)}</b>` : "Toutes les étapes sont faites"}</p>` : ""}
    ${P.enProspection(p) ? apresLeOui() : ""}
    <div class="balle-ligne"><span class="etiquette">La balle est chez</span>${segment("projets", p, "balle", [["Martin", "Martin"], ["Nino", "Nino"], ["Client", "le client"]])}<span class="sous">${p.balleDepuis ? `depuis ${depuisBalle(p, s.aujourdhui) ? pluriel(depuisBalle(p, s.aujourdhui), "jour") : "aujourd'hui"}` : ""}</span></div>
  </div>`
}

/** La carte « Maintenant » : la prochaine tâche, qui s'en occupe, et de quoi la faire d'un geste. */
function carteMaintenant(p, s, a, etapes) {
  const t = a.prochaine
  if (!a.total)
    return `<div class="carte maintenant lilas"><span class="puce-haut">Pour commencer</span><div class="maintenant-titre">Pas encore de tâche</div><p class="sous">Prends un parcours tout prêt, ou ajoute tes propres étapes plus bas.</p><div class="rangee"><button class="bouton" data-action="ouvrir" data-genre="parcours" data-id="${esc(p.id)}">Choisir un parcours</button></div></div>`
  if (!t)
    return `<div class="carte maintenant vert"><span class="puce-haut">${icone(I.coche, 13)} Tout est fait</span><div class="maintenant-titre">Bravo à vous deux</div><p class="sous">Toutes les tâches de ${esc(p.nom)} sont cochées.</p>${p.termineLe ? "" : `<div class="rangee"><button class="bouton" data-action="projet-fini" data-id="${esc(p.id)}">Projet terminé</button></div>`}</div>`
  const k = t.etape ? etapes.findIndex((e) => e.nom === t.etape) : -1
  const memeEtape = a.reste.filter((x) => (x.etape || "") === (t.etape || ""))
  const ensuite = memeEtape[memeEtape.indexOf(t) + 1] || a.reste.find((x) => x !== t && (x.etape || "") !== (t.etape || ""))
  const message = messagePret(p, s) && (t.etape === "Premier contact" || /message|e-mail|relance/i.test(t.titre))
  const pour = !t.qui ? "Personne ne s'en occupe encore" : t.qui === s.moi ? "C'est pour toi" : t.qui === "Les deux" ? "Pour vous deux" : `C'est pour ${esc(t.qui)}`
  return `<div class="carte maintenant ${t.qui === "Martin" ? "bleu" : t.qui === "Nino" ? "orange" : "lilas"}">
    <div class="maintenant-haut"><span class="puce-haut">${k >= 0 ? `Étape ${k + 1} sur ${etapes.length} · ${esc(t.etape)}` : "Hors étapes"}</span>${puceJour(t.echeance, s.aujourdhui)}</div>
    <div class="maintenant-corps">
      <div class="maintenant-texte"><div class="surtitre">Maintenant</div>
        <button class="maintenant-titre" data-action="ouvrir" data-genre="tache" data-id="${esc(t.id)}">${esc(t.titre)}</button>
        <p class="maintenant-qui">${pour}</p></div>
      ${t.qui ? avatar(t.qui, "geant") : '<span class="avatar vide geant">?</span>'}
    </div>
    <div class="rangee">
      <button class="bouton" data-action="t-cocher" data-id="${esc(t.id)}">${icone(I.coche, 16)} C'est fait</button>
      ${boutonTimer(s, t) ? (tourneSur(s, t) ? `<button class="bouton clair" data-action="tm-arreter">${icone(STOP, 15)} Arrêter le timer</button>` : `<button class="bouton clair" data-action="tm-lancer" data-tache="${esc(t.id)}" data-projet="${esc(p.id)}">${icone(LIRE, 15)} Lancer le timer</button>`) : ""}
      ${t.qui ? "" : `<button class="bouton clair" data-action="regler" data-table="taches" data-id="${esc(t.id)}" data-col="qui" data-valeur="${esc(s.moi)}">Je m'en occupe</button>`}
      ${message ? `<button class="bouton clair" data-action="voir-message" data-id="${esc(p.id)}">Voir le message prêt</button>` : ""}
    </div>
    ${ensuite ? `<p class="maintenant-ensuite"><span>Ensuite</span> ${esc(ensuite.titre)}</p>` : ""}
  </div>`
}

/** Le parcours : les étapes reliées par un pointillé, celle en cours ouverte. Chaque étape se renomme, se retire, ou en accueille une autre après elle. */
function carteParcours(p, s, a, etapes, i) {
  const gens = (e) => [...new Set(e.taches.filter((t) => !t.faitLe && t.qui).flatMap((t) => (t.qui === "Les deux" ? ["Martin", "Nino"] : [t.qui])))]
  // Les premières étapes déjà faites tiennent sur une ligne, qu'on déplie pour les revoir.
  const n = etapes.findIndex((e) => !(e.total > 0 && e.faites === e.total))
  const finies = n < 0 ? etapes.length : n
  const cleFinies = `${p.id}·finies`
  const replie = finies >= 2 && !s.ouverts[cleFinies]
  const resume = replie
    ? `<li class="etape-p finie resume"><span class="noeud" aria-hidden="true">${icone(I.coche, 13)}</span><div class="etape-carte"><button class="etape-tete" data-action="deplier" data-valeur="${esc(cleFinies)}" aria-expanded="false"><span><span class="etape-nom">${finies} étapes faites</span><span class="resume-noms">${etapes.slice(0, finies).map((e) => esc(e.nom)).join(" · ")}</span></span><span class="puce">Revoir</span></button></div></li>`
    : ""
  const liste = resume + etapes.map((e, k) => {
    if (replie && k < finies) return ""
    const finie = e.total > 0 && e.faites === e.total
    const etat = finie ? "finie" : k === i ? "encours" : e.neuve ? "neuve" : "avenir"
    const cle = `${p.id}${e.nom}`
    const ouvert = s.ouverts[cle] ?? (k === i || Boolean(e.neuve))
    const statut = finie ? `<span class="puce vert">${icone(I.coche, 12)} Fait</span>` : e.neuve ? '<span class="puce lilas">Nouvelle</span>' : `<span class="puce ${k === i ? "bleu" : ""}">${k === i ? "En cours · " : ""}${e.faites}/${e.total}</span>`
    return `<li class="etape-p ${etat}" data-nom="${esc(e.nom)}">
      <span class="noeud" aria-hidden="true">${finie ? icone(I.coche, 13) : k + 1}</span>
      <div class="etape-carte">
        <div class="etape-ligne">
          <button class="etape-tete" data-action="deplier" data-valeur="${esc(cle)}" data-etat="${ouvert ? 1 : ""}" aria-expanded="${ouvert}"><span class="etape-nom">${esc(e.nom)}</span><span class="etape-infos">${puceEtape(s, p, e)}${statut}<span class="duo petit">${gens(e).map((q) => avatar(q, "petit")).join("")}</span></span></button>
          <button class="rond mini-rond" data-action="ouvrir" data-genre="etape" data-id="${esc(p.id)}" data-valeur="${esc(e.nom)}" title="Renommer, ajouter une étape, retirer" aria-label="Modifier l'étape ${esc(e.nom)}">${icone(I.crayon, 15)}</button>
        </div>
        ${ouvert ? `<div class="etape-taches${e.taches.length > 1 ? " glissable" : ""}">${e.taches.map((t) => tacheProjet(t, s, e.taches.length > 1)).join("") || '<p class="sous etape-vide">Ajoute une première tâche pour garder cette étape.</p>'}${ajoutTache(e.nom, `ajout-t-${k}`)}</div>` : ""}
      </div>
    </li>`
  }).join("")
  const autres = a.autres.length || !etapes.length
  return `<div class="carte parcours-carte">
    <div class="surtitre">${P.enProspection(p) || P.estArchive(p) ? "La prospection" : `Le parcours <button class="lien" data-action="ouvrir" data-genre="parcours" data-id="${esc(p.id)}">Changer de parcours</button>`}</div>
    ${finies >= 2 && !replie ? `<button class="lien replier" data-action="deplier" data-valeur="${esc(cleFinies)}">Replier les étapes faites</button>` : ""}
    ${etapes.length ? `<ol class="chemin">${liste}</ol>` : ""}
    <form class="ajout-etape" data-form="etape-nouvelle" data-id="${esc(p.id)}" data-apres=""><span class="noeud" aria-hidden="true">${icone(I.plus, 14)}</span><input class="champ" id="ajout-etape-fin" autocomplete="off" enterkeyhint="done" maxlength="60" placeholder="Ajouter une étape" aria-label="Ajouter une étape à la fin"></form>
    ${autres ? `<div class="autres-taches${a.autres.length > 1 ? " glissable" : ""}"><div class="groupe-titre">Autres tâches${a.autres.length ? `<span>${a.autres.filter((t) => t.faitLe).length}/${a.autres.length}</span>` : ""}</div>${a.autres.map((t) => tacheProjet(t, s, a.autres.length > 1)).join("")}${ajoutTache("", "ajout-t-autres")}</div>` : ""}
  </div>`
}

export function vueProjet(s) {
  const { espace } = s.donnees
  const p = espace?.projets.find((x) => x.id === s.projet)
  if (!p) return vueProjets(s)
  const a = E.avancement(espace, p.id)
  const etapes = E.etapesAvec(a, s.etapesVides[p.id])
  const i = a.encours ? etapes.indexOf(a.encours) : -1
  const notes = espace.notes.filter((n) => n.projet === p.id).sort((x, y) => (x.modifieLe < y.modifieLe ? 1 : -1))
  const rdv = espace.agenda.filter((x) => x.genre === "rdv" && x.projet === p.id && x.date >= s.aujourdhui).sort((x, y) => (x.date + x.debut < y.date + y.debut ? -1 : 1))
  const liens = E.liensDe(p)
  const avantOui = P.enProspection(p) || P.estArchive(p)
  return `<button class="retour" data-action="vue" data-valeur="projets">${icone(I.retour)} Projets</button>
    <div class="page-projet">
    ${teteProjet(p, s, a, etapes, i)}
    ${P.estArchive(p) ? carteArchive(p, s) : ""}
    ${carteTempsProjet(s, p)}
    <div class="grille">
      <div class="col-7 pile">${P.estArchive(p) ? "" : (P.enProspection(p) && carteAttente(p, s)) || carteMaintenant(p, s, a, etapes)}${carteParcours(p, s, a, etapes, i)}</div>
      <div class="col-5 pile">
        <div class="carte"><div class="surtitre">Notes <button class="lien" data-action="note-nouvelle" data-projet="${esc(p.id)}">+ Note</button></div>
          ${notes.length ? `<div class="notes-projet">${notes.map((n) => `<button class="note-carte" data-action="note" data-id="${esc(n.id)}"><b>${n.epingle ? `<span class="epingle">${icone(I.epingle, 13)}</span>` : ""}${esc(n.titre || "Sans titre")}</b><span>${esc(extrait(n.texte))}</span></button>`).join("")}</div>` : '<p class="vide">Brief, idées, retours du client : tout ce que vous devez savoir tous les deux.</p>'}
          ${rdv.length ? `<div class="groupe"><div class="groupe-titre">Prochains rendez-vous</div><div class="rdv-projet">${rdv.map((r) => `<button class="rdv-carte" data-action="ouvrir" data-genre="rdv" data-id="${esc(r.id)}"><span class="rdv-date"><b>${Number(r.date.slice(8))}</b>${esc(dateCourte(r.date).split(" ").slice(-1)[0])}</span><span><b>${esc(r.titre)}</b><small>${esc([r.debut, r.lieu].filter(Boolean).join(" · "))}</small></span>${r.qui ? avatar(r.qui, "petit") : ""}</button>`).join("")}</div></div>` : ""}
        </div>
        ${filProjet(p, s)}
        <div class="carte"><div class="surtitre">Infos</div>
          ${liens.length ? `<div class="liens" style="margin-bottom:14px">${liens.map((l) => `<a class="puce bleu" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.nom)}</a>`).join("")}</div>` : ""}
          ${avantOui
            ? `<div class="deux-champs"><div><label class="etiquette" for="projets-client">Client</label><input class="champ" ${auto("projets", p, "client", 'maxlength="120"')} value="${esc(p.client)}"></div>
            <div><label class="etiquette" for="projets-montant">Prix envisagé (€)</label><input class="champ" type="number" min="0" step="50" inputmode="numeric" ${auto("projets", p, "montant")} value="${esc(p.montant)}"></div></div>`
            : `<div class="deux-champs"><div><label class="etiquette" for="projets-client">Client</label><input class="champ" ${auto("projets", p, "client", 'maxlength="120"')} value="${esc(p.client)}"></div>
            <div><label class="etiquette" for="projets-echeance">Livraison</label><input class="champ" type="date" ${auto("projets", p, "echeance")} value="${esc(p.echeance)}"></div></div>
          <div class="deux-champs"><div><label class="etiquette" for="projets-montant">CA potentiel (€)</label><input class="champ" type="number" min="0" step="50" inputmode="numeric" ${auto("projets", p, "montant")} value="${esc(p.montant)}"></div>
            <div><label class="etiquette" for="projets-encaisse">Encaissé (€)</label><input class="champ" type="number" min="0" step="50" inputmode="numeric" ${auto("projets", p, "encaisse")} value="${esc(p.encaisse)}"></div></div>`}
          <label class="etiquette">Qui suit le projet</label>${segment("projets", p, "qui", PERSONNES.map((q) => [q, q]))}
          <div class="etiquette">Le temps</div>${reglagesProjet(s, p)}
          <label class="etiquette" for="projets-contact">Contact</label><input class="champ" ${auto("projets", p, "contact", 'maxlength="300"')} value="${esc(p.contact)}" placeholder="Nom, téléphone, e-mail">
          <label class="etiquette" for="projets-liens">Liens <span>un par ligne</span></label><textarea class="champ" ${auto("projets", p, "liens", 'maxlength="3000"')} placeholder="Maquette https://…&#10;Drive du client https://…">${esc(p.liens)}</textarea>
          ${prospectMaison(p, s) || s.donnees.prospects.some((x) => x.id === p.prospect) ? `<label class="etiquette" for="projets-prospect">Prospect trouvé par l'agent</label><select class="champ" ${auto("projets", p, "prospect")}>${choixProspect(s, p.prospect)}</select>` : ""}
          <div class="rangee">${P.enProspection(p)
            ? `<button class="bouton petit clair" data-action="pr-non" data-id="${esc(p.id)}">Ranger dans les archives</button>`
            : P.estArchive(p)
              ? `<button class="bouton petit clair" data-action="pr-rouvrir" data-id="${esc(p.id)}">Rouvrir</button>`
              : `<button class="bouton petit clair" data-action="projet-fini" data-id="${esc(p.id)}">${p.termineLe ? "Rouvrir le projet" : "Projet terminé"}</button>${p.termineLe || E.estVendu(p, s.donnees.prospects) ? "" : `<button class="bouton petit clair" data-action="pr-convertir" data-id="${esc(p.id)}" title="Il n'a pas encore dit oui">Remettre en prospection</button>`}`}<button class="lien-supprimer" data-action="supprimer" data-table="projets" data-id="${esc(p.id)}">Supprimer</button></div>
        </div>
      </div>
    </div>
    <div class="projet-prospect">${cartesProspect(p, s)}</div>
    </div>`
}

// ─── Notes ───────────────────────────────────────────────────────────────────

export function listeNotes(s) {
  const { espace } = s.donnees
  const notes = espace.notes.filter((n) => !s.notesProjet || (s.notesProjet === "aucun" ? !n.projet : n.projet === s.notesProjet)).sort((a, b) => Number(Boolean(b.epingle)) - Number(Boolean(a.epingle)) || ((a.modifieLe || a.creeLe) < (b.modifieLe || b.creeLe) ? 1 : -1))
  return notes
    .map((n) => {
      const c = casesDe(n.texte)
      const quand = n.modifieLe || n.creeLe
      return `<button class="note-ligne ${s.note === n.id ? "actif" : ""}" data-action="note" data-id="${esc(n.id)}"><b>${n.epingle ? `<span class="epingle">${icone(I.epingle, 14)}</span>` : ""}${esc(n.titre || "Sans titre")}</b><span>${esc(extrait(n.texte) || "Note vide")}</span><small>${[nomProjet(s, n.projet), c.total ? `${c.faites}/${c.total} cases` : "", `${n.modifiePar || n.auteur} ${ilYa(jourParis(new Date(quand)), s.aujourdhui)}`].filter(Boolean).map(esc).join(" · ")}</small></button>`
    })
    .join("") || '<p class="vide">Aucune note ici.</p>'
}

export function vueNotes(s) {
  const { espace } = s.donnees
  if (!espace) return vueBientot()
  const n = espace.notes.find((x) => x.id === s.note)
  const projets = E.projetsActifs(espace)
  const options = (choisi, vide) => `<option value="">${vide}</option>${projets.map((p) => `<option value="${esc(p.id)}" ${choisi === p.id ? "selected" : ""}>${esc(p.nom)}</option>`).join("")}`
  return `<div class="notes ${n ? "ouverte" : ""}">
    <div class="notes-liste">
      <div class="tete"><h2 class="section">Les <b>notes</b></h2><button class="bouton petit" data-action="note-nouvelle">${icone(I.plus, 16)} Note</button></div>
      <select class="champ choix-projet" id="notes-projet" data-filtre-notes aria-label="Afficher les notes de">${options(s.notesProjet, "Toutes les notes")}<option value="aucun" ${s.notesProjet === "aucun" ? "selected" : ""}>Sans projet</option></select>
      <div id="liste-notes">${listeNotes(s)}</div>
    </div>
    ${n ? `<div class="carte note-page" data-note="${esc(n.id)}">
      <div class="note-outils"><button class="retour" data-action="note-fermer">${icone(I.retour)} Notes</button>
        <select class="champ choix-projet" ${auto("notes", n, "projet")} aria-label="Projet de la note">${options(n.projet, "Sans projet")}</select>
        <span class="note-etat" id="note-etat"></span>
        <button class="rond mini-rond ${n.epingle ? "actif" : ""}" data-action="note-epingler" title="Épingler" aria-label="Épingler">${I.epingle}</button>
        <button class="rond mini-rond" data-action="note-copier" title="Copier la note" aria-label="Copier la note">${I.copier}</button>
        <button class="rond mini-rond" data-action="supprimer" data-table="notes" data-id="${esc(n.id)}" title="Supprimer" aria-label="Supprimer">${I.corbeille}</button></div>
      <input class="titre-saisie" id="note-titre" maxlength="200" placeholder="Sans titre" aria-label="Titre de la note" value="${esc(n.titre)}" autocomplete="off">
      <div id="editeur-slot"></div>
      <div class="note-liens" id="note-liens"></div>
      <div class="note-barre">${BOUTONS.map(([t, nom]) => `<button data-bloc="${t}">${nom}</button>`).join("")}</div>
      <p class="sous note-rappel">Pas de mot de passe ici : les notes sont lisibles dans votre tableau Google.</p>
    </div>` : `<div class="carte note-page vide-note"><p class="sous">Choisis une note, ou crées-en une. Vous voyez les mêmes, et tout s'enregistre tout seul.</p></div>`}
  </div>`
}

// ─── Les feuilles : ajouter, modifier, passer le relais, chercher ────────────

const teteFeuille = (titre) => `<div class="poignee"></div><div class="feuille-haut"><h3>${titre}</h3><button class="rond fermer" data-action="fermer" aria-label="Fermer">${I.fermer}</button></div>`
const choixProjet = (s, choisi) => `<option value="">Aucun</option>${E.projetsActifs(s.donnees.espace).map((p) => `<option value="${esc(p.id)}" ${choisi === p.id ? "selected" : ""}>${esc(p.nom)}</option>`).join("")}`

/** Ce que l'app a compris de la phrase tapée, plus ce qui est choisi à la main. */
export function ajoutCompris(s) {
  const f = s.feuille
  const lu = E.comprendre(f.texte, s.aujourdhui, E.projetsActifs(s.donnees.espace))
  const r = { titre: lu.titre, qui: f.qui || lu.qui, date: f.date || lu.date, debut: f.debut || lu.debut, fin: f.fin, lieu: f.lieu, projet: f.projet || lu.projet }
  r.type = f.type === "tache" && r.debut ? "rdv" : f.type
  return r
}
export function ajoutLu(s) {
  const r = ajoutCompris(s)
  if (!["tache", "rdv"].includes(r.type)) return ""
  const p = [r.type === "rdv" ? "Rendez-vous" : "Tâche", r.qui && `pour ${r.qui === "Les deux" ? "vous deux" : r.qui}`, r.date && dateLongue(r.date), r.debut && `à ${r.debut}`, nomProjet(s, r.projet)].filter(Boolean)
  return p.length > 1 ? p.map((x, i) => `<span class="puce ${i ? "bleu" : "lilas"}">${esc(x)}</span>`).join("") : ""
}

/** Les parcours tout prêts, en cartes : leur nom, à quoi ils servent, leur taille. */
const choixParcours = (actuel, action, id = "", quand = "creation") =>
  `<div class="choix-parcours">${Object.entries(E.MODELES).filter(([, m]) => m[quand]).map(([k, m]) => {
    const etapes = Object.keys(m.etapes)
    const taches = Object.values(m.etapes).flat().length
    return `<button type="button" class="parcours-choix ${actuel === k ? "actif" : ""}" data-action="${action}" data-valeur="${k}" ${id ? `data-id="${esc(id)}"` : ""} aria-pressed="${actuel === k}"><b>${esc(m.nom)}</b><span>${esc(m.aide)}</span><small>${etapes.length ? `${pluriel(etapes.length, "étape")} · ${taches} tâches` : "Vous ajoutez vos étapes"}</small></button>`
  }).join("")}</div>`

function feuilleAjout(s) {
  const f = s.feuille
  const types = [["tache", "Tâche"], ["rdv", "Rendez-vous"], ["note", "Note"], ["projet", "Projet"]]
  const champ = (id, nom, extra) => `<input class="champ" id="ajout-${id}" data-ajout="${id}" ${extra} value="${esc(f[id] || "")}">`
  const qui = `<label class="etiquette">Pour qui</label><div class="segment">${[...PERSONNES].map((q) => `<button type="button" data-action="ajout-qui" data-valeur="${q}" class="${f.qui === q ? "actif" : ""}">${q}</button>`).join("")}</div>`
  const projet = `<div><label class="etiquette" for="ajout-projet">Projet</label><select class="champ" id="ajout-projet" data-ajout="projet">${choixProjet(s, f.projet)}</select></div>`
  const choisi = f.prospect && s.donnees.prospects.find((p) => p.id === f.prospect)
  const aide = { tache: "Maquette de l'accueil @nino vendredi", rdv: "Point avec le client jeudi 14h", note: "Titre de la note", projet: "Nom du projet" }[f.type]
  const corps = {
    tache: `${qui}<div class="deux-champs"><div><label class="etiquette" for="ajout-date">Pour le</label>${champ("date", "", 'type="date"')}</div>${projet}</div>`,
    rdv: `${qui}<div class="deux-champs"><div><label class="etiquette" for="ajout-date">Date</label>${champ("date", "", 'type="date"')}</div><div class="deux-champs serre"><div><label class="etiquette" for="ajout-debut">De</label>${champ("debut", "", 'type="time"')}</div><div><label class="etiquette" for="ajout-fin">À</label>${champ("fin", "", 'type="time"')}</div></div></div><div class="deux-champs"><div><label class="etiquette" for="ajout-lieu">Lieu ou lien</label>${champ("lieu", "", 'maxlength="300"')}</div>${projet}</div>`,
    note: `<div style="margin-top:14px">${projet}</div>`,
    projet: `<label class="etiquette">Trouvé par</label><div class="segment">${[["agent", "L'agent"], ["nous", "Nous"]].map(([v, n]) => `<button type="button" data-action="ajout-source" data-valeur="${v}" class="${f.source === v ? "actif" : ""}">${n}</button>`).join("")}</div>
      ${f.source === "agent" ? `<label class="etiquette" for="ajout-prospect">Le prospect</label><select class="champ" id="ajout-prospect" data-ajout="prospect">${choixProspect(s, f.prospect, "Choisir un prospect")}</select>${choisi ? `<div class="prospect-choisi">${resumeProspect(choisi)}</div><p class="sous">Ses infos, son site actuel et le message prêt à envoyer seront dans le projet.</p>` : ""}`
        : `<div class="deux-champs"><div><label class="etiquette" for="ajout-activite">Activité et ville</label>${champ("activite", "", 'maxlength="300" autocomplete="off" placeholder="Céramiste · Annecy"')}</div><div><label class="etiquette" for="ajout-site">Leur site actuel</label>${champ("site", "", 'maxlength="300" autocomplete="off" inputmode="url" autocapitalize="off" placeholder="exemple.fr"')}</div></div>
          <label class="etiquette" for="ajout-contact">Contact</label>${champ("contact", "", 'maxlength="300" autocomplete="off" placeholder="Nom, téléphone, e-mail"')}
          <label class="etiquette" for="ajout-pourquoi">Ce que vous savez de lui</label><textarea class="champ" id="ajout-pourquoi" data-ajout="pourquoi" rows="3" maxlength="8000" placeholder="Pourquoi lui, ce qu'un nouveau site lui apporterait…">${esc(f.pourquoi || "")}</textarea>
          <p class="sous">Le message à envoyer et le reste se remplissent ensuite dans le projet.</p>`}
      <div class="deux-champs"><div><label class="etiquette" for="ajout-client">Client</label>${champ("client", "", 'maxlength="120"')}</div><div><label class="etiquette" for="ajout-montant">CA potentiel (€)</label>${champ("montant", "", 'type="number" min="0" step="50" inputmode="numeric"')}</div></div><label class="etiquette">Le parcours</label>${choixParcours(f.modele || "prospection", "ajout-modele")}<p class="sous" style="margin-top:8px">Tu pourras renommer, ajouter ou retirer des étapes ensuite.</p>`,
  }[f.type]
  return `${teteFeuille("Ajouter")}<form class="bloc" data-form="ajout">
    <div class="segment large">${types.map(([t, n]) => `<button type="button" data-action="ajout-type" data-valeur="${t}" class="${f.type === t ? "actif" : ""}">${n}</button>`).join("")}</div>
    <input class="champ grand-champ" id="ajout-texte" data-ajout="texte" autocomplete="off" enterkeyhint="done" maxlength="300" placeholder="${esc(aide)}" aria-label="Quoi" value="${esc(f.texte)}">
    <div class="puces" id="ajout-lu">${ajoutLu(s)}</div>${corps}
    <button class="bouton" style="margin-top:20px;width:100%">Ajouter</button></form>`
}

function feuilleTache(s, t) {
  return `${teteFeuille("Tâche")}<div class="bloc">
    <textarea class="champ grand-champ" rows="2" aria-label="Tâche" ${auto("taches", t, "titre", 'maxlength="300"')}>${esc(t.titre)}</textarea>
    <label class="etiquette">Pour qui</label>${segment("taches", t, "qui", [["", "Personne"], ...PERSONNES.map((q) => [q, q])])}
    <div class="deux-champs"><div><label class="etiquette" for="taches-echeance">Pour le</label><input class="champ" type="date" ${auto("taches", t, "echeance")} value="${esc(t.echeance)}"></div>
      <div><label class="etiquette" for="taches-projet">Projet</label><select class="champ" ${auto("taches", t, "projet")}>${choixProjet(s, t.projet)}</select></div></div>
    ${t.projet ? feuilleTacheEtape(s, t) : ""}
    ${blocTache(s, t)}
    <div class="rangee"><button class="bouton petit" data-action="fermer">OK</button><button class="lien-supprimer" data-action="supprimer" data-table="taches" data-id="${esc(t.id)}">Supprimer</button></div></div>`
}

/** Depuis l'agenda : à qui est la tâche, et quel jour. Un appui suffit, au doigt comme à la souris. */
function feuillePlanifier(s, t) {
  const lui = E.autre(s.moi)
  const p = t.projet && s.donnees.espace.projets.find((x) => x.id === t.projet)
  const jours = Array.from({ length: 7 }, (_, n) => plusJours(s.aujourdhui, n))
  const court = (d, n) => (n === 0 ? "Aujourd'hui" : n === 1 ? "Demain" : dateCourte(d).split(" ").slice(0, 2).join(" "))
  const bouton = (d, nom) => `<button type="button" data-action="t-quand" data-id="${esc(t.id)}" data-valeur="${d}" class="${(t.echeance || "") === d ? "actif" : ""}" aria-pressed="${(t.echeance || "") === d}">${nom}</button>`
  return `${teteFeuille("Qui et quand")}<div class="bloc">
    <p class="planifier-titre"><b>${esc(t.titre)}</b><small>${[p?.nom, t.etape, t.echeance ? `prévue ${dateCourte(t.echeance)}` : "pas encore de jour"].filter(Boolean).map(esc).join(" · ")}</small></p>
    <span class="etiquette">Qui s'en occupe</span>
    <div class="choix-qui">${[s.moi, lui, "Les deux"].map((q) => `<button type="button" data-action="confier" data-id="${esc(t.id)}" data-valeur="${q}" class="${t.qui === q ? "actif" : ""}" aria-pressed="${t.qui === q}">${avatar(q, "moyen")}<span>${q === s.moi ? "Moi" : esc(q)}</span></button>`).join("")}</div>
    <span class="etiquette">Quel jour</span>
    <div class="jours-choix">${jours.map((d, n) => bouton(d, court(d, n))).join("")}${bouton("", "Sans date")}</div>
    <label class="etiquette" for="taches-echeance">Ou une autre date</label><input class="champ" type="date" ${auto("taches", t, "echeance")} value="${esc(t.echeance)}">
    <div class="rangee"><button class="bouton petit" data-action="fermer">OK</button><button class="bouton petit clair" data-action="ouvrir" data-genre="tache" data-id="${esc(t.id)}">Modifier la tâche</button></div></div>`
}

function feuilleTacheEtape(s, t) {
  const etapes = E.etapesAvec(E.avancement(s.donnees.espace, t.projet), s.etapesVides[t.projet]).map((e) => e.nom)
  const groupe = E.tachesDe(s.donnees.espace, t.projet).filter((x) => (x.etape || "") === (t.etape || ""))
  const i = groupe.indexOf(t)
  return `<div class="deux-champs etape-place"><div><label class="etiquette" for="taches-etape">Étape</label><select class="champ" ${auto("taches", t, "etape")}><option value="">Autres tâches</option>${etapes.map((e) => `<option value="${esc(e)}" ${t.etape === e ? "selected" : ""}>${esc(e)}</option>`).join("")}</select></div>
    <div><span class="etiquette">Place dans l'étape</span><div class="rangee serree"><button class="rond" data-action="t-deplacer" data-id="${esc(t.id)}" data-valeur="-1" ${i <= 0 ? "disabled" : ""} aria-label="Monter la tâche" title="Monter">${I.haut}</button><button class="rond" data-action="t-deplacer" data-id="${esc(t.id)}" data-valeur="1" ${i >= groupe.length - 1 ? "disabled" : ""} aria-label="Descendre la tâche" title="Descendre">${I.bas}</button><span class="sous">${i + 1} sur ${groupe.length}</span></div></div></div>`
}

/** Une étape du projet : la renommer, en ajouter une après, ou la retirer. */
function feuilleEtape(s, p, nom) {
  const e = E.etapesAvec(E.avancement(s.donnees.espace, p.id), s.etapesVides[p.id]).find((x) => x.nom === nom)
  if (!e) return ""
  return `${teteFeuille(esc(nom))}
    <form class="bloc" data-form="etape-renommer" data-id="${esc(p.id)}" data-etape="${esc(nom)}"><label class="etiquette" for="etape-nom">Le nom de l'étape</label><div class="ajout-ligne"><input class="champ" id="etape-nom" maxlength="60" autocomplete="off" enterkeyhint="done" value="${esc(nom)}"><button class="bouton petit">Renommer</button></div>
      <p class="sous" style="margin-top:10px">${e.total ? `${pluriel(e.total, "tâche")}, ${e.faites} faite${e.faites > 1 ? "s" : ""}.` : "Pas encore de tâche."}</p></form>
    <form class="bloc" data-form="etape-nouvelle" data-id="${esc(p.id)}" data-apres="${esc(nom)}"><label class="etiquette" for="etape-apres">Ajouter une étape juste après</label><div class="ajout-ligne"><input class="champ" id="etape-apres" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="Shooting photo, traductions…"><button class="bouton petit clair">Ajouter</button></div></form>
    <div class="bloc"><h4>Pas utile pour ce projet ?</h4><p class="sous">L'étape et ${e.total ? `ses ${pluriel(e.total, "tâche")}` : "son nom"} disparaissent. Tu pourras annuler juste après.</p><div class="rangee"><button class="bouton petit clair texte-rouge" data-action="etape-retirer" data-id="${esc(p.id)}" data-valeur="${esc(nom)}">Retirer cette étape</button></div></div>`
}

function feuilleParcours(s, p) {
  // Le parcours actuel : celui dont le projet a le plus de tâches (au premier à égalité, la boutique contenant tout le parcours maquette).
  const titres = new Set(E.tachesDe(s.donnees.espace, p.id).map((t) => t.titre))
  let actuel = ""
  let meilleur = 0
  for (const [k, m] of Object.entries(E.MODELES).filter(([, x]) => x.suite)) {
    const n = Object.values(m.etapes).flat().filter((t) => titres.has(t)).length
    if (n > meilleur) [actuel, meilleur] = [k, n]
  }
  return `${teteFeuille("Changer de parcours")}<div class="bloc">
    <p class="sous" style="margin-bottom:14px">Les tâches écrites d'avance et pas encore faites sont remplacées par celles du nouveau parcours. Celles déjà faites et celles que vous avez ajoutées restent.</p>
    ${choixParcours(actuel, "parcours", p.id, "suite")}</div>`
}

function feuilleRdv(s, r) {
  return `${teteFeuille("Rendez-vous")}<div class="bloc">
    <input class="champ grand-champ" aria-label="Titre" ${auto("agenda", r, "titre", 'maxlength="300"')} value="${esc(r.titre)}">
    <label class="etiquette">Qui y va</label>${segment("agenda", r, "qui", PERSONNES.map((q) => [q, q]))}
    <div class="deux-champs"><div><label class="etiquette" for="agenda-date">Date</label><input class="champ" type="date" required ${auto("agenda", r, "date")} value="${esc(r.date)}"></div>
      <div class="deux-champs serre"><div><label class="etiquette" for="agenda-debut">De</label><input class="champ" type="time" ${auto("agenda", r, "debut")} value="${esc(r.debut)}"></div><div><label class="etiquette" for="agenda-fin">À</label><input class="champ" type="time" ${auto("agenda", r, "fin")} value="${esc(r.fin)}"></div></div></div>
    <div class="deux-champs"><div><label class="etiquette" for="agenda-lieu">Lieu ou lien</label><input class="champ" ${auto("agenda", r, "lieu", 'maxlength="300"')} value="${esc(r.lieu)}"></div><div><label class="etiquette" for="agenda-projet">Projet</label><select class="champ" ${auto("agenda", r, "projet")}>${choixProjet(s, r.projet)}</select></div></div>
    ${/^https?:\/\//.test(r.lieu || "") ? `<p style="margin-top:12px">${escLiens(r.lieu)}</p>` : ""}
    <div class="rangee"><button class="bouton petit" data-action="fermer">OK</button><button class="bouton petit clair" data-action="rdv-calendrier" data-id="${esc(r.id)}">Mettre dans mon calendrier</button><button class="lien-supprimer" data-action="supprimer" data-table="agenda" data-id="${esc(r.id)}">Supprimer</button></div></div>`
}

export function vueFeuille(s) {
  const f = s.feuille
  const e = s.donnees.espace
  if (f.genre === "recherche") return `${teteFeuille("Chercher")}<input class="champ grand-champ" id="champ-recherche" type="search" autocomplete="off" placeholder="Un projet, une note, un prospect…" aria-label="Chercher" value="${esc(f.texte)}"><div id="resultats">${resultats(s)}</div>`
  if (!e) return ""
  if (f.genre.startsWith("temps")) return feuilleTemps(s)
  if (f.genre === "ajout") return feuilleAjout(s)
  if (f.genre === "relais") return `${teteFeuille(`Passer le relais à ${E.autre(s.moi)}`)}<form class="bloc" data-form="relais"><p class="sous" style="margin-bottom:10px">${E.autre(s.moi)} le verra en ouvrant l'app. Complète ou efface ce que tu veux.</p><textarea class="champ" id="relais-texte" data-ajout="texte" rows="9" maxlength="2000" aria-label="Le relais">${esc(f.texte)}</textarea><div class="rangee"><button class="bouton petit">Envoyer</button></div></form>`
  if (f.genre === "fiche") {
    const p = e.projets.find((x) => x.id === f.id)
    return p ? feuilleFiche(s, p) : ""
  }
  if (f.genre === "tache" || f.genre === "planifier") {
    const t = e.taches.find((x) => x.id === f.id)
    return !t ? "" : f.genre === "tache" ? feuilleTache(s, t) : feuillePlanifier(s, t)
  }
  if (f.genre.startsWith("pr-")) {
    const p = e.projets.find((x) => x.id === f.id)
    return !p ? "" : f.genre === "pr-oui" ? feuilleOui(s, p) : f.genre === "pr-non" ? feuilleNon(s, p) : feuillePlusTard(s, p)
  }
  if (f.genre === "etape" || f.genre === "parcours") {
    const p = e.projets.find((x) => x.id === f.id)
    return !p ? "" : f.genre === "etape" ? feuilleEtape(s, p, f.valeur) : feuilleParcours(s, p)
  }
  const r = e.agenda.find((x) => x.id === f.id)
  return r ? feuilleRdv(s, r) : ""
}

export function resultats(s) {
  const texte = s.feuille.texte
  const r = E.chercher(s.donnees, texte)
  if (!texte.trim()) return ""
  return r.map((x) => `<button class="resultat" data-action="${x.action}" data-genre="${x.action === "ouvrir" ? (x.genre === "RDV" ? "rdv" : "tache") : ""}" data-id="${esc(x.id)}" data-valeur="${esc(x.valeur || "")}"><span class="puce">${x.genre}</span><span><b>${esc(x.titre)}</b><small>${esc(x.sous || "")}</small></span></button>`).join("") || '<p class="vide">Rien trouvé.</p>'
}

/** Le brouillon du relais : ce que j'ai fait aujourd'hui, et ce qui est maintenant chez l'autre. */
export function brouillonRelais(s) {
  const { espace } = s.donnees
  const lui = E.autre(s.moi)
  const faites = espace.taches.filter((t) => t.faitLe === s.aujourdhui && t.faitPar === s.moi).map((t) => `- ${t.titre}${t.projet ? ` (${nomProjet(s, t.projet)})` : ""}`)
  const pourLui = E.projetsActifs(espace).filter((p) => p.balle === lui).map((p) => ({ p, t: E.avancement(espace, p.id).prochaine })).filter((x) => x.t).map(({ p, t }) => `- ${p.nom} : ${t.titre}`)
  return `${faites.length ? `Fait aujourd'hui :\n${faites.join("\n")}\n\n` : ""}Pour la suite :\n${pourLui.join("\n") || "- "}`
}
