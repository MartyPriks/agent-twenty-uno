// Les écrans de la prospection : l'onglet « En prospection » de la page Projets, les archives,
// la carte « En attente de sa réponse » d'un prospect, et les feuilles oui, non, plus tard.

import * as E from "./espace.js"
import { dateCourte, ecartJours, esc, ilYa, pluriel, plusJours } from "./outils.js"
import { MOTIFS, MODELES, RELANCES, SUITES } from "./parcours.js"
import * as P from "./prospection.js"
import { teinte, texteJour, tuile } from "./vues-espace.js"
import { avatar, I } from "./vues.js"

const icone = (svg, n = 16) => svg.replace("<svg", `<svg width="${n}" height="${n}"`)
const Jour = (date, aujourdhui) => texteJour(date, aujourdhui).replace(/^./, (c) => c.toUpperCase())
/** Dans la liste des relances : « Aujourd'hui », « Demain », sinon « lun. 21 déc. ». */
const leJour = (date, aujourdhui) => {
  const n = ecartJours(aujourdhui, date)
  return n === 0 ? "Aujourd'hui" : n === 1 ? "Demain" : dateCourte(date)
}
/** Une date abrégée en fin de phrase : « déc. » ne prend pas un deuxième point. */
const phrase = (t) => t.replace(/\.\.$/, ".")
const teteFeuille = (titre) => `<div class="poignee"></div><div class="feuille-haut"><h3>${titre}</h3><button class="rond fermer" data-action="fermer" aria-label="Fermer">${I.fermer}</button></div>`

/** Le prospect de l'agent relié au projet, s'il y en a un. */
const agentDe = (s, p) => (p.prospect && s.donnees.prospects.find((x) => x.id === p.prospect)) || null
const sousTitre = (s, p) => {
  const a = agentDe(s, p)
  return (a ? [a.categorie, a.ville].filter(Boolean).join(" · ") : E.ficheDe(s.donnees.espace, p.id)?.activite) || p.client || ""
}

// ─── Les onglets de la page Projets ──────────────────────────────────────────

export function comptesProjets(espace) {
  const actifs = E.projetsActifs(espace)
  return {
    prospection: actifs.filter(P.enProspection).length,
    projets: actifs.filter((p) => !P.enProspection(p)).length,
    archives: espace.projets.filter(P.estArchive).length,
  }
}
export const ongletsProjets = (s, n) =>
  `<div class="segment pr-onglets" aria-label="Quels projets">${[["prospection", "En prospection"], ["projets", "Projets"], ["archives", "Archives"]]
    .map(([v, nom]) => `<button type="button" data-action="projets-onglet" data-valeur="${v}" class="${s.projetsOnglet === v ? "actif" : ""}" aria-pressed="${s.projetsOnglet === v}">${nom}<em>${n[v]}</em></button>`)
    .join("")}</div>`

// ─── En prospection ──────────────────────────────────────────────────────────

/** Ce qu'il y a à faire pour ce prospect, et à quel point c'est pressé (0 = aujourd'hui). */
function etat(s, p) {
  const e = s.donnees.espace
  const a = E.avancement(e, p.id)
  const at = P.attente(e, p, s.aujourdhui)
  if (at?.demander) return { a, at, urgence: 0, quoi: "On archive ?", detail: `Pas de réponse après ${pluriel(at.relances.length, "relance")}`, puces: `<span class="puce orange">${icone(I.sablier, 14)} Sans réponse</span><span class="puce">J+${at.jours}</span>` }
  if (at?.prochaine) {
    const r = at.prochaine
    const n = r.echeance ? ecartJours(s.aujourdhui, r.echeance) : 99
    const k = RELANCES.indexOf(r.titre)
    return {
      a, at, urgence: n <= 0 ? 0 : 2 + n,
      quoi: k ? "Deuxième relance" : "Première relance",
      detail: k ? "Par un autre moyen que l'e-mail" : canalRelance(s, p, 0),
      puces: n <= 0 ? `<span class="puce orange">${icone(I[k ? "appel" : "mail"], 14)} ${n < 0 ? `Relance en retard de ${pluriel(-n, "jour")}` : "Relancer aujourd'hui"}</span><span class="puce">J+${at.jours}</span>` : `<span class="puce">${icone(I.sablier, 14)} J+${at.jours} · relance ${esc(texteJour(r.echeance, s.aujourdhui))}</span>`,
    }
  }
  if (at) return { a, at, urgence: 20, quoi: "Attendre sa réponse", detail: "Les relances sont faites", puces: `<span class="puce">${icone(I.sablier, 14)} J+${at.jours} · on redemande ${esc(texteJour(at.demanderLe, s.aujourdhui))}</span>` }
  const t = a.prochaine
  const k = a.encours ? a.etapes.indexOf(a.encours) : 0
  const tt = teinte(a.encours?.nom || "", k)
  const n = t?.echeance ? ecartJours(s.aujourdhui, t.echeance) : 99
  return { a, at, urgence: n <= 0 ? 1 : 40 - k, quoi: t?.titre || "Tout est coché", detail: a.encours ? `Étape ${esc(a.encours.nom)}` : "", puces: `<span class="puce ${tt.c}">${icone(I[tt.i], 14)} ${esc(a.encours?.nom || "Prêt")}${a.encours ? " en cours" : ""}</span>${t?.echeance ? `<span class="puce ${n < 0 ? "rouge" : n === 0 ? "citron" : ""}">${esc(Jour(t.echeance, s.aujourdhui))}</span>` : ""}` }
}

function carteProspect(p, s, x) {
  const { a, at } = x
  const noms = a.etapes.map((e) => e.nom)
  const i = a.encours ? noms.indexOf(a.encours.nom) : noms.length
  const urgent = at?.aRelancer || at?.demander
  return `<button class="carte pr-carte ${urgent ? "urgent" : ""}" data-action="projet" data-id="${esc(p.id)}">
    <span class="pr-carte-h"><span class="puce blanche">${esc(at ? "Réponse" : a.encours?.nom || "Prêt")}</span>${p.qui ? avatar(p.qui, "petit") : ""}</span>
    <span><span class="projet-nom">${esc(p.nom)}</span>${sousTitre(s, p) ? `<span class="prospect-lieu">${esc(sousTitre(s, p))}</span>` : ""}</span>
    ${noms.length ? `<span class="pr-frise" aria-hidden="true">${noms.map((n, k) => `<i class="${k < i ? "ok" : k === i ? "ici" : ""}"></i>`).join("")}</span>` : ""}
    <span class="projet-suite"><small>Prochaine chose</small>${esc(x.quoi)}${x.detail ? `<span class="pr-detail">${x.detail}</span>` : ""}</span>
    <span class="puces">${x.puces}</span>
  </button>`
}

export function vueEnProspection(s) {
  const e = s.donnees.espace
  const c = P.chiffres(e, s.aujourdhui)
  const liste = E.projetsActifs(e).filter(P.enProspection).map((p) => [p, etat(s, p)]).sort(([, x], [, y]) => x.urgence - y.urgence)
  return `<div class="stats-projets tuiles-chiffres" aria-label="La prospection, ces 30 derniers jours">
      ${tuile({ couleur: "bleu", nom: "Maquettes envoyées", ico: "envoi", valeur: c.envoyes, detail: "ces 30 derniers jours" })}
      ${tuile({ couleur: "lilas", nom: "Réponses", ico: "message", valeur: c.reponses, detail: c.envoyes ? `sur ${c.envoyes} · ${Math.round((c.reponses / c.envoyes) * 100)} %` : "aucune maquette envoyée" })}
      ${tuile({ couleur: "vert", nom: "Oui", ico: "balle", valeur: c.oui, detail: `${pluriel(c.non, "non", "non")} · ${c.sansReponse} sans réponse` })}
      ${tuile({ couleur: "noir", nom: "À relancer", ico: "mail", valeur: c.aRelancer, detail: c.aDecider ? `et ${pluriel(c.aDecider, "prospect")} à décider` : "aujourd'hui" })}
    </div>
    ${liste.length ? `<div class="cartes">${liste.map(([p, x]) => carteProspect(p, s, x)).join("")}</div>` : `<div class="carte"><div class="titre-carte">Aucun prospect en cours</div><p class="sous">Choisis-en un dans Prospects (« Créer le projet »), ou ajoute celui que vous avez trouvé avec + Ajouter. Il commence par l'étude de son site.</p></div>`}`
}

// ─── Les archives ────────────────────────────────────────────────────────────

/** « Non · pas le budget », « Plus tard · à recontacter le 3 mars », « Sans réponse ». */
export function texteArchive(p) {
  if (p.reponse === "non") return `Non${p.motif ? ` · ${p.motif.toLowerCase()}` : ""}`
  if (p.reponse === "plus tard") return `Plus tard${/^\d{4}-\d\d-\d\d$/.test(p.motif) ? ` · à recontacter le ${dateCourte(p.motif)}` : ""}`
  return p.reponse === "sans réponse" ? "Sans réponse" : "Archivé"
}

export function vueArchives(s) {
  const archives = s.donnees.espace.projets.filter(P.estArchive).sort((a, b) => ((a.reponseLe || "") < (b.reponseLe || "") ? 1 : -1))
  if (!archives.length) return `<div class="carte"><div class="titre-carte">Rien dans les archives</div><p class="sous">Les prospects qui disent non, plus tard, ou qui ne répondent pas arrivent ici, avec la raison. Rien n'est supprimé : on peut les rouvrir.</p></div>`
  const raisons = {}
  for (const p of archives) {
    const r = p.reponse === "non" ? p.motif || "Non" : p.reponse === "plus tard" ? "Plus tard" : "Sans réponse"
    raisons[r] = (raisons[r] || 0) + 1
  }
  return `<div class="grille">
    <div class="col-7 pile"><div class="carte pr-archives">${archives.map((p) => `<div class="pr-arch">
      <button class="pr-arch-nom" data-action="projet" data-id="${esc(p.id)}"><b>${esc(p.nom)}</b><small>${esc(texteArchive(p))}${p.reponseLe ? ` · rangé le ${esc(dateCourte(p.reponseLe))}` : ""}</small></button>
      <button class="bouton petit clair" data-action="pr-rouvrir" data-id="${esc(p.id)}">Rouvrir</button></div>`).join("")}</div></div>
    <div class="col-5 pile"><div class="carte"><div class="surtitre">Pourquoi on perd</div>${Object.entries(raisons).sort((a, b) => b[1] - a[1]).map(([r, n]) => `<div class="pr-raison"><span>${esc(r)}</span><b>${n}</b></div>`).join("")}
      <p class="sous" style="margin-top:12px">« Rouvrir » le remet en prospection, et sa fiche repasse en « Contacté ».</p></div></div>
  </div>`
}

// ─── La page d'un prospect ───────────────────────────────────────────────────

/** Par où faire la deuxième relance : ce qu'on a du prospect. */
function canalRelance(s, p, k) {
  const a = agentDe(s, p)
  if (!k) return a?.relance || E.ficheDe(s.donnees.espace, p.id)?.relance ? "Le message de relance est prêt" : "Un court e-mail : « Avez-vous pu voir la maquette ? »"
  const tel = a?.telephone || /(?:\+\d{2}|0\d)(?:[ .-]?\d){7,11}/.exec(p.contact || "")?.[0]
  const insta = a?.instagram || E.ficheDe(s.donnees.espace, p.id)?.instagram
  return tel ? `Un appel : ${tel}` : insta ? "Un message sur Instagram" : "Un passage sur place, ou un appel"
}

/** La grande carte de l'étape Réponse : depuis quand on attend, les relances, et les sorties. */
export function carteAttente(p, s) {
  const at = P.attente(s.donnees.espace, p, s.aujourdhui)
  if (!at) return ""
  const r = at.prochaine
  const k = r ? RELANCES.indexOf(r.titre) : -1
  const nom = ["première", "deuxième"][k] || "prochaine"
  const n = r?.echeance ? ecartJours(s.aujourdhui, r.echeance) : null
  const titre = phrase(at.demander
    ? `Pas de réponse après ${pluriel(at.relances.length, "relance")}. On archive ?`
    : r && n !== null && n < 0
      ? `La ${nom} relance attend depuis ${pluriel(-n, "jour")}.`
      : r && n === 0
        ? `E-mail envoyé ${ilYa(at.envoiLe, s.aujourdhui)}. C'est le jour de la ${nom} relance.`
        : r
          ? `E-mail envoyé ${ilYa(at.envoiLe, s.aujourdhui)}. ${nom[0].toUpperCase() + nom.slice(1)} relance ${texteJour(r.echeance, s.aujourdhui)}.`
          : `Relances faites. On attend sa réponse jusqu'au ${dateCourte(at.demanderLe)}.`)
  const relance = agentDe(s, p)?.relance || E.ficheDe(s.donnees.espace, p.id)?.relance || ""
  const ligne = (classe, rond, titre, sous, quand) => `<div class="pr-touche ${classe}">${rond}<span class="corps"><b>${titre}</b><small>${sous}</small></span><span class="quand">${quand}</span></div>`
  const lignes = [
    ligne("fait", `<span class="pr-rond">${icone(I.coche, 14)}</span>`, "E-mail avec le lien de la maquette", `Envoyé${at.envoi.faitPar ? ` par ${esc(at.envoi.faitPar)}` : ""}`, esc(dateCourte(at.envoiLe))),
    ...at.relances.map((t, j) => {
      const m = t.echeance ? ecartJours(s.aujourdhui, t.echeance) : null
      const classe = t.faitLe ? "fait" : m !== null && m <= 0 ? "maintenant" : ""
      return ligne(classe, `<button class="pr-rond case-r" data-action="t-cocher" data-id="${esc(t.id)}" aria-label="${t.faitLe ? "Pas encore faite" : "Faite"} : ${esc(t.titre)}">${t.faitLe ? icone(I.coche, 14) : icone(I[j ? "appel" : "mail"], 15)}</button>`, j ? "Deuxième relance" : "Première relance", esc(canalRelance(s, p, j)), t.faitLe ? `Faite ${esc(dateCourte(t.faitLe))}` : t.echeance ? esc(leJour(t.echeance, s.aujourdhui)) : "")
    }),
    ligne(at.demander ? "maintenant" : "", `<span class="pr-rond">${icone(I.drapeau, 14)}</span>`, "On vous demande : on archive ?", `Une semaine après la dernière relance`, esc(at.demander ? "Maintenant" : leJour(at.demanderLe, s.aujourdhui))),
  ].join("")
  return `<div class="carte pr-attente ${at.demander || at.aRelancer ? "chaud" : ""}">
    <span class="pr-sur">${icone(I.sablier, 15)} En attente de sa réponse · J+${at.jours}</span>
    <h3 class="pr-attente-titre">${esc(titre)}</h3>
    <div class="pr-touches">${lignes}</div>
    <div class="rangee">
      ${at.demander ? `<button class="bouton noir" data-action="pr-sans-reponse" data-id="${esc(p.id)}">Archiver : sans réponse</button><button class="bouton clair" data-action="pr-attendre" data-id="${esc(p.id)}">Encore une semaine</button>` : relance && r ? `<button class="bouton noir" data-action="copier" data-texte="${esc(relance)}">${icone(I.copier, 15)} Copier la relance</button>` : ""}
      <button class="bouton" data-action="pr-oui" data-id="${esc(p.id)}">${icone(I.coche, 15)} Il a dit oui</button>
      <button class="bouton clair" data-action="pr-non" data-id="${esc(p.id)}">Il a dit non</button>
      <button class="bouton clair" data-action="pr-plus-tard" data-id="${esc(p.id)}">Plus tard</button>
    </div>
  </div>`
}

/** En haut d'un projet rangé dans les archives : pourquoi, depuis quand, et de quoi le reprendre. */
export function carteArchive(p, s) {
  const quand = p.reponseLe ? `Rangé le ${dateCourte(p.reponseLe)}${p.reponse === "plus tard" && /^\d{4}-\d\d-\d\d$/.test(p.motif) ? `, un rappel arrive le ${dateCourte(p.motif)}` : ""} · ` : ""
  return `<div class="carte pr-bandeau"><span class="pr-rond gros">${icone(I.document, 18)}</span><div><b>Dans les archives · ${esc(texteArchive(p))}</b><p class="sous">${esc(quand)}rien n'est perdu : la maquette, les notes et le temps passé sont là.</p></div><button class="bouton" data-action="pr-rouvrir" data-id="${esc(p.id)}">Rouvrir</button></div>`
}

/** Sous la frise d'un prospect : ce qui arrivera après le oui. */
export const apresLeOui = () => `<p class="pr-apres">Après le oui : ${Object.keys(MODELES.vitrine.etapes).map((n) => `<span class="puce">${esc(n)}</span>`).join("")}</p>`

// ─── Aujourd'hui ─────────────────────────────────────────────────────────────

/** Les prospects sans réponse après toutes les relances : on archive, ou on attend encore ? */
export function carteADecider(s) {
  const e = s.donnees.espace
  const liste = P.aDecider(e, s.aujourdhui)
  if (!liste.length) return ""
  return `<div class="carte pr-decider"><div class="surtitre">Sans réponse<span>${liste.length}</span></div>${liste.map((p) => {
    const at = P.attente(e, p, s.aujourdhui)
    return `<div class="pr-decide"><button class="pr-arch-nom" data-action="projet" data-id="${esc(p.id)}"><b>${esc(p.nom)} n'a pas répondu après ${pluriel(at.relances.length, "relance")}.</b><small>E-mail envoyé il y a ${pluriel(at.jours, "jour")}.</small></button>
      <div class="rangee"><button class="bouton petit noir" data-action="pr-sans-reponse" data-id="${esc(p.id)}">Archiver</button><button class="bouton petit clair" data-action="pr-attendre" data-id="${esc(p.id)}">Encore une semaine</button></div></div>`
  }).join("")}</div>`
}

// ─── Les feuilles : oui, non, plus tard ──────────────────────────────────────

export function feuilleOui(s, p) {
  const f = s.feuille
  return `${teteFeuille("Il a dit oui")}<div class="bloc">
    <p class="pr-grand">Bravo ! On lance le projet.</p>
    <p class="sous">La maquette, les notes et le temps passé restent. Les relances pas faites partent. Choisis la suite :</p>
    <div class="choix-parcours pr-suites">${SUITES.map((k) => `<button type="button" class="parcours-choix ${f.suite === k ? "actif" : ""}" data-action="pr-suite" data-valeur="${k}" aria-pressed="${f.suite === k}"><b>${esc(MODELES[k].nom)}</b><span>${esc(Object.keys(MODELES[k].etapes).join(" · "))}</span><small>${Object.values(MODELES[k].etapes).flat().length} tâches</small></button>`).join("")}</div>
    <label class="etiquette" for="pr-montant">Prix annoncé (€)</label><input class="champ" id="pr-montant" type="number" min="0" step="50" inputmode="numeric" value="${esc(p.montant)}" placeholder="2 400">
    <p class="sous" style="margin-top:10px">${agentDe(s, p) ? "Sa fiche passe en « RDV ». " : ""}Il entre dans le CA potentiel.</p>
    <button class="bouton noir" data-action="pr-lancer" data-id="${esc(p.id)}" style="width:100%;margin-top:16px">Lancer le projet</button></div>`
}

export function feuilleNon(s, p) {
  const f = s.feuille
  const avant = !P.attente(s.donnees.espace, p, s.aujourdhui)
  return `${teteFeuille(avant ? "Ranger dans les archives" : "Il a dit non")}<div class="bloc">
    <p class="pr-grand">${avant ? "On le met de côté ?" : "Dommage. Pourquoi ?"}</p>
    <p class="sous">Un toucher suffit. Ça aidera à voir ce qui bloque.</p>
    <div class="pr-choix">${MOTIFS.filter((m) => avant || m !== "On laisse tomber").map((m) => `<button type="button" data-action="pr-motif" data-valeur="${esc(m)}" class="${f.motif === m ? "actif" : ""}" aria-pressed="${f.motif === m}">${esc(m)}</button>`).join("")}</div>
    <p class="sous">Il part dans les archives${agentDe(s, p) ? ", sa fiche passe en « Perdu » : l'agent ne le proposera plus" : ""}. Tu pourras le rouvrir.</p>
    <button class="bouton noir" data-action="pr-archiver" data-id="${esc(p.id)}" style="width:100%;margin-top:16px">Ranger dans les archives</button></div>`
}

export function feuillePlusTard(s, p) {
  const f = s.feuille
  const choix = [[1, "Dans 1 mois"], [3, "Dans 3 mois"], [6, "Dans 6 mois"]].map(([m, nom]) => [plusJours(s.aujourdhui, Math.round(m * 30.4)), nom])
  return `${teteFeuille("Plus tard")}<div class="bloc">
    <p class="pr-grand">On le recontacte quand ?</p>
    <p class="sous">Pour « pas maintenant, revenez vers moi en mars ». Il part dans les archives, et un rappel arrive à la date choisie.</p>
    <div class="pr-choix">${choix.map(([d, nom]) => `<button type="button" data-action="pr-quand" data-valeur="${d}" class="${f.date === d ? "actif" : ""}" aria-pressed="${f.date === d}">${nom}</button>`).join("")}</div>
    <label class="etiquette" for="pr-date">Ou une date</label><input class="champ" id="pr-date" type="date" min="${s.aujourdhui}" value="${esc(f.date)}">
    <button class="bouton noir" data-action="pr-ranger-plus-tard" data-id="${esc(p.id)}" style="width:100%;margin-top:16px">Ranger avec un rappel</button></div>`
}
