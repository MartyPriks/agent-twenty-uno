// La mascotte de l'agent, en 3D : une petite boule blanche toute douce, effet velours.
// Elle respire, cligne des yeux, suit le pointeur, dort la nuit et le week-end, saute quand on clique
// et fait la fête quand un prospect est signé. Le modèle 3D (mascotte.glb) remplace la boule provisoire
// dès qu'il est là ; sans lui, la boule provisoire reste.

import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"

const HAUTEUR = 1.6
/** Le modèle 3D à charger. S'il ne se charge pas, la boule provisoire le remplace. */
const MODELE = "mascotte.glb"

function texteRadial(stops, taille = 128) {
  const c = document.createElement("canvas")
  c.width = c.height = taille
  const g = c.getContext("2d")
  const d = g.createRadialGradient(taille / 2, taille / 2, 0, taille / 2, taille / 2, taille / 2)
  stops.forEach(([p, couleur]) => d.addColorStop(p, couleur))
  g.fillStyle = d
  g.fillRect(0, 0, taille, taille)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** La boule provisoire : un haricot un peu plus large en bas, deux bras, deux pieds. */
function corpsProvisoire(matiere) {
  const groupe = new THREE.Group()
  const g = new THREE.SphereGeometry(0.72, 96, 64)
  const p = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const h = (v.y + 0.72) / 1.44 // 0 en bas, 1 en haut
    const largeur = 1 + 0.16 * (1 - h) - 0.05 * h
    v.x *= largeur
    v.z *= largeur * 0.92
    v.y *= 1.08
    if (v.y < -0.6) v.y = -0.6 + (v.y + 0.6) * 0.35
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  const corps = new THREE.Mesh(g, matiere)
  corps.position.y = 0.72
  corps.name = "corps"
  groupe.add(corps)

  const bras = new THREE.SphereGeometry(0.17, 32, 24)
  for (const cote of [-1, 1]) {
    const b = new THREE.Mesh(bras, matiere)
    b.scale.set(0.9, 1.55, 0.9)
    b.position.set(cote * 0.78, 0.55, 0.05)
    b.rotation.z = cote * 0.55
    b.name = cote < 0 ? "brasG" : "brasD"
    groupe.add(b)
    const pied = new THREE.Mesh(bras, matiere)
    pied.scale.set(1.25, 0.6, 1.45)
    pied.position.set(cote * 0.3, 0.07, 0.22)
    groupe.add(pied)
  }
  return groupe
}

export class Mascotte {
  constructor({ surClic } = {}) {
    this.hote = document.createElement("div")
    this.hote.className = "mascotte-hote"
    this.surClic = surClic
    this.etat = "eveille"
    this.visible = true
    this.pret = false
    this.cible = { x: 0, y: 0 }
    this.regard = { x: 0, y: 0 }
    this.saut = { y: 0, vy: 0, enAir: false, tour: 0, file: [] }
    this.ressort = { s: 0, v: 0 }
    this.clignement = { prochain: 2, t: -1 }
    this.horloge = new THREE.Clock()
    try {
      this.installer()
    } catch (e) {
      // Pas de WebGL : pas de mascotte, l'app marche quand même.
      console.warn("Mascotte désactivée :", e)
      this.hote.dataset.sans3d = "1"
    }
  }

  installer() {
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }))
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    r.outputColorSpace = THREE.SRGBColorSpace
    r.toneMapping = THREE.NeutralToneMapping
    r.toneMappingExposure = 1.0
    this.hote.appendChild(r.domElement)

    const scene = (this.scene = new THREE.Scene())
    const pmrem = new THREE.PMREMGenerator(r)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = 0.85
    const soleil = new THREE.DirectionalLight(0xffffff, 1.5)
    soleil.position.set(-2.5, 4, 3.5)
    scene.add(soleil)
    const contre = new THREE.DirectionalLight(0xdfe6ff, 0.7)
    contre.position.set(3, 2, -2)
    scene.add(contre)

    this.camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50)
    this.camera.position.set(0, 1.05, 6.4)
    this.camera.lookAt(0, 0.78, 0)

    this.matiere = new THREE.MeshPhysicalMaterial({
      color: 0xf6f5f3,
      roughness: 0.6,
      sheen: 0.9,
      sheenRoughness: 0.5,
      sheenColor: new THREE.Color(0xffffff),
      clearcoat: 0.04,
    })
    this.matiereOeil = new THREE.MeshPhysicalMaterial({ color: 0x101014, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 })

    // Ombre douce au sol.
    const ombre = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: texteRadial([[0, "rgba(40,40,70,0.38)"], [0.45, "rgba(40,40,70,0.14)"], [1, "rgba(40,40,70,0)"]]), transparent: true, depthWrite: false }),
    )
    ombre.rotation.x = -Math.PI / 2
    ombre.scale.set(2.3, 1.5, 1)
    ombre.position.y = 0.002
    this.ombre = ombre

    this.racine = new THREE.Group() // position (saut)
    this.ecrase = new THREE.Group() // écrasement / étirement
    this.tete = new THREE.Group() // orientation (regard)
    this.racine.add(this.ecrase)
    this.ecrase.add(this.tete)
    this.scene.add(this.racine, ombre)

    // Le modèle d'abord ; la boule provisoire seulement s'il ne vient pas (on évite de voir l'une remplacer l'autre).
    this.racine.visible = this.ombre.visible = false
    this.chargerModele().then((ok) => {
      if (!ok) this.poserCorps(corpsProvisoire(this.matiere))
      this.racine.visible = this.ombre.visible = true
    })

    this.ro = new ResizeObserver(() => this.redimensionner())
    this.ro.observe(this.hote)
    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting
    })
    this.io.observe(this.hote)

    const auPointeur = (e) => {
      const b = this.hote.getBoundingClientRect()
      if (!b.width) return
      const cx = b.left + b.width * (0.5 + this.decalageX() / 6)
      const cy = b.top + b.height * 0.45
      this.cible.x = THREE.MathUtils.clamp((e.clientX - cx) / (window.innerWidth * 0.5), -1, 1)
      this.cible.y = THREE.MathUtils.clamp((e.clientY - cy) / (window.innerHeight * 0.5), -1, 1)
    }
    window.addEventListener("pointermove", auPointeur, { passive: true })
    r.domElement.addEventListener("click", () => {
      if (this.etat === "dort") this.reveiller()
      else this.saute(1)
      this.surClic?.()
    })

    this.pret = true
    r.setAnimationLoop(() => this.image())
  }

  /** Met un corps (provisoire ou modèle) dans la scène, avec des yeux posés sur sa surface. */
  poserCorps(corps) {
    if (this.corps) this.tete.remove(this.corps)
    this.corps = corps
    this.tete.add(corps)
    corps.updateMatrixWorld(true)
    const boite = new THREE.Box3().setFromObject(corps)
    this.largeur = boite.max.x - boite.min.x

    // Les yeux : on vise la surface de face, un peu au-dessus du milieu.
    if (this.yeux) this.yeux.forEach((o) => o.parent?.remove(o))
    if (this.joues) this.joues.forEach((o) => o.parent?.remove(o))
    const ray = new THREE.Raycaster()
    const surface = (x, y) => {
      ray.set(new THREE.Vector3(x, y, 10), new THREE.Vector3(0, 0, -1))
      const touche = ray.intersectObject(corps, true)[0]
      return touche ? { point: touche.point, normale: touche.face.normal.clone().transformDirection(touche.object.matrixWorld) } : null
    }
    const hautYeux = this.hauteurYeux ?? boite.min.y + (boite.max.y - boite.min.y) * 0.6
    const ecartYeux = this.ecartYeux ?? this.largeur * 0.15
    const geoOeil = new THREE.SphereGeometry(0.075, 32, 24)
    this.yeux = [-1, 1].map((cote) => {
      const s = surface(cote * ecartYeux, hautYeux)
      const oeil = new THREE.Mesh(geoOeil, this.matiereOeil)
      const pivot = new THREE.Group()
      pivot.add(oeil)
      oeil.scale.set(0.9, 1.15, 0.55)
      if (s) {
        pivot.position.copy(s.point).addScaledVector(s.normale, -0.01)
        pivot.lookAt(s.point.clone().add(s.normale))
      } else pivot.position.set(cote * ecartYeux, hautYeux, 0.7)
      this.tete.add(pivot)
      return pivot
    })
    const rose = texteRadial([[0, "rgba(255,150,170,0.55)"], [1, "rgba(255,150,170,0)"]])
    this.joues = [-1, 1].map((cote) => {
      const s = surface(cote * ecartYeux * 1.75, hautYeux - 0.16)
      const j = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.13), new THREE.MeshBasicMaterial({ map: rose, transparent: true, depthWrite: false }))
      if (s) {
        j.position.copy(s.point).addScaledVector(s.normale, 0.006)
        j.lookAt(s.point.clone().add(s.normale))
      }
      this.tete.add(j)
      return j
    })
    this.redimensionner()
  }

  async chargerModele() {
    if (!MODELE) return false
    try {
      const gltf = await new GLTFLoader().loadAsync(MODELE)
      const modele = gltf.scene
      // Les couleurs de sommets du modèle (l'intérieur de la bouche) teintent la même matière velours.
      const matiereTeintee = this.matiere.clone()
      matiereTeintee.vertexColors = true
      modele.traverse((o) => {
        if (o.isMesh) {
          o.material = o.geometry.attributes.color ? matiereTeintee : this.matiere
          o.geometry.computeVertexNormals()
        }
      })
      const boite = new THREE.Box3().setFromObject(modele)
      const taille = boite.getSize(new THREE.Vector3())
      const echelle = HAUTEUR / taille.y
      modele.scale.setScalar(echelle)
      const centre = boite.getCenter(new THREE.Vector3())
      modele.position.set(-centre.x * echelle, -boite.min.y * echelle, -centre.z * echelle)
      const groupe = new THREE.Group()
      groupe.add(modele)
      // Réglages propres au modèle choisi (position des yeux), dans mascotte.json s'il existe.
      try {
        const reglages = await (await fetch("mascotte.json")).json()
        if (reglages.yeux) {
          this.hauteurYeux = reglages.yeux.hauteur
          this.ecartYeux = reglages.yeux.ecart
        }
        if (reglages.rotationY) modele.rotation.y = reglages.rotationY
      } catch {}
      this.poserCorps(groupe)
      return true
    } catch {
      return false
    }
  }

  decalageX() {
    const aspect = this.aspect || 1
    return THREE.MathUtils.clamp((aspect - 1.15) * 0.85, 0, 1.25)
  }

  redimensionner() {
    if (!this.renderer) return
    const w = this.hote.clientWidth
    const h = this.hote.clientHeight
    if (!w || !h) return
    this.aspect = w / h
    this.renderer.setSize(w, h, false)
    this.camera.aspect = this.aspect
    // Plus la scène est étroite, plus on recule pour garder la mascotte entière.
    const recul = this.aspect < 0.9 ? 6.4 / this.aspect ** 0.6 : 6.4
    this.camera.position.set(0, 1.05, recul)
    this.camera.lookAt(0, 0.78, 0)
    this.camera.updateProjectionMatrix()
    const x = this.decalageX()
    this.racine.position.x = x
    this.ombre.position.x = x
  }

  /** Déplace la mascotte dans un autre emplacement de la page (le contexte 3D est gardé). */
  monter(slot) {
    if (!slot || this.hote.parentNode === slot) return
    slot.appendChild(this.hote)
    requestAnimationFrame(() => this.redimensionner())
  }

  setEtat(etat) {
    if (etat === this.etat) return
    this.etat = etat
  }

  reveiller() {
    this.etatAvantReveil = this.etat
    this.etat = "eveille"
    this.saute(0.8)
    clearTimeout(this.minuteurReveil)
    this.minuteurReveil = setTimeout(() => {
      if (this.etatAvantReveil === "dort") this.etat = "dort"
    }, 6000)
  }

  saute(force = 1, tour = 0) {
    if (this.saut.enAir) {
      this.saut.file.push([force, tour])
      return
    }
    this.ressort.v -= 2.2 * force // petite préparation : il s'écrase avant de partir
    this.saut.depart = 0.11
    this.saut.force = force
    this.saut.tour = tour
    this.saut.enAir = true
    this.saut.y = 0
    this.saut.vy = 0
    this.saut.angle0 = this.tete.rotation.y
  }

  fete() {
    this.saute(1.25, 1)
    this.saut.file.push([0.8, 0], [1.1, -1])
  }

  image() {
    if (!this.pret || !this.corps || !this.visible || document.hidden || !this.hote.isConnected) {
      this.horloge.getDelta()
      return
    }
    const dt = Math.min(this.horloge.getDelta(), 0.05)
    const t = this.horloge.elapsedTime
    const dort = this.etat === "dort"
    const fatigue = this.etat === "fatigue"
    const cherche = this.etat === "cherche"

    // Clignement des yeux (fermés quand il dort).
    let ouverture = dort ? 0.08 : fatigue ? 0.55 : 1
    if (!dort) {
      this.clignement.prochain -= dt
      if (this.clignement.prochain <= 0 && this.clignement.t < 0) this.clignement.t = 0
      if (this.clignement.t >= 0) {
        this.clignement.t += dt
        const k = this.clignement.t / 0.16
        ouverture *= k < 0.5 ? 1 - k * 1.9 : (k - 0.5) * 1.9 + 0.05
        if (k >= 1) {
          this.clignement.t = -1
          this.clignement.prochain = 2 + Math.random() * 4 + (Math.random() < 0.2 ? -1.7 : 0)
        }
      }
    }
    for (const oeil of this.yeux) oeil.scale.y = THREE.MathUtils.lerp(oeil.scale.y, Math.max(0.06, Math.min(1, ouverture)), 0.5)

    // Regard : vers le pointeur, ou de gauche à droite quand il cherche.
    let cx = this.cible.x
    let cy = this.cible.y
    if (dort) cx = cy = 0
    if (cherche) {
      cx = Math.sin(t * 1.4) > 0 ? 0.8 : -0.8
      cy = 0.15
    }
    this.regard.x = THREE.MathUtils.lerp(this.regard.x, cx, 0.06)
    this.regard.y = THREE.MathUtils.lerp(this.regard.y, cy, 0.06)
    if (!this.saut.enAir || !this.saut.tour) this.tete.rotation.y = this.regard.x * 0.5
    this.tete.rotation.x = this.regard.y * 0.18 + (dort ? 0.08 : 0)
    this.tete.rotation.z = THREE.MathUtils.lerp(this.tete.rotation.z, dort ? 0.12 : fatigue ? -0.06 : -this.regard.x * 0.05, 0.05)

    // Respiration.
    const vitesse = dort ? 1.3 : fatigue ? 1.6 : 2.4
    const amplitude = dort ? 0.03 : 0.014
    const souffle = Math.sin(t * vitesse) * amplitude

    // Petits sauts quand il cherche ; de temps en temps quand il est content.
    if (cherche && !this.saut.enAir && Math.sin(t * 2.2) > 0.995) this.saute(0.35)
    if (this.etat === "content" && !this.saut.enAir && Math.random() < dt / 7) this.saute(0.5)

    // Saut : préparation, envol, chute, atterrissage.
    const s = this.saut
    if (s.enAir) {
      if (s.depart > 0) {
        s.depart -= dt
        if (s.depart <= 0) {
          s.vy = 3.4 * s.force
          s.tAir = 0
          s.duree = (2 * s.vy) / 11
        }
      } else {
        s.vy -= 11 * dt
        s.y += s.vy * dt
        s.tAir += dt
        if (s.tour) {
          const p = THREE.MathUtils.clamp(s.tAir / s.duree, 0, 1)
          const doux = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2
          this.tete.rotation.y = s.angle0 + s.tour * Math.PI * 2 * doux
        }
        if (s.y <= 0) {
          this.ressort.v -= 3.2 * Math.min(1.3, -s.vy / 3.4)
          s.y = 0
          s.vy = 0
          s.enAir = false
          s.tour = 0
          const suivant = s.file.shift()
          if (suivant) setTimeout(() => this.saute(...suivant), 60)
        }
      }
    }
    this.racine.position.y = s.y

    // Ressort d'écrasement.
    const r = this.ressort
    r.v += (-90 * r.s - 9 * r.v) * dt
    r.s += r.v * dt
    const etirement = s.enAir && s.depart <= 0 ? THREE.MathUtils.clamp(s.vy * 0.035, -0.08, 0.12) : 0
    const sy = 1 + souffle + r.s * 0.18 + etirement - (fatigue ? 0.04 : 0)
    const sxz = 1 - souffle * 0.5 - r.s * 0.1 - etirement * 0.45
    this.ecrase.scale.set(sxz, sy, sxz)

    // Les bras de la boule provisoire bougent un peu.
    const bg = this.corps.getObjectByName?.("brasG")
    const bd = this.corps.getObjectByName?.("brasD")
    if (bg && bd) {
      const leve = s.enAir ? 0.9 : 0
      bg.rotation.z = THREE.MathUtils.lerp(bg.rotation.z, -0.55 - leve - Math.sin(t * vitesse) * 0.04, 0.15)
      bd.rotation.z = THREE.MathUtils.lerp(bd.rotation.z, 0.55 + leve + Math.sin(t * vitesse) * 0.04, 0.15)
    }

    // L'ombre rétrécit quand il saute.
    const o = 1 / (1 + s.y * 0.9)
    this.ombre.scale.set(2.3 * o * sxz, 1.5 * o * sxz, 1)
    this.ombre.material.opacity = o

    this.renderer.render(this.scene, this.camera)
  }
}
