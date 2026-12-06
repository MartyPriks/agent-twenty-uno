// Petits outils : texte sûr, dates à Paris, montants.

export const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])

/** Seuls les liens http(s), mailto et tel passent. */
export const lienSur = (url) => (/^(https?:|mailto:|tel:)/i.test(String(url || "").trim()) ? String(url).trim() : "")

const fmtJour = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" })

/** « 2026-12-07 » pour une date, à l'heure de Paris. */
export function jourParis(d = new Date()) {
  const p = Object.fromEntries(fmtJour.formatToParts(d).map((x) => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day}`
}

/** Heure et jour de la semaine à Paris (0 = dimanche). */
export function maintenantParis() {
  const d = new Date()
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", weekday: "short", hour12: false }).formatToParts(d).map((x) => [x.type, x.value]),
  )
  const jours = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }
  return { heure: Number(p.hour) % 24, minute: Number(p.minute), jour: jours[p.weekday], date: jourParis(d) }
}

const depuisIso = (iso) => {
  const [a, m, j] = String(iso).slice(0, 10).split("-").map(Number)
  return new Date(Date.UTC(a, (m || 1) - 1, j || 1, 12))
}

/** Nombre de jours entre deux dates « aaaa-mm-jj ». */
export const ecartJours = (de, a) => Math.round((depuisIso(a) - depuisIso(de)) / 86400000)

export function dateCourte(iso) {
  if (!iso) return ""
  return new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(depuisIso(iso))
}
/** « ven. 6 mars », avec l'année si ce n'est pas celle de `aujourdhui`. */
export function dateAvecAnnee(iso, aujourdhui) {
  const annee = String(iso).slice(0, 4) !== String(aujourdhui).slice(0, 4)
  return new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", ...(annee ? { year: "numeric" } : {}), timeZone: "UTC" }).format(depuisIso(iso))
}

/** « aaaa-mm-jj » décalé de n jours. */
export function plusJours(iso, n) {
  const d = depuisIso(iso)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Texte sûr, avec les adresses http(s) rendues cliquables. */
export const escLiens = (v) =>
  String(v ?? "")
    .split(/(https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)])/)
    .map((x, i) => (i % 2 ? `<a href="${esc(x)}" target="_blank" rel="noopener">${esc(x)}</a>` : esc(x)))
    .join("")

export function dateLongue(iso) {
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(depuisIso(iso))
}
export function ilYa(iso, aujourdhui) {
  const n = ecartJours(String(iso).slice(0, 10), aujourdhui)
  if (n <= 0) return "aujourd'hui"
  if (n === 1) return "hier"
  if (n < 7) return `il y a ${n} jours`
  return `le ${dateCourte(iso)}`
}

/** Lundi de la semaine de cette date. */
export function lundiDe(iso) {
  const d = depuisIso(iso)
  const decalage = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - decalage)
  return d.toISOString().slice(0, 10)
}

export const euros = (n) => `${Math.round(n).toLocaleString("fr-FR")} €`
export const dollars = (n) => `${n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $`
export const pluriel = (n, mot, motPluriel) => `${n} ${n > 1 ? motPluriel ?? mot + "s" : mot}`

/** « 1 500–3 500 € » → 2 500 ; « à partir de 4 000 € » → 4 000 ; « 3k-5k » → 4 000. */
export function budgetMoyen(texte) {
  const s = String(texte || "").replace(/ | /g, " ")
  const nombres = [...s.matchAll(/(\d+(?:[ .]\d{3})*(?:,\d+)?)\s*(k)?/gi)]
    .map((m) => Number(m[1].replace(/[ .]/g, "").replace(",", ".")) * (m[2] ? 1000 : 1))
    .filter((n) => n >= 100)
  if (!nombres.length) return 0
  if (nombres.length === 1) return nombres[0]
  return (nombres[0] + nombres[1]) / 2
}

export const premierMot = (s) => String(s || "").split(/[ ,]/)[0]

export function attendre(ms) {
  return new Promise((r) => setTimeout(r, ms))
}
