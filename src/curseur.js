/** Les sélecteurs (Martin · Nino · le client…) et les onglets du bas : au clic, la pilule noire glisse
 *  jusqu'au nouveau choix au lieu de sauter. L'écran est redessiné pendant le clic : on rejoue le trajet
 *  de l'ancien choix au nouveau, avec une pilule posée le temps de l'animation. */

const SELECTEURS = ":is(.segment, .nav, .menu) > button"
const DUREE = 420 // ms, comme la courbe douce de style.css

let avant = null

/** Le même bouton, retrouvé après qu'on a redessiné l'écran : par ses data-… */
const cle = (b) => "button" + Object.entries(b.dataset).map(([k, v]) => `[data-${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}="${CSS.escape(v)}"]`).join("")

export function brancherCurseur() {
  // Avant l'action : où est la pilule ?
  document.addEventListener(
    "click",
    (e) => {
      avant = null
      const b = e.target.closest?.(SELECTEURS)
      const actif = b?.parentElement.querySelector(":scope > button.actif")
      if (!b || !actif || actif === b || !Object.keys(b.dataset).length) return
      avant = { cle: cle(b), boite: b.parentElement.classList[0], depuis: [...b.parentElement.children].indexOf(actif) }
    },
    true,
  )
  // Après l'action (l'écran est déjà redessiné) : la pilule part de l'ancien choix.
  document.addEventListener("click", () => {
    if (!avant || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const { cle: c, boite, depuis } = avant
    avant = null
    // Le même bouton existe dans le menu de gauche et dans les onglets du bas : on prend celui qu'on voit.
    const b = [...document.querySelectorAll(c)].find((x) => x.parentElement.classList.contains(boite) && x.offsetParent)
    const ancien = b?.parentElement.children[depuis]
    if (b?.classList.contains("actif") && ancien && ancien !== b && ancien.tagName === "BUTTON") glisser(ancien, b)
  })
}

function glisser(ancien, b) {
  const boite = b.parentElement
  const place = (x) => `left:${x.offsetLeft}px;top:${x.offsetTop}px;width:${x.offsetWidth}px;height:${x.offsetHeight}px`
  const pilule = document.createElement("span")
  pilule.className = "curseur"
  pilule.setAttribute("aria-hidden", "true")
  pilule.style.cssText = `${place(ancien)};border-radius:${getComputedStyle(b).borderRadius}`
  boite.prepend(pilule)
  boite.classList.add("curseur-anime")
  ancien.classList.add("quitte")
  pilule.getBoundingClientRect() // part bien de l'ancien choix
  pilule.style.cssText += `;${place(b)}`
  setTimeout(() => {
    pilule.remove()
    boite.classList.remove("curseur-anime")
    ancien.classList.remove("quitte")
  }, DUREE)
}
