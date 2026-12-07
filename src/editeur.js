// L'éditeur de notes, par blocs : texte, titre, case à cocher, liste, séparateur.
// Chaque bloc est un <div data-t="…"> qui ne contient que du texte. La note est gardée en markdown simple.

const DEBUTS = [[/^- \[[xX]\] ?/, "fait"], [/^- \[ ?\] ?/, "case"], [/^# /, "titre"], [/^## /, "sous"], [/^- /, "liste"]]
const PREFIXE = { texte: "", titre: "# ", sous: "## ", liste: "- ", case: "- [ ] ", fait: "- [x] " }
// Ce qu'on tape en début de ligne, suivi d'une espace.
const RACCOURCIS = { "#": "titre", "##": "sous", "-": "liste", "*": "liste", "•": "liste", "[]": "case", "[ ]": "case", "- [ ]": "case" }

export const BOUTONS = [["texte", "Texte"], ["titre", "Titre"], ["sous", "Sous-titre"], ["case", "☐ Case"], ["liste", "• Liste"], ["trait", "— Trait"]]

export function versBlocs(markdown) {
  return String(markdown || "").replace(/\r/g, "").split("\n").map((ligne) => {
    if (/^-{3,}$/.test(ligne)) return ["trait", ""]
    for (const [debut, type] of DEBUTS) if (debut.test(ligne)) return [type, ligne.replace(debut, "")]
    return ["texte", ligne]
  })
}

/** Le début d'une note, en clair, pour la liste. */
export const extrait = (markdown) => versBlocs(markdown).map(([, t]) => t.trim()).filter(Boolean).join(" · ").slice(0, 140)
export const casesDe = (markdown) => {
  const b = versBlocs(markdown).filter(([t]) => t === "case" || t === "fait")
  return { total: b.length, faites: b.filter(([t]) => t === "fait").length }
}

export class Editeur {
  constructor(hote, { texte, surChange }) {
    this.surChange = surChange
    this.passe = []
    this.futur = []
    const el = (this.el = document.createElement("div"))
    el.className = "editeur"
    el.contentEditable = "true"
    el.spellcheck = true
    el.setAttribute("role", "textbox")
    el.setAttribute("aria-multiline", "true")
    el.setAttribute("aria-label", "Contenu de la note")
    el.dataset.vide = "Écris ici… « # » pour un titre, « [] » pour une case à cocher, « - » pour une liste."
    el.addEventListener("beforeinput", (e) => this.avant(e))
    el.addEventListener("input", () => this.apres())
    el.addEventListener("keydown", (e) => this.touche(e))
    el.addEventListener("click", (e) => this.clic(e))
    el.addEventListener("paste", (e) => this.coller(e))
    el.addEventListener("drop", (e) => e.preventDefault())
    this.ecrire(texte)
    this.dernier = { texte: this.lire(), bloc: 0, position: 0 }
    hote.replaceChildren(el)
  }

  bloc(type, texte) {
    const d = document.createElement("div")
    d.dataset.t = type
    if (type === "trait") d.contentEditable = "false"
    else this.remplir(d, texte)
    return d
  }
  remplir(d, texte) {
    d.replaceChildren(texte ? document.createTextNode(texte) : document.createElement("br"))
  }
  ecrire(markdown) {
    this.el.replaceChildren(...versBlocs(markdown).map(([t, x]) => this.bloc(t, x)))
    this.marquer()
  }
  lire() {
    return [...this.el.children].map((d) => (d.dataset.t === "trait" ? "---" : (PREFIXE[d.dataset.t] ?? "") + d.textContent.replace(/\n/g, " "))).join("\n").replace(/\n+$/, "")
  }
  marquer() {
    this.el.classList.toggle("est-vide", this.el.children.length <= 1 && !this.el.textContent && (this.el.firstElementChild?.dataset.t ?? "texte") === "texte")
  }

  /** Le bloc où se trouve le curseur, et sa position dans le texte du bloc. */
  ou(noeud, decalage) {
    const s = getSelection()
    if (!noeud) {
      if (!s.rangeCount || !this.el.contains(s.focusNode)) return null
      noeud = s.focusNode
      decalage = s.focusOffset
    }
    let d = noeud
    while (d && d.parentNode !== this.el) d = d.parentNode
    if (!d) {
      // Curseur posé entre deux blocs.
      d = this.el.children[Math.min(decalage, this.el.children.length - 1)]
      return d ? { d, position: 0 } : null
    }
    const r = document.createRange()
    r.selectNodeContents(d)
    r.setEnd(noeud, decalage)
    return { d, position: r.toString().length }
  }
  placer(d, position = 0) {
    if (!d) return
    const r = document.createRange()
    const t = d.firstChild
    if (t?.nodeType === 3) r.setStart(t, Math.min(position, t.length))
    else r.setStart(d, 0)
    r.collapse(true)
    const s = getSelection()
    s.removeAllRanges()
    s.addRange(r)
    d.scrollIntoView({ block: "nearest" })
  }
  selectionVide() {
    return getSelection().isCollapsed
  }
  /** Enlève le texte sélectionné, même sur plusieurs blocs, et renvoie l'endroit où il commençait. */
  effacerSelection() {
    const s = getSelection()
    if (!s.rangeCount) return null
    const r = s.getRangeAt(0)
    const a = this.ou(r.startContainer, r.startOffset)
    const b = this.ou(r.endContainer, r.endOffset)
    if (!a || !b) return a
    if (a.d === b.d && a.position === b.position) return a
    const reste = a.d.textContent.slice(0, a.position) + b.d.textContent.slice(b.position)
    while (a.d !== b.d && a.d.nextElementSibling && a.d.nextElementSibling !== b.d) a.d.nextElementSibling.remove()
    if (a.d !== b.d) b.d.remove()
    if (a.d.dataset.t === "trait") {
      const neuf = this.bloc("texte", reste)
      a.d.replaceWith(neuf)
      a.d = neuf
    } else this.remplir(a.d, reste)
    this.placer(a.d, a.position)
    return a
  }
  inserer(texte) {
    const a = this.effacerSelection() || { d: this.el.lastElementChild, position: 1e9 }
    const avant = a.d.textContent.slice(0, a.position)
    const apres = a.d.textContent.slice(a.position)
    const lignes = versBlocs(texte)
    // Une seule ligne : elle se glisse dans le texte, telle quelle.
    if (lignes.length === 1) {
      const t = String(texte)
      this.remplir(a.d, avant + t + apres)
      return this.placer(a.d, avant.length + t.length)
    }
    const blocs = lignes.map(([t, x]) => this.bloc(t, x))
    if (avant || a.d.dataset.t !== "texte") {
      this.remplir(a.d, avant)
      a.d.after(...blocs)
    } else a.d.replaceWith(...blocs)
    let fin = blocs[blocs.length - 1]
    if (fin.dataset.t === "trait") {
      const suite = this.bloc("texte", "")
      fin.after(suite)
      fin = suite
    }
    const n = fin.textContent.length
    if (apres) this.remplir(fin, fin.textContent + apres)
    this.placer(fin, n)
  }

  avant(e) {
    if (e.isComposing) return
    const type = e.inputType
    if (type === "insertParagraph" || type === "insertLineBreak") {
      e.preventDefault()
      const a = this.effacerSelection()
      if (!a) return
      const { d, position } = a
      const t = d.dataset.t
      if (!d.textContent && t !== "texte" && t !== "trait") d.dataset.t = "texte" // Entrée sur une puce vide : on sort de la liste
      else {
        const suite = this.bloc({ fait: "case", case: "case", liste: "liste" }[t] || "texte", d.textContent.slice(position))
        if (t !== "trait") this.remplir(d, d.textContent.slice(0, position))
        d.after(suite)
        this.placer(suite, 0)
      }
      return this.apres()
    }
    if (type.startsWith("delete") && !this.selectionVide()) {
      e.preventDefault()
      this.effacerSelection()
      return this.apres()
    }
    if (type === "deleteContentBackward" || type === "deleteWordBackward" || type === "deleteSoftLineBackward") {
      const a = this.ou()
      if (!a || a.position > 0) return
      e.preventDefault()
      const precedent = a.d.previousElementSibling
      if (a.d.dataset.t !== "texte") a.d.dataset.t = "texte"
      else if (precedent?.dataset.t === "trait") precedent.remove()
      else if (precedent) {
        const n = precedent.textContent.length
        this.remplir(precedent, precedent.textContent + a.d.textContent)
        a.d.remove()
        this.placer(precedent, n)
      }
      return this.apres()
    }
    if (type === "deleteContentForward") {
      const a = this.ou()
      const suivant = a?.d.nextElementSibling
      if (!a || a.position < a.d.textContent.length || !suivant) return
      e.preventDefault()
      if (suivant.dataset.t !== "trait") this.remplir(a.d, a.d.textContent + suivant.textContent)
      suivant.remove()
      this.placer(a.d, a.position)
      return this.apres()
    }
    if (type === "insertText" && !this.selectionVide() && e.data) {
      e.preventDefault()
      this.inserer(e.data)
      return this.apres()
    }
    if (type === "insertText" && e.data === " ") {
      const a = this.ou()
      const voulu = a && a.d.dataset.t !== "trait" && RACCOURCIS[a.d.textContent.slice(0, a.position)]
      if (!voulu) return
      e.preventDefault()
      const reste = a.d.textContent.slice(a.position)
      a.d.dataset.t = voulu
      this.remplir(a.d, reste)
      this.placer(a.d, 0)
      return this.apres()
    }
    if (type === "historyUndo" || type === "historyRedo") {
      e.preventDefault()
      this.remonter(type === "historyUndo" ? this.passe : this.futur, type === "historyUndo" ? this.futur : this.passe)
    }
    if (type.startsWith("format")) e.preventDefault()
  }

  apres() {
    // Le navigateur a pu créer autre chose qu'un bloc (tout sélectionner puis effacer, par exemple).
    if (!this.el.firstElementChild || [...this.el.childNodes].some((n) => n.nodeType !== 1 || !n.dataset.t)) {
      const texte = this.el.innerText
      this.ecrire(texte.replace(/\n+$/, ""))
      this.placer(this.el.lastElementChild, 1e9)
    }
    const a = this.ou()
    if (a && a.d.textContent === "---" && a.position === 3) {
      const suite = this.bloc("texte", "")
      a.d.replaceWith(this.bloc("trait", ""), suite)
      this.placer(suite)
    }
    this.marquer()
    const texte = this.lire()
    if (texte === this.dernier.texte) return
    this.memoriser(texte)
    this.surChange(texte)
  }
  memoriser(texte) {
    const a = this.ou()
    const etat = { texte, bloc: a ? [...this.el.children].indexOf(a.d) : 0, position: a?.position ?? 0, quand: Date.now() }
    // La frappe continue se défait d'un coup ; une pause ou une nouvelle ligne crée une étape.
    const memeGeste = etat.quand - (this.dernier.quand || 0) < 700 && etat.bloc === this.dernier.bloc
    if (!memeGeste || !this.passe.length) this.passe.push(this.dernier)
    if (this.passe.length > 100) this.passe.shift()
    this.futur = []
    this.dernier = etat
  }
  remonter(source, cible) {
    const etat = source.pop()
    if (!etat) return
    cible.push(this.dernier)
    this.dernier = { ...etat, quand: 0 }
    this.ecrire(etat.texte)
    this.placer(this.el.children[etat.bloc] || this.el.lastElementChild, etat.position)
    this.surChange(etat.texte)
  }

  touche(e) {
    const cmd = e.metaKey || e.ctrlKey
    if (cmd && e.key.toLowerCase() === "z") {
      e.preventDefault()
      e.shiftKey ? this.remonter(this.futur, this.passe) : this.remonter(this.passe, this.futur)
    } else if (cmd && e.key === "Enter") {
      const a = this.ou()
      if (a && ["case", "fait"].includes(a.d.dataset.t)) {
        e.preventDefault()
        this.cocher(a.d)
      }
    }
  }
  cocher(d) {
    d.dataset.t = d.dataset.t === "fait" ? "case" : "fait"
    this.apres()
  }
  /** La case est dessinée dans la marge gauche du bloc. */
  clic(e) {
    const d = e.target.closest?.("[data-t]")
    if (!d || !["case", "fait"].includes(d.dataset.t)) return
    if (e.clientX - d.getBoundingClientRect().left < 30) this.cocher(d)
  }
  coller(e) {
    e.preventDefault()
    const texte = e.clipboardData?.getData("text/plain").replace(/\r\n?/g, "\n")
    if (!texte) return
    this.inserer(texte)
    this.apres()
  }

  /** Les boutons sous la note : change le type du bloc où se trouve le curseur. */
  transformer(type) {
    let a = this.ou()
    if (!a) {
      this.el.focus()
      a = { d: this.el.lastElementChild, position: 1e9 }
    }
    if (type === "trait") {
      const suite = this.bloc("texte", "")
      a.d.after(this.bloc("trait", ""), suite)
      if (!a.d.textContent && a.d.dataset.t === "texte") a.d.remove()
      a = { d: suite, position: 0 }
    } else if (a.d.dataset.t !== "trait") a.d.dataset.t = a.d.dataset.t === type && type !== "texte" ? "texte" : type
    this.placer(a.d, a.position)
    this.apres()
  }
  /** L'autre a modifié la note pendant qu'on la lisait. */
  remplacer(texte) {
    if (texte === this.lire()) return
    this.ecrire(texte)
    this.passe = []
    this.futur = []
    this.dernier = { texte: this.lire(), bloc: 0, position: 0 }
  }
}
