// Les écrans de l'app, en HTML. Tout texte venu du tableau passe par esc().

import { estInstallee, estIOS, estMobile, peutColler } from "./appareil.js"
import { aNoter, chiffresSuivi, COLONNES_SUIVI, compteAvis, duo, energie, gouts, journalDuJour, prochaineTournee, quandRappel, rangerRappels, rappelsDus, relanceDue, trierProspects, valeurProspect, versKm, VILLES } from "./calculs.js"
import { dateAvecAnnee, dateCourte, dateLongue, dollars, esc, escLiens, euros, ilYa, lienSur, plusJours, pluriel } from "./outils.js"

// ─── Icônes ──────────────────────────────────────────────────────────────────

const svg = (d, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`
export const I = {
  jour: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  prospects: svg('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'),
  suivi: svg('<rect x="3" y="4" width="5" height="16" rx="2"/><rect x="10" y="4" width="5" height="11" rx="2"/><rect x="17" y="4" width="4" height="7" rx="2"/>'),
  agent: svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z"/>'),
  rappels: svg('<path d="M6 9a6 6 0 0 1 12 0c0 6.5 2.5 8 2.5 8h-17S6 15.5 6 9z"/><path d="M10.2 20.5a2 2 0 0 0 3.6 0"/>'),
  rafraichir: svg('<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>'),
  fermer: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  coche: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'stroke-width="3"'),
  fleche: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  haut: svg('<path d="M12 19V5M6 11l6-6 6 6"/>', 'stroke-width="2.4"'),
  copier: svg('<rect x="9" y="9" width="11" height="11" rx="3"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>'),
}

// ─── Morceaux communs ────────────────────────────────────────────────────────

const avatar = (qui, taille = "") => {
  if (!qui) return `<span class="avatar vide ${taille}">?</span>`
  const lettre = qui === "Les deux" ? "M+N" : qui[0]
  return `<span class="avatar ${qui === "Les deux" ? "deux" : esc(qui)} ${taille}" title="${esc(qui)}" ${qui === "Les deux" ? 'style="font-size:9px"' : ""}>${lettre}</span>`
}
const classeNote = (n) => (n >= 80 ? "n-haut" : n >= 65 ? "n-moyen" : "n-bas")
const AVIS = [["Top", "🔥"], ["Bon", "👍"], ["Bof", "😐"], ["Pas pour nous", "🙅"]]
const STATUTS = ["À voir", "Contacté", "Relancé", "RDV", "Devis envoyé", "Signé", "Perdu", "Ne plus contacter"]
const couleurStatut = { "À voir": "", Contacté: "bleu", Relancé: "bleu", RDV: "lilas", "Devis envoyé": "orange", Signé: "vert", Perdu: "rouge", "Ne plus contacter": "rouge" }
export const puceStatut = (s) => `<span class="puce ${couleurStatut[s] ?? ""}">${esc(s)}</span>`

const boutonsAvis = (p) =>
  `<div class="choix avis">${AVIS.map(([a, e]) => `<button data-action="avis" data-id="${esc(p.id)}" data-valeur="${a}" class="${p.avis === a ? "actif" : ""}" title="${a}">${e}<span>${a === "Pas pour nous" ? "Non" : a}</span></button>`).join("")}</div>`

// ─── Barre du haut et navigation ─────────────────────────────────────────────

export function barre(s) {
  return `<header class="barre">
    <div class="logo"><span class="points"><i></i><i></i></span>agent <small>· twenty uno</small></div>
    <div class="barre-droite">
      ${s.demo ? '<span class="demo-bandeau">Démo</span>' : ""}
      <button class="rond" data-action="rafraichir" title="Actualiser" aria-label="Actualiser">${I.rafraichir}</button>
      <button data-action="vue" data-valeur="agent" title="Réglages">${avatar(s.moi)}</button>
    </div>
  </header>`
}

export function nav(s) {
  const n = s.donnees ? aNoter(s.donnees.prospects).length : 0
  const r = s.donnees ? rappelsDus(s.donnees.rappels, s.aujourdhui).length : 0
  const b = (vue, icone, libelle, badge = "") =>
    `<button data-action="vue" data-valeur="${vue}" class="${s.vue === vue ? "actif" : ""}">${icone}<span class="libelle">${libelle}</span>${badge}</button>`
  return `<nav class="nav">
    ${b("aujourdhui", I.jour, "Aujourd'hui")}
    ${b("prospects", I.prospects, "Prospects", n ? `<span class="badge">${n}</span>` : "")}
    ${b("suivi", I.suivi, "Suivi")}
    ${b("rappels", I.rappels, "Rappels", r ? `<span class="badge">${r}</span>` : "")}
    ${b("agent", I.agent, "Agent")}
  </nav>`
}

// ─── Aujourd'hui ─────────────────────────────────────────────────────────────

// Une salutation perso peut venir du tableau (réglages du script), sinon « Salut Martin, ».
function salut(s) {
  const perso = s.donnees.reglages?.salutations?.[s.moi]
  return perso ? esc(perso) : `Salut ${esc(s.moi || "")},`
}

function titreDuJour(s) {
  const { journal } = s.donnees
  const j = journalDuJour(journal, s.aujourdhui)
  if (!journal.length) return s.donnees.prospects.length ? "voici ses premières trouvailles." : "l'agent démarre bientôt."
  if (j) {
    const n = j.prospects?.length || 0
    return n ? `${n} pépite${n > 1 ? "s" : ""} ce matin.` : "rien de neuf ce matin."
  }
  if (s.agent.etat === "dort" && [0, 6].includes(s.jourSemaine)) return "c'est le week-end."
  if (s.agent.etat === "cherche") return "l'agent est en tournée."
  return "on avance ?"
}

function carteEnergie(s) {
  const e = energie(s.donnees.journal, s.donnees.reglages)
  const pct = Math.round(e.pct * 100)
  return `<div class="carte">
    <div class="surtitre">Énergie de l'agent <span>${dollars(e.reste)} restants</span></div>
    <div class="energie-haut"><span class="valeur">${pct} %</span><span class="sous">≈ ${pluriel(e.matins, "matin")} de tournée</span></div>
    <div class="jauge ${pct < 20 ? "basse" : ""}"><i style="width:${Math.max(4, pct)}%"></i></div>
    <div class="energie-bas"><span>Environ ${dollars(e.parMatin)} par matin</span><button class="puce" data-action="vue" data-valeur="agent">Recharger</button></div>
  </div>`
}

function carteSemaine(s) {
  const c = chiffresSuivi(s.donnees.prospects, s.aujourdhui)
  const objectif = s.objectif
  const ratio = Math.min(1, c.contactsSemaine / objectif)
  const r = 40
  const tour = 2 * Math.PI * r
  const d = duo(s.donnees.prospects, s.aujourdhui)
  return `<div class="carte">
    <div class="surtitre">Cette semaine</div>
    <div class="anneau-ligne">
      <div class="anneau">
        <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${r}" stroke="#efeff4" stroke-width="11" fill="none"/>
        <circle cx="50" cy="50" r="${r}" stroke="url(#degrade-anneau)" stroke-width="11" fill="none" stroke-linecap="round" stroke-dasharray="${tour}" stroke-dashoffset="${tour * (1 - ratio)}" style="transition:stroke-dashoffset 1s"/>
        <defs><linearGradient id="degrade-anneau" x1="0" x2="1"><stop offset="0" stop-color="#7aa2ff"/><stop offset="1" stop-color="#2d6bff"/></linearGradient></defs></svg>
        <div class="centre"><div>${c.contactsSemaine}<small>sur ${objectif}</small></div></div>
      </div>
      <div>
        <div class="titre-carte">${c.contactsSemaine >= objectif ? "Objectif atteint 🎉" : `${pluriel(c.contactsSemaine, "contact")}`}</div>
        <p class="sous">${c.contactsSemaine >= objectif ? "Bravo à vous deux." : `Encore ${objectif - c.contactsSemaine} pour l'objectif de la semaine.`}</p>
        <div class="puces" style="margin-top:10px">
          <span class="puce">${avatar("Martin", "petit")} ${d.Martin.semaine}</span>
          <span class="puce">${avatar("Nino", "petit")} ${d.Nino.semaine}</span>
          ${c.rdvSemaine ? `<span class="puce lilas">${pluriel(c.rdvSemaine, "RDV", "RDV")}</span>` : ""}
        </div>
      </div>
    </div>
  </div>`
}

function carteMatin(s) {
  const { journal } = s.donnees
  const j = journalDuJour(journal, s.aujourdhui) || journal[journal.length - 1]
  if (!j) {
    return `<div class="carte col-12"><div class="surtitre">Le matin de l'agent</div>
      <div class="etapes">${["🔎", "✨", "🌐", "🧹", "🕵️", "⭐"].map((e, i) => `<div class="etape ${i === 5 ? "finale" : ""}"><div class="tuile t${i + 1}">${e}</div><div class="nombre">—</div><div class="libelle">${["Lieux trouvés", "À étudier", "Sites lus", "Triés par l'IA", "Enquêtes", "Retenus"][i]}</div></div>`).join("")}</div>
      <p class="vide">Le premier journal détaillé arrivera ici juste après la prochaine tournée de 6 h 17.</p></div>`
  }
  const e = j.etapes || {}
  const minutes = j.fin && j.debut ? Math.max(1, Math.round((new Date(j.fin) - new Date(j.debut)) / 60000)) : null
  const etapes = [
    ["🔎", e.trouves, "Lieux trouvés sur Google Maps"],
    ["✨", e.nouveaux + (e.reserve || 0), e.reserve ? `À étudier (dont ${e.reserve} gardés d'avant)` : "Nouveaux à étudier"],
    ["🌐", e.sitesLus, "Sites lus"],
    ["🧹", e.tries, "Triés par l'IA"],
    ["🕵️", e.enquetes, "Enquêtes poussées"],
    ["⭐", (e.retenus || 0) + (e.pistes || 0), "Retenus pour vous"],
  ]
  const recherches = (j.recherches || [])
    .map((r) => `<div class="recherche"><span class="q">« ${esc(r.q)} »</span><span class="ou">${esc(r.ville)}</span><span class="chiffres">${r.trouves} trouvés · ${r.nouveaux} nouveaux</span></div>`)
    .join("")
  return `<div class="carte col-12">
    <div class="surtitre">${j.date === s.aujourdhui ? "Ce matin" : `Dernière tournée · ${esc(dateLongue(j.date))}`}<span>${minutes ? `en ${minutes} min · ` : ""}${dollars(Number(j.usd) || 0)}</span></div>
    <div class="etapes">${etapes.map(([emoji, n, libelle], i) => `<div class="etape ${i === 5 ? "finale" : ""}"><div class="tuile t${i + 1}">${emoji}</div><div class="nombre">${n ?? 0}</div><div class="libelle">${libelle}</div></div>`).join("")}</div>
    ${recherches ? `<div class="recherches">${recherches}</div>` : ""}
    ${j.veille ? `<div class="recherche" style="border-top:1px solid var(--ligne)"><span class="q">🔭 Veille web du lundi</span><span class="ou">marques, startups, ouvertures</span><span class="chiffres">${pluriel(e.pistes || 0, "piste")}</span></div>` : ""}
    ${j.consignes ? `<p class="sous" style="margin-top:10px">💬 ${pluriel(j.consignes, "consigne suivie", "consignes suivies")} ce jour-là.</p>` : ""}
  </div>`
}

function radar(s) {
  const { journal } = s.donnees
  const R = 168
  const echelle = (d) => R * Math.sqrt(Math.min(d, 340) / 340)
  const pos = (lat, lng) => {
    const k = versKm(lat, lng)
    const d = Math.hypot(k.x, k.y)
    if (d < 0.5) return [0, 0]
    const r = echelle(d)
    return [(k.x / d) * r, (-k.y / d) * r]
  }
  const duJour = journalDuJour(journal, s.aujourdhui) || journal[journal.length - 1]
  const auj = new Set((duJour?.recherches || []).map((r) => r.ville))
  const vues = new Map()
  for (const j of journal) for (const r of j.recherches || []) vues.set(r.ville, (vues.get(r.ville) || 0) + 1)
  const anneaux = [25, 50, 100, 200, 300]
    .map((km) => `<circle class="anneau-radar" r="${echelle(km)}" ${km === 50 ? 'stroke-dasharray="3 4" style="stroke:rgba(45,107,255,.35)"' : ""}/><text class="etiquette-anneau" x="3" y="${-echelle(km) - 3}">${km} km</text>`)
    .join("")
  const points = VILLES.filter(([nom]) => nom !== "Annecy").map(([nom, lat, lng]) => {
    const [x, y] = pos(lat, lng)
    if (auj.has(nom)) return `<circle class="halo" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7"/><circle class="ville jour" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5"/><text class="nom-ville" x="${(x + 8).toFixed(1)}" y="${(y + 4).toFixed(1)}">${esc(nom)}</text>`
    if (vues.has(nom)) return `<circle class="ville vue" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${Math.min(7, 3 + vues.get(nom))}"/>`
    return `<circle class="ville" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6"/>`
  }).join("")
  return `<div class="carte col-5">
    <div class="surtitre">Où il a cherché <span>${pluriel(vues.size, "ville")} visitée${vues.size > 1 ? "s" : ""}</span></div>
    <svg class="radar" viewBox="-190 -190 380 380" role="img" aria-label="Carte des villes explorées autour d'Annecy">
      ${anneaux}
      <line x1="-${R}" y1="0" x2="${R}" y2="0" stroke="rgba(20,20,60,.05)"/><line x1="0" y1="-${R}" x2="0" y2="${R}" stroke="rgba(20,20,60,.05)"/>
      ${points}
      ${auj.has("Annecy") ? '<circle class="halo" r="7"/>' : ""}<circle class="base" r="5.5"/><text class="nom-ville" x="9" y="-7">Annecy</text>
    </svg>
    <div class="legende"><span><i style="background:var(--bleu)"></i>${duJour?.date === s.aujourdhui ? "Ce matin" : "Dernière tournée"}</span><span><i style="background:#b4a7ff"></i>Déjà visitées</span><span><i style="background:#c9c9d6"></i>À venir</span><span><i style="border:1px dashed var(--bleu);width:12px;height:0;border-radius:0"></i> 50 km (visites)</span></div>
  </div>`
}

function carteTodo(s) {
  const todo = s.donnees.todo
  const taches = todo?.taches || []
  const prospects = s.donnees.prospects
  const trouver = (action) => prospects.find((p) => p.nom && String(action).toLowerCase().includes(p.nom.toLowerCase()))
  const lignes = taches
    .map((t) => {
      const p = trouver(t.action)
      const lien = lienSur(t.lien)
      return `<div class="tache ${t.fait ? "faite" : ""}">
        <button class="case" data-action="tache" data-index="${t.index}" aria-label="Fait">${I.coche}</button>
        <div class="tache-corps">
          <div class="tache-action">${esc(t.action)}</div>
          <div class="tache-meta">${esc(t.moment)} · ${esc(t.canal)} · ${esc(t.duree)}</div>
          ${t.angle ? `<div class="tache-angle">${esc(t.angle)}</div>` : ""}
          <div class="tache-boutons">
            ${lien ? `<a class="bouton petit" href="${esc(lien)}" target="_blank" rel="noopener">Ouvrir le message ${I.fleche.replace("<svg", '<svg width="16" height="16"')}</a>` : ""}
            ${t.message ? `<button class="bouton petit clair" data-action="copier" data-texte="${esc(t.message)}">Copier le message</button>` : ""}
            ${p ? `<button class="bouton petit clair" data-action="fiche" data-id="${esc(p.id)}">Voir la fiche</button>` : ""}
          </div>
        </div>
      </div>`
    })
    .join("")
  const faites = taches.filter((t) => t.fait).length
  return `<div class="carte col-7">
    <div class="surtitre">${esc(todo?.titre || "À faire aujourd'hui")}<span>${taches.length ? `${faites}/${taches.length} fait${faites > 1 ? "s" : ""}` : ""}</span></div>
    ${todo?.resume ? `<p class="sous" style="margin-bottom:6px">${esc(todo.resume)}</p>` : ""}
    ${lignes || '<p class="vide">Rien de prévu pour l\'instant. La to-do arrive chaque matin avec la tournée.</p>'}
    ${todo?.conseil ? `<div class="conseil">💡 ${esc(todo.conseil)}</div>` : ""}
  </div>`
}

/** Le meilleur prospect pas encore noté : on peut le noter d'ici, d'un geste. */
function carteCoupDeCoeur(s) {
  const p = trierProspects(aNoter(s.donnees.prospects)).sort((a, b) => (b.date === a.date ? b.note - a.note : 0))[0]
  if (!p) return `<div class="carte"><div class="surtitre">À noter</div><p class="sous">Tout est noté 🎉 Merci, l'agent s'en sert chaque matin pour mieux choisir.</p></div>`
  return `<div class="carte prospect" data-action="fiche" data-id="${esc(p.id)}">
    <div class="surtitre" style="margin-bottom:0">Son coup de cœur à noter <span>${pluriel(aNoter(s.donnees.prospects).length, "en attente", "en attente")}</span></div>
    <div class="prospect-haut">
      <div class="note ${classeNote(p.note)}">${p.note}</div>
      <div style="min-width:0;flex:1"><div class="prospect-nom">${esc(p.nom)}</div><div class="prospect-lieu">${esc(p.categorie)} · ${esc(p.ville)}${p.distance !== null ? ` · ${p.distance} km` : ""}</div></div>
    </div>
    <div class="prospect-pourquoi" style="-webkit-line-clamp:2">${esc(p.pourquoi)}</div>
    ${boutonsAvis(p)}
  </div>`
}

/** Petit guide pour installer l'app sur le téléphone (une fois, tant qu'elle n'est pas installée). */
function carteInstaller(s) {
  if (s.demo || estInstallee() || !estMobile() || localStorage.getItem("agent-astuce-installer")) return ""
  const ios = estIOS()
  const etapes = ios
    ? `<ol class="astuce-etapes"><li>Touche <b>Copier mon lien</b> ci-dessous.</li><li>Dans Safari, touche <b>Partager</b>, puis <b>Sur l'écran d'accueil</b>.</li><li>Ouvre l'app depuis l'écran d'accueil. Si elle demande le lien, touche <b>Coller le lien</b>.</li></ol>`
    : s.peutInstaller
      ? `<p class="sous">Un bouton, et l'agent a sa place sur ton écran d'accueil.</p>`
      : `<p class="sous">Dans le menu du navigateur (⋮), choisis <b>Installer l'application</b> ou <b>Ajouter à l'écran d'accueil</b>.</p>`
  return `<div class="carte col-12 astuce">
    <div class="surtitre">Installer l'app <span>30 secondes</span></div>
    ${etapes}
    <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap">
      ${ios ? `<button class="bouton petit" data-action="copier-lien">Copier mon lien</button>` : s.peutInstaller ? `<button class="bouton petit" data-action="installer">Installer l'app</button>` : ""}
      <button class="bouton petit clair" data-action="astuce-fermer">${ios || s.peutInstaller ? "Plus tard" : "Compris"}</button>
    </div>
  </div>`
}

/** Les rappels à ne pas oublier (en retard ou bientôt), en haut d'Aujourd'hui : seulement s'il y en a. */
function carteRappelsDuJour(s) {
  const dus = rappelsDus(s.donnees.rappels, s.aujourdhui)
  if (!dus.length) return ""
  return `<div class="carte rappels-jour">
    <div class="surtitre">À ne pas oublier <span>${pluriel(dus.length, "rappel")}</span></div>
    ${dus.slice(0, 3).map((r) => `<div class="rappel-court"><span class="rappel-titre">${esc(r.titre)}</span><span class="puce ${r.dans < 0 ? "rouge" : "orange"}">${esc(quandRappel(r.dans))}</span></div>`).join("")}
    <button class="bouton petit clair" style="margin-top:12px" data-action="vue" data-valeur="rappels">${dus.length > 3 ? `Voir les ${dus.length} rappels` : "Voir les rappels"}</button>
  </div>`
}

export function vueAujourdhui(s) {
  const j = journalDuJour(s.donnees.journal, s.aujourdhui)
  const n = j?.prospects?.length || 0
  return `<div class="grille">
    ${carteInstaller(s)}
    <div class="carte col-7" style="padding:26px">
      <h1 class="grand">${salut(s)}<b>${titreDuJour(s)}</b></h1>
      <div class="scene" style="margin-top:22px">
        <div class="bulle" id="bulle-agent">${s.phrase}</div>
        <div class="etat-agent"><span class="puce" style="background:rgba(255,255,255,.85)"><span class="point-vivant ${s.agent.etat === "dort" ? "dort" : ""}"></span>${esc(s.agent.libelle)}</span></div>
        ${s.agent.etat === "dort" ? '<div class="zzz"><i>z</i><i>z</i><i>Z</i></div>' : ""}
        <div class="mascotte-slot"></div>
      </div>
      <div style="display:flex;gap:10px;margin-top:20px;flex-wrap:wrap">
        <button class="bouton" data-action="vue" data-valeur="prospects" data-filtre="${n ? "nouveaux" : "a-noter"}">${n ? `Voir les ${pluriel(n, "nouveau", "nouveaux")}` : "Voir les prospects"} ${I.fleche.replace("<svg", '<svg width="18" height="18"')}</button>
        <button class="bouton clair" data-action="vue" data-valeur="agent">Parler à l'agent</button>
      </div>
    </div>
    <div class="col-5 pile">
      ${carteRappelsDuJour(s)}
      ${carteEnergie(s)}
      ${carteSemaine(s)}
      ${carteCoupDeCoeur(s)}
    </div>
    ${carteMatin(s)}
    ${carteTodo(s)}
    ${radar(s)}
  </div>`
}

// ─── Prospects ───────────────────────────────────────────────────────────────

const FILTRES = [
  ["a-noter", "À noter", (p) => p.statut === "À voir" && !p.avis],
  ["nouveaux", "Du jour", (p, s) => p.date === s.dernierJour],
  ["top", "Top", (p) => p.avis === "Top"],
  ["relances", "À relancer", (p, s) => relanceDue(p, s.aujourdhui)],
  ["tous", "Tous", () => true],
]

function carteProspect(p, s) {
  return `<article class="carte prospect" data-action="fiche" data-id="${esc(p.id)}">
    <div class="prospect-haut">
      <div class="note ${classeNote(p.note)}">${p.note}</div>
      <div style="min-width:0;flex:1">
        <div class="prospect-nom">${esc(p.nom)}${p.date === s.aujourdhui ? '<span class="nouveau-point" title="Nouveau"></span>' : ""}</div>
        <div class="prospect-lieu">${esc(p.categorie)} · ${esc(p.ville)}${p.distance !== null ? ` · ${p.distance} km` : ""}${p.source === "Veille web" ? " · 🔭 veille" : ""}</div>
      </div>
      ${p.qui ? avatar(p.qui, "petit") : ""}
    </div>
    <div class="prospect-pourquoi">${esc(p.pourquoi)}</div>
    <div class="puces">${p.offre ? `<span class="puce bleu">${esc(p.offre.length > 46 ? p.offre.slice(0, 44) + "…" : p.offre)}</span>` : ""}${p.budget ? `<span class="puce">${esc(p.budget)}</span>` : ""}</div>
    <div class="prospect-bas">${boutonsAvis(p)}${p.statut !== "À voir" ? puceStatut(p.statut) : ""}</div>
  </article>`
}

export function vueProspects(s) {
  const tous = s.donnees.prospects
  const filtre = FILTRES.find((f) => f[0] === s.filtre) || FILTRES[0]
  const liste = trierProspects(tous.filter((p) => filtre[2](p, s)))
  const c = compteAvis(tous)
  return `<h2 class="section">Les <b>prospects</b></h2>
    <div class="filtres">
      <div class="segment">${FILTRES.map(([id, nom, f]) => `<button data-action="filtre" data-valeur="${id}" class="${s.filtre === id ? "actif" : ""}">${nom} <span style="color:var(--pale)">${tous.filter((p) => f(p, s)).length}</span></button>`).join("")}</div>
      <span class="sous">${c.Top} 🔥 · ${c.Bon} 👍 · ${c.Bof} 😐 · ${c["Pas pour nous"]} 🙅 — chaque avis aide l'agent</span>
    </div>
    ${liste.length ? `<div class="cartes">${liste.map((p) => carteProspect(p, s)).join("")}</div>` : `<div class="carte"><p class="vide">${s.filtre === "a-noter" ? "Tout est noté. Bravo ! 🎉" : "Aucun prospect ici pour l'instant."}</p></div>`}`
}

// ─── Suivi à deux ────────────────────────────────────────────────────────────

export function vueSuivi(s) {
  const tous = s.donnees.prospects
  const c = chiffresSuivi(tous, s.aujourdhui)
  const d = duo(tous, s.aujourdhui)
  const colonne = ({ nom, statuts }) => {
    const liste = trierProspects(tous.filter((p) => statuts.includes(p.statut)))
    const montres = nom === "À voir" ? liste.slice(0, 6) : liste
    const total = liste.reduce((n, p) => n + valeurProspect(p), 0)
    return `<div class="colonne">
      <div class="colonne-titre"><span>${nom}</span><span class="compte">${liste.length}${nom !== "À voir" && total ? ` · ${euros(total)}` : ""}</span></div>
      ${montres.map((p) => `<div class="mini" data-action="fiche" data-id="${esc(p.id)}"><div class="mini-nom">${esc(p.nom)}</div><div class="mini-bas"><span>${esc(p.ville)}${p.montant ? ` · ${euros(p.montant)}` : p.budget ? ` · ${esc(p.budget)}` : ""}</span>${p.qui ? avatar(p.qui, "petit") : ""}</div></div>`).join("")}
      ${liste.length > montres.length ? `<button class="puce" data-action="vue" data-valeur="prospects" data-filtre="a-noter" style="width:100%;justify-content:center">+ ${liste.length - montres.length} autres</button>` : ""}
      ${!liste.length ? '<p class="vide" style="padding:8px 0">—</p>' : ""}
    </div>`
  }
  const perdus = tous.filter((p) => ["Perdu", "Ne plus contacter"].includes(p.statut))
  const dc = (qui) => `<div class="duo-carte"><div class="qui">${avatar(qui)} ${qui === "Nino" ? "Nino" : "Martin"}</div><div class="duo-stats"><div><b>${d[qui].enCours}</b><span>en cours</span></div><div><b>${d[qui].semaine}</b><span>contacts / sem.</span></div><div><b>${d[qui].signes}</b><span>signés</span></div></div></div>`
  return `<h2 class="section">Le <b>suivi à deux</b></h2>
    <div class="grille">
      <div class="carte col-4 chiffre-cle"><div class="surtitre">En jeu</div><div class="valeur">${euros(c.enJeu)}</div><div class="detail">${pluriel(c.nbEnJeu, "RDV ou devis", "RDV ou devis")} en cours</div></div>
      <div class="carte col-4 chiffre-cle"><div class="surtitre">Signé</div><div class="valeur" style="color:var(--vert)">${euros(c.signe)}</div><div class="detail">${pluriel(c.nbSignes, "projet")} signé${c.nbSignes > 1 ? "s" : ""}</div></div>
      <div class="carte col-4 chiffre-cle"><div class="surtitre">Taux de réponse</div><div class="valeur">${Math.round(c.tauxReponse * 100)}<small>%</small></div><div class="detail">sur ${pluriel(c.contactes, "prospect contacté", "prospects contactés")}</div></div>
      <div class="carte col-12"><div class="surtitre">Vous deux</div><div class="duo">${dc("Martin")}${dc("Nino")}</div></div>
      <div class="col-12"><div class="colonnes">${COLONNES_SUIVI.map(colonne).join("")}</div>
        ${perdus.length ? `<p class="sous" style="margin:10px 6px">Perdus ou à ne plus contacter : ${perdus.map((p) => `<a href="#" data-action="fiche" data-id="${esc(p.id)}">${esc(p.nom)}</a>`).join(", ")}</p>` : ""}
      </div>
    </div>`
}

// ─── Rappels : échéances notées à deux, rappelées par l'agent ────────────────

function ligneRappel(r, s) {
  const fait = Boolean(r.faitLe)
  const debut = plusJours(r.echeance, -r.prevenir)
  const puce = fait ? "" : `<span class="puce ${r.dans < 0 ? "rouge" : r.alerte ? "orange" : ""}">${esc(quandRappel(r.dans))}</span>`
  const quand = fait
    ? `Fait ${esc(ilYa(r.faitLe, s.aujourdhui))} · échéance ${esc(dateAvecAnnee(r.echeance, s.aujourdhui))}`
    : `Échéance ${esc(dateAvecAnnee(r.echeance, s.aujourdhui))} · ${r.alerte ? "dans l'e-mail du matin" : `dans l'e-mail à partir du ${esc(dateAvecAnnee(debut, s.aujourdhui))}`}`
  return `<div class="rappel ${fait ? "fait" : ""} ${s.rappelEdite === r.id ? "edite" : ""}">
    <button class="case" data-action="rappel-fait" data-id="${esc(r.id)}" aria-label="${fait ? "Pas encore fait" : "Fait"}" title="${fait ? "Décocher" : "C'est fait"}">${I.coche}</button>
    <div class="rappel-corps">
      <div class="rappel-haut"><span class="rappel-titre">${esc(r.titre)}</span>${puce}</div>
      <div class="rappel-meta">${quand}</div>
      ${r.note && !fait ? `<div class="rappel-note">${escLiens(r.note)}</div>` : ""}
      ${fait ? "" : `<div class="rappel-boutons"><button class="puce" data-action="rappel-modifier" data-id="${esc(r.id)}">Modifier</button></div>`}
    </div>
  </div>`
}

function formulaireRappel(s) {
  const b = s.brouillonRappel
  const edition = Boolean(s.rappelEdite)
  return `<div class="carte" id="formulaire-rappel">
    <div class="surtitre">${edition ? "Modifier le rappel" : "Nouveau rappel"}</div>
    <label class="etiquette" for="rappel-titre">Quoi</label>
    <input class="champ" id="rappel-titre" data-rappel="titre" maxlength="200" placeholder="Ex. Renouveler le nom de domaine d'un client" value="${esc(b.titre)}">
    <div class="deux-champs">
      <div><label class="etiquette" for="rappel-echeance">Échéance</label>
        <input class="champ" id="rappel-echeance" data-rappel="echeance" type="date" value="${esc(b.echeance)}"></div>
      <div><label class="etiquette" for="rappel-prevenir">Prévenir</label>
        <div class="champ-unite"><input class="champ" id="rappel-prevenir" data-rappel="prevenir" type="number" min="0" max="365" step="1" inputmode="numeric" value="${esc(b.prevenir)}"><span>jours avant</span></div></div>
    </div>
    <label class="etiquette" for="rappel-note">Note <span>facultative</span></label>
    <textarea class="champ" id="rappel-note" data-rappel="note" maxlength="2000" placeholder="Où le faire, qui contacter, ce qu'il faut savoir…">${esc(b.note)}</textarea>
    <div class="rappel-actions">
      <button class="bouton petit" data-action="rappel-enregistrer">${edition ? "Enregistrer" : "Ajouter le rappel"}</button>
      ${edition ? `<button class="bouton petit clair" data-action="rappel-annuler">Annuler</button><button class="lien-supprimer" data-action="rappel-supprimer" data-id="${esc(s.rappelEdite)}">Supprimer</button>` : ""}
    </div>
  </div>`
}

export function vueRappels(s) {
  const { retard, aVenir, faits } = rangerRappels(s.donnees.rappels, s.aujourdhui)
  const groupe = (titre, liste, compte, vide) =>
    `<div class="carte"><div class="surtitre">${titre}<span>${compte}</span></div>${liste.length ? liste.map((r) => ligneRappel(r, s)).join("") : `<p class="vide">${vide}</p>`}</div>`
  return `<div class="titre-rappels"><h2 class="section">Les <b>rappels</b></h2><button class="bouton petit clair vers-formulaire" data-action="rappel-nouveau">+ Nouveau</button></div>
    <div class="grille">
      <div class="col-7 pile">
        ${retard.length ? groupe("En retard", retard, pluriel(retard.length, "rappel"), "") : ""}
        ${groupe("À venir", aVenir, aVenir.length ? pluriel(aVenir.length, "rappel") : "", "Rien de prévu. Notez ici les renouvellements, expirations et relances à ne pas rater.")}
        ${faits.length ? groupe("Faits", faits.slice(0, 10), faits.length > 10 ? `10 derniers sur ${faits.length}` : pluriel(faits.length, "rappel"), "") : ""}
      </div>
      <div class="col-5 pile">
        ${formulaireRappel(s)}
        <div class="carte"><div class="surtitre">Comment ça marche</div>
          <p class="sous">Chaque matin de semaine, l'agent met en tête de son e-mail les rappels en retard et ceux dont l'échéance approche (selon le nombre de jours choisi). Le vendredi, il prévient aussi de ce qui tombe le week-end. Un rappel revient chaque matin jusqu'à ce que vous le cochiez.</p>
        </div>
      </div>
    </div>`
}

// ─── Agent : consignes, ce qu'il a appris, journal, réglages ─────────────────

const SUGGESTIONS = ["Plus de marques de vêtements et de startups", "Moins de restaurants", "Cherche plutôt autour d'Annecy cette semaine", "Des projets à plus de 3 000 €"]

function fil(s) {
  const consignes = [...s.donnees.consignes].sort((a, b) => (a.date < b.date ? -1 : 1))
  if (!consignes.length) {
    return `<div class="message agent">Salut ! Écris-moi ici ce que tu veux que je change : un type de clients, une zone, un ton. Je lis tout chaque matin avant ma tournée.</div>
      <div class="message-info gauche">L'agent</div>`
  }
  return consignes
    .map((c) => {
      const classe = c.auteur === s.moi ? "moi" : "autre"
      const archivee = c.statut !== "Active"
      return `<div class="message ${classe} ${archivee ? "archivee" : ""}">${esc(c.texte)}${!archivee ? `<button class="retirer" data-action="consigne-retirer" data-id="${esc(c.id)}" title="Ne plus suivre cette consigne">✕</button>` : ""}</div>
      <div class="message-info droite">${esc(c.auteur || "")} · ${esc(dateCourte(c.date))} ${esc(c.date.slice(11, 16))}${archivee ? " · archivée" : ""}</div>
      ${c.reponse ? `<div class="message agent">${esc(c.reponse)}</div><div class="message-info gauche">L'agent · ${esc(dateCourte(c.lueLe))}</div>` : c.lueLe ? `<div class="message-info gauche">✓ Lue par l'agent le ${esc(dateCourte(c.lueLe))}</div>` : !archivee ? `<div class="message-info gauche">L'agent la lira ${prochaineTournee()} à 6 h 17</div>` : ""}`
    })
    .join("")
}

function apprentissage(s) {
  const g = gouts(s.donnees.prospects).slice(0, 7)
  const c = compteAvis(s.donnees.prospects)
  const total = c.Top + c.Bon + c.Bof + c["Pas pour nous"]
  if (!total) return `<div class="carte"><div class="surtitre">Ce qu'il apprend de vous</div><p class="sous">Notez les prospects (🔥 👍 😐 🙅) : l'agent lit vos avis chaque matin et choisit mieux les suivants. Ici, vous verrez ce qu'il en retient.</p></div>`
  const aimes = g.filter((x) => x.score > 0.5).map((x) => x.nom)
  const moins = g.filter((x) => x.score < -0.5).map((x) => x.nom)
  return `<div class="carte">
    <div class="surtitre">Ce qu'il apprend de vous <span>${pluriel(total, "avis", "avis")}</span></div>
    ${g.map((x) => `<div class="barre-gout"><span class="nom" title="${esc(x.nom)}">${esc(x.nom)}</span><span class="piste"><i class="plus" style="width:${(x.Top / x.total) * 100}%"></i><i class="bon" style="width:${(x.Bon / x.total) * 100}%"></i><i class="moins" style="width:${((x["Pas pour nous"] + x.Bof) / x.total) * 100}%"></i></span><span class="score">${x.total}</span></div>`).join("")}
    <p class="sous" style="margin-top:12px">${aimes.length ? `Il retient que vous aimez : <b>${esc(aimes.slice(0, 3).join(", "))}</b>.` : ""} ${moins.length ? `Moins pour vous : <b>${esc(moins.slice(0, 3).join(", "))}</b>.` : ""}</p>
  </div>`
}

function carteJournal(s) {
  const journal = [...s.donnees.journal].reverse().slice(0, 12)
  return `<div class="carte">
    <div class="surtitre">Son journal</div>
    ${journal.length ? journal.map((j) => {
      const ouvert = s.journalOuvert === j.date
      const jour = new Date(j.date + "T12:00:00Z")
      return `<div class="journal-ligne" data-action="journal" data-valeur="${esc(j.date)}">
        <div class="jour"><b>${jour.getUTCDate()}</b><span>${jour.toLocaleDateString("fr-FR", { month: "short", timeZone: "UTC" }).replace(".", "")}</span></div>
        <div class="quoi">${pluriel(j.prospects?.length || 0, "prospect")}${j.veille ? " · 🔭 veille" : ""}<small>${j.etapes?.trouves ?? 0} lieux regardés · ${(j.recherches || []).map((r) => esc(r.ville)).join(", ")}</small></div>
        <span class="puce">${dollars(Number(j.usd) || 0)}</span>
      </div>
      ${ouvert ? `<div class="journal-detail">${(j.prospects || []).map((p) => `${esc(p.nom)} (${p.note})`).join(" · ") || "Aucun prospect retenu."}${(j.remarques || []).length ? `<br><br>${j.remarques.map(esc).join("<br>")}` : ""}</div>` : ""}`
    }).join("") : '<p class="vide">Le journal commence lundi.</p>'}
  </div>`
}

function reglages(s) {
  const e = energie(s.donnees.journal, s.donnees.reglages)
  return `<div class="carte">
    <div class="surtitre">Réglages</div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px">
      <span>Je suis</span>
      <div class="segment">${["Martin", "Nino"].map((q) => `<button data-action="moi" data-valeur="${q}" class="${s.moi === q ? "actif" : ""}">${q}</button>`).join("")}</div>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px">
      <span>Objectif de contacts par semaine</span>
      <div class="segment">${[5, 10, 15, 20].map((n) => `<button data-action="objectif" data-valeur="${n}" class="${s.objectif === n ? "actif" : ""}">${n}</button>`).join("")}</div>
    </div>
    <div class="bloc" style="background:#f7f7fa;margin-bottom:12px">
      <h4>Crédits Claude</h4>
      <p class="sous" style="margin-bottom:10px">Il reste environ <b>${dollars(e.reste)}</b> sur ${dollars(e.credits)} (depuis le ${esc(dateCourte(s.donnees.reglages.depuis))}). Après une recharge sur la console Claude, indiquez ici le nouveau solde :</p>
      <div style="display:flex;gap:8px"><input class="champ" id="champ-credits" type="number" min="0" step="0.01" placeholder="Solde en dollars, ex. 20" style="flex:1"><button class="bouton petit" data-action="credits">Enregistrer</button></div>
    </div>
    <button class="puce" data-action="deconnecter">Déconnecter cet appareil</button>
    <p class="sous" style="margin-top:14px;font-size:12px">Mascotte : <a href="https://sketchfab.com/3d-models/3d-jelly-blob-735bc16dbf73482587223c41629a3265" target="_blank" rel="noopener">« 3D Jelly Blob »</a> de harish.monolith, sous licence <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Allégée, avec des yeux, des joues et une bouche ajoutés.</p>
  </div>`
}

export function vueAgent(s) {
  return `<h2 class="section">Parler à <b>l'agent</b></h2>
    <div class="grille">
      <div class="carte col-7">
        <div class="scene" style="min-height:190px;margin-bottom:16px"><div class="mascotte-slot"></div>
          <div class="etat-agent"><span class="puce" style="background:rgba(255,255,255,.85)"><span class="point-vivant ${s.agent.etat === "dort" ? "dort" : ""}"></span>${esc(s.agent.libelle)}</span></div>
        </div>
        <div class="fil" id="fil">${fil(s)}</div>
        <div class="suggestions">${SUGGESTIONS.map((t) => `<button data-action="suggestion" data-texte="${esc(t)}">${esc(t)}</button>`).join("")}</div>
        <div class="saisie"><textarea id="champ-consigne" rows="1" maxlength="500" placeholder="Écris une consigne à l'agent…"></textarea><button class="envoyer" data-action="consigne" aria-label="Envoyer">${I.haut}</button></div>
        <p class="sous" style="margin-top:10px;font-size:12.5px">Les consignes restent suivies jusqu'à ce que vous les retiriez (le ✕ à côté de chaque bulle).</p>
      </div>
      <div class="col-5 pile">
        ${apprentissage(s)}
        ${carteJournal(s)}
        ${reglages(s)}
      </div>
    </div>`
}

// ─── La fiche d'un prospect ──────────────────────────────────────────────────

export function vueFiche(p, s) {
  if (!p) return ""
  const liens = [
    p.email && [`mailto:${p.email}?subject=${encodeURIComponent(p.accroche || "")}&body=${encodeURIComponent(p.message || "")}`, "✉️ E-mail"],
    p.telephone && [`tel:${p.telephone.replace(/\s/g, "")}`, "📞 Appeler"],
    p.instagram && [p.instagram, "📸 Instagram"],
    p.site && [p.site, "🌐 Site actuel"],
    p.maps && [p.maps, "📍 Maps"],
  ].filter(Boolean)
  const sources = p.sources.split(/\s+/).map(lienSur).filter(Boolean)
  return `<div class="poignee"></div>
    <div class="feuille-haut">
      <div class="note ${classeNote(p.note)}">${p.note}</div>
      <div><h3>${esc(p.nom)}</h3><div class="prospect-lieu">${esc(p.categorie)} · ${esc(p.ville)}${p.distance !== null ? ` · ${p.distance} km d'Annecy` : ""} · proposé ${esc(ilYa(p.date, s.aujourdhui))}</div></div>
      <button class="rond fermer" data-action="fermer" aria-label="Fermer">${I.fermer}</button>
    </div>

    <div class="bloc"><h4>Votre avis</h4>${boutonsAvis(p)}</div>
    <div class="bloc"><h4>Où on en est</h4>
      <div class="choix" style="margin-bottom:12px">${STATUTS.map((st) => `<button data-action="statut" data-id="${esc(p.id)}" data-valeur="${st}" class="${p.statut === st ? "actif" : ""}">${st}</button>`).join("")}</div>
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
        <span class="sous">Qui s'en occupe</span>
        <div class="segment">${["Martin", "Nino", "Les deux"].map((q) => `<button data-action="qui" data-id="${esc(p.id)}" data-valeur="${q}" class="${p.qui === q ? "actif" : ""}">${q}</button>`).join("")}</div>
      </div>
      ${p.dernierContact ? `<p class="sous" style="margin-top:10px">Dernier contact ${esc(ilYa(p.dernierContact, s.aujourdhui))}${p.relanceLe ? ` · relance prévue le ${esc(dateCourte(p.relanceLe))}` : ""}</p>` : ""}
      ${["RDV", "Devis envoyé", "Signé"].includes(p.statut) ? `<div style="display:flex;gap:8px;align-items:center;margin-top:12px"><span class="sous">Montant</span><input class="champ" style="max-width:160px" type="number" min="0" step="50" data-champ="montant" data-id="${esc(p.id)}" value="${p.montant ?? ""}" placeholder="${esc(String(Math.round(valeurProspect(p)) || ""))}"><span class="sous">€</span></div>` : ""}
    </div>

    <div class="bloc"><h4>Pourquoi lui</h4><p>${esc(p.pourquoi)}</p></div>
    ${p.aSavoir ? `<div class="bloc"><h4>À savoir</h4><p>${esc(p.aSavoir)}</p></div>` : ""}
    <div class="deux-blocs" style="margin-bottom:12px">
      <div class="bloc"><h4>À proposer</h4><p>${esc(p.offre)}</p>${p.budget ? `<div class="puces" style="margin-top:8px"><span class="puce bleu">${esc(p.budget)}</span></div>` : ""}</div>
      <div class="bloc"><h4>Leur site aujourd'hui</h4><p>${esc(p.siteActuel || "—")}</p>${p.avisGoogle ? `<p class="sous" style="margin-top:6px">${esc(p.avisGoogle)} sur Google</p>` : ""}</div>
    </div>
    <div class="bloc"><h4>Comment l'aborder</h4><p>${esc(p.angle)}</p>
      ${p.canal || p.quand || p.dirigeant ? `<div class="infos-abord">${p.canal ? `<div class="lilas"><span>📨</span><span>${esc(p.canal)}</span></div>` : ""}${p.quand ? `<div><span>🕐</span><span>${esc(p.quand)}</span></div>` : ""}${p.dirigeant ? `<div><span>👤</span><span>${esc(p.dirigeant)}</span></div>` : ""}</div>` : ""}
    </div>
    ${p.message ? `<div class="bloc"><h4>Le message prêt à envoyer</h4>${p.accroche ? `<p class="sous" style="margin-bottom:8px">Objet : ${esc(p.accroche)}</p>` : ""}<div class="message-pret">${esc(p.message)}</div>
      <div class="liens" style="margin-top:10px"><button class="bouton petit clair" data-action="copier" data-texte="${esc(p.message)}">${I.copier.replace("<svg", '<svg width="16" height="16"')} Copier</button>${liens.map(([href, nom]) => `<a class="bouton petit clair" href="${esc(lienSur(href))}" target="_blank" rel="noopener">${nom}</a>`).join("")}</div></div>` : ""}
    ${p.relance ? `<div class="bloc"><h4>Message de relance</h4><div class="message-pret">${esc(p.relance)}</div><div class="liens" style="margin-top:10px"><button class="bouton petit clair" data-action="copier" data-texte="${esc(p.relance)}">Copier</button></div></div>` : ""}
    <div class="bloc"><h4>Vos notes</h4><textarea class="champ" data-champ="notes" data-id="${esc(p.id)}" placeholder="Ce qu'il s'est dit, ce qu'on a promis… (l'agent les lit aussi)">${esc(p.notes)}</textarea></div>
    ${sources.length ? `<div class="bloc"><h4>Sources de l'agent</h4><div class="liens">${sources.slice(0, 8).map((u) => `<a class="puce" href="${esc(u)}" target="_blank" rel="noopener">${esc(new URL(u).hostname.replace(/^www\./, ""))}</a>`).join("")}</div></div>` : ""}`
}

// ─── Accueil (première ouverture) ────────────────────────────────────────────

export function vueBienvenue(s) {
  return `<div class="bienvenue">
    <h1 class="grand">Bienvenue dans<b>l'app de l'agent.</b></h1>
    <div class="scene"><div class="mascotte-slot"></div></div>
    ${s.connecte ? `<p>Dernière question : qui es-tu ?</p>
      <div class="qui-es-tu">${["Martin", "Nino"].map((q) => `<button data-action="moi" data-valeur="${q}">${avatar(q, "grand")}${q}</button>`).join("")}</div>` : `
      <p>${estInstallee() ? "Première ouverture : colle le <b>lien d'installation</b> (celui que tu as ouvert dans le navigateur) :" : "Pour te connecter, ouvre le <b>lien d'installation</b> que Martin t'a envoyé, ou colle-le ici :"}</p>
      ${peutColler() ? `<button class="bouton" style="margin-top:14px" data-action="coller">Coller le lien</button>` : ""}
      <div style="display:flex;gap:8px;margin-top:14px"><input class="champ" id="champ-lien" placeholder="Colle le lien ici" autocomplete="off"><button class="bouton petit ${peutColler() ? "clair" : ""}" data-action="connecter">Connecter</button></div>
      <p style="margin-top:26px"><a href="?demo" class="puce lilas">Voir la démo avec des prospects fictifs</a></p>`}
  </div>`
}

export function vueErreur(message) {
  return `<div class="erreur">⚠️ ${esc(message)}</div>`
}
