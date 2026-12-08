// Les actions de l'espace de travail : tâches, projets, notes, agenda, relais, ajout rapide, recherche.

import * as api from "./api.js"
import { pluieDeBillets } from "./billets.js"
import { projetDepuisProspect } from "./calculs.js"
import { Editeur } from "./editeur.js"
import * as E from "./espace.js"
import { dateCourte, esc, euros } from "./outils.js"
import { ajoutCompris, ajoutLu, brouillonRelais, listeNotes, resultats } from "./vues-espace.js"

const $ = (sel) => document.querySelector(sel)

export function actionsEspace({ s, rendre, rendreFiche, toast, aller, mascotte }) {
  const espace = () => s.donnees.espace
  const trouver = (table, id) => espace()[table].find((x) => x.id === id)
  const prospect = (id) => s.donnees.prospects.find((x) => x.id === id)
  let editeur = null
  let minuteurNote = 0
  let noteModifiee = null // les changements tapés, pas encore confiés à la file d'envoi
  const tracees = new Set() // une seule ligne dans le fil par note et par session

  // ─── La note ouverte ───

  function etatNote() {
    const el = $("#note-etat")
    if (el) el.textContent = noteModifiee || E.enAttente() ? "Enregistrement…" : "Enregistré"
  }
  function enregistrerNote() {
    clearTimeout(minuteurNote)
    if (!noteModifiee) return
    const { id, valeurs } = noteModifiee
    noteModifiee = null
    const n = trouver("notes", id)
    if (!n) return
    const titre = valeurs.titre ?? n.titre
    const trace = tracees.has(id) ? "" : `a modifié la note « ${titre || "Sans titre"} »`
    tracees.add(id)
    E.ecrire("notes", id, valeurs, { trace })
    const liste = $("#liste-notes")
    if (liste) liste.innerHTML = listeNotes(s)
    etatNote()
  }
  function noter(valeurs) {
    noteModifiee = { id: s.note, valeurs: { ...(noteModifiee?.id === s.note ? noteModifiee.valeurs : {}), ...valeurs } }
    etatNote()
    clearTimeout(minuteurNote)
    minuteurNote = setTimeout(enregistrerNote, 900)
  }
  function liensNote(texte) {
    const el = $("#note-liens")
    if (!el) return
    const urls = [...new Set(String(texte).match(/https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)]/g) || [])].slice(0, 12)
    el.innerHTML = urls.map((u) => `<a class="puce bleu" href="${esc(u)}" target="_blank" rel="noopener">${esc(u.replace(/^https?:\/\/(www\.)?/, "").slice(0, 46))}</a>`).join("")
  }
  /** Après chaque affichage de l'écran Notes. */
  function monterEditeur() {
    const slot = $("#editeur-slot")
    const n = slot && trouver("notes", s.note)
    if (!n) return (editeur = null)
    editeur = new Editeur(slot, {
      texte: n.texte,
      surChange(texte) {
        noter({ texte })
        liensNote(texte)
      },
    })
    liensNote(n.texte)
    etatNote()
  }
  /** L'écran Notes est ouvert sur une note : on ne touche pas à ce qui est en train d'être écrit. */
  function rafraichirNote() {
    const n = trouver("notes", s.note)
    if (!n || $(".note-page")?.dataset.note !== n.id) return false
    $("#liste-notes").innerHTML = listeNotes(s)
    if (!noteModifiee) {
      if (editeur && editeur.lire() !== n.texte && !E.enAttente()) editeur.remplacer(n.texte)
      const titre = $("#note-titre")
      if (titre && document.activeElement !== titre) titre.value = n.titre || ""
      liensNote(n.texte)
    }
    etatNote()
    return true
  }
  /** Une note ouverte puis laissée vide ne traîne pas dans la liste. */
  function quitterNote() {
    enregistrerNote()
    const n = s.note && espace() && trouver("notes", s.note)
    if (!n || n.titre || n.texte?.trim()) return
    E.supprimer("notes", n.id, "")
    s.note = ""
  }
  function ouvrirNote(id, focus) {
    if (id !== s.note) quitterNote()
    s.note = id
    aller("notes")
    if (focus) $("#note-titre")?.focus()
  }
  function conflit(autreVersion, mienne) {
    // Les deux versions restent : celle de l'autre dans la note, la mienne dans une copie.
    if (mienne.texte === undefined) return
    const id = E.nouvelId("notes")
    E.ecrire("notes", id, { titre: `${mienne.titre || autreVersion.titre || "Sans titre"} (version de ${s.moi})`, texte: mienne.texte, projet: autreVersion.projet })
    toast(`${E.autre(s.moi)} a modifié la même note. Ta version est gardée à côté.`)
    if (s.vue === "notes") rendre()
  }

  // ─── Changer une valeur, avec la bonne phrase pour l'autre ───

  function regler(table, id, col, valeur) {
    const o = trouver(table, id)
    if (!o || (o[col] || "") === valeur) return
    const v = { [col]: valeur }
    let trace = ""
    const lui = E.autre(s.moi)
    if (table === "projets" && col === "balle") {
      v.balleDepuis = s.aujourdhui
      trace = valeur === s.moi ? `a pris la balle sur ${o.nom}` : `a passé la balle ${valeur === "Client" ? "au client" : `à ${valeur}`} sur ${o.nom}`
    }
    if (table === "projets" && col === "encaisse" && Number(valeur) > Number(o.encaisse || 0)) trace = `a noté ${euros(Number(valeur) - Number(o.encaisse || 0))} encaissés sur ${o.nom}`
    if (table === "projets" && col === "nom" && !valeur.trim()) return rendre()
    const relie = table === "projets" && col === "prospect" && prospect(valeur)
    if (table === "projets" && col === "prospect") {
      // La fiche complète ce qui est vide et remplace ce qui venait de l'ancien prospect, sans toucher à ce que vous avez écrit.
      const [avant, apres] = [prospect(o.prospect), relie].map((x) => (x ? projetDepuisProspect(x) : {}))
      for (const c of ["client", "montant", "contact"]) if (!o[c] || o[c] === avant[c]) v[c] = apres[c] || ""
      if (relie) trace = `a relié ${o.nom} au prospect ${relie.nom}`
    }
    if (table === "taches" && col === "titre" && !valeur.trim()) return rendre()
    if (table === "agenda" && col === "date" && !valeur) return rendre()
    if (table === "taches" && col === "qui" && valeur === lui) trace = `a confié « ${o.titre} » à ${lui}`
    if (table === "taches" && col === "projet") v.etape = ""
    if (table === "agenda" && (col === "date" || col === "debut")) trace = `a déplacé « ${o.titre} » au ${dateCourte(col === "date" ? valeur : o.date)}${(col === "debut" ? valeur : o.debut) ? ` à ${col === "debut" ? valeur : o.debut}` : ""}`
    E.ecrire(table, id, v, { trace })
    rendre()
    if (relie) toast("Prospect relié au projet")
    if (table === "projets" && col === "balle") toast(valeur === "Client" ? "La balle est chez le client. Rappel dans 5 jours s'il ne répond pas." : valeur === s.moi ? "À toi de jouer." : `${valeur} le verra en ouvrant l'app.`)
  }

  /** La fiche d'un prospect : enregistrée pendant qu'on écrit, sans redessiner le formulaire sous les doigts. */
  let minuteurFiche = 0
  let champFiche = null
  function enregistrerFiche() {
    clearTimeout(minuteurFiche)
    const el = champFiche
    champFiche = null
    const p = el && espace().projets.find((x) => E.idFiche(x.id) === el.dataset.id)
    if (p && (E.ficheDe(espace(), p.id)?.[el.dataset.col] || "") !== el.value) E.ecrireFiche(espace(), p, { [el.dataset.col]: el.value })
  }

  function creerTache({ titre, qui = "", date = "", projet = "", etape = "" }) {
    if (!titre) return toast("Écris d'abord ce qu'il faut faire")
    const ordre = projet && etape ? Math.max(0, ...E.tachesDe(espace(), projet).filter((t) => t.etape === etape).map((t) => Number(t.ordre) || 0)) + 0.1 : ""
    E.ecrire("taches", E.nouvelId("taches"), { titre, qui, echeance: date, projet, etape, ordre }, { trace: qui === E.autre(s.moi) || qui === "Les deux" ? `a ajouté « ${titre} » pour ${qui === "Les deux" ? "vous deux" : qui}` : "" })
    rendre()
    return true
  }
  function creerRdv({ titre, qui, date, debut, fin = "", lieu = "", projet = "" }) {
    if (!titre) return toast("Donne un titre au rendez-vous")
    if (!date) return toast("Choisis la date du rendez-vous")
    E.ecrire("agenda", E.nouvelId("agenda"), { genre: "rdv", titre, qui: qui || "Les deux", date, debut, fin, lieu, projet }, { trace: `a ajouté le rendez-vous « ${titre} », ${dateCourte(date)}${debut ? ` à ${debut}` : ""}` })
    return true
  }
  /** Le prospect choisi remplit le formulaire, sans toucher à ce qui a été tapé à la main. */
  function choisirProspect(id) {
    const f = s.feuille
    const p = prospect(id)
    const infos = p ? projetDepuisProspect(p) : {}
    const rempli = { texte: infos.nom || "", client: infos.client || "", montant: infos.montant || "" }
    for (const c of Object.keys(rempli)) if (!f[c] || f[c] === f.rempli?.[c]) f[c] = rempli[c]
    Object.assign(f, { prospect: id, rempli, modele: infos.modele || f.modele })
    rendreFiche()
  }
  const ouvrir = (feuille, champ) => {
    if (!espace() && feuille.genre !== "recherche") return toast("Disponible dès que le script du tableau sera mis à jour")
    s.fiche = null
    s.feuille = feuille
    rendreFiche()
    if (champ) $(champ)?.focus()
  }

  const actions = {
    ouvrir(el) {
      const { genre, id } = el.dataset
      if (genre === "relais") ouvrir({ genre, texte: brouillonRelais(s) }, "#relais-texte")
      else ouvrir({ genre, id })
    },
    ajouter(el) {
      const type = el.dataset.valeur || (s.vue === "notes" ? "note" : s.vue === "projets" ? "projet" : s.vue === "agenda" ? "rdv" : "tache")
      ouvrir({ genre: "ajout", type, texte: "", qui: "", date: el.dataset.date || "", debut: "", fin: "", lieu: "", projet: s.vue === "projet" ? s.projet : "", modele: "vitrine", source: "agent" }, "#ajout-texte")
    },
    chercher() {
      if (s.donnees) ouvrir({ genre: "recherche", texte: "" }, "#champ-recherche")
    },
    "ajout-type"(el) {
      s.feuille.type = el.dataset.valeur
      rendreFiche()
      $("#ajout-texte")?.focus()
    },
    "ajout-qui"(el) {
      s.feuille.qui = s.feuille.qui === el.dataset.valeur ? "" : el.dataset.valeur
      rendreFiche()
    },
    "ajout-source"(el) {
      s.feuille.source = el.dataset.valeur
      choisirProspect("")
    },
    "ajout-modele"(el) {
      s.feuille.modele = el.dataset.valeur
      rendreFiche()
    },
    deplier(el) {
      const cle = el.dataset.valeur
      s.ouverts[cle] = el.dataset.etat === undefined ? !s.ouverts[cle] : !el.dataset.etat
      rendre()
    },
    regler: (el) => regler(el.dataset.table, el.dataset.id, el.dataset.col, el.dataset.valeur),
    // Un clic franchit le jalon (et ceux d'avant) ; un second clic sur le dernier franchi le défait.
    jalon(el) {
      const p = trouver("projets", el.dataset.id)
      if (!p) return
      const n = Number(el.dataset.valeur)
      const avant = E.jalonsFaits(p)
      const apres = avant === n ? n - 1 : n
      E.ecrire("projets", p.id, { etape: String(apres) }, { trace: apres > avant ? `a franchi « ${E.JALONS[apres - 1]} » sur ${p.nom}` : `a annulé « ${E.JALONS[avant - 1]} » sur ${p.nom}` })
      const r = el.getBoundingClientRect()
      rendre()
      // Le site est vendu : on fête ça.
      if (apres === E.JALONS.length && avant < apres) {
        pluieDeBillets(r.left + r.width / 2, r.top + r.height / 2)
        toast("Bravo, site vendu ! 🎉")
      }
    },
    "t-cocher"(el) {
      const t = trouver("taches", el.dataset.id)
      if (!t) return
      const fait = !t.faitLe
      E.ecrire("taches", t.id, { faitLe: fait ? s.aujourdhui : "", faitPar: fait ? s.moi : "" }, { trace: `a ${fait ? "terminé" : "rouvert"} « ${t.titre} »` })
      rendre()
      if (fait) {
        mascotte()?.saute(0.6)
        toast("Fait !", { nom: "Annuler", faire: () => actions["t-cocher"](el) })
      }
    },
    /** Le client a été relancé : le compteur repart, il reviendra dans la journée s'il ne répond pas sous 5 jours. */
    "client-relance"(el) {
      const p = trouver("projets", el.dataset.id)
      if (!p) return
      const avant = p.balleDepuis
      E.ecrire("projets", p.id, { balleDepuis: s.aujourdhui }, { trace: `a relancé le client de ${p.nom}` })
      rendre()
      toast("Client relancé", { nom: "Annuler", faire: () => (E.ecrire("projets", p.id, { balleDepuis: avant }, { trace: `n'a finalement pas relancé le client de ${p.nom}` }), rendre()) })
    },
    projet(el) {
      s.projet = el.dataset.id
      aller("projet")
    },
    "projet-fini"(el) {
      const p = trouver("projets", el.dataset.id)
      const fini = !p.termineLe
      E.ecrire("projets", p.id, { termineLe: fini ? s.aujourdhui : "" }, { trace: fini ? `a terminé le projet ${p.nom}` : `a rouvert le projet ${p.nom}` })
      if (fini) mascotte()?.fete()
      fini ? aller("projets") : rendre()
      const reste = E.resteAEncaisser(p, s.donnees.prospects)
      if (fini) toast(reste ? `Bravo ! Il reste ${euros(reste)} à encaisser.` : "Bravo à vous deux !")
    },
    /** Depuis la fiche d'un prospect, ou quand il vient de signer. Une fois signé, on ne devine plus le montant. */
    "projet-prospect"(el) {
      const p = prospect(el.dataset.id)
      if (!p || espace().projets.some((x) => x.prospect === p.id)) return
      const infos = projetDepuisProspect(p)
      const id = E.creerProjet({ ...infos, montant: p.statut === "Signé" ? p.montant || "" : infos.montant, prospect: p.id }, s.moi, s.aujourdhui)
      s.projet = id
      const avant = s.vue
      aller("projet")
      toast("Projet créé", {
        nom: "Annuler",
        faire() {
          E.supprimer("projets", id, `a supprimé le projet ${infos.nom}`)
          aller(avant === "projet" ? "projets" : avant)
        },
      })
    },
    "projet-relier"(el) {
      s.projet = el.dataset.projet
      regler("projets", s.projet, "prospect", el.dataset.id)
      aller("projet")
    },
    supprimer(el) {
      const { table, id } = el.dataset
      const o = trouver(table, id)
      if (!o) return
      if (table === "projets" && !confirm(`Supprimer le projet « ${o.nom} » et le retirer pour vous deux ?`)) return
      if (table === "notes") {
        noteModifiee = noteModifiee?.id === id ? null : noteModifiee
        s.note = ""
      }
      E.supprimer(table, id, table === "projets" ? `a supprimé le projet ${o.nom}` : table === "notes" ? `a supprimé la note « ${o.titre || "Sans titre"} »` : table === "agenda" ? `a annulé le rendez-vous « ${o.titre} »` : "")
      s.feuille = null
      table === "projets" ? aller("projets") : rendre()
      toast("Supprimé", {
        nom: "Annuler",
        faire() {
          E.restaurer(table, o)
          if (table === "notes") s.note = id
          rendre()
        },
      })
    },
    note: (el) => ouvrirNote(el.dataset.id),
    "note-nouvelle"(el) {
      const id = E.nouvelId("notes")
      const projet = el.dataset.projet || (s.vue === "notes" && s.notesProjet !== "aucun" ? s.notesProjet : "")
      E.ecrire("notes", id, { titre: "", texte: "", projet })
      ouvrirNote(id, true)
    },
    "note-fermer"() {
      quitterNote()
      s.note = ""
      rendre()
    },
    "note-epingler"() {
      enregistrerNote()
      const n = trouver("notes", s.note)
      E.ecrire("notes", n.id, { epingle: n.epingle ? "" : "1" })
      rendre()
    },
    async "note-copier"() {
      try {
        await navigator.clipboard.writeText([$("#note-titre").value, editeur?.lire()].filter(Boolean).join("\n\n"))
        toast("Note copiée")
      } catch {
        toast("Copie impossible sur cet appareil")
      }
    },
    "agenda-vue"(el) {
      s.agendaVue = el.dataset.valeur
      rendre()
    },
    semaine(el) {
      s.semaine = el.dataset.valeur === "0" ? 0 : s.semaine + Number(el.dataset.valeur)
      rendre()
    },
    dispo(el) {
      const { date, valeur } = el.dataset
      const x = E.dispoDe(espace(), s.moi, date)
      E.ecrireDispo(s.moi, date, E.MOMENTS.map(([m]) => m).filter((m) => (m === valeur) !== x.includes(m)).join(""))
      rendre()
    },
    "dispo-copier"() {
      const avant = E.joursDeSemaine(s.aujourdhui, s.semaine - 1)
      E.joursDeSemaine(s.aujourdhui, s.semaine).forEach((d, i) => {
        const x = E.dispoDe(espace(), s.moi, avant[i])
        if (x) E.ecrireDispo(s.moi, d, x)
      })
      rendre()
      toast("Horaires repris")
    },
    "rdv-calendrier"(el) {
      const r = trouver("agenda", el.dataset.id)
      const a = document.createElement("a")
      a.href = URL.createObjectURL(new Blob([E.ics(r)], { type: "text/calendar;charset=utf-8" }))
      a.download = "rendez-vous.ics"
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
    },
    async vu() {
      const date = espace().fil.reduce((d, f) => (f.creeLe > d ? f.creeLe : d), new Date().toISOString())
      const avant = s.donnees.reglages.vu
      s.donnees.reglages.vu = { ...avant, [s.moi]: date }
      rendre()
      try {
        await api.marquerVu(s.moi, date)
      } catch (e) {
        s.donnees.reglages.vu = avant
        rendre()
        toast(`Pas enregistré : ${e.message}`)
      }
    },
  }

  const formulaires = {
    jour(form) {
      const r = E.comprendre(form.querySelector("input").value, s.aujourdhui, E.projetsActifs(espace()))
      if (r.debut ? !creerRdv(r) : !creerTache({ ...r, qui: r.qui || s.moi })) return
      $("#ajout-jour").value = ""
      rendre()
      if (r.debut) toast(`Rendez-vous ajouté, ${dateCourte(r.date)} à ${r.debut}`)
      else if ((r.qui && r.qui !== s.moi) || r.date > s.aujourdhui) toast(`Ajouté${r.qui && r.qui !== s.moi ? ` pour ${r.qui === "Les deux" ? "vous deux" : r.qui}` : ""}${r.date ? `, ${dateCourte(r.date)}` : ""}`)
    },
    tache(form) {
      const champ = form.querySelector("input")
      const r = E.comprendre(champ.value, s.aujourdhui)
      if (!r.titre) return
      champ.value = ""
      creerTache({ ...r, projet: s.projet, etape: form.dataset.etape })
    },
    fil(form) {
      const champ = form.querySelector("input")
      const texte = champ.value.trim()
      if (!texte) return
      champ.value = ""
      E.ecrire("fil", E.nouvelId("fil"), { genre: "message", projet: s.projet, texte })
      rendre()
    },
    relais() {
      const texte = $("#relais-texte").value.trim()
      if (!texte) return
      E.ecrire("fil", E.nouvelId("fil"), { genre: "relais", texte })
      s.feuille = null
      rendre()
      toast(`C'est transmis. ${E.autre(s.moi)} le verra en ouvrant l'app.`)
    },
    ajout() {
      const f = s.feuille
      const r = ajoutCompris(s)
      if (r.type === "tache" && !creerTache(r)) return
      if (r.type === "rdv" && !creerRdv(r)) return
      if (r.type === "note") {
        const id = E.nouvelId("notes")
        E.ecrire("notes", id, { titre: f.texte.trim(), texte: "", projet: f.projet })
        s.feuille = null
        ouvrirNote(id)
        return $(".editeur")?.focus()
      }
      if (r.type === "projet") {
        if (!f.texte.trim()) return toast("Donne un nom au projet")
        const p = prospect(f.prospect)
        const deja = p && espace().projets.find((x) => x.prospect === p.id)
        if (deja) return toast(`${p.nom} est déjà relié au projet ${deja.nom}`)
        s.projet = E.creerProjet({ nom: f.texte.trim(), client: f.client, montant: f.montant, modele: f.modele, contact: p ? projetDepuisProspect(p).contact : f.contact, prospect: p?.id }, s.moi, s.aujourdhui)
        const fiche = Object.fromEntries(["activite", "site", "pourquoi"].map((c) => [c, (f[c] || "").trim()]).filter(([, v]) => v))
        if (f.source === "nous" && Object.keys(fiche).length) E.ecrireFiche(espace(), trouver("projets", s.projet), fiche)
        s.feuille = null
        aller("projet")
        return p && toast("Projet créé, avec sa fiche prospect")
      }
      s.feuille = null
      rendre()
      toast(r.type === "rdv" ? `Rendez-vous ajouté, ${dateCourte(r.date)}` : "Tâche ajoutée")
    },
  }

  document.addEventListener("submit", (e) => {
    const f = formulaires[e.target.dataset.form]
    if (!f) return
    e.preventDefault()
    f(e.target)
  })
  document.addEventListener("input", (e) => {
    const el = e.target
    if (el.id === "note-titre") noter({ titre: el.value })
    else if (el.dataset?.table === "fiches") {
      if (champFiche !== el) enregistrerFiche()
      champFiche = el
      clearTimeout(minuteurFiche)
      minuteurFiche = setTimeout(enregistrerFiche, 900)
    }
    else if (el.id === "champ-recherche") {
      s.feuille.texte = el.value
      $("#resultats").innerHTML = resultats(s)
    } else if (el.dataset?.ajout && s.feuille) {
      s.feuille[el.dataset.ajout] = el.value
      const lu = $("#ajout-lu")
      if (lu) lu.innerHTML = ajoutLu(s)
    }
  })
  document.addEventListener("change", (e) => {
    const el = e.target
    if (el.id === "ajout-prospect") choisirProspect(el.value)
    else if (el.dataset?.table === "fiches") enregistrerFiche()
    else if (el.dataset?.table) regler(el.dataset.table, el.dataset.id, el.dataset.col, el.value)
    else if (el.dataset?.filtreNotes !== undefined) {
      enregistrerNote()
      s.notesProjet = el.value
      rendre()
    }
  })
  // Les boutons de la note : sans perdre le curseur ni fermer le clavier du téléphone.
  document.addEventListener("pointerdown", (e) => {
    if (e.target.closest?.("[data-bloc]")) e.preventDefault()
  })
  document.addEventListener("mousedown", (e) => {
    if (e.target.closest?.("[data-bloc]")) e.preventDefault()
  })
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-bloc]")
    if (b) editeur?.transformer(b.dataset.bloc)
  })
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && s.connecte) {
      e.preventDefault()
      actions.chercher()
    }
    if (e.target.id === "note-titre" && e.key === "Enter") {
      e.preventDefault()
      editeur?.el.focus()
    }
    if (e.target.id === "champ-recherche" && e.key === "Enter") $("#resultats .resultat")?.click()
  })
  const toutEnregistrer = () => (enregistrerNote(), enregistrerFiche())
  addEventListener("pagehide", toutEnregistrer)
  document.addEventListener("visibilitychange", () => document.hidden && toutEnregistrer())

  return { actions, enregistrerFiche, monterEditeur, rafraichirNote, quitterNote, conflit, etatNote }
}
