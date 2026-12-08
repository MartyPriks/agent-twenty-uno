// Les écrans de l'espace de travail : navigation, Aujourd'hui, Projets, Notes, Agenda, ajout rapide, recherche.

import { aNoter, chiffresSuivi, energie, quandRappel, rappelsDus, relanceDue, valeurProspect } from "./calculs.js"
import { casesDe, BOUTONS, extrait } from "./editeur.js"
import * as E from "./espace.js"
import { dateAvecAnnee, dateCourte, dateLongue, ecartJours, esc, escLiens, euros, ilYa, jourParis, pluriel, plusJours } from "./outils.js"
import { avatar, carteCoupDeCoeur, carteEnergie, carteInstaller, carteSemaine, carteTodo, classeNote, I, infosProspect, liensProspect, messagesProspect, puceStatut, salut, vueRappels } from "./vues.js"

const PERSONNES = ["Martin", "Nino", "Les deux"]
const icone = (svg, n = 18) => svg.replace("<svg", `<svg width="${n}" height="${n}"`)
const nomProjet = (s, id) => s.donnees.espace.projets.find((p) => p.id === id)?.nom || ""

// ─── Navigation ──────────────────────────────────────────────────────────────

const ONGLETS = [["aujourdhui", "jour", "Aujourd'hui"], ["projets", "projets", "Projets"], ["notes", "notes", "Notes"], ["agenda", "agenda", "Agenda"], ["prospects", "prospects", "Prospects"], ["agent", "agent", "Agent"]]

function badges(s) {
  if (!s.donnees) return {}
  return { aujourdhui: aFaire(s), prospects: aNoter(s.donnees.prospects).length }
}
/** Le même nombre partout : tâches du jour ou en retard, rendez-vous, clients à relancer, rappels arrivés à échéance. */
function aFaire(s) {
  const { espace, rappels } = s.donnees
  const j = espace && E.maJournee(espace, s.moi, s.aujourdhui)
  return (j ? j.dues.length + j.rdv.length + j.clients.length : 0) + rappelsDus(rappels, s.aujourdhui).filter((r) => r.dans <= 0).length
}
const ongletActif = (s) => (s.vue === "projet" ? "projets" : s.vue)
const bouton = (s, b, [vue, ico, nom]) =>
  `<button data-action="vue" data-valeur="${vue}" class="${ongletActif(s) === vue ? "actif" : ""}" ${ongletActif(s) === vue ? 'aria-current="page"' : ""}>${I[ico]}<span class="libelle">${nom}</span>${b[vue] ? `<span class="badge">${b[vue]}</span>` : ""}</button>`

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
    ${projets.length ? `<div class="menu-titre">En cours</div><div class="menu-projets">${projets.slice(0, 8).map((p) => `<button data-action="projet" data-id="${esc(p.id)}" class="${s.vue === "projet" && s.projet === p.id ? "actif" : ""}"><span>${esc(p.nom)}</span>${balleCourte(p)}</button>`).join("")}</div>` : ""}
    <div class="menu-bas"><span class="js-envoi">${etatEnvoi()}</span>
      <div class="menu-moi">${avatar(s.moi, "petit")}<span>${esc(s.moi)}</span>${s.demo ? '<span class="demo-bandeau">Démo</span>' : ""}<button class="rond mini-rond" data-action="rafraichir" title="Actualiser" aria-label="Actualiser">${I.rafraichir}</button></div>
    </div>`
}

export function barre(s) {
  return `<header class="barre">${logo}
    <div class="barre-droite">
      <span class="js-envoi">${etatEnvoi()}</span>
      ${s.demo ? '<span class="demo-bandeau">Démo</span>' : ""}
      <button class="rond" data-action="chercher" aria-label="Chercher">${I.loupe}</button>
      <button data-action="vue" data-valeur="agent" aria-label="L'agent et les réglages">${avatar(s.moi)}</button>
    </div>
  </header>`
}

/** Sur téléphone et tablette. L'agent et les réglages sont derrière la photo, en haut à droite. */
export function nav(s) {
  const b = badges(s)
  return `<button class="plus-flottant" data-action="ajouter" aria-label="Ajouter">${I.plus}</button>
    <nav class="nav" aria-label="Menu">${ONGLETS.slice(0, 5).map((o) => bouton(s, b, o)).join("")}</nav>`
}

// ─── Morceaux ────────────────────────────────────────────────────────────────

function echeance(date, aujourdhui) {
  if (!date) return ""
  const n = ecartJours(aujourdhui, date)
  const texte = n === 0 ? "aujourd'hui" : n === 1 ? "demain" : n === -1 ? "hier" : n > 1 && n < 7 ? dateCourte(date).split(" ")[0].replace(".", "") + " " + Number(date.slice(8)) : dateAvecAnnee(date, aujourdhui)
  return `<span class="quand ${n < 0 ? "retard" : n === 0 ? "jour-meme" : ""}">${esc(texte)}</span>`
}

function ligneTache(t, s, { projet = true } = {}) {
  const meta = [projet && t.projet ? esc(nomProjet(s, t.projet)) : "", t.faitLe ? `fait ${esc(ilYa(t.faitLe, s.aujourdhui))}${t.faitPar ? ` par ${esc(t.faitPar)}` : ""}` : echeance(t.echeance, s.aujourdhui)].filter(Boolean).join(" · ")
  return `<div class="ligne ${t.faitLe ? "faite" : ""}">
    <button class="case" data-action="t-cocher" data-id="${esc(t.id)}" aria-label="${t.faitLe ? "Pas encore fait" : "Fait"} : ${esc(t.titre)}">${I.coche}</button>
    <button class="ligne-corps" data-action="ouvrir" data-genre="tache" data-id="${esc(t.id)}"><span class="ligne-titre">${esc(t.titre)}</span>${meta ? `<span class="ligne-meta">${meta}</span>` : ""}</button>
    ${t.qui ? avatar(t.qui, "petit") : ""}
  </div>`
}

const depuisBalle = (p, aujourdhui) => (p.balleDepuis ? ecartJours(p.balleDepuis, aujourdhui) : 0)
const balleCourte = (p) => (p.balle === "Client" ? '<span class="avatar client petit" title="Chez le client">C</span>' : p.balle ? avatar(p.balle, "petit") : "")
const balle = (p, s) => {
  const n = depuisBalle(p, s.aujourdhui)
  return p.balle ? `<span class="puce balle ${p.balle === "Client" && n >= 5 ? "orange" : ""}">${balleCourte(p)} ${p.balle === "Client" ? "Chez le client" : `À ${esc(p.balle)} de jouer`}${n ? ` · ${n} j` : ""}</span>` : ""
}
/** Bleu jusqu'au jalon 4, vert dès que le client a répondu (5), fond vert clair quand le site est vendu (6). */
const etatJalons = (p) => {
  const n = E.jalonsFaits(p)
  return n >= 6 ? "avance vendu" : n >= 5 ? "avance" : ""
}

/** La barre d'avancement d'un site : six jalons, du prospect choisi à la vente. */
const progresJalons = (p) => {
  const n = E.jalonsFaits(p)
  return `<div class="progres ${etatJalons(p)}" role="img" aria-label="Avancement du site : ${n} jalon${n > 1 ? "s" : ""} sur ${E.JALONS.length}">${E.JALONS.map((nom, i) => `<i title="${i + 1}. ${esc(nom)}" style="flex:1"><b style="width:${i < n ? 100 : 0}%"></b></i>`).join("")}</div>`
}
const progres = (a) =>
  `<div class="progres" role="img" aria-label="${a.faites} tâches faites sur ${a.total}">${a.etapes.map((e) => `<i title="${esc(e.nom)} : ${e.faites}/${e.total}" style="flex:${e.total}"><b style="width:${(e.faites / e.total) * 100}%"></b></i>`).join("")}</div>`

const section = (titre, contenu, compte = "") => (contenu ? `<div class="groupe"><div class="groupe-titre">${titre}${compte ? `<span>${compte}</span>` : ""}</div>${contenu}</div>` : "")
const repli = (s, cle, titre, contenu) =>
  `<div class="groupe"><button class="groupe-titre repli ${s.ouverts[cle] ? "ouvert" : ""}" data-action="deplier" data-valeur="${esc(cle)}" aria-expanded="${Boolean(s.ouverts[cle])}">${titre}</button>${s.ouverts[cle] ? contenu : ""}</div>`

/** Tant que le script du tableau n'a pas la nouvelle version. */
export const vueBientot = () => '<div class="carte"><div class="titre-carte">Presque prêt</div><p class="sous">Les projets, les notes et l\'agenda s\'ouvriront ici dès que le script du tableau Google sera mis à jour.</p></div>'

// ─── Aujourd'hui ─────────────────────────────────────────────────────────────

function carteHero(s, nombre) {
  const reste = nombre ? `${nombre} chose${nombre > 1 ? "s" : ""} à faire.` : "rien d'urgent."
  return `<div class="carte hero">
    <div class="hero-texte"><div class="surtitre">${esc(dateLongue(s.aujourdhui))}</div><h1 class="grand">${salut(s)}<b>${reste}</b></h1></div>
    <div class="scene compacte"><div class="mascotte-slot"></div>${s.agent.etat === "dort" ? '<div class="zzz"><i>z</i><i>z</i><i>Z</i></div>' : ""}</div>
    <div class="hero-bulle" id="bulle-agent">${s.phrase}</div>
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
    ${a.relais.map((f) => `<div class="relais">${avatar(f.auteur, "petit")}<div><div class="relais-texte">${escLiens(f.texte)}</div><div class="ligne-meta">${f.projet ? `${esc(nomProjet(s, f.projet))} · ` : ""}${esc(heure(f))}</div></div></div>`).join("")}
    ${actions.length ? `<ul class="actions-lui">${actions.map((f) => `<li>${esc(lui)} ${esc(f.texte)}</li>`).join("")}</ul>` : ""}
    ${a.actions.length > actions.length ? `<button class="lien" data-action="deplier" data-valeur="absence">Voir les ${a.actions.length - actions.length} autres</button>` : ""}
    ${a.total ? "" : `<p class="sous">Rien de neuf depuis ton dernier passage.</p>`}
    <p class="sous presence">${avatar(lui, "petit")} <span>${moments.length ? `Aujourd'hui, ${lui} bosse : ${moments.join(", ")}.${commun.length ? ` <b>À deux : ${commun.join(", ")}.</b>` : ""}` : `${lui} n'a pas indiqué ses horaires du jour.`}</span></p>
    <div class="rangee">${a.total ? '<button class="bouton petit" data-action="vu">C\'est vu</button>' : ""}<button class="bouton petit clair" data-action="ouvrir" data-genre="relais">Passer le relais</button></div>
  </div>`
}

function carteJournee(s, j, rappels) {
  const rdv = j.rdv.map((r) => `<div class="ligne"><span class="heure">${esc(r.debut || "Jour")}</span><button class="ligne-corps" data-action="ouvrir" data-genre="rdv" data-id="${esc(r.id)}"><span class="ligne-titre">${esc(r.titre)}</span><span class="ligne-meta">${[r.lieu, nomProjet(s, r.projet)].filter(Boolean).map(esc).join(" · ")}</span></button>${r.qui ? avatar(r.qui, "petit") : ""}</div>`).join("")
  const rap = rappels.map((r) => `<div class="ligne"><button class="case" data-action="rappel-fait" data-id="${esc(r.id)}" aria-label="Fait : ${esc(r.titre)}">${I.coche}</button><button class="ligne-corps" data-action="vue" data-valeur="rappels"><span class="ligne-titre">${esc(r.titre)}</span><span class="ligne-meta"><span class="quand ${r.dans < 0 ? "retard" : ""}">${esc(quandRappel(r.dans))}</span></span></button></div>`).join("")
  const clients = j.clients.map((p) => `<div class="ligne"><button class="case" data-action="client-relance" data-id="${esc(p.id)}" aria-label="Client relancé : ${esc(p.nom)}">${I.coche}</button><button class="ligne-corps" data-action="projet" data-id="${esc(p.id)}"><span class="ligne-titre">Relancer le client de ${esc(p.nom)}</span><span class="ligne-meta">La balle est chez lui depuis ${depuisBalle(p, s.aujourdhui)} jours</span></button></div>`).join("")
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
    <div class="col-7 pile fondue">${carteHero(s, aFaire(s))}${espace ? carteJournee(s, j, rappels) : ""}${carteTodo(s)}</div>
    <div class="col-5 pile fondue">${espace ? carteAbsence(s) : vueBientot()}${bas ? carteEnergie(s) : ""}${carteSemaine(s)}${carteCoupDeCoeur(s)}</div>
  </div>`
}

// ─── Projets ─────────────────────────────────────────────────────────────────

const signesSansProjet = (s) => s.donnees.prospects.filter((p) => p.statut === "Signé" && !s.donnees.espace.projets.some((x) => x.prospect === p.id))

function carteProjet(p, s) {
  const a = E.avancement(s.donnees.espace, p.id)
  const reste = E.resteAEncaisser(p, s.donnees.prospects)
  return `<button class="carte projet ${etatJalons(p)}" data-action="projet" data-id="${esc(p.id)}">
    <span class="projet-nom">${esc(p.nom)}</span><span class="prospect-lieu">${esc(p.client || (a.encours ? a.encours.nom : ""))}</span>
    ${progresJalons(p)}<span class="projet-suite"><b>${E.jalonsFaits(p)}/${E.JALONS.length}</b> · ${E.jalonsFaits(p) ? esc(E.JALONS[E.jalonsFaits(p) - 1]) : "Pas encore commencé"}</span>
    ${a.total ? `<span class="projet-suite">${a.prochaine ? `<b>${esc(a.encours?.nom || "À faire")}</b> · ${esc(a.prochaine.titre)}` : "Toutes les tâches sont faites."}</span>` : '<span class="projet-suite">Pas encore de tâche.</span>'}
    <span class="puces">${balle(p, s)}${p.echeance ? `<span class="puce">Livraison ${echeance(p.echeance, s.aujourdhui)}</span>` : ""}${reste ? `<span class="puce vert">${euros(reste)} à encaisser</span>` : ""}</span>
  </button>`
}

/** Les résultats de la prospection, d'un coup d'œil : sites envoyés, retours, ventes, et ce que ça peut rapporter. */
function carteResultats(s) {
  const { espace, prospects } = s.donnees
  // Un prospect relié à un projet compte dans le projet, pas une deuxième fois dans « en discussion ».
  const c = chiffresSuivi(prospects.filter((x) => !espace.projets.some((p) => p.prospect === x.id)), s.aujourdhui)
  // Un site signé compte une seule fois : par le montant de son projet s'il existe, sinon par celui de sa fiche prospect.
  const signeEnCours = E.projetsActifs(espace).reduce((n, p) => n + (Number(p.montant) || 0), 0) + signesSansProjet(s).reduce((n, p) => n + valeurProspect(p), 0)
  const potentiel = c.enJeu + signeEnCours
  const avec = (n) => espace.projets.filter((p) => E.jalonsFaits(p) >= n)
  const developpes = avec(3).length // site V1 fini (jalon 3), envoyé ou non
  const envoyes = avec(4).length // site envoyé au client (jalon 4)
  const retours = avec(5).length // le client a répondu à l'e-mail (jalon 5)
  const vendus = avec(6) // le site est vendu (jalon 6)
  const caVendu = vendus.reduce((n, p) => n + (Number(p.montant) || 0), 0)
  const tuile = (titre, valeur, detail, couleur = "") => `<div class="stat-projet"><div class="surtitre">${titre}</div><div class="valeur" ${couleur ? `style="color:${couleur}"` : ""}>${valeur}</div><div class="detail">${detail}</div></div>`
  return `<div class="carte stats-projets" aria-label="Résultats de la prospection">
    ${tuile("Sites envoyés", envoyes, developpes ? `sur ${developpes} site${developpes > 1 ? "s" : ""} développé${developpes > 1 ? "s" : ""}` : "aucun site développé pour l'instant")}
    ${tuile("Retours clients", retours, envoyes >= 10 ? `${Math.round((retours / envoyes) * 100)} % des sites envoyés` : `sur ${pluriel(envoyes, "site")} envoyé${envoyes > 1 ? "s" : ""}`)}
    ${tuile("Sites vendus", vendus.length, vendus.length ? `${euros(caVendu)} vendus` : "pas encore de vente", "var(--vert)")}
    ${tuile("CA potentiel", euros(potentiel), `${euros(c.enJeu)} en discussion · ${euros(signeEnCours)} en projets`, "var(--bleu-texte)")}
  </div>`
}

export function vueProjets(s) {
  const { espace } = s.donnees
  if (!espace) return vueBientot()
  const actifs = E.projetsActifs(espace)
  const finis = espace.projets.filter((p) => p.termineLe).sort((a, b) => (a.termineLe < b.termineLe ? 1 : -1))
  const du = espace.projets.reduce((n, p) => n + E.resteAEncaisser(p, s.donnees.prospects), 0)
  const signes = signesSansProjet(s)
  return `<div class="tete"><div><h2 class="section">Les <b>projets</b></h2>${du ? `<p class="sous">${euros(du)} à encaisser</p>` : ""}</div><button class="bouton petit" data-action="ajouter" data-valeur="projet">${icone(I.plus, 16)} Nouveau projet</button></div>
    ${carteResultats(s)}
    ${signes.map((p) => `<div class="carte bandeau"><span><b>${esc(p.nom)}</b> a signé. On ouvre son projet ?</span><button class="bouton petit" data-action="projet-prospect" data-id="${esc(p.id)}">Créer le projet</button></div>`).join("")}
    ${actifs.length ? `<div class="cartes">${actifs.map((p) => carteProjet(p, s)).join("")}</div>` : `<div class="carte"><div class="titre-carte">Aucun projet en cours</div><p class="sous">Créez-en un : toutes les étapes d'un site sont déjà prêtes, du cadrage à la facture de solde. Il n'y a plus qu'à cocher.</p></div>`}
    ${finis.length ? `<div style="margin-top:22px">${repli(s, "finis", `Terminés (${finis.length})`, `<div class="cartes">${finis.map((p) => carteProjet(p, s)).join("")}</div>`)}</div>` : ""}`
}

const auto = (table, o, col, extra = "") => `data-table="${table}" data-id="${esc(o.id)}" data-col="${col}" id="${table}-${col}" ${extra}`
const segment = (table, o, col, valeurs) => `<div class="segment">${valeurs.map(([v, nom]) => `<button type="button" data-action="regler" data-table="${table}" data-id="${esc(o.id)}" data-col="${col}" data-valeur="${esc(v)}" class="${(o[col] || "") === v ? "actif" : ""}">${nom}</button>`).join("")}</div>`

function filProjet(p, s) {
  const tout = s.donnees.espace.fil.filter((f) => f.projet === p.id).sort((a, b) => (a.creeLe < b.creeLe ? 1 : -1))
  const montres = s.ouverts.fil ? tout : tout.slice(0, 8)
  return `<div class="carte"><div class="surtitre">Le fil du projet</div>
    <form class="ajout-ligne" data-form="fil"><input class="champ" id="ajout-fil" autocomplete="off" enterkeyhint="send" maxlength="2000" placeholder="Un mot pour ${E.autre(s.moi)}…"><button class="rond" aria-label="Envoyer">${I.haut}</button></form>
    ${montres.map((f) => (f.genre === "action" ? `<div class="fil-action">${esc(f.auteur)} ${esc(f.texte)} <span>· ${esc(ilYa(jourParis(new Date(f.creeLe)), s.aujourdhui))}</span></div>` : `<div class="relais">${avatar(f.auteur, "petit")}<div><div class="relais-texte">${escLiens(f.texte)}</div><div class="ligne-meta">${esc(ilYa(jourParis(new Date(f.creeLe)), s.aujourdhui))}</div></div></div>`)).join("") || '<p class="vide">Rien pour l\'instant.</p>'}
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
    const ouvert = s.ouverts[cle] ?? (innerWidth >= 1000 && E.jalonsFaits(p) < E.JALONS.length)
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

export function vueProjet(s) {
  const { espace } = s.donnees
  const p = espace?.projets.find((x) => x.id === s.projet)
  if (!p) return vueProjets(s)
  const a = E.avancement(espace, p.id)
  const etapes = [...E.ETAPES, ""].map((nom) => {
    const taches = a.taches.filter((t) => (E.ETAPES.includes(t.etape) ? t.etape : "") === nom)
    if (!taches.length && (nom ? a.total : true)) return ""
    const faites = taches.filter((t) => t.faitLe).length
    const cle = `${p.id}${nom}`
    const ouvert = s.ouverts[cle] ?? (nom === "" || nom === (a.encours?.nom ?? "Cadrage"))
    return `<div class="etape-projet ${faites === taches.length && taches.length ? "finie" : ""}">
      <button class="etape-tete" data-action="deplier" data-valeur="${esc(cle)}" data-etat="${ouvert ? 1 : ""}" aria-expanded="${ouvert}"><span>${esc(nom || "Autres tâches")}</span><small>${faites}/${taches.length}</small></button>
      ${ouvert ? `${taches.map((t) => ligneTache(t, s, { projet: false })).join("")}<form class="ajout-ligne discret" data-form="tache" data-etape="${esc(nom)}"><input class="champ" id="ajout-t-${esc(nom || "autre")}" autocomplete="off" enterkeyhint="done" maxlength="300" placeholder="+ Ajouter une tâche"></form>` : ""}
    </div>`
  }).join("")
  const notes = espace.notes.filter((n) => n.projet === p.id).sort((x, y) => (x.modifieLe < y.modifieLe ? 1 : -1))
  const rdv = espace.agenda.filter((x) => x.genre === "rdv" && x.projet === p.id && x.date >= s.aujourdhui).sort((x, y) => (x.date + x.debut < y.date + y.debut ? -1 : 1))
  const liens = E.liensDe(p)
  return `<button class="retour" data-action="vue" data-valeur="projets">${icone(I.retour)} Projets</button>
    <div class="carte projet-page ${etatJalons(p)}">
      <label class="titre-projet" title="Clique pour changer le nom du projet">
        <input class="titre-saisie" aria-label="Nom du projet" ${auto("projets", p, "nom", 'maxlength="120" placeholder="Nom du projet" autocomplete="off" enterkeyhint="done"')} value="${esc(p.nom)}">
        <span class="titre-crayon" aria-hidden="true">${icone(I.crayon, 16)}</span>
      </label>
      ${progresJalons(p)}
      <div class="jalons ${etatJalons(p)}" role="group" aria-label="Avancement du site">${E.JALONS.map((nom, i) => `<button type="button" class="jalon ${i < E.jalonsFaits(p) ? "fait" : ""}" data-action="jalon" data-id="${esc(p.id)}" data-valeur="${i + 1}" aria-pressed="${i < E.jalonsFaits(p)}"><span class="jalon-rond">${i < E.jalonsFaits(p) ? icone(I.coche, 12) : i + 1}</span><span>${esc(nom)}</span></button>`).join("")}</div>
      ${a.total ? `<p class="sous">Tâches : ${a.faites} faites sur ${a.total}${a.encours ? ` · étape en cours : <b>${esc(a.encours.nom)}</b>` : ""}</p>` : ""}
      <div class="balle-ligne"><span class="etiquette">La balle est chez</span>${segment("projets", p, "balle", [["Martin", "Martin"], ["Nino", "Nino"], ["Client", "le client"]])}<span class="sous">${p.balleDepuis ? `depuis ${depuisBalle(p, s.aujourdhui) ? pluriel(depuisBalle(p, s.aujourdhui), "jour") : "aujourd'hui"}` : ""}</span></div>
    </div>
    ${cartesProspect(p, s)}
    <div class="grille">
      <div class="col-7 pile"><div class="carte"><div class="surtitre">Les étapes</div>${etapes || ""}</div></div>
      <div class="col-5 pile">
        <div class="carte"><div class="surtitre">Notes <button class="lien" data-action="note-nouvelle" data-projet="${esc(p.id)}">+ Note</button></div>
          ${notes.map((n) => `<button class="note-ligne" data-action="note" data-id="${esc(n.id)}"><b>${esc(n.titre || "Sans titre")}</b><span>${esc(extrait(n.texte))}</span></button>`).join("") || '<p class="vide">Brief, idées, retours du client : tout ce que vous devez savoir tous les deux.</p>'}
          ${section("Prochains rendez-vous", rdv.map((r) => `<button class="note-ligne" data-action="ouvrir" data-genre="rdv" data-id="${esc(r.id)}"><b>${esc(r.titre)}</b><span>${esc(dateCourte(r.date))} ${esc(r.debut)}</span></button>`).join(""))}
        </div>
        ${filProjet(p, s)}
        <div class="carte"><div class="surtitre">Infos</div>
          ${liens.length ? `<div class="liens" style="margin-bottom:14px">${liens.map((l) => `<a class="puce bleu" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.nom)}</a>`).join("")}</div>` : ""}
          <div class="deux-champs"><div><label class="etiquette" for="projets-client">Client</label><input class="champ" ${auto("projets", p, "client", 'maxlength="120"')} value="${esc(p.client)}"></div>
            <div><label class="etiquette" for="projets-echeance">Livraison</label><input class="champ" type="date" ${auto("projets", p, "echeance")} value="${esc(p.echeance)}"></div></div>
          <div class="deux-champs"><div><label class="etiquette" for="projets-montant">CA potentiel (€)</label><input class="champ" type="number" min="0" step="50" inputmode="numeric" ${auto("projets", p, "montant")} value="${esc(p.montant)}"></div>
            <div><label class="etiquette" for="projets-encaisse">Encaissé (€)</label><input class="champ" type="number" min="0" step="50" inputmode="numeric" ${auto("projets", p, "encaisse")} value="${esc(p.encaisse)}"></div></div>
          <label class="etiquette" for="projets-contact">Contact</label><input class="champ" ${auto("projets", p, "contact", 'maxlength="300"')} value="${esc(p.contact)}" placeholder="Nom, téléphone, e-mail">
          <label class="etiquette" for="projets-liens">Liens <span>un par ligne</span></label><textarea class="champ" ${auto("projets", p, "liens", 'maxlength="3000"')} placeholder="Maquette https://…&#10;Drive du client https://…">${esc(p.liens)}</textarea>
          ${prospectMaison(p, s) || s.donnees.prospects.some((x) => x.id === p.prospect) ? `<label class="etiquette" for="projets-prospect">Prospect trouvé par l'agent</label><select class="champ" ${auto("projets", p, "prospect")}>${choixProspect(s, p.prospect)}</select>` : ""}
          <div class="rangee"><button class="bouton petit clair" data-action="projet-fini" data-id="${esc(p.id)}">${p.termineLe ? "Rouvrir le projet" : "Projet terminé"}</button><button class="lien-supprimer" data-action="supprimer" data-table="projets" data-id="${esc(p.id)}">Supprimer</button></div>
        </div>
      </div>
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
      return `<button class="note-ligne ${s.note === n.id ? "actif" : ""}" data-action="note" data-id="${esc(n.id)}"><b>${n.epingle ? `<span class="epingle">${icone(I.epingle, 14)}</span>` : ""}${esc(n.titre || "Sans titre")}</b><span>${esc(extrait(n.texte) || "Note vide")}</span><small>${[nomProjet(s, n.projet), c.total ? `${c.faites}/${c.total} ☑` : "", `${n.modifiePar || n.auteur} ${ilYa(jourParis(new Date(quand)), s.aujourdhui)}`].filter(Boolean).map(esc).join(" · ")}</small></button>`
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

// ─── Agenda ──────────────────────────────────────────────────────────────────

function evenements(s, date) {
  const { espace, prospects, rappels } = s.donnees
  const e = (classe, quand, titre, attributs) => `<button class="evt ${classe}" ${attributs}>${quand ? `<b>${quand}</b> ` : ""}${esc(titre)}</button>`
  return [
    ...espace.agenda.filter((a) => a.genre === "rdv" && a.date === date).sort((a, b) => (a.debut < b.debut ? -1 : 1)).map((a) => e(`rdv ${a.qui === "Martin" || a.qui === "Nino" ? a.qui : "deux"}`, esc(a.debut), a.titre, `data-action="ouvrir" data-genre="rdv" data-id="${esc(a.id)}"`)),
    ...E.projetsActifs(espace).filter((p) => p.echeance === date).map((p) => e("livraison", "Livraison", p.nom, `data-action="projet" data-id="${esc(p.id)}"`)),
    ...E.tachesVisibles(espace).filter((t) => t.echeance === date && !t.faitLe).map((t) => e("tache-evt", t.qui ? esc(t.qui === "Les deux" ? "M+N" : t.qui[0]) : "", t.titre, `data-action="ouvrir" data-genre="tache" data-id="${esc(t.id)}"`)),
    ...rappels.filter((r) => r.echeance === date && !r.faitLe).map((r) => e("rappel-evt", "Rappel", r.titre, 'data-action="vue" data-valeur="rappels"')),
    ...prospects.filter((p) => p.relanceLe === date && relanceDue(p, date)).map((p) => e("relance-evt", "Relancer", p.nom, `data-action="fiche" data-id="${esc(p.id)}"`)),
  ].join("")
}

export function vueAgenda(s) {
  const { espace } = s.donnees
  const onglets = `<div class="segment">${[["semaine", "Semaine"], ["rappels", "Rappels"]].map(([v, n]) => `<button data-action="agenda-vue" data-valeur="${v}" class="${s.agendaVue === v ? "actif" : ""}">${n}</button>`).join("")}</div>`
  if (s.agendaVue === "rappels" || !espace) return `${espace ? `<div class="tete"><span></span>${onglets}</div>` : ""}${vueRappels(s)}`
  const jours = E.joursDeSemaine(s.aujourdhui, s.semaine)
  const vide = jours.every((d) => !E.dispoDe(espace, s.moi, d))
  const avant = E.joursDeSemaine(s.aujourdhui, s.semaine - 1).some((d) => E.dispoDe(espace, s.moi, d))
  const dispo = (qui, d) => {
    const x = E.dispoDe(espace, qui, d)
    return `<div class="dispo" data-qui="${qui}">${avatar(qui, "petit")}${E.MOMENTS.map(([m, nom]) => `<button ${qui === s.moi ? `data-action="dispo" data-date="${d}" data-valeur="${m}"` : "disabled"} class="${x.includes(m) ? `oui ${qui}` : ""}" title="${qui} : ${nom.toLowerCase()}" aria-label="${qui}, ${esc(dateLongue(d))}, ${nom.toLowerCase()}" aria-pressed="${x.includes(m)}"><span class="court">${{ m: "Mat", a: "Apr", s: "Soir" }[m]}</span><span class="long">${nom}</span></button>`).join("")}</div>`
  }
  return `<div class="tete"><div><h2 class="section">L'<b>agenda</b></h2></div>${onglets}</div>
    <div class="tete semaine-tete"><div class="rangee"><button class="rond mini-rond" data-action="semaine" data-valeur="-1" aria-label="Semaine précédente">${I.retour}</button><button class="rond mini-rond" data-action="semaine" data-valeur="1" aria-label="Semaine suivante">${I.fleche}</button><b>${s.semaine === 0 ? "Cette semaine" : s.semaine === 1 ? "Semaine prochaine" : `Semaine du ${esc(dateAvecAnnee(jours[0], s.aujourdhui))}`}</b>${s.semaine ? '<button class="lien" data-action="semaine" data-valeur="0">Revenir à aujourd\'hui</button>' : ""}</div>
      ${vide && avant ? '<button class="bouton petit clair" data-action="dispo-copier">Reprendre mes horaires de la semaine d\'avant</button>' : ""}</div>
    <div class="semaine">${jours.map((d) => {
      const commun = E.ensemble(espace, d).map(([, n]) => n.toLowerCase())
      return `<div class="jour-agenda ${d === s.aujourdhui ? "auj" : ""} ${d < s.aujourdhui ? "passe" : ""}">
        <div class="jour-tete"><span>${esc(dateLongue(d).split(" ")[0])}</span><span class="abrege">${esc(dateLongue(d).slice(0, 3))}</span><b>${Number(d.slice(8))}</b><button data-action="ajouter" data-valeur="rdv" data-date="${d}" aria-label="Ajouter un rendez-vous le ${esc(dateLongue(d))}">${icone(I.plus, 15)}</button></div>
        ${dispo(s.moi, d)}${dispo(E.autre(s.moi), d)}
        ${commun.length ? `<div class="a-deux">À deux : ${commun.join(", ")}</div>` : ""}
        ${evenements(s, d)}
      </div>`
    }).join("")}</div>
    <p class="sous" style="margin-top:14px">Touche matin, aprem ou soir sur ta ligne pour dire quand tu bosses. Les moments où vous êtes là tous les deux s'affichent tout seuls.</p>`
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
      <div class="deux-champs"><div><label class="etiquette" for="ajout-client">Client</label>${champ("client", "", 'maxlength="120"')}</div><div><label class="etiquette" for="ajout-montant">CA potentiel (€)</label>${champ("montant", "", 'type="number" min="0" step="50" inputmode="numeric"')}</div></div><label class="etiquette">Les étapes à cocher</label><div class="segment">${Object.entries(E.MODELES).map(([k, m]) => `<button type="button" data-action="ajout-modele" data-valeur="${k}" class="${(f.modele || "vitrine") === k ? "actif" : ""}">${m.nom}</button>`).join("")}</div>`,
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
    ${t.projet ? `<label class="etiquette" for="taches-etape">Étape</label><select class="champ" ${auto("taches", t, "etape")}><option value="">Autres tâches</option>${E.ETAPES.map((e) => `<option ${t.etape === e ? "selected" : ""}>${e}</option>`).join("")}</select>` : ""}
    <div class="rangee"><button class="bouton petit" data-action="fermer">OK</button><button class="lien-supprimer" data-action="supprimer" data-table="taches" data-id="${esc(t.id)}">Supprimer</button></div></div>`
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
  if (f.genre === "ajout") return feuilleAjout(s)
  if (f.genre === "relais") return `${teteFeuille(`Passer le relais à ${E.autre(s.moi)}`)}<form class="bloc" data-form="relais"><p class="sous" style="margin-bottom:10px">${E.autre(s.moi)} le verra en ouvrant l'app. Complète ou efface ce que tu veux.</p><textarea class="champ" id="relais-texte" data-ajout="texte" rows="9" maxlength="2000" aria-label="Le relais">${esc(f.texte)}</textarea><div class="rangee"><button class="bouton petit">Envoyer</button></div></form>`
  if (f.genre === "fiche") {
    const p = e.projets.find((x) => x.id === f.id)
    return p ? feuilleFiche(s, p) : ""
  }
  if (f.genre === "tache") {
    const t = e.taches.find((x) => x.id === f.id)
    return t ? feuilleTache(s, t) : ""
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
