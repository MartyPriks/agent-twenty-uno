// Sur quel appareil tourne l'app, et est-elle installée sur l'écran d'accueil ?

export const estIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
export const estInstallee = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true
export const estMobile = () => matchMedia("(pointer: coarse)").matches
export const peutColler = () => Boolean(navigator.clipboard?.readText)
