/** Ranger une tâche en la glissant plus haut ou plus bas dans sa liste.
 *  À la souris : la poignée qui apparaît à gauche de la ligne au survol. Au doigt : un appui long sur la ligne.
 *  Au clavier : les flèches haut et bas sur la poignée. */

const APPUI_LONG = 380 // ms avant que la ligne se soulève sous le doigt
const BORD = 90 // px du haut ou du bas de l'écran : la page défile toute seule

let g = null // la ligne qu'on glisse
let pret = null // un appui du doigt qui attend de devenir long
let avalerJusqua = 0 // le clic qui suit un glissé ne doit rien ouvrir

export function brancherGlisser({ ranger, deplacer }) {
  document.addEventListener("pointerdown", (e) => {
    if (g || pret || e.button > 0) return
    const poignee = e.target.closest(".poignee")
    if (poignee && e.pointerType !== "touch") {
      e.preventDefault()
      return commencer(e, poignee.closest(".tache-p"), ranger)
    }
    const ligne = e.pointerType === "touch" && e.target.closest(".glissable > .tache-p")
    if (!ligne || e.target.closest(".case")) return
    pret = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }
    pret.minuterie = setTimeout(() => {
      const { id, x, y } = pret
      pret = null
      commencer({ pointerId: id, clientX: x, clientY: y }, ligne, ranger)
    }, APPUI_LONG)
  })

  document.addEventListener("pointermove", (e) => {
    if (pret && e.pointerId === pret.id) {
      // Le doigt bouge avant l'appui long : c'est qu'il fait défiler la page.
      if (Math.hypot(e.clientX - pret.x0, e.clientY - pret.y0) > 8) oublierPret()
      else Object.assign(pret, { x: e.clientX, y: e.clientY })
    }
    if (g && e.pointerId === g.id) {
      g.y = e.clientY
      bouger()
    }
  })

  for (const fin of ["pointerup", "pointercancel"])
    document.addEventListener(fin, (e) => {
      if (pret && e.pointerId === pret.id) oublierPret()
      if (g && e.pointerId === g.id) lacher(fin === "pointercancel")
    })

  // Pendant qu'on glisse au doigt, la page ne doit pas défiler toute seule sous lui.
  document.addEventListener("touchmove", (e) => g && e.cancelable && e.preventDefault(), { passive: false })
  document.addEventListener("contextmenu", (e) => g && e.preventDefault())
  document.addEventListener(
    "click",
    (e) => {
      if (Date.now() > avalerJusqua) return
      e.stopPropagation()
      e.preventDefault()
    },
    true,
  )

  document.addEventListener("keydown", (e) => {
    if (g && e.key === "Escape") return lacher(true)
    const poignee = e.target.closest?.(".poignee")
    if (!poignee || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return
    e.preventDefault()
    deplacer(poignee.dataset.id, e.key === "ArrowUp" ? -1 : 1)
    document.querySelector(`.poignee[data-id="${CSS.escape(poignee.dataset.id)}"]`)?.focus()
  })
}

function oublierPret() {
  clearTimeout(pret.minuterie)
  pret = null
}

function commencer(e, ligne, ranger) {
  const liste = ligne?.parentElement
  const lignes = liste ? [...liste.children].filter((x) => x.classList.contains("tache-p")) : []
  if (lignes.length < 2) return
  const boites = lignes.map((l) => l.getBoundingClientRect())
  const depart = lignes.indexOf(ligne)
  const [premiere, derniere] = [boites[0], boites[boites.length - 1]]
  g = {
    id: e.pointerId,
    ligne,
    liste,
    lignes,
    ranger,
    depart,
    cible: depart,
    y0: e.clientY + scrollY,
    y: e.clientY,
    milieux: boites.map((b) => b.top + scrollY + b.height / 2),
    // D'une ligne à la suivante, bordure comprise.
    pas: boites.map((b, i) => (boites[i + 1] ? boites[i + 1].top - b.top : b.height)),
    // La ligne reste dans sa liste : son milieu va du haut de la première ligne au bas de la dernière.
    haut: premiere.top + scrollY,
    bas: derniere.bottom + scrollY,
    min: premiere.top - (boites[depart].top + boites[depart].height / 2),
    max: derniere.bottom - (boites[depart].top + boites[depart].height / 2),
  }
  try {
    ligne.setPointerCapture(e.pointerId)
  } catch {}
  liste.classList.add("en-glisse")
  ligne.classList.add("glisse")
  document.body.classList.add("glisse-en-cours")
  g.defile = requestAnimationFrame(defiler)
}

/** La ligne suit le pointeur ; les autres s'écartent pour lui faire de la place. */
function bouger() {
  const { depart, milieux, pas, lignes, ligne } = g
  const dy = Math.min(g.max, Math.max(g.min, g.y + scrollY - g.y0))
  ligne.style.transform = `translateY(${dy}px)`
  const centre = milieux[depart] + dy
  let cible = depart
  milieux.forEach((m, i) => {
    if (i > depart && centre > m) cible = i
    if (i < depart && centre < m && i < cible) cible = i
  })
  g.cible = cible
  lignes.forEach((l, i) => {
    if (l === ligne) return
    const d = depart < cible && i > depart && i <= cible ? -pas[depart] : cible < depart && i >= cible && i < depart ? pas[depart] : 0
    l.style.transform = d ? `translateY(${d}px)` : ""
  })
}

/** Près du haut ou du bas de l'écran, la page défile, d'autant plus vite qu'on s'approche du bord,
 *  tant que le bout de la liste n'est pas à l'écran. */
function defiler() {
  if (!g) return
  const y = g.y
  const v =
    y < BORD && g.haut - scrollY < BORD ? -(BORD - y) / 6 : y > innerHeight - BORD && g.bas - scrollY > innerHeight - BORD ? (y - innerHeight + BORD) / 6 : 0
  if (v) {
    scrollBy(0, v)
    bouger()
  }
  g.defile = requestAnimationFrame(defiler)
}

function lacher(annule) {
  const { ligne, liste, lignes, depart, cible, pas, ranger } = g
  cancelAnimationFrame(g.defile)
  g = null
  avalerJusqua = Date.now() + 400
  const remettre = () => {
    liste.classList.remove("en-glisse")
    ligne.classList.remove("glisse", "pose")
    document.body.classList.remove("glisse-en-cours")
    lignes.forEach((l) => (l.style.transform = ""))
  }
  if (annule || cible === depart) return remettre()
  // La ligne se pose en douceur à sa nouvelle place, puis on enregistre le nouvel ordre.
  let fin = 0
  if (cible > depart) for (let i = depart + 1; i <= cible; i++) fin += pas[i]
  else for (let i = cible; i < depart; i++) fin -= pas[i]
  ligne.classList.add("pose")
  ligne.style.transform = `translateY(${fin}px)`
  const ids = lignes.map((l) => l.dataset.id)
  ids.splice(cible, 0, ids.splice(depart, 1)[0])
  setTimeout(() => {
    remettre()
    ranger(ids)
  }, 230)
}
