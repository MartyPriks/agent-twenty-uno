// Les actions de l'espace de travail : tâches, projets, notes, agenda, relais, ajout rapide, recherche.

import * as api from "./api.js"
import { pluieDeBillets } from "./billets.js"
import { projetDepuisProspect } from "./calculs.js"
import { Editeur } from "./editeur.js"
import * as E from "./espace.js"
import { dateCourte, ecartJours, esc, euros, plusJours } from "./outils.js"
import { hm } from "./temps.js"
import { ajoutCompris, ajoutLu, brouillonRelais, listeNotes, resultats } from "./vues-espace.js"

const $ = (sel) => document.querySelector(sel)

export function actionsEspace({ s, rendre, rendreFiche, toast, aller, temps, modifierProspect, prospection }) {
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
    if (table === "taches" && col === "echeance" && (o.qui === lui || o.qui === "Les deux")) trace = valeur ? `a déplacé « ${o.titre} » au ${dateCourte(valeur)}` : `a retiré la date de « ${o.titre} »`
    if (table === "taches" && col === "projet") v.etape = ""
    if (table === "taches" && col === "etape") {
      v.ordre = valeur ? E.rangApres(etapesDe(o.projet), valeur) : ""
      oublierVide(o.projet, valeur)
    }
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

  /** Les étapes d'un projet, avec celles qui attendent leur première tâche. */
  const etapesDe = (projet) => E.etapesAvec(E.avancement(espace(), projet), s.etapesVides[projet])
  const oublierVide = (projet, nom) => {
    if (s.etapesVides[projet]) s.etapesVides[projet] = s.etapesVides[projet].filter((v) => v.nom !== nom)
  }

  function creerTache({ titre, qui = "", date = "", projet = "", etape = "" }) {
    if (!titre) return toast("Écris d'abord ce qu'il faut faire")
    const ordre = projet && etape ? E.rangApres(etapesDe(projet), etape) : ""
    if (projet && etape) oublierVide(projet, etape)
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
    Object.assign(f, { prospect: id, rempli, modele: p ? "prospection" : f.modele })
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
      const { genre, id, valeur = "" } = el.dataset
      if (genre === "relais") ouvrir({ genre, texte: brouillonRelais(s) }, "#relais-texte")
      else ouvrir({ genre, id, valeur })
    },
    ajouter(el) {
      const type = el.dataset.valeur || (s.vue === "notes" ? "note" : s.vue === "projets" ? "projet" : s.vue === "agenda" ? "rdv" : "tache")
      ouvrir({ genre: "ajout", type, texte: "", qui: "", date: el.dataset.date || "", debut: "", fin: "", lieu: "", projet: s.vue === "projet" ? s.projet : "", modele: "prospection", source: "agent" }, "#ajout-texte")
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
    "t-cocher"(el) {
      const t = trouver("taches", el.dataset.id)
      if (!t) return
      const fait = !t.faitLe
      const p = t.projet && trouver("projets", t.projet)
      const avant = p ? E.niveau(p) : 0
      // Mon timer tournait sur cette tâche : il s'arrête avec elle.
      const chrono = fait ? temps.avantCocher(t) : 0
      E.ecrire("taches", t.id, { faitLe: fait ? s.aujourdhui : "", faitPar: fait ? s.moi : "" }, { trace: `a ${fait ? "terminé" : "rouvert"} « ${t.titre} »` })
      // Un prospect : l'e-mail parti pose les dates des relances, une relance fait avancer sa fiche.
      const dit = prospection.apresCocher(t, fait)
      const r = el.getBoundingClientRect()
      rendre()
      if (!fait) return
      // Pas de temps sur cette tâche : on demande combien ça a pris.
      temps.apresCocher(t)
      const annuler = { nom: "Annuler", faire: () => actions["t-cocher"](el) }
      // Le site est vendu : on fête ça.
      if (p && avant < E.JALONS.length && E.niveau(p) === E.JALONS.length) {
        pluieDeBillets(r.left + r.width / 2, r.top + r.height / 2)
        return toast("Bravo, site vendu !", annuler)
      }
      const etape = p && t.etape && E.avancement(espace(), p.id).etapes.find((e) => e.nom === t.etape)
      toast(dit || (etape && etape.faites === etape.total ? `Étape « ${t.etape} » terminée, bravo !` : chrono ? `Fait ! ${hm(chrono)} sur cette tâche.` : "Fait !"), annuler)
    },
    /** Monte ou descend une tâche dans son étape. */
    "t-deplacer"(el) {
      const t = trouver("taches", el.dataset.id)
      if (!t) return
      const sens = Number(el.dataset.valeur)
      const groupe = E.tachesDe(espace(), t.projet).filter((x) => (x.etape || "") === (t.etape || ""))
      const voisine = groupe[groupe.indexOf(t) + sens]
      if (!voisine) return
      const [a, b] = [Number(t.ordre) || 9999, Number(voisine.ordre) || 9999]
      if (a !== b) {
        E.ecrire("taches", t.id, { ordre: b })
        E.ecrire("taches", voisine.id, { ordre: a })
      } else E.ecrire("taches", t.id, { ordre: a + sens * 0.001 })
      rendre()
    },
    /** Depuis la barre des étapes : ouvre l'étape et l'amène à l'écran. */
    "etape-voir"(el) {
      s.ouverts[`${s.projet}${el.dataset.valeur}`] = true
      rendre()
      document.querySelector(`.etape-p[data-nom="${CSS.escape(el.dataset.valeur)}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" })
    },
    /** Ouvre la fiche du prospect, sur son message prêt. */
    "voir-message"(el) {
      const p = trouver("projets", el.dataset.id)
      const agent = p && prospect(p.prospect)
      s.ouverts[agent?.message ? `prospect${p.id}` : `fiche${p.id}`] = true
      rendre()
      document.querySelector(".projet-prospect .prospect-lie")?.scrollIntoView({ behavior: "smooth", block: "start" })
    },
    /** Retire une étape et ses tâches, avec de quoi annuler. */
    "etape-retirer"(el) {
      const p = trouver("projets", el.dataset.id)
      const nom = el.dataset.valeur
      if (!p) return
      const taches = E.tachesDe(espace(), p.id).filter((t) => t.etape === nom)
      if (taches.length && !confirm(`Retirer l'étape « ${nom} » et ses ${taches.length} tâche${taches.length > 1 ? "s" : ""} ?`)) return
      oublierVide(p.id, nom)
      taches.forEach((t, i) => E.supprimer("taches", t.id, i ? "" : `a retiré l'étape « ${nom} » de ${p.nom}`))
      s.feuille = null
      rendre()
      if (taches.length)
        toast("Étape retirée", {
          nom: "Annuler",
          faire() {
            for (const t of taches) E.restaurer("taches", t)
            rendre()
          },
        })
    },
    /** Passe le projet sur un autre parcours. */
    parcours(el) {
      const p = trouver("projets", el.dataset.id)
      const m = E.MODELES[el.dataset.valeur]
      if (el.classList.contains("actif")) return toast("C'est déjà le parcours de ce projet")
      if (!p || !m || !confirm(`Passer ${p.nom} sur le parcours « ${m.nom} » ?\n\nLes tâches prévues et pas encore faites seront remplacées. Celles déjà faites et les vôtres restent.`)) return
      E.changerParcours(espace(), p.id, el.dataset.valeur, `a passé ${p.nom} sur le parcours « ${m.nom} »`)
      s.etapesVides[p.id] = []
      s.feuille = null
      rendre()
      toast(`Parcours « ${m.nom} »`)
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
      fini ? aller("projets") : rendre()
      const reste = E.resteAEncaisser(p, s.donnees.prospects)
      if (fini) toast(reste ? `Bravo ! Il reste ${euros(reste)} à encaisser.` : "Bravo à vous deux !")
    },
    /** Depuis la fiche d'un prospect, ou quand il vient de signer. Une fois signé, on ne devine plus le montant. */
    "projet-prospect"(el) {
      const p = prospect(el.dataset.id)
      if (!p || espace().projets.some((x) => x.prospect === p.id)) return
      const infos = projetDepuisProspect(p)
      // Il a déjà répondu (RDV, devis, signé) : c'est tout de suite un vrai projet. Sinon, il commence en prospection.
      const repondu = ["RDV", "Devis envoyé", "Signé"].includes(p.statut)
      const id = E.creerProjet({ ...infos, montant: p.statut === "Signé" ? p.montant || "" : infos.montant, prospect: p.id, modele: repondu ? infos.suite : "prospection", reponse: repondu ? "oui" : "" }, s.moi, s.aujourdhui)
      s.projet = id
      const avant = s.vue
      aller("projet")
      toast(repondu ? "Projet créé" : "Prospect ajouté : on commence par l'étude de son site", {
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
      // Un projet venu de l'agent : le prospect passe en « Perdu », pour que l'agent et la prospection du jour l'oublient.
      const venu = table === "projets" && o.prospect ? prospect(o.prospect) : null
      const perdu = venu && !["Signé", "Perdu", "Ne plus contacter"].includes(venu.statut) ? venu : null
      if (table === "projets" && !confirm(`Supprimer le projet « ${o.nom} » et le retirer pour vous deux ?${perdu ? `\n\nLe prospect passera en « Perdu » : l'agent ne le proposera plus.` : ""}`)) return
      if (table === "notes") {
        noteModifiee = noteModifiee?.id === id ? null : noteModifiee
        s.note = ""
      }
      E.supprimer(table, id, table === "projets" ? `a supprimé le projet ${o.nom}` : table === "notes" ? `a supprimé la note « ${o.titre || "Sans titre"} »` : table === "agenda" ? `a annulé le rendez-vous « ${o.titre} »` : "")
      s.feuille = null
      const statutAvant = perdu?.statut
      if (perdu) modifierProspect(perdu.id, { statut: "Perdu" })
      table === "projets" ? aller("projets") : rendre()
      toast(perdu ? `Supprimé. ${perdu.nom} passe en « Perdu ».` : "Supprimé", {
        nom: "Annuler",
        faire() {
          E.restaurer(table, o)
          if (perdu) modifierProspect(perdu.id, { statut: statutAvant })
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
      if (s.agendaVue !== "rappels") localStorage.setItem("agent-agenda-vue", s.agendaVue)
      rendre()
    },
    /** Avant, après (un jour, une semaine ou un mois selon la vue), ou retour à aujourd'hui. */
    "agenda-nav"(el) {
      const n = Number(el.dataset.valeur)
      const d = s.agendaJour || s.aujourdhui
      if (!n) s.agendaJour = ""
      else if (s.agendaVue === "jour") s.agendaJour = plusJours(d, n)
      else if (s.agendaVue === "mois") {
        const [a, m] = d.split("-").map(Number)
        s.agendaJour = new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 10)
      } else s.agendaJour = plusJours(d, 7 * n)
      rendre()
    },
    "agenda-jour"(el) {
      s.agendaJour = el.dataset.date === s.aujourdhui ? "" : el.dataset.date
      s.agendaVue = "jour"
      localStorage.setItem("agent-agenda-vue", "jour")
      rendre()
      window.scrollTo({ top: 0 })
    },
    "agenda-qui"(el) {
      s.agendaQui = el.dataset.valeur
      localStorage.setItem("agent-agenda-qui", s.agendaQui)
      rendre()
    },
    "agenda-projet"(el) {
      s.agendaProjet = el.dataset.valeur
      rendre()
    },
    planifier(el) {
      ouvrir({ genre: "planifier", id: el.dataset.id })
    },
    /** Donner une tâche à l'un, à l'autre ou aux deux. L'autre le voit dans « Pendant ton absence ». */
    confier(el) {
      const t = trouver("taches", el.dataset.id)
      const qui = el.dataset.valeur
      if (!t || (t.qui || "") === qui) return
      regler("taches", t.id, "qui", qui)
      const lui = E.autre(s.moi)
      toast(qui === lui ? `Confiée à ${lui}. ${lui} la verra en ouvrant l'app.` : qui === s.moi ? "C'est pour toi." : qui === "Les deux" ? "Pour vous deux." : "Elle n'est plus à personne.")
    },
    /** Poser une tâche sur un jour, ou lui retirer sa date (elle attend alors dans « À planifier »). */
    "t-quand"(el) {
      const t = trouver("taches", el.dataset.id)
      const d = el.dataset.valeur || ""
      if (!t || (t.echeance || "") === d) return
      regler("taches", t.id, "echeance", d)
      const n = d && ecartJours(s.aujourdhui, d)
      toast(!d ? "Plus de date : elle attend dans « À planifier »." : n === 0 ? "Prévue aujourd'hui." : n === 1 ? "Prévue demain." : `Prévue le ${dateCourte(d)}`)
    },
    /** Vous êtes là tous les deux : un rendez-vous « Point » tout prêt, à ajuster. */
    "caler-point"(el) {
      const debut = { m: "10:00", a: "14:00", s: "18:30" }[el.dataset.valeur] || ""
      ouvrir({ genre: "ajout", type: "rdv", texte: "Point à deux", qui: "Les deux", date: el.dataset.date, debut, fin: "", lieu: "", projet: "", modele: "prospection", source: "agent" }, "#ajout-texte")
    },
    dispo(el) {
      const { date, valeur } = el.dataset
      const x = E.dispoDe(espace(), s.moi, date)
      E.ecrireDispo(s.moi, date, E.MOMENTS.map(([m]) => m).filter((m) => (m === valeur) !== x.includes(m)).join(""))
      rendre()
    },
    "dispo-copier"() {
      const jours = E.joursDeSemaine(s.agendaJour || s.aujourdhui, 0)
      jours.forEach((d) => {
        const x = E.dispoDe(espace(), s.moi, plusJours(d, -7))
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
    /** Une étape de plus, après une autre ou à la fin. Elle reste à l'écran jusqu'à sa première tâche. */
    "etape-nouvelle"(form) {
      const champ = form.querySelector("input")
      const nom = champ.value.trim().replace(/\s+/g, " ")
      const projet = form.dataset.id
      if (!nom) return
      const liste = etapesDe(projet)
      if (liste.some((e) => e.nom === nom)) return toast("Cette étape existe déjà")
      champ.value = ""
      s.etapesVides[projet] = [...(s.etapesVides[projet] || []), { nom, ordre: E.rangApres(liste, form.dataset.apres) }]
      s.ouverts[`${projet}${nom}`] = true
      s.feuille = null
      rendre()
      const etape = document.querySelector(`.etape-p[data-nom="${CSS.escape(nom)}"]`)
      etape?.scrollIntoView({ behavior: "smooth", block: "center" })
      etape?.querySelector(".ajout-ligne input")?.focus({ preventScroll: true })
    },
    "etape-renommer"(form) {
      const p = trouver("projets", form.dataset.id)
      const ancien = form.dataset.etape
      const nouveau = form.querySelector("input").value.trim().replace(/\s+/g, " ")
      if (!p || !nouveau || nouveau === ancien) return
      const taches = E.tachesDe(espace(), p.id).filter((t) => t.etape === ancien)
      if (etapesDe(p.id).some((e) => e.nom === nouveau) && !confirm(`L'étape « ${nouveau} » existe déjà. Réunir les deux ?`)) return
      taches.forEach((t, i) => E.ecrire("taches", t.id, { etape: nouveau }, { trace: i ? "" : `a renommé l'étape « ${ancien} » en « ${nouveau} » sur ${p.nom}` }))
      for (const v of s.etapesVides[p.id] || []) if (v.nom === ancien) v.nom = nouveau
      s.ouverts[`${p.id}${nouveau}`] = s.ouverts[`${p.id}${ancien}`]
      s.feuille = null
      rendre()
      toast("Étape renommée")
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
  // Agenda, à la souris : glisser une tâche sur un autre jour, dans « À planifier », ou dans la colonne de l'autre.
  let glissee = ""
  const depot = (e) => e.target.closest?.("[data-depot-date], [data-depot-qui]")
  const finGlisse = () => {
    glissee = ""
    document.body.classList.remove("glisse-agenda")
    document.querySelectorAll(".en-vol, .survol").forEach((x) => x.classList.remove("en-vol", "survol"))
  }
  document.addEventListener("dragstart", (e) => {
    const el = e.target.closest?.("[data-glisse]")
    if (!el) return
    glissee = el.dataset.glisse
    e.dataTransfer.effectAllowed = "move"
    e.dataTransfer.setData("text/plain", glissee)
    el.classList.add("en-vol")
    document.body.classList.add("glisse-agenda")
  })
  document.addEventListener("dragover", (e) => {
    const c = glissee && depot(e)
    if (!c) return
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
    if (!c.classList.contains("survol")) {
      document.querySelectorAll(".survol").forEach((x) => x.classList.remove("survol"))
      c.classList.add("survol")
    }
  })
  document.addEventListener("dragleave", (e) => {
    const c = depot(e)
    if (c && !c.contains(e.relatedTarget)) c.classList.remove("survol")
  })
  document.addEventListener("drop", (e) => {
    const c = glissee && depot(e)
    if (!c) return
    e.preventDefault()
    const id = glissee
    finGlisse()
    if (c.dataset.depotQui !== undefined) actions.confier({ dataset: { id, valeur: c.dataset.depotQui } })
    else actions["t-quand"]({ dataset: { id, valeur: c.dataset.depotDate } })
  })
  document.addEventListener("dragend", finGlisse)
  // Agenda, au clavier : J, S, M pour la vue ; les flèches gauche et droite pour avancer ou reculer.
  document.addEventListener("keydown", (e) => {
    if (s.vue !== "agenda" || s.feuille || e.metaKey || e.ctrlKey || e.altKey || e.target.matches?.("input, textarea, select, [contenteditable=true]")) return
    const vue = { j: "jour", s: "semaine", m: "mois" }[e.key.toLowerCase()]
    if (vue) actions["agenda-vue"]({ dataset: { valeur: vue } })
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") actions["agenda-nav"]({ dataset: { valeur: e.key === "ArrowLeft" ? "-1" : "1" } })
  })

  const toutEnregistrer = () => (enregistrerNote(), enregistrerFiche())
  addEventListener("pagehide", toutEnregistrer)
  document.addEventListener("visibilitychange", () => document.hidden && toutEnregistrer())

  /** Les tâches d'une liste, dans l'ordre où on vient de les glisser. Elles reprennent les places qu'elles avaient
   *  à elles toutes : l'étape garde la sienne dans le parcours. */
  function ranger(ids) {
    const taches = ids.map((id) => trouver("taches", id)).filter(Boolean)
    const place = (t) => Number(t.ordre) || 9999
    const places = taches.map(place).sort((a, b) => a - b)
    // Deux places égales ne diraient pas laquelle passe devant : on les écarte un peu.
    for (let i = 1; i < places.length; i++) if (places[i] <= places[i - 1]) places[i] = Math.round((places[i - 1] + 0.001) * 1000) / 1000
    taches.forEach((t, i) => place(t) !== places[i] && E.ecrire("taches", t.id, { ordre: places[i] }))
    rendre()
  }

  return { actions, enregistrerFiche, monterEditeur, rafraichirNote, quitterNote, conflit, etatNote, ranger }
}
