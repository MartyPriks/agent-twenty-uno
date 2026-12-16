// L'agenda : Jour, Semaine, Mois. Les présences de Martin et Nino, et les tâches qu'on se confie.
// Une tâche a un jour (echeance) et quelqu'un (qui) : planifier, déplacer ou confier ne change que ces deux champs.

import { relanceDue } from "./calculs.js"
import * as E from "./espace.js"
import { dateCourte, dateLongue, ecartJours, esc, lundiDe, plusJours, pluriel } from "./outils.js"
import { avatar, I, vueRappels } from "./vues.js"
import { teinteProjet } from "./vues-espace.js"
import { blocFait, momentSeance, seancesDuJour, totalFait } from "./vues-temps.js"

const icone = (svg, n = 18) => svg.replace("<svg", `<svg width="${n}" height="${n}"`)
const COURT = { m: "Mat", a: "Apr", s: "Soir" }
/** Le moment d'un rendez-vous, d'après son heure de début. */
const momentDe = (h) => (!h || h < "12:00" ? "m" : h < "18:00" ? "a" : "s")
const focus = (s) => s.agendaJour || s.aujourdhui
const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1)
const jourCourt = (d) => dateLongue(d).slice(0, 3)
const indexJour = (d) => ecartJours(lundiDe(d), d)
const finDuMois = (d) => {
  const [a, m] = d.split("-").map(Number)
  return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10)
}
const nomMois = (d) => majuscule(new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d.slice(0, 8)}01T00:00:00Z`)))
const quand = (d, aujourdhui) => {
  const n = ecartJours(aujourdhui, d)
  return n === 0 ? "aujourd'hui" : n === 1 ? "demain" : n === -1 ? "hier" : n > 0 ? `dans ${n} j` : `il y a ${-n} j`
}
const liste = (mots) => (mots.length > 1 ? `${mots.slice(0, -1).join(", ")} et ${mots.at(-1)}` : mots[0] || "")
const DIT_MOMENT = { m: "le matin", a: "l'aprem", s: "le soir" }

// ─── Les filtres : qui, et quel projet ───────────────────────────────────────

/** Un RDV sans « qui » est pour les deux. Une tâche sans « qui » n'est à personne : on la montre avec « Moi ». */
function quiVoit(s, qui, rdv = false) {
  const q = qui || (rdv ? "Les deux" : "")
  const f = s.agendaQui || "tous"
  if (f === "tous") return true
  if (f === "deux") return q === "Les deux"
  if (f === "moi") return q === s.moi || q === "Les deux" || !q
  return q === E.autre(s.moi) || q === "Les deux"
}
const projetVoit = (s, projet) => !s.agendaProjet || (s.agendaProjet === "aucun" ? !projet : projet === s.agendaProjet)

// La couleur de chaque projet : celle du menu de gauche (l'étape en cours). Calculée une fois par affichage.
let couleurs = new Map()
function preparer(s) {
  const { espace } = s.donnees
  couleurs = new Map(espace.projets.map((p) => [p.id, teinteProjet(E.avancement(espace, p.id)).c]))
}
const couleur = (id) => couleurs.get(id) || "pierre"
const carre = (id) => (id ? `<i class="ag-carre" style="background:var(--${couleur(id)}-vif)"></i>` : `<i class="ag-carre sans"></i>`)
const nomProjet = (s, id) => s.donnees.espace.projets.find((p) => p.id === id)?.nom || ""

/** Ce que l'autre a ajouté ou changé depuis mon dernier « C'est vu ». */
function marque(s, o) {
  const depuis = s.donnees.reglages?.vu?.[s.moi] || new Date(Date.now() - 3 * 86_400_000).toISOString()
  const lui = E.autre(s.moi)
  if (o.auteur === lui && o.creeLe > depuis) return "Nouveau"
  if (o.modifiePar === lui && o.modifieLe > depuis) return "Changé"
  return ""
}
const pastilleNeuve = (s, o) => {
  const m = marque(s, o)
  return m ? `<span class="ag-neuf" title="Par ${esc(E.autre(s.moi))}, depuis ta dernière visite">${m}</span>` : ""
}

// ─── Ce qu'il y a un jour donné ──────────────────────────────────────────────

function duJour(s, d, filtrerQui = true) {
  const { espace, prospects, rappels } = s.donnees
  const qui = (q, rdv) => !filtrerQui || quiVoit(s, q, rdv)
  const toutLeMonde = !s.agendaProjet
  return {
    rdv: espace.agenda.filter((a) => a.genre === "rdv" && a.date === d && qui(a.qui, true) && projetVoit(s, a.projet)).sort((a, b) => ((a.debut || "") < (b.debut || "") ? -1 : 1)),
    livraisons: E.projetsActifs(espace).filter((p) => p.echeance === d && projetVoit(s, p.id) && qui(p.qui, true)),
    taches: E.tachesVisibles(espace).filter((t) => t.echeance === d && qui(t.qui) && projetVoit(s, t.projet)).sort((a, b) => Number(Boolean(a.faitLe)) - Number(Boolean(b.faitLe))),
    relances: toutLeMonde ? prospects.filter((p) => p.relanceLe === d && relanceDue(p, d) && qui(p.qui, true)) : [],
    rappels: toutLeMonde ? rappels.filter((r) => r.echeance === d && !r.faitLe) : [],
  }
}
const enRetard = (s) =>
  E.tachesVisibles(s.donnees.espace).filter((t) => !t.faitLe && t.echeance && t.echeance < s.aujourdhui && quiVoit(s, t.qui) && projetVoit(s, t.projet)).sort((a, b) => (a.echeance < b.echeance ? -1 : 1))

/** Ce qui a été fait ce jour-là : le temps passé (table « temps ») et les tâches cochées. Rien n'est recopié : l'agenda lit. */
function faitLe(s, d) {
  const l = seancesDuJour(s, d, (x) => quiVoit(s, x.qui) && projetVoit(s, x.projet))
  const cochees = E.tachesVisibles(s.donnees.espace).filter((t) => t.faitLe === d && quiVoit(s, t.faitPar || t.qui) && projetVoit(s, t.projet))
  return { l, cochees }
}
function puceFait(s, d) {
  if (d > s.aujourdhui) return ""
  const f = faitLe(s, d)
  const morceaux = [f.l.length && `${totalFait(f.l)} de travail`, f.cochees.length && pluriel(f.cochees.length, "tâche cochée", "tâches cochées")].filter(Boolean)
  return morceaux.length ? `<button class="ag-fait" data-action="agenda-jour" data-date="${d}">${icone(I.coche, 13)}<span>Fait : ${morceaux.join(" · ")}</span></button>` : ""
}

// ─── Les lignes ──────────────────────────────────────────────────────────────

function ligneTache(s, t, { retard = false, sous = "" } = {}) {
  const detail = retard
    ? `<small class="texte-rouge">En retard · prévue ${esc(dateCourte(t.echeance))}</small>`
    : `<small>${sous ? esc(sous) : `${carre(t.projet)}${esc(nomProjet(s, t.projet) || "Sans projet")}`}</small>`
  return `<div class="ag-it ag-tache ${t.faitLe ? "fait" : ""} ${retard ? "retard" : ""}" draggable="true" data-glisse="${esc(t.id)}">
    <span class="ag-poignee" aria-hidden="true">${I.poignee}</span>
    <button class="case" data-action="t-cocher" data-id="${esc(t.id)}" aria-label="${t.faitLe ? "Rouvrir" : "Terminer"} : ${esc(t.titre)}">${I.coche}</button>
    <button class="ag-corps" data-action="ouvrir" data-genre="tache" data-id="${esc(t.id)}"><b>${esc(t.titre)}</b>${detail}</button>
    ${retard ? `<span class="ag-vite"><button data-action="t-quand" data-id="${esc(t.id)}" data-valeur="${s.aujourdhui}">Aujourd'hui</button><button data-action="t-quand" data-id="${esc(t.id)}" data-valeur="${plusJours(s.aujourdhui, 1)}">Demain</button></span>` : ""}
    ${pastilleNeuve(s, t)}
    <button class="ag-qui" data-action="planifier" data-id="${esc(t.id)}" title="Confier ou changer de jour" aria-label="Qui et quand : ${esc(t.qui || "personne")}">${avatar(t.qui, "petit")}${icone(I.bas, 14)}</button>
  </div>`
}
function ligneRdv(s, a) {
  const lieu = a.lieu ? `${icone(I.lieu, 14)}<span>${esc(a.lieu)}</span>` : ""
  const projet = a.projet ? `${a.lieu ? "<span>·</span>" : ""}${carre(a.projet)}<span>${esc(nomProjet(s, a.projet))}</span>` : ""
  return `<button class="ag-it ag-rdv" data-action="ouvrir" data-genre="rdv" data-id="${esc(a.id)}">
    <span class="ag-heure">${a.debut ? esc(a.debut) : "Jour"}${a.fin ? `<small>${esc(a.fin)}</small>` : ""}</span>
    <span class="ag-corps"><b>${esc(a.titre)}</b>${lieu || projet ? `<small>${lieu}${projet}</small>` : ""}</span>
    ${pastilleNeuve(s, a)}<span class="ag-avatars">${avatar(a.qui || "Les deux", "petit")}</span></button>`
}
function ligneLivraison(s, p) {
  const a = E.avancement(s.donnees.espace, p.id)
  return `<button class="ag-it ag-livraison" data-action="projet" data-id="${esc(p.id)}"><span class="ag-ico">${I.livraison}</span>
    <span class="ag-corps"><b>Livraison · ${esc(p.nom)}</b><small>${a.total ? `${a.faites} tâches faites sur ${a.total}` : "Le site part chez le client"}</small></span></button>`
}
const ligneRelance = (p) =>
  `<button class="ag-it ag-relance" data-action="fiche" data-id="${esc(p.id)}"><span class="ag-ico">${I.appel}</span>
    <span class="ag-corps"><b>Relancer ${esc(p.nom)}</b><small>Prospect · ${esc(p.statut || "")}</small></span>${p.qui ? `<span class="ag-avatars">${avatar(p.qui, "petit")}</span>` : ""}</button>`
const ligneRappel = (r) =>
  `<button class="ag-it ag-rappel" data-action="agenda-vue" data-valeur="rappels"><span class="ag-ico">${I.rappels}</span>
    <span class="ag-corps"><b>${esc(r.titre)}</b><small>Rappel</small></span></button>`

/** Quand chacun bosse ce jour-là. Sur ma ligne, chaque moment se touche pour dire si je suis là. */
function presence(s, qui, d) {
  const x = E.dispoDe(s.donnees.espace, qui, d)
  const moi = qui === s.moi
  return `<span class="ag-presence ${qui}">${avatar(qui, "petit")}${E.MOMENTS.map(([m, nom]) => {
    const on = x.includes(m)
    return moi
      ? `<button data-action="dispo" data-date="${d}" data-valeur="${m}" class="${on ? "on" : ""}" aria-pressed="${on}" aria-label="Moi, ${esc(dateLongue(d))}, ${nom.toLowerCase()}">${COURT[m]}</button>`
      : `<i class="${on ? "on" : ""}" title="${esc(qui)} : ${nom.toLowerCase()}${on ? "" : ", pas là"}">${COURT[m]}</i>`
  }).join("")}</span>`
}
const aDeux = (s, d) => {
  const c = E.ensemble(s.donnees.espace, d).map(([, n]) => n.toLowerCase())
  return c.length ? `<span class="ag-deux">${icone(I.equipe, 15)} À deux : ${c.join(", ")}</span>` : ""
}

// ─── La barre du haut ────────────────────────────────────────────────────────

function actions(s) {
  return `<div class="ag-actions">
    <div class="segment ag-vues">${[["jour", "Jour"], ["semaine", "Semaine"], ["mois", "Mois"]].map(([v, n]) => `<button data-action="agenda-vue" data-valeur="${v}" class="${s.agendaVue === v ? "actif" : ""}">${n}</button>`).join("")}</div>
    <button class="rond ${s.agendaVue === "rappels" ? "actif" : ""}" data-action="agenda-vue" data-valeur="rappels" title="Les rappels" aria-label="Les rappels">${I.rappels}</button>
    <button class="bouton petit ag-ajouter" data-action="ajouter" data-valeur="rdv">${icone(I.plus, 16)} Ajouter</button></div>`
}
function tete(s, { titre, sous = "", courant, apres = "" }) {
  const { espace } = s.donnees
  const lui = E.autre(s.moi)
  const qui = [["tous", "Tous"], ["moi", `${avatar(s.moi, "petit")} Moi`], ["autre", `${avatar(lui, "petit")} ${esc(lui)}`], ["deux", "À deux"]]
  const projets = E.projetsActifs(espace)
  const pilule = (v, contenu) => `<button class="ag-pilule ${(s.agendaProjet || "") === v ? "actif" : ""}" data-action="agenda-projet" data-valeur="${esc(v)}" aria-pressed="${(s.agendaProjet || "") === v}">${contenu}</button>`
  return `<div class="tete ag-tete"><h2 class="section">L'<b>agenda</b></h2>${actions(s)}</div>
    <div class="ag-outils">
      <div class="ag-nav"><button class="rond mini-rond" data-action="agenda-nav" data-valeur="-1" aria-label="Avant">${I.retour}</button><button class="rond mini-rond" data-action="agenda-nav" data-valeur="1" aria-label="Après">${I.fleche}</button>
        <b>${esc(titre)}</b>${sous ? `<span class="sous">${esc(sous)}</span>` : ""}${courant ? "" : `<button class="bouton petit clair" data-action="agenda-nav" data-valeur="0">Aujourd'hui</button>`}${apres}</div>
      <div class="segment ag-qui">${qui.map(([v, n]) => `<button data-action="agenda-qui" data-valeur="${v}" class="${(s.agendaQui || "tous") === v ? "actif" : ""}">${n}</button>`).join("")}</div>
    </div>
    ${projets.length ? `<div class="ag-projets">${pilule("", "Tous les projets")}${projets.map((p) => pilule(p.id, `${carre(p.id)}${esc(p.nom)}`)).join("")}${pilule("aucun", `${carre("")}Sans projet`)}</div>` : ""}`
}

/** Sur téléphone : les 7 jours de la semaine, avec un point par chose prévue. Un appui ouvre la journée. */
function ruban(s, d0, choisi = "") {
  const jours = Array.from({ length: 7 }, (_, i) => plusJours(lundiDe(d0), i))
  const point = { Martin: "var(--bleu-vif)", Nino: "var(--orange-vif)", "Les deux": "var(--citron-fort)", "": "var(--pierre-vif)" }
  return `<div class="ag-ruban">${jours.map((d) => {
    const j = duJour(s, d)
    const pts = [...j.livraisons.map(() => "var(--encre)"), ...j.rdv.map(() => "var(--lilas-vif)"), ...j.taches.filter((t) => !t.faitLe).map((t) => point[t.qui || ""] || point[""]), ...j.rappels.map(() => "var(--jaune-vif)"), ...j.relances.map(() => "var(--orange-vif)")].slice(0, 3)
    return `<button class="${d === s.aujourdhui ? "auj" : ""} ${d === choisi && d !== s.aujourdhui ? "choisi" : ""}" data-action="agenda-jour" data-date="${d}" aria-label="${esc(dateLongue(d))}"><small>${jourCourt(d)}</small><b>${Number(d.slice(8))}</b><span class="pts">${pts.map((c) => `<i style="background:${c}"></i>`).join("")}</span></button>`
  }).join("")}</div>`
}

// ─── Semaine ─────────────────────────────────────────────────────────────────

function ligneJour(s, d, sansRetard = false) {
  const j = duJour(s, d)
  // Les tâches en retard sont déjà en haut, dans « En retard » : pas deux fois.
  if (sansRetard && d < s.aujourdhui) j.taches = j.taches.filter((t) => t.faitLe)
  const fait = puceFait(s, d)
  const items = [...j.livraisons.map((p) => ligneLivraison(s, p)), ...j.rdv.map((a) => ligneRdv(s, a)), ...j.taches.map((t) => ligneTache(s, t)), ...j.relances.map(ligneRelance), ...j.rappels.map(ligneRappel), ...(fait ? [fait] : [])]
  const auj = d === s.aujourdhui
  const haut = `${presence(s, s.moi, d)}${presence(s, E.autre(s.moi), d)}${aDeux(s, d)}<button class="rond mini-rond ag-plus" data-action="ajouter" data-date="${d}" aria-label="Ajouter le ${esc(dateLongue(d))}">${icone(I.plus, 16)}</button>`
  return `<div class="ag-jour ag-j${indexJour(d)} ${auj ? "auj" : ""} ${d < s.aujourdhui ? "passe" : ""} ${items.length ? "" : "ag-vide"}" data-depot-date="${d}">
    <button class="ag-date" data-action="agenda-jour" data-date="${d}" aria-label="Voir ${esc(dateLongue(d))}"><small>${jourCourt(d)}</small><b>${Number(d.slice(8))}</b>${auj ? "<em>Auj.</em>" : ""}</button>
    <div class="ag-contenu">${items.length ? `<div class="ag-haut">${haut}</div><div class="ag-items">${items.join("")}</div>` : `<span class="ag-rien">Rien de prévu</span>${haut}`}</div>
  </div>`
}

function blocRetard(s) {
  const t = enRetard(s)
  return t.length ? `<div class="ag-retard"><div class="ag-titre-petit">${icone(I.sablier, 15)} En retard · ${t.length}</div><div class="ag-items">${t.map((x) => ligneTache(s, x, { retard: true })).join("")}</div></div>` : ""
}

function carteAPlanifier(s) {
  const { espace } = s.donnees
  const groupes = []
  for (const p of E.projetsActifs(espace)) {
    if (!projetVoit(s, p.id)) continue
    const t = E.tachesDe(espace, p.id).filter((x) => !x.faitLe && !x.echeance && quiVoit(s, x.qui)).slice(0, 2)
    if (t.length) groupes.push([p, t])
  }
  const libres = projetVoit(s, "") ? espace.taches.filter((t) => !t.projet && !t.faitLe && !t.echeance && quiVoit(s, t.qui)) : []
  const n = groupes.reduce((x, [, t]) => x + t.length, 0) + libres.length
  return `<div class="carte ag-carte ag-a-planifier" data-depot-date="">
    <div class="ag-carte-t"><h4>À planifier</h4><span class="ag-n">${n}</span></div>
    <p class="sous">${n ? "Pas encore de jour. Glisse-les sur la semaine, ou touche l'avatar." : "Tout a un jour. Glisse ici une tâche pour lui retirer sa date."}</p>
    ${groupes.map(([p, t]) => `<div class="ag-groupe">${carre(p.id)}<span>${esc(p.nom)}</span><small>les prochaines</small></div><div class="ag-items">${t.map((x) => ligneTache(s, x, { sous: x.etape || "Autres tâches" })).join("")}</div>`).join("")}
    ${libres.length ? `<div class="ag-groupe">${carre("")}<span>Sans projet</span></div><div class="ag-items">${libres.map((x) => ligneTache(s, x, { sous: "Sans projet" })).join("")}</div>` : ""}
  </div>`
}

function carteEcheances(s) {
  const { espace, prospects, rappels } = s.donnees
  const fin = plusJours(s.aujourdhui, 60)
  const dansLaFenetre = (d) => d && d >= s.aujourdhui && d <= fin
  const l = [
    ...E.projetsActifs(espace).filter((p) => dansLaFenetre(p.echeance) && projetVoit(s, p.id)).map((p) => {
      const a = E.avancement(espace, p.id)
      return { d: p.echeance, c: couleur(p.id), ico: "livraison", titre: `Livraison ${p.nom}`, sous: a.total ? `${a.faites} tâches sur ${a.total}` : "", attr: `data-action="projet" data-id="${esc(p.id)}"` }
    }),
    ...(s.agendaProjet ? [] : rappels.filter((r) => !r.faitLe && dansLaFenetre(r.echeance)).map((r) => ({ d: r.echeance, c: "jaune", ico: "rappels", titre: r.titre, sous: "rappel", attr: 'data-action="agenda-vue" data-valeur="rappels"' }))),
    ...(s.agendaProjet ? [] : prospects.filter((p) => ["Contacté", "Relancé"].includes(p.statut) && dansLaFenetre(p.relanceLe) && quiVoit(s, p.qui, true)).map((p) => ({ d: p.relanceLe, c: "orange", ico: "appel", titre: `Relancer ${p.nom}`, sous: "prospect", attr: `data-action="fiche" data-id="${esc(p.id)}"` }))),
  ].sort((a, b) => (a.d < b.d ? -1 : 1))
  if (!l.length) return ""
  return `<div class="carte ag-carte"><div class="ag-carte-t"><h4>Échéances</h4><span class="ag-n">${l.length}</span></div>
    ${l.slice(0, 5).map((x) => `<button class="ag-echeance" ${x.attr}><span class="ag-ico" style="background:var(--${x.c}-pale);color:var(--${x.c}-texte)">${icone(I[x.ico], 18)}</span>
      <span class="ag-corps"><b>${esc(x.titre)}</b><small>${esc([dateCourte(x.d), x.sous].filter(Boolean).join(" · "))}</small></span>
      <span class="ag-dans" style="background:var(--${x.c}-pale);color:var(--${x.c}-texte)">${quand(x.d, s.aujourdhui)}</span></button>`).join("")}
  </div>`
}

/** Qui a quoi cette semaine : une barre pleine, partagée entre vous deux. */
function carteQuiPorte(s, jours) {
  const { espace } = s.donnees
  const dans = new Set(jours)
  const taches = E.tachesVisibles(espace).filter((t) => dans.has(t.echeance) && projetVoit(s, t.projet))
  const rdv = espace.agenda.filter((a) => a.genre === "rdv" && dans.has(a.date) && projetVoit(s, a.projet))
  const lui = E.autre(s.moi)
  const groupes = [[s.moi, s.moi, "var(--bleu-vif)"], [lui, lui, "var(--orange-vif)"], ["Les deux", "À deux", "var(--citron-fort)"], ["", "Personne", "#d6d6de"]].map(([q, nom, c]) => {
    const t = taches.filter((x) => (x.qui || "") === q).length
    const r = q ? rdv.filter((a) => (a.qui || "Les deux") === q).length : 0
    return { q, nom, c, t, r }
  })
  if (s.moi === "Nino") [groupes[0].c, groupes[1].c] = [groupes[1].c, groupes[0].c]
  const total = groupes.reduce((x, g) => x + g.t + g.r, 0)
  if (!total) return ""
  const [a, b] = groupes
  const ecart = a.t - b.t
  const message = Math.abs(ecart) >= 3 ? `${ecart > 0 ? "Tu as" : `${lui} a`} ${Math.abs(ecart)} tâches de plus ${ecart > 0 ? `que ${lui}` : "que toi"} cette semaine. Touche l'avatar d'une tâche pour la confier.` : "C'est bien réparti entre vous deux cette semaine."
  return `<div class="carte ag-carte"><div class="ag-carte-t"><h4>Qui porte quoi</h4><span class="ag-n">${s.agendaVue === "semaine" ? "cette semaine" : ""}</span></div>
    <div class="ag-equilibre">${groupes.filter((g) => g.t + g.r).map((g) => `<i style="flex:${g.t + g.r};background:${g.c}"></i>`).join("")}</div>
    <div class="ag-equilibre-l">${groupes.filter((g) => g.t + g.r).map((g) => `<div>${g.q ? avatar(g.q, "petit") : avatar("", "petit")}<span>${esc(g.nom)}</span><b>${[g.t && pluriel(g.t, "tâche"), g.r && `${g.r} RDV`].filter(Boolean).join(" · ")}</b></div>`).join("")}</div>
    <p class="ag-astuce">${icone(I.eclair, 16)}<span>${message}</span></p></div>`
}

function vueSemaine(s) {
  const { espace } = s.donnees
  const lundi = lundiDe(focus(s))
  const jours = Array.from({ length: 7 }, (_, i) => plusJours(lundi, i))
  const ecart = ecartJours(lundiDe(s.aujourdhui), lundi) / 7
  const titre = ecart === 0 ? "Cette semaine" : ecart === 1 ? "Semaine prochaine" : ecart === -1 ? "Semaine dernière" : `Semaine du ${Number(lundi.slice(8))}`
  const [debut, fin] = [jours[0], jours[6]]
  const sous = debut.slice(5, 7) === fin.slice(5, 7) ? `${Number(debut.slice(8))} – ${dateLongue(fin).split(" ").slice(1).join(" ")}` : `${dateLongue(debut).split(" ").slice(1).join(" ")} – ${dateLongue(fin).split(" ").slice(1).join(" ")}`
  const cetteSemaine = jours.includes(s.aujourdhui)
  const vide = jours.every((d) => !E.dispoDe(espace, s.moi, d))
  const avant = jours.some((d) => E.dispoDe(espace, s.moi, plusJours(d, -7)))
  const astuce = vide ? `<p class="ag-astuce ag-astuce-haut">${icone(I.eclair, 16)}<span>Touche Mat, Apr ou Soir sur ta ligne pour dire quand tu bosses cette semaine.</span>${avant ? '<button class="bouton petit clair" data-action="dispo-copier">Reprendre la semaine d\'avant</button>' : ""}</p>` : ""
  return `${tete(s, { titre, sous, courant: ecart === 0 })}${ruban(s, lundi)}${astuce}
    <div class="ag-semaine">
      <div class="ag-jours">${cetteSemaine ? blocRetard(s) : ""}${jours.map((d) => ligneJour(s, d, cetteSemaine)).join("")}</div>
      <aside class="ag-cote">${carteAPlanifier(s)}${carteEcheances(s)}${carteQuiPorte(s, jours)}</aside>
    </div>`
}

// ─── Jour ────────────────────────────────────────────────────────────────────

function vueJour(s) {
  const { espace } = s.donnees
  const d = focus(s)
  const lui = E.autre(s.moi)
  const voies = s.agendaQui === "moi" ? [s.moi] : s.agendaQui === "autre" ? [lui] : [s.moi, lui]
  const j = duJour(s, d, false)
  const commun = E.ensemble(espace, d)
  const partages = j.rdv.filter((a) => !a.qui || a.qui === "Les deux")
  const present = (q, m) => E.dispoDe(espace, q, d).includes(m)
  const n = ecartJours(s.aujourdhui, d)
  const sous = n === 0 ? "Aujourd'hui" : n === 1 ? "Demain" : n === -1 ? "Hier" : ""
  const personne = [s.moi, lui].every((q) => !E.dispoDe(espace, q, d))

  const bandeau = commun.length
    ? `<div class="ag-ensemble"><span class="ag-ico">${I.equipe}</span><p>Vous êtes là tous les deux ${liste(commun.map(([m]) => DIT_MOMENT[m]))}.<small>${partages.length ? `${pluriel(partages.length, "rendez-vous")} à deux ce jour-là.` : "Un bon moment pour faire le point ensemble."}</small></p>${partages.length ? "" : `<button class="bouton petit noir" data-action="caler-point" data-date="${d}" data-valeur="${commun[0][0]}">${icone(I.agenda, 16)} Caler un point</button>`}</div>`
    : `<div class="ag-ensemble neutre"><span class="ag-ico">${I.equipe}</span><p>${personne ? "Personne n'a encore dit quand il bosse ce jour-là." : "Pas de moment à deux ce jour-là."}<small>Touche « Je serai là » dans ta colonne pour le dire.</small></p></div>`

  // Ce qui a été fait : les séances de chacun, rangées au moment où elles ont commencé.
  const seances = d <= s.aujourdhui ? seancesDuJour(s, d, (x) => projetVoit(s, x.projet)) : []
  const resume = (q) => {
    const t = j.taches.filter((x) => x.qui === q && !x.faitLe).length
    const r = j.rdv.filter((a) => a.qui === q).length
    const f = seances.filter((x) => x.qui === q)
    return [t && pluriel(t, "tâche"), r && `${r} RDV`, f.length && `${totalFait(f)} faites`].filter(Boolean).join(" · ") || "Rien de prévu en solo"
  }
  let grille = `<span></span>${voies.map((q) => `<div class="ag-voie-tete ${q}">${avatar(q, "moyen")}<span><b>${q === s.moi ? `${esc(q)} · toi` : esc(q)}</b><small>${resume(q)}</small></span></div>`).join("")}`
  for (const [m, nom] of E.MOMENTS) {
    const deux = commun.some(([x]) => x === m)
    const rp = partages.filter((a) => momentDe(a.debut) === m)
    const la = voies.filter((q) => present(q, m))
    const etiquette = deux ? "À deux" : la.length === 1 ? `${la[0]} seul` : la.length ? "Là" : "Personne"
    grille += `<div class="ag-moment ${deux ? "deux" : ""}" style="grid-row:span ${1 + rp.length}"><b>${nom}</b><small>${esc(etiquette)}</small></div>`
    grille += rp.map((a) => `<div class="ag-large">${ligneRdv(s, a)}</div>`).join("")
    grille += voies.map((q) => {
      const r = j.rdv.filter((a) => a.qui === q && momentDe(a.debut) === m)
      const f = seances.filter((x) => x.qui === q && momentSeance(x) === m)
      const p = present(q, m)
      const bascule = q === s.moi ? `<button class="ag-bascule" data-action="dispo" data-date="${d}" data-valeur="${m}">${p ? "Pas là finalement" : "Je serai là"}</button>` : ""
      return `<div class="ag-case-voie ${p || f.length ? (deux ? "deux" : "") : "absent"}">${r.map((a) => ligneRdv(s, a)).join("")}${f.map((x) => blocFait(s, x)).join("")}${r.length || f.length ? "" : `<span class="ag-libre">${p ? (q === s.moi ? "Tu es là" : `${esc(q)} est là`) : "Pas là"}</span>`}${bascule}</div>`
    }).join("")
  }
  // Une tâche cochée ce jour-là s'affiche aussi, chez qui l'a faite, même si elle était prévue un autre jour.
  const cochees = E.tachesVisibles(espace).filter((t) => t.faitLe === d && t.echeance !== d && projetVoit(s, t.projet))
  const parQui = (q) => [...j.taches.filter((t) => (t.qui || "") === q), ...cochees.filter((t) => (t.faitPar || t.qui || "") === q)]
  grille += `<div class="ag-moment"><b>Tâches</b><small>du jour</small></div>`
  grille += voies.map((q) => `<div class="ag-voie" data-depot-qui="${q}">${parQui(q).map((t) => ligneTache(s, t)).join("") || `<span class="ag-libre">Aucune tâche. Glisse-en une ici pour la confier${q === s.moi ? " à toi" : ` à ${esc(q)}`}.</span>`}</div>`).join("")
  if (parQui("Les deux").length) grille += `<div class="ag-moment deux"><b>À deux</b><small>tâches</small></div><div class="ag-large ag-voie" data-depot-qui="Les deux">${parQui("Les deux").map((t) => ligneTache(s, t)).join("")}</div>`
  if (parQui("").length) grille += `<div class="ag-moment"><b>Personne</b><small>pas attribuées</small></div><div class="ag-large ag-voie" data-depot-qui="">${parQui("").map((t) => ligneTache(s, t)).join("")}</div>`
  const autres = [...j.livraisons.map((p) => ligneLivraison(s, p)), ...j.relances.map(ligneRelance), ...j.rappels.map(ligneRappel)]
  if (autres.length) grille += `<div class="ag-moment"><b>Aussi</b><small>à ne pas oublier</small></div><div class="ag-large ag-items">${autres.join("")}</div>`

  return `${tete(s, { titre: majuscule(dateLongue(d)), sous, courant: n === 0 })}${ruban(s, d, d)}${bandeau}
    ${d === s.aujourdhui ? blocRetard(s) : ""}
    <div class="ag-grille-jour voies-${voies.length}">${grille}</div>`
}

// ─── Mois ────────────────────────────────────────────────────────────────────

function lignesProjets(s, premier, dernier) {
  const { espace } = s.donnees
  const nb = Number(dernier.slice(8))
  const jourDe = (d) => Number(d.slice(8))
  const lignes = E.projetsActifs(espace).filter((p) => projetVoit(s, p.id) && quiVoit(s, p.qui, true)).map((p) => {
    const debut = (p.creeLe || "").slice(0, 10) || premier
    const fin = p.echeance || ""
    if ((fin && fin < premier) || debut > dernier) return ""
    const [de, a] = [debut < premier ? 1 : jourDe(debut), !fin || fin > dernier ? nb : jourDe(fin)]
    const av = E.avancement(espace, p.id)
    const pc = av.total ? Math.round((av.faites / av.total) * 100) : 0
    const c = couleur(p.id)
    const etiquette = !fin ? "Pas de date de livraison" : fin > dernier ? `Livraison ${dateCourte(fin)}` : "Livraison"
    return `<button class="ag-l-nom" data-action="projet" data-id="${esc(p.id)}">${carre(p.id)}<span class="nom">${esc(p.nom)}</span>${avatar(p.qui || "Les deux", "petit")}</button>
      <button class="ag-barre ${debut < premier ? "coupe-g" : ""} ${!fin || fin > dernier ? "coupe-d" : ""}" data-action="projet" data-id="${esc(p.id)}" style="grid-column:${de + 1} / ${a + 2};--p:var(--${c}-pale);--c:var(--${c}-vif);--t:var(--${c}-texte)" title="${esc(p.nom)} : ${pc} % fait">
        <i style="width:${pc}%"></i><span>${pc} %</span><span class="fin">${esc(etiquette)}</span></button>`
  }).filter(Boolean)
  if (!lignes.length) return ""
  const auj = s.aujourdhui >= premier && s.aujourdhui <= dernier ? jourDe(s.aujourdhui) : 0
  return `<div class="carte ag-lineup"><div class="ag-carte-t"><h4>Les projets</h4><span class="sous">${auj ? "Le trait noir, c'est aujourd'hui · " : ""}la partie foncée, ce qui est fait</span></div>
    <div class="ag-l-defile"><div class="ag-l-grille" style="--nb:${nb}"><span></span>${Array.from({ length: nb }, (_, i) => `<span class="ag-l-jour ${i + 1 === auj ? "auj" : ""}">${i + 1}</span>`).join("")}${lignes.join("")}
      ${auj ? `<i class="ag-l-auj" style="--j:${auj}"></i>` : ""}</div></div></div>`
}

function vueMois(s) {
  const { espace } = s.donnees
  const d = focus(s)
  const premier = `${d.slice(0, 8)}01`
  const dernier = finDuMois(d)
  const debut = lundiDe(premier)
  const nb = Math.ceil((ecartJours(debut, dernier) + 1) / 7) * 7
  const classe = { Martin: "Martin", Nino: "Nino", "Les deux": "deux", "": "aucun" }
  const cases = Array.from({ length: nb }, (_, i) => {
    const x = plusJours(debut, i)
    const j = duJour(s, x)
    const ev = [
      ...j.livraisons.map((p) => ["liv", `Livraison ${p.nom}`]),
      ...j.rdv.map((a) => ["rdv", `${a.debut ? `${a.debut} ` : ""}${a.titre}`]),
      ...j.taches.filter((t) => !t.faitLe).map((t) => [`t-${classe[t.qui || ""] || "aucun"}`, t.titre]),
      ...j.relances.map((p) => ["rel", `Relancer ${p.nom}`]),
      ...j.rappels.map((r) => ["rap", r.titre]),
    ]
    return `<button class="ag-case ${x.slice(0, 7) !== premier.slice(0, 7) ? "autre" : ""} ${x === s.aujourdhui ? "auj" : ""} ${x < s.aujourdhui ? "passe" : ""}" data-action="agenda-jour" data-date="${x}" aria-label="${esc(dateLongue(x))}${ev.length ? `, ${pluriel(ev.length, "chose")} de prévu` : ""}">
      <span class="num">${Number(x.slice(8))}</span><span class="evs">${ev.slice(0, 3).map(([c, t]) => `<span class="ev ${c}">${esc(t)}</span>`).join("")}${ev.length > 3 ? `<span class="plus">+${ev.length - 3}</span>` : ""}</span>${E.ensemble(espace, x).length ? '<i class="deux" title="Vous êtes là tous les deux"></i>' : ""}</button>`
  })
  const courant = premier.slice(0, 7) === s.aujourdhui.slice(0, 7)
  return `${tete(s, { titre: nomMois(d), courant })}${lignesProjets(s, premier, dernier)}
    <div class="ag-mois"><div class="ag-mois-g">${["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((x) => `<span class="jt">${x}</span>`).join("")}${cases.join("")}</div>
      <div class="ag-legende"><span><i class="rdv"></i>RDV</span><span><i class="t-Martin"></i>Martin</span><span><i class="t-Nino"></i>Nino</span><span><i class="t-deux"></i>À deux</span><span><i class="rap"></i>Rappel</span><span><i class="liv"></i>Livraison</span><span><i class="barre-deux"></i>Vous êtes là tous les deux</span></div></div>`
}

// ─── L'écran ─────────────────────────────────────────────────────────────────

export function vueAgenda(s) {
  const { espace } = s.donnees
  if (!espace) return vueRappels(s)
  preparer(s)
  if (s.agendaVue === "rappels") return `<div class="tete ag-tete"><span></span>${actions(s)}</div>${vueRappels(s)}`
  if (s.agendaVue === "jour") return vueJour(s)
  if (s.agendaVue === "mois") return vueMois(s)
  return vueSemaine(s)
}
