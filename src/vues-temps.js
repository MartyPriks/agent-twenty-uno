// Le temps passé, à l'écran : le timer (menu sur ordi, barre sur téléphone), le ▶ des tâches, la page Temps,
// le mode focus et les feuilles (lancer, ajouter, rattraper un oubli, réglages).

import * as E from "./espace.js"
import { dateCourte, dateLongue, ecartJours, esc, euros, lundiDe, plusJours, pluriel } from "./outils.js"
import * as T from "./temps.js"
import { avatar, I } from "./vues.js"
import { teinteProjet } from "./vues-espace.js"

const icone = (svg, n = 18) => svg.replace("<svg", `<svg width="${n}" height="${n}"`)
export const LIRE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor"/></svg>'
export const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.4" fill="currentColor"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.4" fill="currentColor"/></svg>'
export const STOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>'

const projetDe = (s, id) => (id ? s.donnees.espace.projets.find((p) => p.id === id) : null)
const tacheDe = (s, id) => (id ? s.donnees.espace.taches.find((t) => t.id === id) : null)
const couleur = (s, id) => (id ? teinteProjet(E.avancement(s.donnees.espace, id)).c : "pierre")
export const carre = (s, id) => `<i class="tm-carre" style="background:var(--${couleur(s, id)}-vif)"></i>`
/** Ce sur quoi porte une séance : la tâche, ou le projet tout court. */
export const titreDe = (s, x) => (x.tache ? tacheDe(s, x.tache)?.titre || "Tâche supprimée" : x.projet ? "Sur le projet" : "Sans projet")
const nomProjet = (s, id) => projetDe(s, id)?.nom || "Sans projet"
/** Le chiffre qui tourne : le texte bouge chaque seconde sans redessiner l'écran. */
const chiffre = (x, cumul = 0) => `<span class="tm-chiffre" data-chrono="${esc(x.debut)}" data-cumul="${cumul}">${T.chrono(T.duree(x) + cumul)}</span>`
const depuis = (x) => `<span data-depuis="${esc(x.debut)}">${T.hm(T.duree(x))}</span>`
const interrupteur = (on, attrs, nom) => `<button type="button" class="tm-switch ${on ? "on" : ""}" role="switch" aria-checked="${on}" aria-label="${esc(nom)}" ${attrs}></button>`

// ─── Le timer : dans le menu (ordi) et en barre (téléphone) ──────────────────

/** Ma séance en cours, ou ma pause (gardée sur cet appareil). */
function etatMoi(s) {
  const x = T.enCours(s.donnees.espace, s.moi)
  if (x) return { x, cumul: T.cumulDe(x) }
  const ses = T.session()
  return ses?.pause ? { pause: ses } : null
}
const autreEnCours = (s) => (T.reglages().voirAutre ? T.enCours(s.donnees.espace, E.autre(s.moi)) : null)
/** Où : le projet, et l'étape de la tâche. */
const ou = (s, x) => `${carre(s, x.projet)}<span>${esc([x.projet && nomProjet(s, x.projet), tacheDe(s, x.tache)?.etape].filter(Boolean).join(" · ") || "Sans projet")}</span>`

export function timerMenu(s) {
  if (!s.donnees?.espace) return ""
  const moi = etatMoi(s)
  const lui = autreEnCours(s)
  let carte = `<button class="tm-lancer-menu" data-action="tm-choisir">${icone(LIRE, 15)}<span>Lancer le timer</span></button>`
  if (moi?.x) {
    const { x, cumul } = moi
    const oubli = T.duree(x) >= T.reglages().prevenir * T.H
    carte = `<div class="tm-chrono ${oubli ? "oubli" : ""}" aria-label="Ton timer">
      <div class="h"><span class="tm-point"></span><span class="ou">${ou(s, x)}</span><button class="tm-vers" data-action="vue" data-valeur="temps" aria-label="La page Temps" title="La page Temps">${icone(I.fleche, 15)}</button></div>
      <div class="temps">${chiffre(x, cumul)}</div>
      <button class="quoi" data-action="${x.projet ? "projet" : "vue"}" data-id="${esc(x.projet)}" data-valeur="temps">${esc(titreDe(s, x))}</button>
      ${oubli ? `<button class="tm-alerte" data-action="tm-oubli">Depuis ${T.hm(T.duree(x))} : oublié ?</button>` : ""}
      <div class="boutons"><button data-action="tm-arreter">${STOP}Arrêter</button><button class="clair rond-t" data-action="tm-pause" title="Pause" aria-label="Pause">${PAUSE}</button><button class="clair" data-action="tm-focus">Focus</button></div>
    </div>`
  } else if (moi?.pause) {
    const p = moi.pause
    carte = `<div class="tm-chrono en-pause" aria-label="Ton timer, en pause">
      <div class="h"><span class="tm-point arret"></span><span class="ou">En pause · ${ou(s, p)}</span><button class="tm-vers" data-action="vue" data-valeur="temps" aria-label="La page Temps" title="La page Temps">${icone(I.fleche, 15)}</button></div>
      <div class="temps">${T.chrono(p.cumul)}</div>
      <div class="quoi">${esc(titreDe(s, p))}</div>
      <div class="boutons"><button data-action="tm-reprendre">${LIRE}Reprendre</button><button class="clair rond-t" data-action="tm-arreter" title="Arrêter" aria-label="Arrêter">${STOP}</button></div>
    </div>`
  }
  const autre = lui ? `<button class="tm-autre" data-action="vue" data-valeur="temps" title="${esc(`${lui.qui} : ${titreDe(s, lui)} · ${nomProjet(s, lui.projet)}`)}">${avatar(lui.qui, "petit")}<span class="quoi"><b>${esc(lui.qui)}</b> · ${esc(titreDe(s, lui))}</span><span class="dur">${depuis(lui)}</span><span class="tm-point ${lui.qui}"></span></button>` : ""
  return `<div class="tm-menu-bloc">${carte}${autre}</div>`
}

/** Sur téléphone : une barre noire au-dessus des onglets, quand un timer tourne. */
export function barreVisible(s) {
  return Boolean(s.donnees?.espace && (etatMoi(s) || autreEnCours(s)))
}
export function timerTel(s) {
  if (!barreVisible(s)) return ""
  const moi = etatMoi(s)
  const lui = autreEnCours(s)
  const puce = lui ? `<button class="tm-tel-autre" data-action="vue" data-valeur="temps">${avatar(lui.qui, "petit")}${esc(lui.qui)} · ${esc(nomProjet(s, lui.projet))} · ${depuis(lui)}</button>` : ""
  if (!moi) return `<div class="tm-tel seul">${puce}</div>`
  const x = moi.x || moi.pause
  return `<div class="tm-tel ${moi.pause ? "en-pause" : ""}">${puce}
    <button class="tm-tel-corps" data-action="vue" data-valeur="temps" aria-label="La page Temps"><span class="tm-point ${moi.pause ? "arret" : ""}"></span><span class="quoi"><b>${esc(titreDe(s, x))}</b><small>${ou(s, x)}</small></span><span class="temps">${moi.x ? chiffre(moi.x, moi.cumul) : T.chrono(moi.pause.cumul)}</span></button>
    ${moi.pause ? `<button class="tm-tel-bouton" data-action="tm-reprendre" aria-label="Reprendre le timer">${LIRE}</button>` : ""}<button class="tm-tel-bouton" data-action="tm-arreter" aria-label="Arrêter le timer">${STOP}</button>
  </div>`
}

// ─── Sur les tâches et les projets ───────────────────────────────────────────

/** Le ▶ d'une tâche : seulement sur les projets suivis, et pas sur ce qui est fait. Le noir avec le chiffre, c'est celle qui tourne. */
export function boutonTimer(s, t) {
  const p = projetDe(s, t.projet)
  if (!T.suivi(p) || t.faitLe) return ""
  const x = T.enCours(s.donnees.espace, s.moi)
  if (x && x.tache === t.id) return `<button class="tm-jeu tourne" data-action="tm-arreter" aria-label="Arrêter le timer : ${esc(t.titre)}" title="Arrêter">${STOP}${chiffre(x, T.cumulDe(x))}</button>`
  return `<button class="tm-jeu" data-action="tm-lancer" data-tache="${esc(t.id)}" data-projet="${esc(t.projet)}" aria-label="Lancer le timer : ${esc(t.titre)}" title="Lancer le timer">${LIRE}</button>`
}
export const tourneSur = (s, t) => T.enCours(s.donnees.espace, s.moi)?.tache === t.id
/** « 1 h 52 / 2 h » : le temps passé sur la tâche et le temps prévu. Orange quand ça dépasse. */
export function puceTemps(s, t, classe = "") {
  const p = projetDe(s, t.projet)
  if (!T.suivi(p)) return ""
  const passe = T.total(T.deTache(s.donnees.espace, t.id))
  const prevu = (Number(t.prevu) || 0) * T.MIN
  if (!passe && !prevu) return ""
  const etat = prevu && passe > prevu ? "orange" : t.faitLe && prevu ? "vert" : ""
  const texte = passe && prevu ? `${T.hm(passe)} / ${T.hm(prevu)}` : passe ? T.hm(passe) : `Prévu ${T.hm(prevu)}`
  return `<span class="tm-pil ${etat} ${classe}" title="${passe ? "Temps passé" : ""}${passe && prevu ? " / " : ""}${prevu ? "temps prévu" : ""}">${texte}</span>`
}
/** Le temps d'une étape, sur sa pastille. Contre le prévu seulement si tout le temps passé l'a été sur des tâches prévues. */
export function puceEtape(s, p, e) {
  if (!T.suivi(p)) return ""
  const ids = new Set(e.taches.map((t) => t.id))
  const l = T.deProjet(s.donnees.espace, p.id).filter((x) => ids.has(x.tache))
  const passe = T.total(l)
  if (!passe) return ""
  const prevues = new Set(e.taches.filter((t) => Number(t.prevu) > 0).map((t) => t.id))
  const prevu = T.prevuDe(e.taches)
  if (!prevu || l.some((x) => !prevues.has(x.tache))) return `<span class="tm-pil" title="Temps passé sur l'étape">${T.hm(passe)}</span>`
  return `<span class="tm-pil ${passe > prevu ? "orange" : ""}" title="Temps passé / temps prévu">${T.hm(passe)} / ${T.hm(prevu)}${passe > prevu ? ` · +${T.hm(passe - prevu)}` : ""}</span>`
}

const tuile = (classe, nom, valeur, detail) => `<div class="tm-tuile ${classe}"><small>${nom}</small><b>${valeur}</b>${detail ? `<span>${detail}</span>` : ""}</div>`
const parQui = (q) => [["Martin", q.Martin], ["Nino", q.Nino]].filter(([, v]) => v).map(([n, v]) => `<em class="tm-nw">${n} ${T.hm(v)}</em>`).join(" · ")

/** Sur la page d'un projet : le temps passé, le prévu, le prix, et ce que ça rapporte vraiment de l'heure. */
export function carteTempsProjet(s, p) {
  if (!T.suivi(p)) return ""
  const b = T.bilan(s.donnees.espace, p)
  const lancer = `<button class="bouton petit clair" data-action="tm-lancer" data-projet="${esc(p.id)}">${icone(LIRE, 14)} Bosser sur le projet</button>`
  if (!b.l.length)
    return `<div class="carte tm-projet-vide"><span class="tm-ico">${I.horloge}</span><p><b>Le temps</b><span>Rien de compté sur ce projet pour l'instant. Lance le ▶ d'une tâche.</span></p>${lancer}</div>`
  // Avant le oui, le prix n'est qu'une idée : on montre le temps investi, pas un prix à l'heure.
  if (p.phase === "prospection" || p.phase === "archive")
    return `<div class="carte tm-projet">
    <div class="tm-projet-t"><div class="surtitre">Le temps investi</div><div class="tm-projet-b">${lancer}<button class="bouton petit clair" data-action="tm-ajouter" data-projet="${esc(p.id)}">${icone(I.plus, 15)} Ajouter</button></div></div>
    <div class="tm-tuiles tm-trois">
      ${tuile("noir", "Temps investi", T.hm(b.passe), parQui(b.parQui))}
      ${tuile(b.prevu && b.surPrevu > b.prevu ? "orange" : "", "Prévu", b.prevu ? T.hm(b.prevu) : "—", b.prevu ? `${T.hm(b.surPrevu)} passées sur ces tâches` : "Ajoute un temps prévu aux tâches")}
      ${tuile("", "Prix envisagé", b.montant ? esc(euros(b.montant)) : "—", "Ne compte qu'au oui")}
    </div>
  </div>`
  const objectif = b.taux ? `Objectif ${b.taux} €/h` : "Pas d'objectif"
  const prix = b.heure
    ? tuile("", "Prix", b.taux ? `${b.taux} €/h` : "—", "À l'heure")
    : tuile("", "Prix du site", b.montant ? esc(euros(b.montant)) : "—", b.montant ? "Au forfait" : "Ajoute-le dans Infos")
  const vrai = b.heure
    ? tuile("citron", "Facturable", b.taux ? esc(euros((b.passe / T.H) * b.taux)) : T.hm(b.passe), b.taux ? `${T.hm(b.passe)} à ${b.taux} €/h` : "Ajoute un taux dans Infos")
    : b.prixHeure
      ? p.termineLe
        ? tuile(b.taux && b.prixHeure < b.taux ? "orange" : "citron", "Vrai prix à l'heure", `${Math.round(b.prixHeure)} €/h`, `${objectif}${b.taux ? (b.prixHeure >= b.taux ? " · au-dessus" : " · en dessous") : ""}`)
        : // En cours, le chiffre baisse à chaque heure : on le dit, pour ne pas se réjouir trop tôt.
          tuile(b.taux && b.prixHeure < b.taux ? "orange" : "citron", "Prix à l'heure, pour l'instant", `${Math.round(b.prixHeure)} €/h`, `Baisse à chaque heure · ${objectif.toLowerCase()}`)
      : tuile("", "Vrai prix à l'heure", "—", b.montant ? "Après un quart d'heure" : "Il faut le prix du site")
  let budget = ""
  if (b.budget) {
    const reste = b.budget - b.passe
    const part = (v, c) => (v > 0 ? `<i style="flex:${v};background:${c}"></i>` : "")
    budget = `<div class="tm-budget">
      <div class="l"><span>Au forfait, l'objectif de <b>${b.taux} €/h</b> laisse <b>${T.hm(b.budget)}</b> pour ce site.</span><b class="${reste < 0 ? "texte-rouge" : ""}">${reste >= 0 ? `Encore ${T.hm(reste)}` : `Dépassé de ${T.hm(-reste)}`}</b></div>
      <div class="tm-barre">${part(b.parQui.Martin, "var(--bleu-vif)")}${part(b.parQui.Nino, "var(--orange-vif)")}${part(reste, "var(--fond)")}</div>
      <div class="tm-barre-l">${b.parQui.Martin ? `<span><i class="tm-carre" style="background:var(--bleu-vif)"></i>Martin ${T.hm(b.parQui.Martin)}</span>` : ""}${b.parQui.Nino ? `<span><i class="tm-carre" style="background:var(--orange-vif)"></i>Nino ${T.hm(b.parQui.Nino)}</span>` : ""}${reste > 0 ? '<span><i class="tm-carre vide"></i>Reste avant l\'objectif</span>' : ""}</div>
    </div>`
  }
  return `<div class="carte tm-projet">
    <div class="tm-projet-t"><div class="surtitre">Le temps</div><div class="tm-projet-b">${lancer}<button class="bouton petit clair" data-action="tm-ajouter" data-projet="${esc(p.id)}">${icone(I.plus, 15)} Ajouter</button></div></div>
    <div class="tm-tuiles">
      ${tuile("noir", "Temps passé", T.hm(b.passe), parQui(b.parQui))}
      ${tuile(b.prevu && b.surPrevu > b.prevu ? "orange" : "", "Prévu", b.prevu ? T.hm(b.prevu) : "—", b.prevu ? (b.surPrevu > b.prevu ? `Dépassé de ${T.hm(b.surPrevu - b.prevu)} sur ces tâches` : `${T.hm(b.surPrevu)} passées sur ces tâches`) : "Ajoute un temps prévu aux tâches")}
      ${prix}${vrai}
    </div>${budget}
  </div>`
}

/** Sur Aujourd'hui : une ligne discrète vers la page Temps. */
export function ligneAujourdhui(s) {
  const { espace } = s.donnees
  if (!espace) return ""
  const lundi = lundiDe(s.aujourdhui)
  const miens = (de, a) => T.total(T.entre(espace, de, a).filter((x) => x.qui === s.moi))
  const jour = miens(s.aujourdhui, s.aujourdhui)
  const semaine = miens(lundi, plusJours(lundi, 6))
  if (!semaine && !etatMoi(s)) return ""
  return `<button class="tm-ligne-auj" data-action="vue" data-valeur="temps"><span class="tm-ico">${icone(I.horloge, 18)}</span><span>Aujourd'hui <b>${T.hm(jour)}</b> · cette semaine <b>${T.hm(semaine)}</b></span><span class="tm-voir">Ton temps ${icone(I.fleche, 15)}</span></button>`
}

// ─── La page Temps ───────────────────────────────────────────────────────────

const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1)
const nomMois = (d) => majuscule(new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d.slice(0, 8)}01T00:00:00Z`)))
function periode(s) {
  const dec = s.tempsDecalage || 0
  if (s.tempsPeriode === "mois") {
    const [a, m] = s.aujourdhui.split("-").map(Number)
    const de = new Date(Date.UTC(a, m - 1 + dec, 1)).toISOString().slice(0, 10)
    const fin = new Date(Date.UTC(a, m + dec, 0)).toISOString().slice(0, 10)
    return { de, a: fin, titre: dec === 0 ? "Ce mois-ci" : nomMois(de), sous: dec === 0 ? nomMois(de) : "", nom: "ce mois" }
  }
  const de = plusJours(lundiDe(s.aujourdhui), 7 * dec)
  const a = plusJours(de, 6)
  const fin = dateLongue(a).split(" ").slice(1).join(" ")
  const sous = de.slice(5, 7) === a.slice(5, 7) ? `${Number(de.slice(8))} – ${fin}` : `${dateLongue(de).split(" ").slice(1).join(" ")} – ${fin}`
  return { de, a, titre: dec === 0 ? "Cette semaine" : dec === -1 ? "Semaine dernière" : `Semaine du ${Number(de.slice(8))}`, sous, nom: "cette semaine" }
}
const filtreQui = (s) => (x) => (s.tempsQui === "moi" ? x.qui === s.moi : s.tempsQui === "autre" ? x.qui === E.autre(s.moi) : true)
const jours = (de, a) => Array.from({ length: ecartJours(de, a) + 1 }, (_, i) => plusJours(de, i))

function graphique(s, l, per) {
  const ds = jours(per.de, per.a)
  const mois = ds.length > 7
  const parJour = ds.map((d) => {
    const du = l.filter((x) => T.jourDe(x.debut) === d)
    const parProjet = new Map()
    for (const x of du) parProjet.set(x.projet, (parProjet.get(x.projet) || 0) + T.duree(x))
    return { d, total: T.total(du), parProjet }
  })
  const max = Math.max(4 * T.H, ...parJour.map((j) => j.total))
  return `<div class="tm-graph ${mois ? "mois" : ""}" style="--n:${ds.length}">${parJour.map(({ d, total, parProjet }) => {
    const lundi = ecartJours(lundiDe(d), d) === 0
    const etiquette = mois ? (lundi || d === s.aujourdhui ? Number(d.slice(8)) : "") : dateLongue(d).slice(0, 3)
    return `<button class="tm-col-j ${d === s.aujourdhui ? "auj" : ""} ${d > s.aujourdhui ? "futur" : ""}" data-action="tm-jour" data-date="${d}" title="${esc(dateLongue(d))} : ${total ? T.hm(total) : "rien"}">
      ${mois ? "" : `<em>${total ? T.hm(total) : "—"}</em>`}
      <span class="tm-pile" style="height:${Math.round((total / max) * 100)}%">${[...parProjet].map(([p, v]) => `<i style="flex:${v};background:var(--${couleur(s, p)}-vif)"></i>`).join("")}</span>
      <small>${etiquette}</small></button>`
  }).join("")}</div>`
}

/** Où en est un projet par rapport à son prix. En cours : les heures qu'il reste avant de passer sous l'objectif. Fini : le vrai prix à l'heure. */
function prixPuce(p, b) {
  if (b.heure) return `<span class="tm-pil" title="Facturé à l'heure${b.taux ? `, ${b.taux} €/h` : ""}">À l'heure</span>`
  if (!b.montant) return '<span class="tm-pil" title="Ajoute le prix du site dans le projet">Sans prix</span>'
  if (!b.prixHeure) return '<span class="tm-pil">Trop tôt</span>'
  const v = Math.round(b.prixHeure)
  if (p.termineLe) return `<span class="tm-pil ${!b.taux ? "" : v >= b.taux ? "vert" : "orange"}">Fini · ${v} €/h</span>`
  if (!b.budget) return `<span class="tm-pil" title="${v} €/h pour l'instant. Ajoute un objectif à l'heure dans le projet.">Sans objectif</span>`
  const reste = b.budget - b.passe
  return reste >= 0
    ? `<span class="tm-pil vert" title="Avant de passer sous ${b.taux} €/h">Reste ${T.hm(reste)}</span>`
    : `<span class="tm-pil orange" title="Sous ${b.taux} €/h">Dépassé de ${T.hm(-reste)}</span>`
}

function carteParProjet(s, l, per) {
  const { espace } = s.donnees
  const ids = new Set([...espace.temps.map((x) => x.projet)].filter(Boolean))
  const lignes = espace.projets.filter((p) => ids.has(p.id)).map((p) => {
    const b = T.bilan(espace, p)
    return { p, b, periode: T.total(l.filter((x) => x.projet === p.id)) }
  }).filter((x) => x.periode || !x.p.termineLe).sort((a, b) => b.periode - a.periode || b.b.passe - a.b.passe)
  const sans = T.total(l.filter((x) => !x.projet))
  if (!lignes.length && !sans) return ""
  return `<div class="carte tm-carte">
    <div class="tm-carte-t"><h4>Par projet</h4><span class="sous">Total et prévu : depuis le début du projet</span></div>
    <div class="tm-lproj tete-l"><span>Projet</span><span>${esc(majuscule(per.nom))}</span><span class="large">Total</span><span class="large">Prévu</span><span title="Les heures qu'il reste avant de passer sous l'objectif à l'heure">Budget</span></div>
    ${lignes.map(({ p, b, periode }) => `<button class="tm-lproj" data-action="projet" data-id="${esc(p.id)}"><span class="nom">${carre(s, p.id)}<span>${esc(p.nom)}</span></span><b>${periode ? T.hm(periode) : "—"}</b><b class="large">${T.hm(b.passe)}</b><span class="large">${b.prevu ? T.hm(b.prevu) : "—"}</span>${prixPuce(p, b)}</button>`).join("")}
    ${sans ? `<div class="tm-lproj"><span class="nom">${carre(s, "")}<span>Sans projet</span></span><b>${T.hm(sans)}</b><b class="large"></b><span class="large"></span><span></span></div>` : ""}
  </div>`
}

function ligneSeance(s, x) {
  const moi = x.qui === s.moi
  const tourne = !x.fin
  const t = tacheDe(s, x.tache)
  const quand = x.note === "Ajouté à la main" ? "Ajouté à la main" : `${T.heure(x.debut)} – ${tourne ? "en cours" : T.heure(x.fin)}`
  const relancer = !tourne && moi && T.suivi(projetDe(s, x.projet)) && !t?.faitLe
    ? `<button class="tm-jeu" data-action="tm-lancer" data-tache="${esc(x.tache)}" data-projet="${esc(x.projet)}" aria-label="Relancer : ${esc(titreDe(s, x))}" title="Relancer">${LIRE}</button>`
    : tourne && moi ? `<button class="tm-jeu noir" data-action="tm-arreter" aria-label="Arrêter le timer" title="Arrêter">${STOP}</button>` : '<span class="tm-jeu-vide"></span>'
  return `<div class="tm-seance ${tourne ? "tourne" : ""}">${avatar(x.qui, "petit")}<button class="corps" data-action="tm-modifier" data-id="${esc(x.id)}"><b>${esc(titreDe(s, x))}</b><small>${carre(s, x.projet)}<span>${esc(nomProjet(s, x.projet))} · ${esc(quand)}${x.note && x.note !== "Ajouté à la main" ? ` · ${esc(x.note)}` : ""}</span></small></button><span class="dur">${tourne ? chiffre(x) : T.hm(T.duree(x))}</span>${relancer}</div>`
}

function carteJournal(s, l) {
  const tries = [...l].sort((a, b) => (a.debut < b.debut ? 1 : -1))
  if (!tries.length) return `<div class="carte tm-carte"><div class="tm-carte-t"><h4>Le journal</h4></div><p class="vide">Rien de compté sur cette période.</p></div>`
  const tout = s.ouverts["tm-journal"]
  const montrees = tout ? tries : tries.slice(0, 24)
  const groupes = []
  for (const x of montrees) {
    const d = T.jourDe(x.debut)
    if (groupes.at(-1)?.d !== d) groupes.push({ d, l: [] })
    groupes.at(-1).l.push(x)
  }
  const nomJour = (d) => {
    const n = ecartJours(d, s.aujourdhui)
    return n === 0 ? "Aujourd'hui" : n === 1 ? "Hier" : majuscule(dateLongue(d))
  }
  return `<div class="carte tm-carte">
    <div class="tm-carte-t"><h4>Le journal</h4><span class="sous">Touche une ligne pour la corriger</span></div>
    ${groupes.map((g) => `<p class="tm-jour-t" id="tm-j-${g.d}"><span>${esc(nomJour(g.d))}</span><span>${T.hm(T.total(tries.filter((x) => T.jourDe(x.debut) === g.d)))}</span></p>${g.l.map((x) => ligneSeance(s, x)).join("")}`).join("")}
    ${tries.length > montrees.length ? `<button class="lien" data-action="deplier" data-valeur="tm-journal">Voir les ${tries.length - montrees.length} autres</button>` : ""}
  </div>`
}

function carteMaintenant(s) {
  const { espace } = s.donnees
  const lignes = [s.moi, E.autre(s.moi)].map((q) => {
    const x = T.enCours(espace, q)
    if (!x) {
      const ses = q === s.moi && T.session()
      return ses?.pause ? `<div class="tm-direct">${avatar(q, "moyen")}<div class="corps"><b>Toi · en pause</b><small>${esc(titreDe(s, ses))} · ${T.hm(ses.cumul)}</small></div><button class="tm-jeu citron" data-action="tm-reprendre" aria-label="Reprendre">${LIRE}</button></div>` : ""
    }
    return `<div class="tm-direct">${avatar(q, "moyen")}<div class="corps"><b>${q === s.moi ? "Toi" : esc(q)} · ${esc(titreDe(s, x))}</b><small>${esc(nomProjet(s, x.projet))} · depuis ${depuis(x)}</small></div><span class="tm-point ${q}"></span></div>`
  }).filter(Boolean)
  return `<div class="carte tm-carte"><div class="tm-carte-t"><h4>En ce moment</h4></div>
    ${lignes.join("") || `<p class="sous" style="margin:0 0 12px">Personne n'a de timer lancé.</p>`}
    ${T.enCours(espace, s.moi) || T.session()?.pause ? "" : `<button class="bouton petit" data-action="tm-choisir">${icone(LIRE, 14)} Lancer le timer</button>`}</div>`
}

/** Pour chaque projet facturé à l'heure : le temps de la période, le montant, et de quoi l'envoyer avec la facture. */
function cartesFacture(s, l, per) {
  const { espace } = s.donnees
  return espace.projets.filter((p) => p.facturation === "heure").map((p) => {
    const du = l.filter((x) => x.projet === p.id && x.fin)
    if (!du.length) return ""
    const passe = T.total(du)
    const taux = Number(p.tauxHeure) || 0
    return `<div class="carte tm-carte tm-facture">
      <div class="tm-carte-t"><h4>À facturer · ${esc(p.nom)}</h4><span class="tm-pil blanc">${esc(per.titre)}</span></div>
      <div class="gros">${T.hm(passe)}${taux ? ` · ${esc(euros((passe / T.H) * taux))}` : ""}</div>
      <p class="sous">${pluriel(du.length, "séance")}${taux ? `, à ${taux} €/h` : ". Ajoute un taux dans le projet pour le montant."}</p>
      <div class="rangee"><button class="bouton petit" data-action="tm-copier" data-id="${esc(p.id)}">${icone(I.copier, 15)} Copier le récap</button><button class="bouton petit clair" data-action="tm-csv" data-id="${esc(p.id)}">Fichier pour Excel</button></div>
    </div>`
  }).join("")
}

export function vueTemps(s) {
  const { espace } = s.donnees
  if (!espace) return '<div class="carte"><div class="titre-carte">Presque prêt</div><p class="sous">Le temps s\'ouvrira ici dès que le script du tableau Google sera mis à jour.</p></div>'
  const per = periode(s)
  const l = T.entre(espace, per.de, per.a).filter(filtreQui(s))
  const totalP = T.total(l)
  const lui = E.autre(s.moi)
  const qui = { Martin: T.total(l.filter((x) => x.qui === "Martin")), Nino: T.total(l.filter((x) => x.qui === "Nino")) }
  // La part du temps passée pour des clients : le reste (nos réseaux, sans projet) ne rapporte rien tout de suite.
  const pourClient = (x) => {
    const p = projetDe(s, x.projet)
    return Boolean(p && (p.client || p.montant || p.facturation === "heure"))
  }
  const client = T.total(l.filter(pourClient))
  const heure = espace.projets.filter((p) => p.facturation === "heure")
  const aFacturer = l.filter((x) => heure.some((p) => p.id === x.projet))
  const montantF = aFacturer.reduce((n, x) => n + (T.duree(x) / T.H) * (Number(heure.find((p) => p.id === x.projet)?.tauxHeure) || 0), 0)
  const parProjet = new Map()
  for (const x of l) parProjet.set(x.projet, (parProjet.get(x.projet) || 0) + T.duree(x))
  const [plusLong, v] = [...parProjet].sort((a, b) => b[1] - a[1])[0] || ["", 0]
  const seg = (action, choix, actuel) => `<div class="segment">${choix.map(([val, nom]) => `<button data-action="${action}" data-valeur="${val}" class="${actuel === val ? "actif" : ""}">${nom}</button>`).join("")}</div>`
  return `<div class="tete tm-tete"><h2 class="section">Le <b>temps</b></h2>
      <div class="tm-actions">${seg("tm-periode", [["semaine", "Semaine"], ["mois", "Mois"]], s.tempsPeriode || "semaine")}
        <button class="rond" data-action="ouvrir" data-genre="temps-reglages" aria-label="Réglages du temps" title="Réglages">${I.reglages}</button>
        <button class="bouton petit" data-action="tm-ajouter">${icone(I.plus, 16)} <span>Ajouter<span class="tm-large"> du temps</span></span></button></div></div>
    <div class="ag-outils tm-outils">
      <div class="ag-nav"><button class="rond mini-rond" data-action="tm-nav" data-valeur="-1" aria-label="Avant">${I.retour}</button><button class="rond mini-rond" data-action="tm-nav" data-valeur="1" aria-label="Après">${I.fleche}</button>
        <b>${esc(per.titre)}</b>${per.sous ? `<span class="sous">${esc(per.sous)}</span>` : ""}${s.tempsDecalage ? '<button class="bouton petit clair" data-action="tm-nav" data-valeur="0">Aujourd\'hui</button>' : ""}</div>
      ${seg("tm-qui", [["tous", "Tous"], ["moi", `${avatar(s.moi, "petit")} Moi`], ["autre", `${avatar(lui, "petit")} ${esc(lui)}`]], s.tempsQui || "tous")}
    </div>
    <div class="tm-page" data-periode="${per.de}|${per.a}">
      <div class="tm-col">
        <div class="tm-tuiles">
          ${tuile("noir", esc(per.titre), T.hm(totalP), s.tempsQui === "tous" || !s.tempsQui ? parQui(qui) || "Rien encore" : "")}
          ${tuile("citron", "Pour des clients", totalP ? `${Math.round((client / totalP) * 100)} %` : "—", totalP ? (totalP - client ? `${T.hm(totalP - client)} en interne` : "Rien en interne") : "Rien encore")}
          ${heure.length ? tuile("orange", "À facturer", T.hm(T.total(aFacturer)), montantF ? `${esc(euros(montantF))} · ${heure.length > 1 ? pluriel(heure.length, "projet") : esc(heure[0].nom)}` : "Projets à l'heure") : tuile("", "Aujourd'hui", T.hm(T.total(T.entre(espace, s.aujourdhui, s.aujourdhui).filter(filtreQui(s)))), "Pour la sélection")}
          ${tuile("", "Le plus long", plusLong || v ? esc((projetDe(s, plusLong)?.nom || "Sans projet").split(" : ")[0]) : "—", v ? `${T.hm(v)} ${per.nom}` : "")}
        </div>
        <div class="carte tm-carte"><div class="tm-carte-t"><h4>Jour par jour</h4><span class="sous">${esc(per.sous || per.titre)}</span></div>${graphique(s, l, per)}</div>
        ${carteParProjet(s, l, per)}
      </div>
      <div class="tm-col">${carteMaintenant(s)}${carteJournal(s, l)}${cartesFacture(s, l, per)}</div>
    </div>`
}

// ─── Les feuilles ────────────────────────────────────────────────────────────

const teteFeuille = (titre) => `<div class="poignee"></div><div class="feuille-haut"><h3>${titre}</h3><button class="rond fermer" data-action="fermer" aria-label="Fermer">${I.fermer}</button></div>`

/** « Sur quoi tu bosses ? » : mes tâches du jour d'abord, puis la suite de chaque projet suivi, puis les projets tout court. */
function feuilleLancer(s) {
  const { espace } = s.donnees
  const projets = E.projetsActifs(espace).filter(T.suivi)
  const suivis = new Set(projets.map((p) => p.id))
  const pourMoi = (t) => !t.qui || t.qui === s.moi || t.qui === "Les deux"
  const vues = new Set()
  const garder = (t) => t && !t.faitLe && suivis.has(t.projet) && !vues.has(t.id) && vues.add(t.id)
  const jour = espace.taches.filter((t) => t.echeance && t.echeance <= s.aujourdhui && pourMoi(t)).sort((a, b) => (a.echeance < b.echeance ? -1 : 1)).filter(garder)
  const suite = projets.map((p) => E.avancement(espace, p.id).prochaine).filter((t) => t && pourMoi(t)).filter(garder)
  const ligne = (t) => `<button class="tm-choix" data-action="tm-lancer" data-tache="${esc(t.id)}" data-projet="${esc(t.projet)}"><span class="tm-jeu citron">${LIRE}</span><span class="corps"><b>${esc(t.titre)}</b><small>${carre(s, t.projet)}${esc([nomProjet(s, t.projet), t.etape].filter(Boolean).join(" · "))}</small></span></button>`
  const groupe = (titre, l) => (l.length ? `<div class="groupe-titre">${titre}</div>${l.map(ligne).join("")}` : "")
  return `${teteFeuille("Sur quoi tu bosses ?")}<div class="bloc tm-lancer">
    ${groupe("Pour aujourd'hui", jour.slice(0, 6))}${groupe("La suite de tes projets", suite.slice(0, 6))}
    ${projets.length ? `<div class="groupe-titre">Juste sur un projet</div><div class="tm-projets">${projets.map((p) => `<button class="tm-projet-choix" data-action="tm-lancer" data-projet="${esc(p.id)}">${carre(s, p.id)}${esc(p.nom)}</button>`).join("")}</div>` : '<p class="vide">Aucun projet suivi. Le suivi du temps se règle dans les Infos de chaque projet.</p>'}
  </div>`
}

/** Ajouter une séance à la main, ou corriger une séance. */
function feuilleSeance(s) {
  const f = s.feuille
  const { espace } = s.donnees
  const x = f.id ? espace.temps.find((y) => y.id === f.id) : null
  if (f.id && !x) return ""
  const projets = E.projetsActifs(espace)
  const pr = f.projet ?? x?.projet ?? ""
  if (pr && !projets.some((p) => p.id === pr)) {
    const p = projetDe(s, pr)
    if (p) projets.push(p)
  }
  const taches = pr ? E.tachesDe(espace, pr).filter((t) => !t.faitLe || t.id === (f.tache ?? x?.tache) || t.faitLe >= plusJours(s.aujourdhui, -14)) : []
  const tache = f.tache ?? x?.tache ?? ""
  const qui = f.qui || x?.qui || s.moi
  const maintenant = Date.now()
  const arrondi = (ms) => Math.floor(ms / (5 * T.MIN)) * 5 * T.MIN
  const debut = x ? Date.parse(x.debut) : arrondi(maintenant - T.H)
  const fin = x ? (x.fin ? Date.parse(x.fin) : 0) : arrondi(maintenant)
  const [jour, de] = T.pourChamp(debut).split("T")
  const a = fin ? T.pourChamp(fin).split("T")[1] : ""
  return `${teteFeuille(x ? "Corriger le temps" : "Ajouter du temps")}<form class="bloc" data-form="tm-seance" data-id="${esc(x?.id || "")}">
    <label class="etiquette">Qui</label><div class="segment">${["Martin", "Nino"].map((q) => `<button type="button" data-action="tm-f" data-cle="qui" data-valeur="${q}" class="${qui === q ? "actif" : ""}">${avatar(q, "petit")} ${q === s.moi ? "Moi" : q}</button>`).join("")}</div>
    <div class="deux-champs"><div><label class="etiquette" for="tm-projet">Projet</label><select class="champ" id="tm-projet" data-tm="projet"><option value="">Sans projet</option>${projets.map((p) => `<option value="${esc(p.id)}" ${pr === p.id ? "selected" : ""}>${esc(p.nom)}</option>`).join("")}</select></div>
      <div><label class="etiquette" for="tm-tache">Tâche</label><select class="champ" id="tm-tache" data-tm="tache" ${pr ? "" : "disabled"}><option value="">Sur le projet, sans tâche</option>${taches.map((t) => `<option value="${esc(t.id)}" ${tache === t.id ? "selected" : ""}>${esc(t.titre)}</option>`).join("")}</select></div></div>
    <div class="deux-champs"><div><label class="etiquette" for="tm-jour">Jour</label><input class="champ" type="date" id="tm-jour" value="${jour}" max="${s.aujourdhui}" required></div>
      <div class="deux-champs serre"><div><label class="etiquette" for="tm-de">De</label><input class="champ" type="time" id="tm-de" value="${de}" required></div><div><label class="etiquette" for="tm-a">À</label><input class="champ" type="time" id="tm-a" value="${a}" ${x && !x.fin ? 'placeholder="en cours" disabled' : "required"}></div></div></div>
    ${x && !x.fin ? '<p class="sous" style="margin-top:8px">Ce timer tourne encore : tu peux corriger l\'heure de début.</p>' : ""}
    <label class="etiquette" for="tm-note">Note <span>facultatif</span></label><input class="champ" id="tm-note" maxlength="300" autocomplete="off" value="${esc(x?.note === "Ajouté à la main" ? "" : x?.note || "")}" placeholder="Ce qui a été fait">
    <div class="rangee"><button class="bouton petit">${x ? "Enregistrer" : "Ajouter"}</button>${x ? `<button type="button" class="lien-supprimer" data-action="tm-supprimer" data-id="${esc(x.id)}">Supprimer</button>` : ""}</div>
  </form>`
}

/** Une tâche cochée sans timer : combien de temps ça a pris ? Un toucher et c'est rangé. */
function feuilleCombien(s) {
  const t = tacheDe(s, s.feuille.id)
  if (!t) return ""
  const choix = [15, 30, 45, 60, 90, 120, 180]
  return `${teteFeuille("Ça t'a pris combien de temps ?")}<div class="bloc">
    <p class="planifier-titre"><b>${esc(t.titre)}</b><small>${esc(nomProjet(s, t.projet))}</small></p>
    <div class="tm-chips">${choix.map((m) => `<button type="button" data-action="tm-combien" data-valeur="${m}">${T.hm(m * T.MIN)}</button>`).join("")}</div>
    <form class="ajout-ligne tm-autre-duree" data-form="tm-combien"><input class="champ" id="tm-combien-autre" autocomplete="off" inputmode="text" enterkeyhint="done" placeholder="Autre : 1 h 15, 20 min…" aria-label="Autre durée"><button class="bouton petit clair">Ajouter</button></form>
    <div class="rangee"><button class="bouton petit clair" data-action="fermer">Je n'ai pas compté</button><button class="lien" data-action="tm-regle" data-cle="demander" data-valeur="0">Ne plus demander</button></div>
  </div>`
}

/** Le timer tourne depuis trop longtemps : à quelle heure tu as vraiment arrêté ? */
function feuilleOubli(s) {
  const x = s.donnees.espace.temps.find((y) => y.id === s.feuille.id && !y.fin)
  if (!x) return ""
  const debut = Date.parse(x.debut)
  const propose = Math.min(Date.now(), debut + 2 * T.H)
  const lance = T.jourDe(x.debut) === s.aujourdhui ? `aujourd'hui à ${T.heure(x.debut)}` : `${dateCourte(T.jourDe(x.debut))} à ${T.heure(x.debut)}`
  return `${teteFeuille(`Ton timer tourne depuis ${T.hm(T.duree(x))}`)}<form class="bloc" data-form="tm-oubli" data-id="${esc(x.id)}">
    <p class="planifier-titre"><b>${esc(titreDe(s, x))}</b><small>${esc(nomProjet(s, x.projet))} · lancé ${esc(lance)}</small></p>
    <label class="etiquette" for="tm-oubli-fin">Tu as arrêté vers quelle heure ?</label>
    <input class="champ tm-heure" type="datetime-local" id="tm-oubli-fin" value="${T.pourChamp(propose)}" min="${T.pourChamp(debut)}" max="${T.pourChamp(Date.now())}" required>
    <div class="rangee"><button class="bouton petit">Arrêter à cette heure</button><button type="button" class="bouton petit clair" data-action="fermer">Il tourne vraiment</button><button type="button" class="lien-supprimer" data-action="tm-supprimer" data-id="${esc(x.id)}">Effacer ce timer</button></div>
  </form>`
}

function feuilleReglages(s) {
  const r = T.reglages()
  const lui = E.autre(s.moi)
  const ligne = (titre, sous, droite) => `<div class="tm-regl"><div class="corps">${titre}${sous ? `<small>${sous}</small>` : ""}</div>${droite}</div>`
  const bascule = (cle, nom) => interrupteur(r[cle], `data-action="tm-regle" data-cle="${cle}" data-valeur="${r[cle] ? 0 : 1}"`, nom)
  const choix = (cle, valeurs) => `<div class="segment">${valeurs.map(([v, nom]) => `<button type="button" data-action="tm-regle" data-cle="${cle}" data-valeur="${v}" class="${r[cle] === v ? "actif" : ""}">${nom}</button>`).join("")}</div>`
  return `${teteFeuille("Réglages du temps")}<div class="bloc">
    <h4>Pour toi, sur cet appareil</h4>
    ${ligne("Demander le temps quand je coche", "Si la tâche n'a pas eu de timer", bascule("demander", "Demander le temps quand je coche"))}
    ${ligne("Me prévenir après", "Pour un timer oublié", choix("prevenir", [[2, "2 h"], [3, "3 h"], [5, "5 h"]]))}
    ${ligne("Focus", "La durée d'une session", choix("focus", [[25, "25 min"], [45, "45 min"], [50, "50 min"]]))}
    ${ligne("Pause du focus", "", choix("pause", [[5, "5 min"], [10, "10 min"], [15, "15 min"]]))}
    ${ligne("Arrondir à l'arrêt", "", choix("arrondi", [[0, "Non"], [5, "5 min"], [15, "15 min"]]))}
    ${ligne("Son à la fin d'une session", "Quand l'app est ouverte", bascule("son", "Son à la fin d'une session"))}
    ${ligne(`Voir le timer de ${esc(lui)}`, "Dans le menu et sur la barre", bascule("voirAutre", `Voir le timer de ${lui}`))}
  </div>
  <div class="bloc"><h4>Par projet</h4><p class="sous">Suivre le temps, forfait ou à l'heure, et l'objectif en €/h : dans les Infos de chaque projet. C'est partagé entre vous deux.</p></div>`
}

/** Dans la fiche d'une tâche : le temps prévu, et le temps passé. */
export function blocTache(s, t) {
  const p = projetDe(s, t.projet)
  if (!T.suivi(p)) return ""
  const l = T.deTache(s.donnees.espace, t.id).sort((a, b) => (a.debut < b.debut ? 1 : -1))
  const passe = T.total(l)
  const qui = { Martin: T.total(l.filter((x) => x.qui === "Martin")), Nino: T.total(l.filter((x) => x.qui === "Nino")) }
  const choix = [["", "Aucun"], ["15", "15 min"], ["30", "30 min"], ["60", "1 h"], ["90", "1 h 30"], ["120", "2 h"], ["240", "4 h"], ["420", "1 jour"]]
  return `<div class="tm-bloc-tache">
    <span class="etiquette">Temps prévu</span>
    <div class="tm-chips">${choix.map(([v, nom]) => `<button type="button" data-action="regler" data-table="taches" data-id="${esc(t.id)}" data-col="prevu" data-valeur="${v}" class="${(t.prevu || "") === v ? "actif" : ""}" aria-pressed="${(t.prevu || "") === v}">${nom}</button>`).join("")}</div>
    <div class="tm-regl"><div class="corps">Temps passé<small>${passe ? parQui(qui) : "Rien de compté pour l'instant"}</small></div>${puceTemps(s, t) || ""}</div>
    ${l.slice(0, 3).map((x) => ligneSeance(s, x)).join("")}
    <div class="rangee serree">${t.faitLe ? "" : boutonTimer(s, t).replace('class="tm-jeu"', 'class="tm-jeu citron"')}<button type="button" class="bouton petit clair" data-action="tm-ajouter" data-tache="${esc(t.id)}" data-projet="${esc(t.projet)}">${icone(I.plus, 15)} Corriger ou ajouter du temps</button></div>
  </div>`
}

/** Dans les Infos d'un projet : suivre le temps, comment il est facturé, et l'objectif. */
export function reglagesProjet(s, p) {
  const on = T.suivi(p)
  const heure = p.facturation === "heure"
  return `<div class="tm-infos">
    <div class="tm-regl"><div class="corps">Suivre le temps<small>Le ▶ apparaît sur ses tâches</small></div>${interrupteur(on, `data-action="regler" data-table="projets" data-id="${esc(p.id)}" data-col="suiviTemps" data-valeur="${on ? "non" : "oui"}"`, "Suivre le temps")}</div>
    ${on ? `<div class="tm-regl"><div class="corps">Facturé</div><div class="segment">${[["forfait", "Au forfait"], ["heure", "À l'heure"]].map(([v, nom]) => `<button type="button" data-action="regler" data-table="projets" data-id="${esc(p.id)}" data-col="facturation" data-valeur="${v}" class="${(p.facturation || "forfait") === v ? "actif" : ""}">${nom}</button>`).join("")}</div></div>
    <div class="tm-regl"><div class="corps"><label for="projets-tauxHeure">${heure ? "Taux facturé" : "Objectif"}</label><small>${heure ? "Ce que vous facturez de l'heure" : "Le prix à l'heure que vous visez"}</small></div><span class="tm-taux"><input class="champ" type="number" min="0" step="5" inputmode="numeric" data-table="projets" data-id="${esc(p.id)}" data-col="tauxHeure" id="projets-tauxHeure" value="${esc(p.tauxHeure || "")}" placeholder="60"><span>€/h</span></span></div>` : ""}
  </div>`
}

export function feuilleTemps(s) {
  const g = s.feuille.genre
  if (g === "temps-lancer") return feuilleLancer(s)
  if (g === "temps-seance") return feuilleSeance(s)
  if (g === "temps-combien") return feuilleCombien(s)
  if (g === "temps-oubli") return feuilleOubli(s)
  if (g === "temps-reglages") return feuilleReglages(s)
  return ""
}

// ─── Le mode focus ───────────────────────────────────────────────────────────

/** L'écran noir du focus : la tâche, le compte à rebours, et la suite de l'étape. */
export function vueFocus(s, f) {
  const x = T.enCours(s.donnees.espace, s.moi) || T.session()
  if (!x) return ""
  const t = tacheDe(s, x.tache)
  const reste = Math.max(0, f.fin - Date.now())
  const sessions = `<div class="tm-sessions">${Array.from({ length: f.total }, (_, i) => `<i class="${i < f.session - (f.phase === "travail" ? 1 : 0) ? "on" : i === f.session - 1 && f.phase === "travail" ? "encours" : ""}"></i>`).join("")}</div>`
  const ensuite = t ? E.tachesDe(s.donnees.espace, t.projet).filter((y) => !y.faitLe && y.id !== t.id && (y.etape || "") === (t.etape || "")).slice(0, 2) : []
  const haut = `<div class="tm-f-haut"><span class="proj">${carre(s, x.projet)}${esc([nomProjet(s, x.projet), t?.etape].filter(Boolean).join(" · "))}</span><button class="rond" data-action="tm-focus-quitter" aria-label="Quitter le focus" title="Quitter le focus (le timer continue)">${I.fermer}</button></div>`
  if (f.phase === "travail")
    return `${haut}<div class="tm-f-corps"><p class="tm-f-tache">${esc(titreDe(s, x))}</p><div class="grand" id="tm-focus-reste">${T.chrono(reste)}</div><span class="sous-f">Session ${f.session} sur ${f.total} · pause dans <span id="tm-focus-min">${Math.ceil(reste / T.MIN)}</span> min</span>${sessions}</div>
      ${ensuite.length ? `<div class="tm-ensuite"><b>Ensuite dans cette étape</b>${ensuite.map((y) => `<div>${esc(y.titre)}</div>`).join("")}</div>` : ""}
      <div class="tm-f-boutons"><button data-action="tm-focus-pause" aria-label="Prendre la pause maintenant" title="Pause">${PAUSE}</button>${t ? `<button class="citron" data-action="tm-focus-terminer">${icone(I.coche, 18)} Tâche terminée</button>` : ""}<button data-action="tm-arreter" aria-label="Arrêter le timer" title="Arrêter">${STOP}</button></div>`
  if (f.phase === "pause")
    return `${haut}<div class="tm-f-corps"><p class="tm-f-tache">Lève-toi, bois un verre d'eau</p><div class="grand blanc" id="tm-focus-reste">${T.chrono(reste)}</div><span class="sous-f">Le timer de la tâche est en pause</span>${sessions}</div>
      <div class="tm-f-boutons"><button class="citron" data-action="tm-focus-reprendre">Reprendre maintenant</button></div>`
  if (f.phase === "reprise")
    return `${haut}<div class="tm-f-corps"><p class="tm-f-tache">La pause est finie</p><div class="grand">${icone(LIRE, 64)}</div><span class="sous-f">Session ${f.session + 1} sur ${f.total} : ${esc(titreDe(s, x))}</span>${sessions}</div>
      <div class="tm-f-boutons"><button class="citron" data-action="tm-focus-reprendre">C'est reparti</button></div>`
  return `${haut}<div class="tm-f-corps"><p class="tm-f-tache">${f.total} sessions, bravo</p><div class="grand">${icone(I.coche, 64)}</div><span class="sous-f">${esc(titreDe(s, x))}</span>${sessions}</div>
    <div class="tm-f-boutons"><button data-action="tm-focus-encore">Encore une</button>${t ? `<button class="citron" data-action="tm-focus-terminer">${icone(I.coche, 18)} Tâche terminée</button>` : ""}<button data-action="tm-arreter" aria-label="Arrêter le timer">${STOP}</button></div>`
}

// ─── Dans l'agenda : ce qui a été fait ───────────────────────────────────────

/** Les séances d'un jour pour une personne, regroupées par moment (matin, aprem, soir). */
export function seancesDuJour(s, d, filtre = () => true) {
  return T.entre(s.donnees.espace, d, d).filter(filtre).sort((a, b) => (a.debut < b.debut ? -1 : 1))
}
export const momentSeance = (x) => {
  const h = T.heure(x.debut)
  return h < "12:30" ? "m" : h < "18:30" ? "a" : "s"
}
/** Un bloc « fait » de l'agenda : les heures, ce qui a été fait, et une coche si la tâche est terminée. */
export function blocFait(s, x) {
  const t = tacheDe(s, x.tache)
  const quand = x.note === "Ajouté à la main" ? `<b>${T.hm(T.duree(x))}</b><span>à la main</span>` : `<b>${x.fin ? T.hm(T.duree(x)) : depuis(x)}</b><span>${T.heure(x.debut)} – ${x.fin ? T.heure(x.fin) : "en cours"}</span>`
  return `<button class="tm-fait ${x.fin ? "" : "tourne"}" data-action="tm-modifier" data-id="${esc(x.id)}"><span class="h">${quand}</span><span class="corps"><b>${esc(titreDe(s, x))}</b><small>${carre(s, x.projet)}${esc(nomProjet(s, x.projet))}</small></span>${t?.faitLe ? `<span class="ok">${icone(I.coche, 14)}</span>` : ""}</button>`
}
export const totalFait = (l) => T.hm(T.total(l))
