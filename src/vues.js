// Les écrans de l'app, en HTML. Tout texte venu du tableau passe par esc().

import { estInstallee, estIOS, estMobile, peutColler } from "./appareil.js"
import { aNoter, chiffresSuivi, COLONNES_SUIVI, compteAvis, energie, gouts, journalDuJour, prochaineTournee, quandRappel, rangerRappels, rappelsDus, relanceDue, trierProspects, valeurProspect, versKm, VILLES } from "./calculs.js"
import { SOLAR } from "./icones.js"
import { dateAvecAnnee, dateCourte, dateLongue, dollars, esc, escLiens, euros, ilYa, lienSur, plusJours, pluriel } from "./outils.js"

// ─── Icônes ──────────────────────────────────────────────────────────────────

export const svg = (d, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ${extra || 'stroke-width="1.6"'} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
/** Une icône Solar : « jour », ou « jour:plein » pour sa version pleine (ce qui est actif). */
const solaire = (nom) => `<svg viewBox="0 0 24 24" aria-hidden="true">${SOLAR[nom]}</svg>`
export const I = {
  // Toutes les icônes Solar, par leur nom : I.jour, I["jour:plein"], I.appel, I.top…
  ...Object.fromEntries(Object.keys(SOLAR).map((nom) => [nom, solaire(nom)])),
  map: solaire("lieu"),
  // Les petits signes simples restent dessinés ici, au même trait que Solar.
  poignee: svg([6, 12, 18].map((y) => `<circle cx="9" cy="${y}" r="1.6" fill="currentColor" stroke="none"/><circle cx="15" cy="${y}" r="1.6" fill="currentColor" stroke="none"/>`).join("")),
  fermer: svg('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', 'stroke-width="1.8"'),
  coche: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'stroke-width="2.4"'),
  fleche: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  haut: svg('<path d="M12 19V5M6 11l6-6 6 6"/>', 'stroke-width="2"'),
  bas: svg('<path d="M12 5v14M6 13l6 6 6-6"/>', 'stroke-width="2"'),
  plus: svg('<path d="M12 5v14M5 12h14"/>', 'stroke-width="2"'),
  retour: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
}

// ─── Morceaux communs ────────────────────────────────────────────────────────

// Les Memoji de Martin et Nino, sur leur couleur (bleu pour Martin, orange pour Nino).
const PHOTOS = { Martin: "icones/avatar-martin.png", Nino: "icones/avatar-nino.png" }
export const avatar = (qui, taille = "") => {
  if (!qui) return `<span class="avatar vide ${taille}">?</span>`
  if (qui === "Les deux") return `<span class="duo ${taille}" title="Les deux">${avatar("Martin", taille)}${avatar("Nino", taille)}</span>`
  const photo = PHOTOS[qui]
  return `<span class="avatar ${esc(qui)} ${photo ? "photo" : ""} ${taille}" title="${esc(qui)}">${photo ? `<img src="${photo}" alt="" decoding="async">` : esc(qui[0])}</span>`
}
export const classeNote = (n) => (n >= 80 ? "n-haut" : n >= 65 ? "n-moyen" : "n-bas")
const AVIS = [["Top", "top"], ["Bon", "bon"], ["Bof", "bof"], ["Pas pour nous", "non"]]

/** La photo d'un prospect : une par secteur (photos Unsplash rangées dans photos/), le lac d'Annecy sinon. */
const SECTEURS = [
  ["fleuriste", /fleur|botani|plante/i],
  ["cafe", /caf[ée]|torr[ée]fa|coffee|salon de th/i],
  ["boulangerie", /boulang|p[âa]tiss|chocolat|biscuit|glac/i],
  ["vin", /vign|domaine|viticult|cidre/i],
  ["cave", /cave|caviste|bar [àa] vin|bi[èe]re|brasserie|distill/i],
  ["epicerie", /fromag|[ée]picerie|traiteur|boucher|charcut|primeur/i],
  ["restaurant", /restau|bistro|cantine|pizz|cuisine|burger|cr[êe]p|food/i],
  ["ceramique", /c[ée]ram|potier|poterie|porcelaine|fa[ïi]ence/i],
  ["bois", /bois|menuis|[ée]b[ée]nist|charpent|agenc/i],
  ["cuir", /cuir|maroquin|sellier/i],
  ["bijoux", /bijou|joaill|horlog/i],
  ["yoga", /yoga|pilates|bien-[êe]tre|massage|naturopat|sophro|m[ée]ditation|\bspa\b|ost[ée]o/i],
  ["beaute", /coiff|barbier|beaut|esth[ée]ti|ongle|maquill|cosm[ée]t|parfum|savon/i],
  ["sport", /escalade|sport|v[ée]lo|cycl|fitness|crossfit|danse|boxe|surf|tennis|golf/i],
  ["montagne", /montagne|guide|outdoor|randonn|alpin|parapente|canyon|rafting|\bski/i],
  ["hebergement", /g[îi]te|chalet|h[ôo]tel|chambres? d|camping|auberge|refuge/i],
  ["mode", /v[êe]tement|mode|textile|couture|boutique|friperie|chaussure|lingerie/i],
  ["librairie", /librair|livre|papeter|disquaire/i],
  ["artisan", /artisan|atelier|fabricant|manufact|cr[ée]atri|cr[ée]ateur/i],
  ["art", /galerie|\bart\b|artiste|photo|peint|illustr|sculpt|tatou/i],
  ["deco", /d[ée]co|architect|int[ée]rieur|design|mobilier|luminaire|paysag/i],
  ["tech", /start|tech|logiciel|appli|saas|agence|conseil|num[ée]rique/i],
]
export function photoSecteur(p) {
  const trouve = (texte = "") => SECTEURS.find(([, re]) => re.test(texte))?.[0]
  return `photos/${trouve(p.categorie) || trouve(p.nom) || "defaut"}.webp`
}
const libelleNote = (n) => (n >= 85 ? "Coup de cœur" : n >= 75 ? "Bon profil" : n >= 65 ? "À voir" : "Peut-être")
const STATUTS = ["À voir", "Contacté", "Relancé", "RDV", "Devis envoyé", "Signé", "Perdu", "Ne plus contacter"]
const couleurStatut = { "À voir": "", Contacté: "bleu", Relancé: "bleu", RDV: "lilas", "Devis envoyé": "orange", Signé: "vert", Perdu: "rouge", "Ne plus contacter": "rouge" }
export const puceStatut = (s) => `<span class="puce ${couleurStatut[s] ?? ""}">${esc(s)}</span>`

export const boutonsAvis = (p) =>
  `<div class="choix avis">${AVIS.map(([a, ico]) => `<button data-action="avis" data-id="${esc(p.id)}" data-valeur="${a}" class="${p.avis === a ? "actif" : ""}" title="${a}">${p.avis === a ? I[`${ico}:plein`] : I[ico]}<span>${a === "Pas pour nous" ? "Non" : a}</span></button>`).join("")}</div>`

// ─── Aujourd'hui ─────────────────────────────────────────────────────────────

// Une salutation perso peut venir du tableau (réglages du script), sinon « Salut Martin, ».
export function salut(s) {
  const perso = s.donnees.reglages?.salutations?.[s.moi]
  return perso ? esc(perso) : `Salut ${esc(s.moi || "")},`
}

export function carteEnergie(s) {
  const e = energie(s.donnees.journal, s.donnees.reglages)
  const pct = Math.round(e.pct * 100)
  return `<div class="carte energie ${pct < 20 ? "basse" : ""}">
    <div class="surtitre">Énergie de l'agent <span>${dollars(e.reste)} restants</span></div>
    <div class="energie-haut"><span class="valeur">${pct}<small> %</small></span><span class="sous">≈ ${pluriel(e.matins, "matin")} de tournée<br>environ ${dollars(e.parMatin)} par matin</span></div>
    <button class="bouton petit noir" data-action="vers-credits">${I.eclair}Recharger</button>
  </div>`
}

function carteMatin(s) {
  const { journal } = s.donnees
  const j = journalDuJour(journal, s.aujourdhui) || journal[journal.length - 1]
  if (!j) {
    return `<div class="carte col-12"><div class="surtitre">Le matin de l'agent</div>
      <div class="etapes">${["loupe", "eclair", "web", "liste", "cible", "prospects:plein"].map((e, i) => `<div class="etape ${i === 5 ? "finale" : ""}"><div class="tuile t${i + 1}">${I[e]}</div><div class="nombre">—</div><div class="libelle">${["Lieux trouvés", "À étudier", "Sites lus", "Triés par l'IA", "Enquêtes", "Retenus"][i]}</div></div>`).join("")}</div>
      <p class="vide">Le premier journal détaillé arrivera ici juste après la prochaine tournée de 6 h 17.</p></div>`
  }
  const e = j.etapes || {}
  const minutes = j.fin && j.debut ? Math.max(1, Math.round((new Date(j.fin) - new Date(j.debut)) / 60000)) : null
  const etapes = [
    ["loupe", e.trouves, "Lieux trouvés sur Google Maps"],
    ["eclair", e.nouveaux + (e.reserve || 0), e.reserve ? `À étudier (dont ${e.reserve} gardés d'avant)` : "Nouveaux à étudier"],
    ["web", e.sitesLus, "Sites lus"],
    ["liste", e.tries, "Triés par l'IA"],
    ["cible", e.enquetes, "Enquêtes poussées"],
    ["prospects:plein", (e.retenus || 0) + (e.pistes || 0), "Retenus pour vous"],
  ]
  const recherches = (j.recherches || [])
    .map((r) => `<div class="recherche"><span class="q">« ${esc(r.q)} »</span><span class="ou">${esc(r.ville)}</span><span class="chiffres">${r.trouves} trouvés · ${r.nouveaux} nouveaux</span></div>`)
    .join("")
  return `<div class="carte col-12">
    <div class="surtitre">${j.date === s.aujourdhui ? "Ce matin" : `Dernière tournée · ${esc(dateLongue(j.date))}`}<span>${minutes ? `en ${minutes} min · ` : ""}${dollars(Number(j.usd) || 0)}</span></div>
    <div class="etapes">${etapes.map(([ico, n, libelle], i) => `<div class="etape ${i === 5 ? "finale" : ""}"><div class="tuile t${i + 1}">${I[ico]}</div><div class="nombre">${n ?? 0}</div><div class="libelle">${libelle}</div></div>`).join("")}</div>
    ${recherches ? `<div class="recherches">${recherches}</div>` : ""}
    ${j.veille ? `<div class="recherche" style="border-top:1px solid var(--ligne)"><span class="q">${I.web} Veille web du lundi</span><span class="ou">marques, startups, ouvertures</span><span class="chiffres">${pluriel(e.pistes || 0, "piste")}</span></div>` : ""}
    ${j.consignes ? `<p class="sous avec-icone" style="margin-top:10px">${I.message} ${pluriel(j.consignes, "consigne suivie", "consignes suivies")} ce jour-là.</p>` : ""}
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
  return `<div class="carte">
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

/** Les statuts d'un prospect qu'on ne démarche plus. */
export const PERDUS = ["Perdu", "Ne plus contacter"]

/** Le prospect dont parle une tâche de l'agent (son nom est dans la phrase). */
export const prospectDeTache = (prospects, t) => prospects.filter((p) => p.nom.length > 3 && String(t.action).toLowerCase().includes(p.nom.toLowerCase())).sort((a, b) => b.nom.length - a.nom.length)[0]

/** La prospection du jour, préparée par l'agent. « Je m'en occupe » évite d'écrire à deux au même prospect. */
export function carteTodo(s) {
  const todo = s.donnees.todo
  // On cache ce qui a été mis à la corbeille, et ce qui parle d'un prospect perdu (son projet a été supprimé, par exemple).
  const taches = (todo?.taches || []).filter((t) => !t.retire && !PERDUS.includes(prospectDeTache(s.donnees.prospects, t)?.statut))
  const lignes = taches
    .map((t) => {
      const p = prospectDeTache(s.donnees.prospects, t)
      const lien = lienSur(t.lien)
      const pris = p?.qui && p.qui !== "Les deux"
      return `<div class="tache ${t.fait ? "faite" : ""}">
        <button class="case" data-action="tache" data-index="${t.index}" aria-label="Fait : ${esc(t.action)}">${I.coche}</button>
        <div class="tache-corps">
          <div class="tache-action">${esc(t.action)}</div>
          <div class="tache-meta">${esc(t.moment)} · ${esc(t.canal)} · ${esc(t.duree)}</div>
          ${t.fait ? "" : `${t.angle ? `<div class="tache-angle">${esc(t.angle)}</div>` : ""}
          <div class="tache-boutons">
            ${lien ? `<a class="bouton petit" href="${esc(lien)}" target="_blank" rel="noopener">Ouvrir le message</a>` : ""}
            ${t.message ? `<button class="bouton petit clair" data-action="copier" data-texte="${esc(t.message)}">Copier le message</button>` : ""}
            ${p ? `<button class="bouton petit clair" data-action="fiche" data-id="${esc(p.id)}">Voir la fiche</button>` : ""}
            ${p && !pris ? `<button class="bouton petit clair" data-action="prendre" data-id="${esc(p.id)}">Je m'en occupe</button>` : ""}
          </div>`}
        </div>
        ${pris ? `<span class="pris">${avatar(p.qui, "petit")}${t.fait ? "" : `${p.qui === s.moi ? "Toi" : esc(p.qui)}`}</span>` : ""}
        ${t.fait ? "" : `<button class="rond mini-rond todo-retirer" data-action="todo-retirer" data-index="${t.index}" title="Pas pour l'instant" aria-label="Retirer pour l'instant : ${esc(t.action)}">${I.corbeille}</button>`}
      </div>`
    })
    .join("")
  const faites = taches.filter((t) => t.fait).length
  return `<div class="carte todo">
    <div class="surtitre">La prospection du jour<span>${taches.length ? `${faites}/${taches.length}` : ""}</span></div>
    ${todo?.resume ? `<p class="sous" style="margin-bottom:6px">${esc(todo.resume)}</p>` : ""}
    ${lignes || (todo?.taches?.length ? '<p class="vide">Tout est fait ou mis de côté. La suite arrive avec la prochaine tournée de l\'agent.</p>' : '<p class="vide">Rien de prévu. La liste arrive le lundi, le mercredi et le vendredi matin avec la tournée de l\'agent.</p>')}
    ${todo?.conseil ? `<div class="conseil">${I.eclair}<span>${esc(todo.conseil)}</span></div>` : ""}
  </div>`
}

/** Le meilleur prospect pas encore noté : on peut le noter d'ici, d'un geste. */
export function carteCoupDeCoeur(s) {
  const attente = aNoter(s.donnees.prospects)
  const p = trierProspects(attente).sort((a, b) => (b.date === a.date ? b.note - a.note : 0))[0]
  if (!p) return `<div class="carte"><div class="surtitre">À noter</div><p class="sous">Tout est noté. Merci, l'agent s'en sert chaque matin pour mieux choisir.</p></div>`
  return carteProspect(p, s, "Son coup de cœur", attente.length > 1 ? `<button class="lien en-attente" data-action="vue" data-valeur="prospects">Encore ${pluriel(attente.length - 1, "prospect")} à noter</button>` : "")
}

/** Petit guide pour installer l'app sur le téléphone (une fois, tant qu'elle n'est pas installée). */
export function carteInstaller(s) {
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

// ─── Prospects ───────────────────────────────────────────────────────────────

const FILTRES = [
  ["a-noter", "À noter", (p) => p.statut === "À voir" && !p.avis],
  ["nouveaux", "Du jour", (p, s) => p.date === s.dernierJour],
  ["top", "Top", (p) => p.avis === "Top"],
  ["relances", "À relancer", (p, s) => relanceDue(p, s.aujourdhui)],
  ["tous", "Tous", () => true],
  ["suivi", "Suivi", (p) => ["Contacté", "Relancé", "RDV", "Devis envoyé", "Signé"].includes(p.statut)],
]

function carteProspect(p, s, titre = "", fin = "") {
  const lieu = [p.ville, p.distance !== null && p.distance !== undefined && p.distance !== "" ? `${p.distance} km` : ""].filter(Boolean).join(" · ")
  const sous = [p.categorie, p.date === s.aujourdhui ? "trouvé ce matin" : "", p.source === "Veille web" ? "veille web" : ""].filter(Boolean).join(" · ")
  return `<article class="carte prospect avec-photo" data-action="fiche" data-id="${esc(p.id)}">
    <div class="prospect-photo"><img src="${photoSecteur(p)}" alt="" loading="lazy" decoding="async">
      <span class="score ${classeNote(p.note)}"><i>${esc(p.note)}</i>${esc(titre || libelleNote(p.note))}</span>
      <span class="rond petit coin" aria-hidden="true">${I.ouvrir}</span>
      ${lieu ? `<span class="puce blanche secteur">${I.lieu}${esc(lieu)}</span>` : ""}
    </div>
    <div class="corps">
      <div class="prospect-nom">${esc(p.nom)}${p.date === s.aujourdhui ? '<span class="nouveau-point" title="Nouveau"></span>' : ""}${p.qui ? avatar(p.qui, "petit") : ""}</div>
      ${sous ? `<div class="prospect-lieu">${esc(sous)}</div>` : ""}
      <div class="prospect-pourquoi">${esc(p.pourquoi)}</div>
      ${p.offre || p.budget ? `<div class="puces">${p.offre ? `<span class="puce lilas">${esc(p.offre.length > 46 ? p.offre.slice(0, 44) + "…" : p.offre)}</span>` : ""}${p.budget ? `<span class="puce">${esc(p.budget)}</span>` : ""}</div>` : ""}
      <div class="prospect-bas">${boutonsAvis(p)}${p.statut !== "À voir" ? puceStatut(p.statut) : ""}</div>${fin}
    </div>
  </article>`
}

export function vueProspects(s) {
  const tous = s.donnees.prospects
  const filtre = FILTRES.find((f) => f[0] === s.filtre) || FILTRES[0]
  const liste = trierProspects(tous.filter((p) => filtre[2](p, s)))
  const c = compteAvis(tous)
  return `<h2 class="section">Les <b>prospects</b></h2>
    <div class="filtres">
      <div class="segment vif">${FILTRES.map(([id, nom, f]) => `<button data-action="filtre" data-valeur="${id}" class="${s.filtre === id ? "actif" : ""}">${nom} <span class="nombre">${tous.filter((p) => f(p, s)).length}</span></button>`).join("")}</div>
      <span class="sous compte-avis">${AVIS.map(([a, ico]) => `<span title="${a}">${I[ico]}${c[a]}</span>`).join("")}<span>chaque avis aide l'agent</span></span>
    </div>
    ${filtre[0] === "suivi" ? suivi(s) : liste.length ? `<div class="cartes">${liste.map((p) => carteProspect(p, s)).join("")}</div>` : `<div class="carte"><p class="vide">${s.filtre === "a-noter" ? "Tout est noté. Bravo !" : "Aucun prospect ici pour l'instant."}</p></div>`}`
}

// ─── Suivi à deux ────────────────────────────────────────────────────────────

function suivi(s) {
  const tous = s.donnees.prospects
  const c = chiffresSuivi(tous, s.aujourdhui)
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
  return `<div class="grille">
      <div class="carte col-4 chiffre-cle"><div class="surtitre">En jeu</div><div class="valeur">${euros(c.enJeu)}</div><div class="detail">${pluriel(c.nbEnJeu, "RDV ou devis", "RDV ou devis")} en cours</div></div>
      <div class="carte col-4 chiffre-cle"><div class="surtitre">Signé</div><div class="valeur" style="color:var(--vert)">${euros(c.signe)}</div><div class="detail">${pluriel(c.nbSignes, "projet")} signé${c.nbSignes > 1 ? "s" : ""}</div></div>
      <div class="carte col-4 chiffre-cle"><div class="surtitre">Taux de réponse</div>${c.contactes >= 10 ? `<div class="valeur">${Math.round(c.tauxReponse * 100)}<small>%</small></div><div class="detail">sur ${c.contactes} prospects contactés</div>` : `<div class="valeur">${c.contactes}<small>/ 10</small></div><div class="detail">contacts avant un taux qui veut dire quelque chose</div>`}</div>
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
          <p class="sous">Le lundi, le mercredi et le vendredi, l'agent met en tête de son e-mail les rappels en retard et ceux dont l'échéance approche (selon le nombre de jours choisi). Il prévient aussi de ce qui tombe avant son prochain passage. Un rappel revient dans chaque e-mail jusqu'à ce que vous le cochiez. Les autres jours, il reste visible ici.</p>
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
  if (!total) return `<div class="carte"><div class="surtitre">Ce qu'il apprend de vous</div><p class="sous">Notez les prospects (Top, Bon, Bof, Non) : l'agent lit vos avis chaque matin et choisit mieux les suivants. Ici, vous verrez ce qu'il en retient.</p></div>`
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
        <div class="quoi">${pluriel(j.prospects?.length || 0, "prospect")}${j.veille ? " · veille web" : ""}<small>${j.etapes?.trouves ?? 0} lieux regardés · ${(j.recherches || []).map((r) => esc(r.ville)).join(", ")}</small></div>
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
      <p class="sous" style="margin-bottom:10px">Il reste environ <b>${dollars(e.reste)}</b>. C'est une estimation : le vrai solde est sur <a href="https://platform.claude.com/settings/billing" target="_blank" rel="noopener">la console Claude</a>. Recopie-le ici pour remettre le compteur juste :</p>
      <div style="display:flex;gap:8px"><input class="champ" id="champ-credits" type="number" min="0" step="0.01" placeholder="Solde en dollars, ex. 12.30" style="flex:1"><button class="bouton petit" data-action="credits">Enregistrer</button></div>
    </div>
    <button class="puce" data-action="deconnecter">Déconnecter cet appareil</button>
    <p class="sous credits-libres">Icônes : <a href="https://www.figma.com/community/file/1166831539721848736" target="_blank" rel="noopener">Solar</a>, par 480 Design, sous licence <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Police : Urbanist (licence OFL). Photos : <a href="https://unsplash.com" target="_blank" rel="noopener">Unsplash</a>.</p>
  </div>`
}

export function vueAgent(s) {
  return `<h2 class="section">L'<b>agent</b></h2>
    <div class="grille">
      <div class="col-7 pile"><div class="carte">
        <div class="agent-tete"><span class="rond">${I["agent:plein"]}</span><div><div class="titre-carte">L'agent de prospection</div><span class="puce"><span class="point-vivant ${s.agent.etat === "dort" ? "dort" : ""}"></span>${esc(s.agent.libelle)}</span></div></div>
        <div class="hero-agent"><span class="rond">${I.message}</span><p>${s.phrase}</p></div>
        <div class="fil" id="fil">${fil(s)}</div>
        <div class="suggestions">${SUGGESTIONS.map((t) => `<button data-action="suggestion" data-texte="${esc(t)}">${esc(t)}</button>`).join("")}</div>
        <div class="saisie"><textarea id="champ-consigne" rows="1" maxlength="500" placeholder="Écris une consigne à l'agent…"></textarea><button class="envoyer" data-action="consigne" aria-label="Envoyer">${I.haut}</button></div>
        <p class="sous" style="margin-top:10px;font-size:12.5px">Les consignes restent suivies jusqu'à ce que vous les retiriez (le ✕ à côté de chaque bulle).</p>
      </div>${carteJournal(s)}</div>
      <div class="col-5 pile">
        ${carteEnergie(s)}
        ${apprentissage(s)}
        ${reglages(s)}
      </div>
      <div class="col-7 pile">${carteMatin(s)}</div>
      <div class="col-5 pile">${radar(s)}</div>
    </div>`
}

// ─── La fiche d'un prospect ──────────────────────────────────────────────────

/** Écrire, appeler, voir le site… : seulement les adresses valides. */
export const liensProspect = (p) =>
  [
    p.email && [`mailto:${p.email}?subject=${encodeURIComponent(p.accroche || "")}&body=${encodeURIComponent(p.message || "")}`, "mail", "E-mail"],
    p.telephone && [`tel:${p.telephone.replace(/\s/g, "")}`, "appel", "Appeler"],
    p.instagram && [p.instagram, "photo", "Instagram"],
    p.site && [p.site, "web", "Site actuel"],
    p.maps && [p.maps, "lieu", "Maps"],
  ]
    .filter((l) => l && lienSur(l[0]))
    .map(([href, ico, nom]) => `<a class="bouton petit clair" href="${esc(lienSur(href))}" target="_blank" rel="noopener">${I[ico]}${nom}</a>`)
    .join("")

/** Ce que l'agent a trouvé sur lui : dans sa fiche, et dans le projet qui lui est relié. */
export const infosProspect = (p) =>
  `${p.pourquoi ? `<div class="bloc"><h4>Pourquoi lui</h4><p>${esc(p.pourquoi)}</p></div>` : ""}
    ${p.aSavoir ? `<div class="bloc"><h4>À savoir</h4><p>${esc(p.aSavoir)}</p></div>` : ""}
    ${p.offre || p.budget || p.siteActuel || p.avisGoogle ? `<div class="deux-blocs" style="margin-bottom:12px">
      <div class="bloc"><h4>À proposer</h4><p>${esc(p.offre || "—")}</p>${p.budget ? `<div class="puces" style="margin-top:8px"><span class="puce bleu">${esc(p.budget)}</span></div>` : ""}</div>
      <div class="bloc"><h4>Leur site aujourd'hui</h4><p>${esc(p.siteActuel || "—")}</p>${p.avisGoogle ? `<p class="sous" style="margin-top:6px">${esc(p.avisGoogle)} sur Google</p>` : ""}</div>
    </div>` : ""}
    ${p.angle || p.canal || p.quand || p.dirigeant ? `<div class="bloc"><h4>Comment l'aborder</h4><p>${esc(p.angle)}</p>
      ${p.canal || p.quand || p.dirigeant ? `<div class="infos-abord">${p.canal ? `<div class="lilas"><span>${I.envoi}</span><span>${esc(p.canal)}</span></div>` : ""}${p.quand ? `<div><span>${I.horloge}</span><span>${esc(p.quand)}</span></div>` : ""}${p.dirigeant ? `<div><span>${I.personne}</span><span>${esc(p.dirigeant)}</span></div>` : ""}</div>` : ""}
    </div>` : ""}`

/** Ses messages, prêts à copier. */
export const messagesProspect = (p, avecLiens = true) =>
  `${p.message ? `<div class="bloc"><h4>Le message prêt à envoyer</h4>${p.accroche ? `<p class="sous" style="margin-bottom:8px">Objet : ${esc(p.accroche)}</p>` : ""}<div class="message-pret">${esc(p.message)}</div>
      <div class="liens" style="margin-top:10px"><button class="bouton petit clair" data-action="copier" data-texte="${esc(p.message)}">${I.copier.replace("<svg", '<svg width="16" height="16"')} Copier</button>${avecLiens ? liensProspect(p) : ""}</div></div>` : ""}
    ${p.relance ? `<div class="bloc"><h4>Message de relance</h4><div class="message-pret">${esc(p.relance)}</div><div class="liens" style="margin-top:10px"><button class="bouton petit clair" data-action="copier" data-texte="${esc(p.relance)}">Copier</button></div></div>` : ""}`

const lettres = (v) => String(v).normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, "")

/** Son projet : le voir, le créer, ou relier celui qui porte déjà son nom (pour ne pas l'avoir en double). */
function boutonsProjet(p, s) {
  const projets = s.donnees.espace?.projets
  if (!projets) return ""
  const sien = projets.find((x) => x.prospect === p.id)
  if (sien) return `<button class="bouton clair" data-action="projet" data-id="${esc(sien.id)}">Voir le projet</button>`
  if (["Perdu", "Ne plus contacter"].includes(p.statut) || p.avis === "Pas pour nous") return ""
  const nom = lettres(p.nom)
  const proche = projets.find((x) => !x.prospect && !x.termineLe && lettres(x.nom).length > 4 && (nom.includes(lettres(x.nom)) || lettres(x.nom).includes(nom)))
  return `${proche ? `<button class="bouton" data-action="projet-relier" data-id="${esc(p.id)}" data-projet="${esc(proche.id)}">Relier au projet ${esc(proche.nom)}</button>` : ""}<button class="bouton ${proche ? "clair" : ""}" data-action="projet-prospect" data-id="${esc(p.id)}">Créer un ${proche ? "autre " : ""}projet</button>`
}

export function vueFiche(p, s) {
  if (!p) return ""
  const sources = p.sources.split(/\s+/).map(lienSur).filter(Boolean)
  return `<div class="poignee"></div>
    <div class="feuille-haut">
      <div class="note ${classeNote(p.note)}">${p.note}</div>
      <div><h3>${esc(p.nom)}</h3><div class="prospect-lieu">${esc(p.categorie)} · ${esc(p.ville)}${p.distance !== null ? ` · ${p.distance} km d'Annecy` : ""} · proposé ${esc(ilYa(p.date, s.aujourdhui))}</div></div>
      <button class="rond fermer" data-action="fermer" aria-label="Fermer">${I.fermer}</button>
    </div>

    <div class="fiche-projet">${boutonsProjet(p, s)}</div>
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

    ${infosProspect(p)}
    ${messagesProspect(p)}
    <div class="bloc"><h4>Vos notes</h4><textarea class="champ" data-champ="notes" data-id="${esc(p.id)}" placeholder="Ce qu'il s'est dit, ce qu'on a promis… (l'agent les lit aussi)">${esc(p.notes)}</textarea></div>
    ${sources.length ? `<div class="bloc"><h4>Sources de l'agent</h4><div class="liens">${sources.slice(0, 8).map((u) => `<a class="puce" href="${esc(u)}" target="_blank" rel="noopener">${esc(new URL(u).hostname.replace(/^www\./, ""))}</a>`).join("")}</div></div>` : ""}`
}

// ─── Accueil (première ouverture) ────────────────────────────────────────────

export function vueBienvenue(s) {
  return `<div class="bienvenue">
    <h1 class="grand">Bienvenue dans<b>l'app de l'agent.</b></h1>
    <div class="bienvenue-logo" aria-hidden="true"><span class="points"><i></i><i></i></span></div>
    ${s.connecte ? `<p>Dernière question : qui es-tu ?</p>
      <div class="qui-es-tu">${["Martin", "Nino"].map((q) => `<button data-action="moi" data-valeur="${q}">${avatar(q, "grand")}${q}</button>`).join("")}</div>` : `
      <p>${estInstallee() ? "Première ouverture : colle le <b>lien d'installation</b> (celui que tu as ouvert dans le navigateur) :" : "Pour te connecter, ouvre le <b>lien d'installation</b> que Martin t'a envoyé, ou colle-le ici :"}</p>
      ${peutColler() ? `<button class="bouton" style="margin-top:14px" data-action="coller">Coller le lien</button>` : ""}
      <div style="display:flex;gap:8px;margin-top:14px"><input class="champ" id="champ-lien" placeholder="Colle le lien ici" autocomplete="off"><button class="bouton petit ${peutColler() ? "clair" : ""}" data-action="connecter">Connecter</button></div>
      <p style="margin-top:26px"><a href="?demo" class="puce lilas">Voir la démo avec des prospects fictifs</a></p>`}
  </div>`
}

export function vueErreur(message) {
  return `<div class="erreur">${esc(message)}</div>`
}
