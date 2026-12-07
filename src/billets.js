// Pluie de confettis (billets, applaudissements, « Bravo ! ») quand un site passe à vendu.
// Sans bibliothèque : de simples éléments qui volent puis retombent, retirés de la page à la fin.

const EMOJIS = ["💶", "💵", "💸", "💰", "💶", "💸", "🎉", "👏", "🥳"]
const DUREE = 3200

/** Lance les confettis depuis le point (x, y) de l'écran (par défaut : le haut de l'écran, au milieu). */
export function pluieDeBillets(x = innerWidth / 2, y = innerHeight / 3) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
  const couche = document.createElement("div")
  couche.className = "fete"
  couche.setAttribute("aria-hidden", "true")
  const petit = innerWidth < 600
  const total = petit ? 34 : 52
  const pieces = []
  for (let i = 0; i < total; i++) {
    const el = document.createElement("span")
    const bravo = i % 14 === 0
    el.className = bravo ? "fete-piece fete-bravo" : "fete-piece"
    el.textContent = bravo ? "Bravo !" : EMOJIS[i % EMOJIS.length]
    if (!bravo) el.style.fontSize = `${petit ? 22 : 26 + Math.random() * 12}px`
    couche.append(el)
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.25 // surtout vers le haut, en éventail
    const force = (petit ? 7 : 10) + Math.random() * (petit ? 8 : 12)
    pieces.push({ el, x, y, vx: Math.cos(angle) * force, vy: Math.sin(angle) * force, r: Math.random() * 360, vr: (Math.random() - 0.5) * 14 })
  }
  document.body.append(couche)
  const debut = performance.now()
  const image = (t) => {
    const k = t - debut
    for (const p of pieces) {
      p.vy += 0.34 // la pesanteur
      p.vx *= 0.992
      p.x += p.vx
      p.y += p.vy
      p.r += p.vr
      p.el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) rotate(${p.r}deg)`
      p.el.style.opacity = k > DUREE - 700 ? Math.max(0, (DUREE - k) / 700) : 1
    }
    if (k < DUREE) requestAnimationFrame(image)
    else couche.remove()
  }
  requestAnimationFrame(image)
}
