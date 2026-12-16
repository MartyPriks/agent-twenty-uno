// Les actions du temps : lancer, arrêter, mettre en pause, rattraper un oubli, corriger, le mode focus et l'export.
// Une séance s'écrit comme le reste (src/espace.js) : tout de suite à l'écran, puis dans le tableau.

import * as E from "./espace.js"
import { dateCourte, euros } from "./outils.js"
import * as T from "./temps.js"
import { titreDe, vueFocus } from "./vues-temps.js"

const $ = (sel) => document.querySelector(sel)
const MAIN = "Ajouté à la main"

export function actionsTemps({ s, rendre, rendreFiche, toast, aller, agir }) {
  const espace = () => s.donnees?.espace
  const tache = (id) => (id ? espace().taches.find((t) => t.id === id) : null)
  const projet = (id) => (id ? espace().projets.find((p) => p.id === id) : null)
  const moi = () => T.enCours(espace(), s.moi)
  const fermerFeuille = () => {
    s.feuille = null
    rendreFiche()
  }
  /** Cocher une tâche depuis le timer, comme si on touchait sa case. */
  const cocher = (id) => agir("t-cocher", { dataset: { id }, getBoundingClientRect: () => ({ left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 }) })

  function demarrer({ projet: p = "", tache: t = "" }, cumul = 0) {
    const id = E.nouvelId("temps")
    E.ecrire("temps", id, { projet: p, tache: t, qui: s.moi, debut: new Date().toISOString(), fin: "", note: "" })
    T.garderSession({ projet: p, tache: t, cumul, pause: false, entree: id })
  }
  /** Ferme une séance (arrondie si c'est réglé). Moins d'une minute : elle n'est pas gardée. Renvoie sa durée. */
  function fermer(x, { fin = Date.now(), arrondir = true } = {}) {
    let duree = fin - Date.parse(x.debut)
    const pas = T.reglages().arrondi
    if (arrondir && pas) duree = Math.max(pas, Math.round(duree / T.MIN / pas) * pas) * T.MIN
    if (duree < T.MIN) {
      E.supprimer("temps", x.id)
      return 0
    }
    E.ecrire("temps", x.id, { fin: new Date(Date.parse(x.debut) + duree).toISOString() })
    return duree
  }

  function lancer({ projet: p = "", tache: t = "" }) {
    if (!espace()) return
    if (t && !p) p = tache(t)?.projet || ""
    const x = moi()
    // Toucher le ▶ de ce qui tourne déjà, c'est l'arrêter.
    if (x && x.tache === t && x.projet === p) return arreter()
    let avant = 0
    if (x) avant = fermer(x) + T.cumulDe(x)
    demarrer({ projet: p, tache: t })
    if (s.feuille?.genre === "temps-lancer") s.feuille = null
    rendreFiche()
    rendre()
    const quoi = t ? `« ${tache(t)?.titre || ""} »` : projet(p)?.nom || "le projet"
    toast(avant ? `${T.hm(avant)} gardées. C'est parti sur ${quoi}` : `C'est parti : ${quoi}`)
  }

  function arreter() {
    const x = moi()
    const ses = T.session()
    fermerFocus()
    if (!x) {
      if (!ses?.pause) return
      T.garderSession(null)
      rendre()
      return toast(`Timer arrêté · ${T.hm(ses.cumul)}`)
    }
    const d = fermer(x) + T.cumulDe(x)
    T.garderSession(null)
    rendre()
    if (!d) return toast("Moins d'une minute : pas compté.")
    const t = tache(x.tache)
    toast(`${T.hm(d)} sur ${t ? `« ${t.titre} »` : projet(x.projet)?.nom || "le projet"}`, t && !t.faitLe ? { nom: "Cocher", faire: () => cocher(t.id) } : undefined)
  }

  function pause() {
    const x = moi()
    if (!x) return
    const cumul = fermer(x, { arrondir: false }) + T.cumulDe(x)
    T.garderSession({ projet: x.projet, tache: x.tache, cumul, pause: true })
    rendre()
  }
  function reprendre() {
    const ses = T.session()
    if (!ses?.pause) return
    demarrer({ projet: ses.projet, tache: ses.tache }, ses.cumul)
    rendre()
  }

  // ─── Avant et après une tâche cochée ───

  /** Je coche la tâche sur laquelle mon timer tourne : il s'arrête. Renvoie le temps de la séance. */
  function avantCocher(t) {
    const x = moi()
    if (!x || x.tache !== t.id) return 0
    fermerFocus()
    const d = fermer(x) + T.cumulDe(x)
    T.garderSession(null)
    return d
  }
  /** Une tâche cochée sans aucun temps : on demande combien ça a pris (si c'est réglé). */
  function apresCocher(t) {
    const p = projet(t.projet)
    if (!T.suivi(p) || !T.reglages().demander || T.deTache(espace(), t.id).length) return
    s.fiche = null
    s.feuille = { genre: "temps-combien", id: t.id }
    rendreFiche()
  }
  function ajouterMinutes(t, minutes) {
    if (!minutes || minutes > 24 * 60) return toast("Écris une durée, par exemple 1 h 15")
    const fin = Date.now()
    E.ecrire("temps", E.nouvelId("temps"), { projet: t.projet, tache: t.id, qui: s.moi, debut: new Date(fin - minutes * T.MIN).toISOString(), fin: new Date(fin).toISOString(), note: MAIN })
    fermerFeuille()
    rendre()
    toast(`${T.hm(minutes * T.MIN)} ajoutées à « ${t.titre} »`)
  }

  // ─── Le timer oublié ───

  const CLE_OUBLI = "agent-temps-oubli"
  /** Le timer tourne depuis plus longtemps que réglé : on demande une fois l'heure de fin. */
  function verifierOubli() {
    if (!espace() || s.feuille || s.fiche || document.hidden) return
    const x = moi()
    if (!x || T.duree(x) < T.reglages().prevenir * T.H || localStorage.getItem(CLE_OUBLI) === x.id) return
    localStorage.setItem(CLE_OUBLI, x.id)
    s.feuille = { genre: "temps-oubli", id: x.id }
    rendreFiche()
  }

  // ─── Le mode focus ───

  let focus = null // { phase: travail, pause, reprise ou fini ; fin : l'heure de fin du compte à rebours ; session ; total }
  let verrou = null
  let audio = null
  const garderEcran = async () => {
    try {
      verrou = await navigator.wakeLock?.request("screen")
    } catch {}
  }
  document.addEventListener("visibilitychange", () => focus && !document.hidden && garderEcran())
  function sonner() {
    if (!T.reglages().son || !audio) return
    const t0 = audio.currentTime
    ;[[0, 784], [0.28, 784], [0.56, 1046]].forEach(([d, f]) => {
      const o = audio.createOscillator()
      const g = audio.createGain()
      o.frequency.value = f
      o.connect(g)
      g.connect(audio.destination)
      g.gain.setValueAtTime(0.0001, t0 + d)
      g.gain.exponentialRampToValueAtTime(0.25, t0 + d + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.24)
      o.start(t0 + d)
      o.stop(t0 + d + 0.26)
    })
  }
  function dessinerFocus() {
    let hote = document.getElementById("focus")
    if (!focus) {
      hote?.remove()
      document.body.classList.remove("en-focus")
      return
    }
    if (!hote) {
      hote = document.createElement("div")
      hote.id = "focus"
      hote.className = "tm-focus"
      hote.setAttribute("role", "dialog")
      hote.setAttribute("aria-modal", "true")
      hote.setAttribute("aria-label", "Mode focus")
      document.body.append(hote)
    }
    hote.className = `tm-focus ${focus.phase}`
    hote.innerHTML = vueFocus(s, focus)
    document.body.classList.add("en-focus")
  }
  function ouvrirFocus() {
    if (!moi()) {
      if (!T.session()?.pause) return toast("Lance d'abord le timer sur une tâche")
      reprendre()
    }
    try {
      audio ||= new AudioContext()
      audio.resume()
    } catch {}
    focus = { phase: "travail", fin: Date.now() + T.reglages().focus * T.MIN, session: 1, total: T.reglages().sessions }
    garderEcran()
    dessinerFocus()
  }
  function fermerFocus() {
    if (!focus) return
    focus = null
    verrou?.release?.().catch?.(() => {})
    verrou = null
    dessinerFocus()
  }
  function prendrePause() {
    pause()
    focus = { ...focus, phase: "pause", fin: Date.now() + T.reglages().pause * T.MIN }
    dessinerFocus()
  }
  /** Chaque seconde : le compte à rebours, et le passage à la pause ou au travail. */
  function ticFocus() {
    if (!focus) return
    const reste = focus.fin - Date.now()
    if (reste > 0 || focus.phase === "reprise" || focus.phase === "fini") {
      const el = document.getElementById("tm-focus-reste")
      if (el) el.textContent = T.chrono(reste)
      const m = document.getElementById("tm-focus-min")
      if (m) m.textContent = String(Math.ceil(reste / T.MIN))
      return
    }
    sonner()
    if (focus.phase === "travail" && focus.session < focus.total) return prendrePause()
    if (focus.phase === "travail") focus = { ...focus, phase: "fini" }
    else if (focus.phase === "pause") focus = { ...focus, phase: "reprise" }
    dessinerFocus()
  }
  document.addEventListener("keydown", (e) => e.key === "Escape" && focus && fermerFocus())

  // ─── Corriger, ajouter, exporter ───

  function enregistrerSeance(form) {
    const f = s.feuille
    const x = form.dataset.id ? espace().temps.find((y) => y.id === form.dataset.id) : null
    const jour = $("#tm-jour").value
    const de = $("#tm-de").value
    const a = $("#tm-a")?.value || ""
    if (!jour || !de) return toast("Choisis le jour et l'heure de début")
    if (jour > s.aujourdhui) return toast("Ce jour n'est pas encore arrivé")
    const debut = Date.parse(T.instant(jour, de))
    let fin = 0
    if (!x || x.fin) {
      if (!a) return toast("Choisis l'heure de fin")
      fin = Date.parse(T.instant(jour, a))
      if (fin <= debut) fin += 86_400_000 // après minuit
      if (fin - debut > 16 * T.H) return toast("Plus de 16 h d'affilée ? Vérifie les heures")
    } else if (debut > Date.now()) return toast("Le début ne peut pas être dans le futur")
    const valeurs = { projet: $("#tm-projet").value, tache: $("#tm-tache")?.value || "", qui: f.qui || x?.qui || s.moi, debut: new Date(debut).toISOString(), note: $("#tm-note").value.trim() }
    if (fin) valeurs.fin = new Date(fin).toISOString()
    if (!valeurs.note && !x) valeurs.note = MAIN
    if (!valeurs.note && x?.note === MAIN) valeurs.note = MAIN
    E.ecrire("temps", x?.id || E.nouvelId("temps"), valeurs)
    fermerFeuille()
    rendre()
    toast(x ? "Temps corrigé" : `${T.hm(fin - debut)} ajoutées`)
  }

  /** Les séances terminées d'un projet sur la période affichée, de la plus ancienne à la plus récente. */
  function seancesFacture(id) {
    const per = document.querySelector(".tm-outils .ag-nav b")?.textContent || ""
    const l = espace().temps.filter((x) => x.projet === id && x.fin)
    const [de, a] = periodeAffichee()
    return { per, l: l.filter((x) => T.jourDe(x.debut) >= de && T.jourDe(x.debut) <= a).sort((x, y) => (x.debut < y.debut ? -1 : 1)) }
  }
  function periodeAffichee() {
    const el = document.querySelector("[data-periode]")
    return el ? el.dataset.periode.split("|") : ["0000-00-00", "9999-99-99"]
  }
  function recap(id) {
    const p = projet(id)
    const { per, l } = seancesFacture(id)
    const taux = Number(p.tauxHeure) || 0
    const passe = T.total(l)
    return [`${p.nom} · ${per}`, "", ...l.map((x) => `${dateCourte(T.jourDe(x.debut))} · ${titreDe(s, x)} · ${T.hm(T.duree(x))}`), "", `Total : ${T.hm(passe)}${taux ? ` · ${euros((passe / T.H) * taux)} (${taux} €/h)` : ""}`].join("\n")
  }
  function csv(id) {
    const p = projet(id)
    const { l } = seancesFacture(id)
    const taux = Number(p.tauxHeure) || 0
    const cellule = (v) => `"${String(v).replace(/"/g, '""')}"`
    const nombre = (n) => n.toFixed(2).replace(".", ",")
    const lignes = [["Date", "Tâche", "Qui", "Début", "Fin", "Durée (h)", "Montant (€)"], ...l.map((x) => {
      const h = T.duree(x) / T.H
      return [T.jourDe(x.debut), titreDe(s, x), x.qui, T.heure(x.debut), T.heure(x.fin), nombre(h), taux ? nombre(h * taux) : ""]
    })]
    const texte = "﻿" + lignes.map((r) => r.map(cellule).join(";")).join("\r\n")
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([texte], { type: "text/csv;charset=utf-8" }))
    a.download = `temps-${p.nom.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.csv`
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  const actions = {
    "tm-lancer": (el) => lancer({ projet: el.dataset.projet || "", tache: el.dataset.tache || "" }),
    "tm-arreter": () => arreter(),
    "tm-pause": () => pause(),
    "tm-reprendre": () => reprendre(),
    "tm-choisir"() {
      if (!espace()) return
      s.fiche = null
      s.feuille = { genre: "temps-lancer" }
      rendreFiche()
    },
    "tm-ajouter"(el) {
      if (!espace()) return
      s.fiche = null
      s.feuille = { genre: "temps-seance", projet: el.dataset.projet ?? (s.vue === "projet" ? s.projet : ""), tache: el.dataset.tache || "", qui: s.moi }
      rendreFiche()
    },
    "tm-modifier"(el) {
      s.fiche = null
      s.feuille = { genre: "temps-seance", id: el.dataset.id }
      rendreFiche()
    },
    "tm-f"(el) {
      s.feuille[el.dataset.cle] = el.dataset.valeur
      rendreFiche()
    },
    "tm-supprimer"(el) {
      const x = espace().temps.find((y) => y.id === el.dataset.id)
      if (!x) return
      const copie = { ...x }
      if (!x.fin && x.qui === s.moi) T.garderSession(null)
      E.supprimer("temps", x.id)
      fermerFeuille()
      rendre()
      toast("Temps effacé", { nom: "Annuler", faire: () => (E.restaurer("temps", copie), rendre()) })
    },
    "tm-combien"(el) {
      const t = tache(s.feuille?.id)
      if (t) ajouterMinutes(t, Number(el.dataset.valeur))
    },
    "tm-oubli"() {
      const x = moi()
      if (!x) return
      s.fiche = null
      s.feuille = { genre: "temps-oubli", id: x.id }
      rendreFiche()
    },
    "tm-regle"(el) {
      const v = el.dataset.valeur
      T.regler(el.dataset.cle, ["demander", "son", "voirAutre"].includes(el.dataset.cle) ? v === "1" : Number(v))
      if (s.feuille?.genre === "temps-combien") {
        fermerFeuille()
        toast("C'est noté. Ça se rallume dans les réglages de la page Temps.")
      } else rendreFiche()
      rendre()
    },
    "tm-periode"(el) {
      s.tempsPeriode = el.dataset.valeur
      s.tempsDecalage = 0
      localStorage.setItem("agent-temps-periode", s.tempsPeriode)
      rendre()
    },
    "tm-qui"(el) {
      s.tempsQui = el.dataset.valeur
      rendre()
    },
    "tm-nav"(el) {
      const v = Number(el.dataset.valeur)
      s.tempsDecalage = v ? Math.min(0, (s.tempsDecalage || 0) + v) : 0
      rendre()
    },
    "tm-jour"(el) {
      document.getElementById(`tm-j-${el.dataset.date}`)?.scrollIntoView({ behavior: "smooth", block: "center" })
    },
    async "tm-copier"(el) {
      try {
        await navigator.clipboard.writeText(recap(el.dataset.id))
        toast("Récap copié : colle-le dans ta facture ou ton e-mail")
      } catch {
        toast("Copie impossible sur cet appareil")
      }
    },
    "tm-csv": (el) => csv(el.dataset.id),
    "tm-focus": () => ouvrirFocus(),
    "tm-focus-quitter": () => fermerFocus(),
    "tm-focus-pause": () => focus && prendrePause(),
    "tm-focus-reprendre"() {
      if (!focus) return
      reprendre()
      focus = { ...focus, phase: "travail", fin: Date.now() + T.reglages().focus * T.MIN, session: Math.min(focus.total, focus.session + 1) }
      dessinerFocus()
    },
    "tm-focus-encore"() {
      if (!focus) return
      focus = { ...focus, phase: "travail", fin: Date.now() + T.reglages().focus * T.MIN, session: focus.session + 1, total: focus.total + 1 }
      dessinerFocus()
    },
    "tm-focus-terminer"() {
      const x = moi() || T.session()
      if (x?.tache) cocher(x.tache)
      else arreter()
      fermerFocus()
    },
  }

  document.addEventListener("submit", (e) => {
    const form = e.target
    if (form.dataset.form === "tm-seance") {
      e.preventDefault()
      enregistrerSeance(form)
    }
    if (form.dataset.form === "tm-combien") {
      e.preventDefault()
      const t = tache(s.feuille?.id)
      if (t) ajouterMinutes(t, T.lireDuree($("#tm-combien-autre").value))
    }
    if (form.dataset.form === "tm-oubli") {
      e.preventDefault()
      const x = espace().temps.find((y) => y.id === form.dataset.id && !y.fin)
      const fin = Date.parse($("#tm-oubli-fin").value)
      if (!x) return fermerFeuille()
      if (!(fin > Date.parse(x.debut)) || fin > Date.now() + T.MIN) return toast("Choisis une heure entre le lancement et maintenant")
      const d = fermer(x, { fin, arrondir: false }) + T.cumulDe(x)
      T.garderSession(null)
      fermerFocus()
      fermerFeuille()
      rendre()
      toast(`Arrêté : ${T.hm(d)} gardées`)
    }
  })
  // Dans la feuille « Ajouter du temps », changer de projet change la liste des tâches.
  document.addEventListener("change", (e) => {
    const champ = e.target.dataset?.tm
    if (!champ || !s.feuille) return
    s.feuille[champ] = e.target.value
    if (champ === "projet") s.feuille.tache = ""
    rendreFiche()
  })

  /** Chaque seconde (depuis main.js). */
  function tic() {
    ticFocus()
  }

  return { actions, avantCocher, apresCocher, verifierOubli, tic, fermerFocus, enFocus: () => Boolean(focus), dessinerFocus }
}
