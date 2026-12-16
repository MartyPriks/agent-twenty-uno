// Les actions de la prospection : les onglets de la page Projets, les sorties (oui, non, plus tard, sans réponse),
// rouvrir, remettre en prospection, et ce qui bouge quand on coche l'e-mail ou une relance.
// Chaque sortie se rattrape : « Annuler » remet le projet, ses tâches et la fiche du prospect comme avant.

import * as api from "./api.js"
import * as E from "./espace.js"
import { dateCourte, plusJours } from "./outils.js"
import { RELANCES, TACHE_ENVOI } from "./parcours.js"
import * as P from "./prospection.js"

export function actionsProspection({ s, rendre, rendreFiche, toast, aller, modifierProspect }) {
  const espace = () => s.donnees.espace
  const projet = (id) => espace().projets.find((x) => x.id === id)
  const agentDe = (p) => p?.prospect && s.donnees.prospects.find((x) => x.id === p.prospect)

  /** Fait le changement, puis propose « Annuler » : projet, tâches et statut du prospect reviennent comme avant. */
  function avecAnnuler(p, message, faire, statut) {
    const ph = P.photo(espace(), [p.id])
    const agent = agentDe(p)
    const statutAvant = agent?.statut
    faire()
    if (agent && statut && agent.statut !== statut && !["Signé", "Ne plus contacter"].includes(agent.statut)) modifierProspect(agent.id, { statut })
    s.feuille = null
    rendre()
    toast(message, {
      nom: "Annuler",
      faire() {
        P.revenir(espace(), ph)
        if (agent && agentDe(p)?.statut !== statutAvant) modifierProspect(agent.id, { statut: statutAvant })
        rendre()
      },
    })
  }

  const actions = {
    "projets-onglet"(el) {
      s.projetsOnglet = el.dataset.valeur
      localStorage.setItem("agent-projets-onglet", s.projetsOnglet)
      rendre()
    },

    // Il a dit oui : on choisit la suite (vitrine ou boutique) et le prix, puis le vrai projet démarre.
    "pr-oui"(el) {
      const p = projet(el.dataset.id)
      if (!p) return
      s.fiche = null
      s.feuille = { genre: "pr-oui", id: p.id, suite: P.suiteDevinee(espace(), p, s.donnees.prospects) }
      rendreFiche()
    },
    "pr-suite"(el) {
      s.feuille.suite = el.dataset.valeur
      rendreFiche()
    },
    "pr-lancer"(el) {
      const p = projet(el.dataset.id)
      if (!p) return
      const montant = document.querySelector("#pr-montant")?.value.trim()
      const suite = s.feuille?.suite || "vitrine"
      avecAnnuler(p, `C'est parti ! ${p.nom} passe dans les projets.`, () => P.oui(espace(), p, suite, s.aujourdhui, montant === p.montant ? undefined : montant), "RDV")
      s.projetsOnglet = "projets"
      localStorage.setItem("agent-projets-onglet", s.projetsOnglet)
    },

    // Il a dit non (ou on le met de côté) : une raison en un toucher, puis les archives.
    "pr-non"(el) {
      const p = projet(el.dataset.id)
      if (!p) return
      s.fiche = null
      s.feuille = { genre: "pr-non", id: p.id, motif: "" }
      rendreFiche()
    },
    "pr-motif"(el) {
      s.feuille.motif = s.feuille.motif === el.dataset.valeur ? "" : el.dataset.valeur
      rendreFiche()
    },
    "pr-archiver"(el) {
      const p = projet(el.dataset.id)
      if (!p) return
      const motif = s.feuille?.motif || ""
      avecAnnuler(p, `Dans les archives : ${p.nom}`, () => P.ranger(p, "non", motif, s.aujourdhui), "Perdu")
    },

    // Plus tard : les archives, et un rappel à la date choisie.
    "pr-plus-tard"(el) {
      const p = projet(el.dataset.id)
      if (!p) return
      s.fiche = null
      s.feuille = { genre: "pr-plus-tard", id: p.id, date: plusJours(s.aujourdhui, 91) }
      rendreFiche()
    },
    "pr-quand"(el) {
      s.feuille.date = el.dataset.valeur
      rendreFiche()
    },
    async "pr-ranger-plus-tard"(el) {
      const p = projet(el.dataset.id)
      if (!p) return
      const date = document.querySelector("#pr-date")?.value || s.feuille?.date
      if (!date || date <= s.aujourdhui) return toast("Choisis une date à venir")
      avecAnnuler(p, `Dans les archives : ${p.nom}, rappel le ${dateCourte(date)}`, () => P.ranger(p, "plus tard", date, s.aujourdhui), "Perdu")
      try {
        s.donnees.rappels = await api.enregistrerRappel({ titre: `Recontacter ${p.nom}`, echeance: date, prevenir: 3, note: "Il avait dit « plus tard ». Sa fiche est dans Projets › Archives." }, s.moi)
        rendre()
      } catch (e) {
        toast(`Le rappel n'est pas enregistré : ${e.message}`)
      }
    },

    // Après les deux relances sans réponse : on archive, ou on attend encore une semaine.
    "pr-sans-reponse"(el) {
      const p = projet(el.dataset.id)
      if (p) avecAnnuler(p, `Dans les archives, sans réponse : ${p.nom}`, () => P.ranger(p, "sans réponse", "", s.aujourdhui), "Perdu")
    },
    "pr-attendre"(el) {
      const p = projet(el.dataset.id)
      if (p) avecAnnuler(p, `On redemande dans une semaine pour ${p.nom}.`, () => P.attendre(p, s.aujourdhui))
    },

    "pr-rouvrir"(el) {
      const p = projet(el.dataset.id)
      if (!p) return
      avecAnnuler(p, `De retour en prospection : ${p.nom}`, () => P.rouvrir(espace(), p, s.aujourdhui, s.moi), "Contacté")
      s.projetsOnglet = "prospection"
      localStorage.setItem("agent-projets-onglet", s.projetsOnglet)
    },
    "pr-convertir"(el) {
      const p = projet(el.dataset.id)
      if (!p || !confirm(`Remettre ${p.nom} en prospection ?\n\nIl prend les étapes Étude, Maquette, Prise de contact et Réponse. Ce qui est fait reste coché.`)) return
      avecAnnuler(p, `En prospection : ${p.nom}`, () => P.convertir(espace(), p, `a remis ${p.nom} en prospection`))
    },
  }

  /** Cocher l'e-mail lance l'attente (les relances prennent leur date) ; cocher une relance fait avancer la fiche. */
  function apresCocher(t, fait) {
    const p = t.projet && projet(t.projet)
    if (!fait || !P.enProspection(p)) return ""
    const agent = agentDe(p)
    if (t.titre === TACHE_ENVOI) {
      P.poserRelances(espace(), p, s.aujourdhui, s.moi)
      if (agent && agent.statut === "À voir") modifierProspect(agent.id, { statut: "Contacté", qui: agent.qui || s.moi })
      const r = P.attente(espace(), p, s.aujourdhui)?.prochaine
      return r?.echeance ? `E-mail parti ! Première relance le ${dateCourte(r.echeance)}` : "E-mail parti !"
    }
    if (RELANCES.includes(t.titre)) {
      if (agent && ["À voir", "Contacté"].includes(agent.statut)) modifierProspect(agent.id, { statut: "Relancé" })
      return P.attente(espace(), p, s.aujourdhui)?.prochaine ? "Relance faite." : "Relances faites. On attend sa réponse une semaine."
    }
    return ""
  }

  /** Une fois par session : les projets d'avant qui sont encore des prospects passent en prospection, avec « Annuler ». */
  let dejaVu = false
  function convertirAuto() {
    if (dejaVu || !s.donnees?.espace) return
    dejaVu = true
    const liste = P.aConvertir(espace(), s.donnees.prospects)
    if (!liste.length) return
    const ph = P.photo(espace(), liste.map((p) => p.id))
    for (const p of liste) P.convertir(espace(), p, `a remis ${p.nom} en prospection (pas encore de oui)`)
    rendre()
    const noms = liste.map((p) => p.nom)
    toast(`${noms.length > 1 ? `${noms.slice(0, -1).join(", ")} et ${noms.at(-1)} passent` : `${noms[0]} passe`} en prospection : pas encore de oui.`, {
      nom: "Annuler",
      faire() {
        P.revenir(espace(), ph)
        rendre()
      },
    })
  }

  return { actions, apresCocher, convertirAuto }
}
