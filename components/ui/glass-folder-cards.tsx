"use client"

import * as React from "react"

/**
 * Glass Folder Cards — a tactile frosted-glass folder built from real layered
 * panels: an artwork-backed rear panel, interactive sheets tucked inside the
 * pocket, and a hinged frosted-glass front panel that blurs what sits behind it.
 *
 * Self-contained: React is the only import. Styles are injected once per document.
 */

export type ArtPreset = "aurora" | "ember" | "dusk" | "glacier" | "verdant"

export type ArtRecipe = {
  /** `marble` folds the colours through each other; `streak` pulls them into a long exposure. */
  style: "marble" | "streak"
  /** Two or more colours, in the order they appear through the field. */
  colors: string[]
  /** Size of the forms. Lower is larger and calmer. */
  scale?: number
  /** How hard the field folds into itself. */
  warp?: number
  /** Direction of the flow, in radians. */
  angle?: number
  /** Specular highlight on the liquid surface, 0–1. */
  gloss?: number
  /** Dark veins along the folds, 0–1. */
  veins?: number
}

export type FolderArt = ArtPreset | ArtRecipe | "none"

export type FolderFile = {
  name: string
  /** A short second line: a size, a date, a kind, or status tag. */
  meta?: string
  /** Optional readable body snippet rendered inside paper sheets instead of dummy bars. */
  summary?: string
  /** Makes the file a picture: a generated artwork… */
  art?: ArtPreset | ArtRecipe
  /** …or an image of your own. Without either, the file is a sheet of paper. */
  image?: string
  /** Rendered as a link when the folder is open. */
  href?: string
  /** Open link in a new tab with rel="noopener noreferrer". */
  external?: boolean
  /** Disable clicking this sheet (e.g. closed funding window). */
  disabled?: boolean
}

export type FolderMenuItem = {
  label: string
  onSelect?: () => void
  /** Optional link URL; renders a real anchor element instead of button. */
  href?: string
  /** Open href in a new tab with rel="noopener noreferrer". */
  external?: boolean
  /** Drawn in red, for destructive or warning actions. */
  danger?: boolean
  disabled?: boolean
}

export type GlassFolderProps = {
  label?: string
  /** The second line. Defaults to the number of files, which rolls as you add. */
  meta?: string
  /** `light` is milk glass, `dark` is smoked glass. */
  tone?: "light" | "dark"
  /** What the back panel holds. A preset, your own recipe, or `none` for a plain frosted back. */
  art?: FolderArt
  /** A different arrangement of the same recipe. */
  seed?: number
  /** Your own picture for the back panel, instead of generated art. */
  image?: string
  /** The folder's contents. */
  files?: FolderFile[]
  /** `add` drops new files in, `more` opens a menu, `none` hides the key. */
  action?: "add" | "more" | "none"
  /** What `add` puts in the folder. Return nothing for an "Untitled" sheet. */
  onAdd?: (files: FolderFile[]) => FolderFile | void
  onFilesChange?: (files: FolderFile[]) => void
  /** Items for the `more` menu. An Open / Close item is always first. */
  menu?: FolderMenuItem[]
  /** Where the default label sits on the front panel. */
  labelPlacement?: "bottom-left" | "top-left" | "top-right"
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Fires when the `more` menu opens or closes. */
  onMenuOpenChange?: (open: boolean) => void
  /** Called when a file is chosen while the folder is open. */
  onFileSelect?: (file: FolderFile, index: number) => void
  /** Width in px. Everything else scales with it; height is ~0.93 × width. */
  width?: number
  /** Measure parent width and scale responsively between minWidth and maxWidth. */
  responsive?: boolean
  minWidth?: number
  maxWidth?: number
  /** Assemble itself the first time it scrolls into view. */
  appear?: boolean
  /** Delay before that entrance, in ms — for staggering a row of folders. */
  appearDelay?: number
  /** Optional content rendered inside the back panel's top-right tab. */
  backTabContent?: React.ReactNode
  /** Optional content rendered inside the front panel's top-left tab. */
  frontTabContent?: React.ReactNode
  /** Optional custom body inside the frosted front panel (replaces default title/meta). */
  frontContent?: React.ReactNode
  /** Optional interactive element anchored to the front panel's upper-right corner. */
  frontTopRight?: React.ReactNode
  /** Custom accessible label for the folder toggle button. */
  ariaLabel?: string
  className?: string
  style?: React.CSSProperties
}

// #region art
export const ART_PRESETS: Record<ArtPreset, ArtRecipe> = {
  aurora: {
    style: "streak",
    colors: ["#f4efe9", "#e9c2b8", "#c2433f", "#2a1e2a", "#22395e", "#6f97c2", "#e5edf4"],
    scale: 0.7,
    warp: 1.4,
    angle: -0.62,
    gloss: 0.18,
    veins: 0,
  },
  ember: {
    style: "marble",
    colors: ["#07090c", "#16252c", "#3d5f68", "#1a1416", "#a3201a", "#ef4a2b", "#ff8a5c"],
    scale: 0.62,
    warp: 3.2,
    angle: -0.5,
    gloss: 0.55,
    veins: 0.6,
  },
  dusk: {
    style: "marble",
    colors: ["#120c18", "#3e2850", "#8f6c9c", "#2b1a24", "#b3502f", "#eab08a", "#fbe7d2"],
    scale: 0.75,
    warp: 3.6,
    angle: 0.8,
    gloss: 0.5,
    veins: 0.5,
  },
  glacier: {
    style: "streak",
    colors: ["#f7f8fa", "#d9e2ea", "#9fb4c7", "#e8edf2", "#bccbd8", "#ffffff"],
    scale: 0.7,
    warp: 1.6,
    angle: 0.35,
    gloss: 0.25,
    veins: 0,
  },
  verdant: {
    style: "marble",
    colors: ["#070b08", "#173024", "#4f7a5a", "#141812", "#a7843a", "#e9cf87", "#fbf3d6"],
    scale: 0.7,
    warp: 3.4,
    angle: 2.1,
    gloss: 0.5,
    veins: 0.5,
  },
}

/** `#rgb` or `#rrggbb` to a triple. Anything unreadable comes back mid-grey. */
export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.trim().replace(/^#/, "")
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]
  const n = /^[0-9a-f]{6}$/i.test(h) ? parseInt(h, 16) : 0x808080
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** A small, fast, seedable PRNG (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A stable small integer for a string, so a file's art follows its name. */
export function hashString(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** Seeded gradient noise, summed into fractal octaves with a rotation between each. */
function makeFbm(seed: number): (x: number, y: number, octaves: number) => number {
  const r = rng(seed)
  const perm = new Uint8Array(512)
  const grad = new Float32Array(512)
  const p: number[] = []
  for (let i = 0; i < 256; i++) p.push(i)
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    const t = p[i]
    p[i] = p[j]
    p[j] = t
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255]
  for (let i = 0; i < 256; i++) {
    const a = r() * Math.PI * 2
    grad[i * 2] = Math.cos(a)
    grad[i * 2 + 1] = Math.sin(a)
  }
  const noise = (x: number, y: number): number => {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const xf = x - xi
    const yf = y - yi
    const X = xi & 255
    const Y = yi & 255
    const h00 = perm[X + perm[Y]] * 2
    const h10 = perm[X + 1 + perm[Y]] * 2
    const h01 = perm[X + perm[Y + 1]] * 2
    const h11 = perm[X + 1 + perm[Y + 1]] * 2
    const d00 = grad[h00] * xf + grad[h00 + 1] * yf
    const d10 = grad[h10] * (xf - 1) + grad[h10 + 1] * yf
    const d01 = grad[h01] * xf + grad[h01 + 1] * (yf - 1)
    const d11 = grad[h11] * (xf - 1) + grad[h11 + 1] * (yf - 1)
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10)
    const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10)
    return d00 + u * (d10 - d00) + v * (d01 - d00 + u * (d11 - d01 - d10 + d00))
  }
  return (x, y, octaves) => {
    let sum = 0
    let amp = 0.5
    for (let i = 0; i < octaves; i++) {
      sum += amp * noise(x, y)
      const nx = 1.6 * x + 1.2 * y + 7.1
      y = -1.2 * x + 1.6 * y + 3.3
      x = nx
      amp *= 0.5
    }
    return sum
  }
}

export type ArtJob = {
  width: number
  height: number
  /** RGBA, ready for `new ImageData(pixels, width, height)`. */
  pixels: Uint8ClampedArray
  /** Paint up to `rows` more rows. Returns true once the picture is finished. */
  step: (rows: number) => boolean
}

export function createArtJob(width: number, height: number, recipe: ArtRecipe, seed: number): ArtJob {
  const w = Math.max(1, Math.round(width))
  const h = Math.max(1, Math.round(height))
  const colors = recipe.colors.length >= 2 ? recipe.colors : ["#111111", "#eeeeee"]
  const stops = colors.map((c, i) => ({ t: i / (colors.length - 1), c: hexToRgb(c) }))
  const scale = recipe.scale ?? 0.7
  const warp = recipe.warp ?? 3
  const gloss = recipe.gloss ?? 0.4
  const veins = recipe.veins ?? 0
  const streak = recipe.style === "streak"
  const fbm = makeFbm(seed * 977 + 13)
  const r = rng(seed + 1)
  const ox = r() * 50
  const oy = r() * 50
  const angle = (recipe.angle ?? 0) + (r() - 0.5) * 0.5
  const ca = Math.cos(angle)
  const sa = Math.sin(angle)
  const m = Math.min(w, h)
  const gw = Math.ceil(w / 2) + 3
  const gh = Math.ceil(h / 2) + 3
  const G = new Float32Array(gw * gh)
  const GQ = new Float32Array(gw * gh)
  const F = new Float32Array(w * h)
  const Q = new Float32Array(w * h)
  const pixels = new Uint8ClampedArray(w * h * 4)
  let row = 0

  const field = (gy: number) => {
    for (let gx = 0; gx < gw; gx++) {
      const u = ((gx - 1) * 2 - w / 2) / m
      const v = ((gy - 1) * 2 - h / 2) / m
      let px = (u * ca - v * sa) * scale
      let py = (u * sa + v * ca) * scale
      if (streak) {
        px *= 0.14
        py *= 2.2
      }
      px += ox
      py += oy
      const qx = fbm(px, py, 3)
      const qy = fbm(px + 5.2, py + 1.3, 3)
      const rx = fbm(px + warp * qx + 1.7, py + warp * qy + 9.2, 3)
      const ry = fbm(px + warp * qx + 8.3, py + warp * qy + 2.8, 3)
      G[gy * gw + gx] = fbm(px + warp * rx, py + warp * ry, 4)
      GQ[gy * gw + gx] = Math.sqrt(qx * qx + qy * qy)
    }
  }

  const upsample = () => {
    const cr = (a: number, b: number, c: number, d: number) => (-a + 9 * b + 9 * c - d) / 16
    const T = new Float32Array(w * gh)
    for (let gy = 0; gy < gh; gy++) {
      const rowOffset = gy * gw
      for (let x = 0; x < w; x++) {
        const c = (x >> 1) + 1
        T[gy * w + x] =
          x & 1
            ? cr(G[rowOffset + c - 1], G[rowOffset + c], G[rowOffset + c + 1], G[rowOffset + c + 2])
            : G[rowOffset + c]
      }
    }
    for (let y = 0; y < h; y++) {
      const c = (y >> 1) + 1
      for (let x = 0; x < w; x++) {
        F[y * w + x] =
          y & 1
            ? cr(T[(c - 1) * w + x], T[c * w + x], T[(c + 1) * w + x], T[(c + 2) * w + x])
            : T[c * w + x]
        const gx = (x >> 1) + 1
        const q0 = GQ[c * gw + gx]
        const qx = x & 1 ? (q0 + GQ[c * gw + gx + 1]) / 2 : q0
        const q1 =
          y & 1
            ? x & 1
              ? (GQ[(c + 1) * gw + gx] + GQ[(c + 1) * gw + gx + 1]) / 2
              : GQ[(c + 1) * gw + gx]
            : qx
        Q[y * w + x] = (qx + q1) / 2
      }
    }
  }

  const colorize = () => {
    const sample: number[] = []
    const stride = Math.max(1, Math.floor(F.length / 4096))
    for (let i = 0; i < F.length; i += stride) sample.push(F[i])
    sample.sort((a, b) => a - b)
    const lo = sample[Math.floor(sample.length * 0.02)]
    const hi = sample[Math.floor(sample.length * 0.98)]
    const k = 1 / (hi - lo || 1)
    const lx = -0.55
    const ly = -0.65
    const lz = 0.52
    const slope = k * m * 0.012
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        let t = (F[i] - lo) * k
        t = t < 0 ? 0 : t > 1 ? 1 : t
        let j = 1
        while (j < stops.length - 1 && stops[j].t < t) j++
        const a = stops[j - 1]
        const b = stops[j]
        let f = (t - a.t) / (b.t - a.t || 1)
        f = f < 0 ? 0 : f > 1 ? 1 : f
        f = f * f * (3 - 2 * f)
        const gx = (F[x < w - 1 ? i + 1 : i] - F[x > 0 ? i - 1 : i]) * slope
        const gy = (F[y < h - 1 ? i + w : i] - F[y > 0 ? i - w : i]) * slope
        const nd = (-gx * lx - gy * ly + lz) / Math.sqrt(gx * gx + gy * gy + 1)
        const spec = Math.pow(nd > 0 ? nd : 0, 24) * gloss * 255
        const silk = 1 + 0.035 * Math.sin(t * 150 + Q[i] * 24)
        const vein = veins * Math.max(0, 1 - Math.abs(Q[i] - 0.42) * 14) * 0.6
        const lit = (0.82 + 0.28 * nd) * silk * (1 - vein)
        pixels[i * 4] = (a.c[0] + (b.c[0] - a.c[0]) * f) * lit + spec
        pixels[i * 4 + 1] = (a.c[1] + (b.c[1] - a.c[1]) * f) * lit + spec
        pixels[i * 4 + 2] = (a.c[2] + (b.c[2] - a.c[2]) * f) * lit + spec
        pixels[i * 4 + 3] = 255
      }
    }
  }

  const step = (rows: number): boolean => {
    if (row >= gh) return true
    const end = Math.min(gh, row + Math.max(1, rows))
    while (row < end) field(row++)
    if (row < gh) return false
    upsample()
    colorize()
    return true
  }

  return { width: w, height: h, pixels, step }
}

/** Where a file sits in the fan: -1 … 1 across the visible stack, 0 for one file. */
export function fanSlot(index: number, count: number): number {
  return count <= 1 ? 0 : (index / (count - 1)) * 2 - 1
}
// #endregion

const recipeOf = (art: ArtPreset | ArtRecipe): ArtRecipe => (typeof art === "string" ? ART_PRESETS[art] : art)

// ---------------------------------------------------------------------------
// Shared procedural painter: queues canvas jobs across frames with cache hits.

type Painted = HTMLCanvasElement
const artCache = new Map<string, Promise<Painted>>()
const queue: { job: ArtJob; priority: number; done: (c: Painted) => void }[] = []
let pumping = false

function pump() {
  if (pumping) return
  pumping = true
  const tick = () => {
    const until = performance.now() + 7
    while (queue.length && performance.now() < until) {
      const head = queue[0]
      if (head.job.step(4)) {
        queue.shift()
        const c = document.createElement("canvas")
        c.width = head.job.width
        c.height = head.job.height
        c.getContext("2d")?.putImageData(
          new ImageData(head.job.pixels as Uint8ClampedArray<ArrayBuffer>, c.width, c.height),
          0,
          0,
        )
        head.done(c)
      }
    }
    if (queue.length) requestAnimationFrame(tick)
    else pumping = false
  }
  requestAnimationFrame(tick)
}

function paint(recipe: ArtRecipe, seed: number, w: number, h: number, priority: number): Promise<Painted> {
  const key = JSON.stringify([recipe, seed, w, h])
  let p = artCache.get(key)
  if (!p) {
    p = new Promise<Painted>((done) => {
      let at = queue.length
      while (at > 1 && queue[at - 1].priority > priority) at--
      queue.splice(at, 0, { job: createArtJob(w, h, recipe, seed), priority, done })
      pump()
    })
    artCache.set(key, p)
  }
  return p
}

function ArtCanvas({
  art,
  seed,
  w,
  h,
  density,
  priority,
  className,
}: {
  art: ArtPreset | ArtRecipe
  seed: number
  w: number
  h: number
  density: number
  priority: number
  className?: string
}) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = React.useState(false)
  const recipe = recipeOf(art)
  const key = JSON.stringify(recipe)
  // Quantize resolution to maximize artCache hits across responsive cards
  const pw = Math.round(w * density)
  const ph = Math.round(h * density)

  React.useEffect(() => {
    let live = true
    setReady(false)
    paint(JSON.parse(key) as ArtRecipe, seed, pw, ph, priority).then((src) => {
      const c = ref.current
      if (!live || !c) return
      c.width = src.width
      c.height = src.height
      c.getContext("2d")?.drawImage(src, 0, 0)
      setReady(true)
    })
    return () => {
      live = false
    }
  }, [key, seed, pw, ph, priority])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={className}
      data-ready={ready || undefined}
      style={{ width: w, height: h, maxWidth: "none" }}
    />
  )
}

// ---------------------------------------------------------------------------
// Singleton CSS injection so 40+ folder cards share a single <style> tag.

const GF_STYLE_ID = "gf-glass-folder-styles"

function useEnsureStyles() {
  React.useLayoutEffect(() => {
    if (typeof document === "undefined") return
    if (document.getElementById(GF_STYLE_ID)) return
    const style = document.createElement("style")
    style.id = GF_STYLE_ID
    style.textContent = GF_CSS
    document.head.appendChild(style)
  }, [])
}

// ---------------------------------------------------------------------------
// Geometry in the folder's own units (340 × 272 stage scaled by width / 340).

const W = 340
const H = 272
const HEADROOM = 42
const FRONT_TOP = 72
const FRONT_H = H - FRONT_TOP
const SHEET_W = 272
const SHEET_H = 184

const BACK_PATH =
  "M0 56A22 22 0 0 1 22 34L146 34C170 34 172 0 198 0L318 0A22 22 0 0 1 340 22L340 250A22 22 0 0 1 318 272L22 272A22 22 0 0 1 0 250Z"
const FRONT_PATH =
  "M0 22A22 22 0 0 1 22 0L128 0C154 0 156 32 182 32L318 32A22 22 0 0 1 340 54L340 " +
  (FRONT_H - 22) +
  "A22 22 0 0 1 318 " +
  FRONT_H +
  "L22 " +
  FRONT_H +
  "A22 22 0 0 1 0 " +
  (FRONT_H - 22) +
  "Z"

const MAX_VISIBLE = 4

const SAMPLE_FILES: FolderFile[] = [
  { name: "Cover — final", meta: "PNG · 4.8 MB", art: "ember" },
  { name: "Moodboard", meta: "24 images", art: "dusk" },
  { name: "Brief.pdf", meta: "PDF · 1.2 MB" },
]

export default function GlassFolder({
  label = "My Files",
  meta,
  tone = "light",
  art = "aurora",
  seed = 3,
  image,
  files: initialFiles = SAMPLE_FILES,
  action = "add",
  onAdd,
  onFilesChange,
  menu = [],
  labelPlacement = "bottom-left",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onMenuOpenChange,
  onFileSelect,
  width = 340,
  responsive = false,
  minWidth = 280,
  maxWidth = 372,
  appear = true,
  appearDelay = 0,
  backTabContent,
  frontTabContent,
  frontContent,
  frontTopRight,
  ariaLabel,
  className,
  style,
}: GlassFolderProps) {
  useEnsureStyles()

  const uid = React.useId().replace(/:/g, "")
  const measureRef = React.useRef<HTMLDivElement>(null)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const filesRef = React.useRef<HTMLDivElement>(null)
  const hitRef = React.useRef<HTMLButtonElement>(null)
  const keyRef = React.useRef<HTMLButtonElement>(null)
  const menuRef = React.useRef<HTMLDivElement>(null)

  const [measuredWidth, setMeasuredWidth] = React.useState<number>(() => {
    if (!responsive) return width
    if (typeof window === "undefined") return width
    return Math.max(minWidth, Math.min(maxWidth, window.innerWidth - 32))
  })

  React.useEffect(() => {
    if (!responsive) return
    const el = measureRef.current
    if (!el || typeof ResizeObserver === "undefined") return
    const update = (w: number) => {
      if (w > 0) {
        const clamped = Math.max(minWidth, Math.min(maxWidth, Math.floor(w)))
        setMeasuredWidth((prev) => (prev === clamped ? prev : clamped))
      }
    }
    update(el.getBoundingClientRect().width)
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        update(entry.contentRect.width)
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [responsive, minWidth, maxWidth])

  const effectiveWidth = responsive ? measuredWidth : width

  const [fileEntries, setFileEntries] = React.useState<{ id: number; file: FolderFile }[]>(() =>
    initialFiles.map((file, id) => ({ id, file })),
  )
  const nextId = React.useRef(initialFiles.length)
  const [dropped, setDropped] = React.useState<number | null>(null)
  const [bump, setBump] = React.useState(0)

  // Keep reactive files in sync when folder is not managing user-added files
  React.useEffect(() => {
    if (action === "add") return
    setFileEntries(initialFiles.map((file, id) => ({ id, file })))
    nextId.current = initialFiles.length
  }, [action, initialFiles])

  const [openState, setOpenState] = React.useState(defaultOpen)
  const open = openProp ?? openState
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOpenState(next)
      onOpenChange?.(next)
    },
    [openProp, onOpenChange],
  )
  const [menuOpen, setMenuOpenState] = React.useState(false)
  const setMenuOpen = React.useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setMenuOpenState((prev) => {
        const resolved = typeof next === "function" ? next(prev) : next
        if (resolved !== prev) onMenuOpenChange?.(resolved)
        return resolved
      })
    },
    [onMenuOpenChange],
  )
  const [entered, setEntered] = React.useState(!appear)

  const k = effectiveWidth / W
  // Fixed quantized density for 100% artCache hit rate across cards & resizes
  const artDensity = typeof window !== "undefined" && (window.devicePixelRatio || 1) > 1.25 ? 1.25 : 1

  // ---- entrance: assemble the first time the folder is on screen ----------
  React.useEffect(() => {
    if (!appear) return
    const el = rootRef.current
    if (!el || typeof IntersectionObserver === "undefined") {
      setEntered(true)
      return
    }
    let t = 0
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io.disconnect()
        t = window.setTimeout(() => setEntered(true), appearDelay)
      },
      { threshold: 0.15 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      window.clearTimeout(t)
    }
  }, [appear, appearDelay])

  // ---- pointer: light and parallax follow the cursor, no re-renders -------
  React.useEffect(() => {
    const el = rootRef.current
    if (!el) return
    let raf = 0
    let px = 0
    let py = 0
    const write = () => {
      raf = 0
      el.style.setProperty("--gf-px", px.toFixed(3))
      el.style.setProperty("--gf-py", py.toFixed(3))
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      const r = el.getBoundingClientRect()
      px = ((e.clientX - r.left) / r.width) * 2 - 1
      py = ((e.clientY - r.top) / r.height) * 2 - 1
      if (!raf) raf = requestAnimationFrame(write)
    }
    const leave = () => {
      px = 0
      py = 0
      if (!raf) raf = requestAnimationFrame(write)
    }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerleave", leave)
    return () => {
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerleave", leave)
      cancelAnimationFrame(raf)
    }
  }, [])

  // ---- closed files are out of the tab order ------------------------------
  React.useEffect(() => {
    filesRef.current?.toggleAttribute("inert", !open)
  }, [open])

  // ---- Escape and a press outside close whatever is open ------------------
  React.useEffect(() => {
    if (!open && !menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      if (menuOpen) {
        setMenuOpen(false)
        keyRef.current?.focus()
      } else {
        setOpen(false)
        hitRef.current?.focus()
      }
    }
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (menuOpen && !menuRef.current?.contains(t) && !keyRef.current?.contains(t)) setMenuOpen(false)
      if (open && !menuOpen && !rootRef.current?.contains(t)) setOpen(false)
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("pointerdown", onDown)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("pointerdown", onDown)
    }
  }, [open, menuOpen, setOpen, setMenuOpen])

  React.useEffect(() => {
    if (menuOpen) menuRef.current?.querySelector<HTMLElement>("[role=menuitem]:not(:disabled)")?.focus()
  }, [menuOpen])

  const addFile = () => {
    const currentFiles = fileEntries.map((entry) => entry.file)
    const made = onAdd?.(currentFiles)
    const file: FolderFile = made || { name: "Untitled " + (currentFiles.length + 1), meta: "Just now" }
    const id = nextId.current++
    const nextEntries = [...fileEntries, { id, file }]
    setFileEntries(nextEntries)
    setDropped(id)
    setBump((b) => b + 1)
    onFilesChange?.(nextEntries.map((entry) => entry.file))
  }

  const menuItems: FolderMenuItem[] = [
    { label: open ? "Close folder" : "Open folder", onSelect: () => setOpen(!open) },
    ...menu,
  ]

  const onMenuKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]:not(:disabled)") ?? [])
    if (!items.length) return
    const at = items.indexOf(document.activeElement as HTMLElement)
    const go = (i: number) => {
      e.preventDefault()
      items[(i + items.length) % items.length]?.focus()
    }
    if (e.key === "ArrowDown") go(at + 1)
    else if (e.key === "ArrowUp") go(at - 1)
    else if (e.key === "Home") go(0)
    else if (e.key === "End") go(items.length - 1)
    else if (e.key === "Tab") setMenuOpen(false)
  }

  const start = Math.max(0, fileEntries.length - MAX_VISIBLE)
  const visible = fileEntries.slice(start)
  const count = fileEntries.length
  const metaLine = meta ?? count + (count === 1 ? " item" : " items")

  const folderNode = (
    <div
      ref={rootRef}
      className={"gf-root" + (className ? " " + className : "")}
      data-tone={tone}
      data-open={open || undefined}
      data-menu-open={menuOpen || undefined}
      data-entered={entered || undefined}
      data-place={labelPlacement}
      style={{ width: effectiveWidth, height: Math.round((H + HEADROOM) * k), ...style }}
    >
      <div className="gf-stage" style={{ transform: "translateY(" + HEADROOM * k + "px) scale(" + k + ")" }}>
        <div className="gf-tilt">
          <div className="gf-halo" aria-hidden="true" />
          <div className="gf-shadow" aria-hidden="true" />

          {/* back panel and its artwork */}
          <div className="gf-back" style={{ clipPath: "path('" + BACK_PATH + "')" }}>
            {image ? (
              <img className="gf-art" src={image} alt="" width={W + 24} height={H + 24} draggable={false} />
            ) : art !== "none" ? (
              <ArtCanvas className="gf-art" art={art} seed={seed} w={W + 24} h={H + 24} density={artDensity} priority={0} />
            ) : null}
            <div className="gf-back-sheen" aria-hidden="true" />
            {backTabContent ? <div className="gf-back-tab">{backTabContent}</div> : null}
          </div>
          <svg className="gf-rim gf-back-rim" viewBox={"0 0 " + W + " " + H} aria-hidden="true">
            <path d={BACK_PATH} />
          </svg>

          {/* the frosted front panel, hinged on its bottom edge */}
          <div
            key={bump}
            className={"gf-front" + (bump ? " gf-front--bump" : "")}
            style={{ clipPath: "path('" + FRONT_PATH + "')" }}
          >
            <div className="gf-tint" aria-hidden="true" />
            <div className="gf-spec" aria-hidden="true" />
            <svg className="gf-rim gf-front-rim" viewBox={"0 0 " + W + " " + FRONT_H} aria-hidden="true">
              <defs>
                <linearGradient id={"gf-rim-" + uid} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor={tone === "dark" && (open || menuOpen) ? "#ede9fe" : "#fff"} stopOpacity={tone === "dark" && (open || menuOpen) ? "1" : "0.95"} />
                  <stop offset="0.45" stopColor={tone === "dark" && (open || menuOpen) ? "#a78bfa" : "#fff"} stopOpacity={tone === "dark" && (open || menuOpen) ? "0.85" : "0.35"} />
                  <stop offset="1" stopColor={tone === "dark" && (open || menuOpen) ? "#60a5fa" : "#fff"} stopOpacity={tone === "dark" && (open || menuOpen) ? "0.68" : "0.12"} />
                </linearGradient>
              </defs>
              <path d={FRONT_PATH} stroke={"url(#gf-rim-" + uid + ")"} />
            </svg>
            <button
              ref={hitRef}
              type="button"
              className="gf-hit"
              aria-expanded={open}
              aria-label={ariaLabel ?? (open ? "Close " : "Open ") + label + ", " + count + (count === 1 ? " item" : " items")}
              onClick={() => {
                setMenuOpen(false)
                setOpen(!open)
              }}
            />
            {frontTabContent ? <div className="gf-front-tab">{frontTabContent}</div> : null}
            {frontContent ? (
              <div className="gf-custom-body">{frontContent}</div>
            ) : (
              <div className="gf-label">
                <span className="gf-title">{label}</span>
                <span className="gf-meta" key={metaLine}>
                  {metaLine}
                </span>
              </div>
            )}
            {frontTopRight ? <div className="gf-front-top-right">{frontTopRight}</div> : null}
          </div>
          <svg className="gf-rim gf-front-glow-rim" viewBox={"0 0 " + W + " " + FRONT_H} aria-hidden="true">
            <defs>
              <linearGradient id={"gf-glow-rim-" + uid} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ede9fe" stopOpacity="0.95" />
                <stop offset="0.48" stopColor="#a78bfa" stopOpacity="0.92" />
                <stop offset="1" stopColor="#60a5fa" stopOpacity="0.86" />
              </linearGradient>
            </defs>
            <path d={FRONT_PATH} stroke={"url(#gf-glow-rim-" + uid + ")"} />
          </svg>

          {/* the contents: after the glass in tab order, beneath it on screen */}
          <div ref={filesRef} className="gf-files" role="list" aria-label={label + " contents"}>
            {visible.map(({ id, file }, v) => {
              const slot = fanSlot(v, visible.length)
              const jitter = rng(hashString(file.name) + id)
              const picture = !!(file.art || file.image)
              const inner = (
                <>
                  {picture ? (
                    file.image ? (
                      <img className="gf-sheet-art" src={file.image} alt="" width={SHEET_W} height={SHEET_H} draggable={false} />
                    ) : (
                      <ArtCanvas
                        className="gf-sheet-art"
                        art={file.art as ArtPreset | ArtRecipe}
                        seed={hashString(file.name) % 7}
                        w={SHEET_W}
                        h={SHEET_H}
                        density={Math.min(artDensity, 1)}
                        priority={1}
                      />
                    )
                  ) : file.summary ? (
                    <span className="gf-sheet-summary">{file.summary}</span>
                  ) : (
                    <span className="gf-lines" aria-hidden="true">
                      <i style={{ width: "86%" }} />
                      <i style={{ width: "92%" }} />
                      <i style={{ width: "64%" }} />
                      <i style={{ width: "88%" }} />
                      <i style={{ width: "42%" }} />
                    </span>
                  )}
                  <span className="gf-sheet-head">
                    <span className="gf-sheet-name">{file.name}</span>
                    {file.meta ? <span className="gf-sheet-meta">{file.meta}</span> : null}
                  </span>
                </>
              )
              const common = {
                className:
                  "gf-sheet" +
                  (picture ? " gf-sheet--art" : "") +
                  (id === dropped ? " gf-sheet--drop" : "") +
                  (file.disabled ? " gf-sheet--disabled" : ""),
                style: {
                  "--gf-slot": slot,
                  "--gf-depth": visible.length - 1 - v,
                  "--gf-jx": ((jitter() - 0.5) * 6).toFixed(2) + "px",
                  "--gf-jr": ((jitter() - 0.5) * 2.2).toFixed(2) + "deg",
                  zIndex: v + 1,
                } as React.CSSProperties,
                onAnimationEnd: id === dropped ? () => setDropped(null) : undefined,
              }
              return (
                <div key={id} role="listitem" className="gf-sheet-slot">
                  {file.href && !file.disabled ? (
                    <a
                      {...common}
                      href={file.href}
                      target={file.external ? "_blank" : undefined}
                      rel={file.external ? "noopener noreferrer" : undefined}
                      onClick={() => onFileSelect?.(file, start + v)}
                    >
                      {inner}
                    </a>
                  ) : (
                    <button
                      {...common}
                      type="button"
                      disabled={file.disabled}
                      onClick={() => {
                        if (!file.disabled) onFileSelect?.(file, start + v)
                      }}
                    >
                      {inner}
                    </button>
                  )}
                </div>
              )
            })}
          </div>

          {action !== "none" ? (
            <button
              ref={keyRef}
              type="button"
              className={"gf-key gf-key--" + action}
              aria-label={action === "add" ? "Add a file to " + label : "More options for " + label}
              aria-haspopup={action === "more" ? "menu" : undefined}
              aria-expanded={action === "more" ? menuOpen : undefined}
              aria-controls={action === "more" ? "gf-menu-" + uid : undefined}
              onClick={() => (action === "add" ? addFile() : setMenuOpen((m) => !m))}
            >
              {action === "add" ? (
                <svg key={bump} className="gf-glyph gf-glyph--plus" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 4.5v15M4.5 12h15" />
                </svg>
              ) : (
                <svg className="gf-glyph gf-glyph--more" viewBox="0 0 30 12" aria-hidden="true">
                  <rect x="1" y="1.5" width="8" height="9" rx="3.4" />
                  <rect x="11" y="1.5" width="8" height="9" rx="3.4" />
                  <rect x="21" y="1.5" width="8" height="9" rx="3.4" />
                </svg>
              )}
            </button>
          ) : null}

          {action === "more" ? (
            <div
              ref={menuRef}
              id={"gf-menu-" + uid}
              role="menu"
              aria-label={label + " options"}
              className="gf-menu"
              data-open={menuOpen || undefined}
              onKeyDown={onMenuKey}
            >
              {menuItems.map((item, i) => {
                const itemClass =
                  "gf-menu-item" +
                  (item.danger ? " gf-menu-item--danger" : "") +
                  (item.disabled ? " gf-menu-item--disabled" : "")
                if (item.href && !item.disabled) {
                  return (
                    <a
                      key={item.label + i}
                      href={item.href}
                      target={item.external ? "_blank" : undefined}
                      rel={item.external ? "noopener noreferrer" : undefined}
                      role="menuitem"
                      tabIndex={menuOpen ? -1 : undefined}
                      className={itemClass}
                      onClick={() => {
                        setMenuOpen(false)
                        item.onSelect?.()
                      }}
                    >
                      {item.label}
                    </a>
                  )
                }
                return (
                  <button
                    key={item.label + i}
                    type="button"
                    role="menuitem"
                    tabIndex={menuOpen && !item.disabled ? -1 : undefined}
                    disabled={!menuOpen || item.disabled}
                    className={itemClass}
                    onClick={() => {
                      if (item.disabled) return
                      setMenuOpen(false)
                      keyRef.current?.focus()
                      item.onSelect?.()
                    }}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )

  if (!responsive) return folderNode

  return (
    <div ref={measureRef} className="w-full flex justify-center">
      {folderNode}
    </div>
  )
}

const GF_CSS = `
.gf-root {
  --gf-px: 0;
  --gf-py: 0;
  --gf-ease: cubic-bezier(.2, .8, .2, 1);
  --gf-spring: cubic-bezier(.34, 1.36, .5, 1);
  --gf-hinge: 0deg;
  --gf-lift: 42px;
  --gf-spread: 0px;
  --gf-fan: 0deg;
  --gf-stack: 13px;
  --gf-ink: #141416;
  --gf-ink-soft: rgba(20, 20, 22, .55);
  position: relative;
  display: inline-block;
  flex: none;
  vertical-align: top;
  font-family: "Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
  isolation: isolate;
  z-index: 1;
}
.gf-root[data-tone="dark"] { --gf-ink: #f5f5f7; --gf-ink-soft: rgba(245, 245, 247, .64); }
.gf-root[data-open], .gf-root[data-menu-open] { z-index: 40; }
@media (hover: hover) {
  .gf-root:hover, .gf-root:focus-within { --gf-hinge: -10deg; --gf-lift: -26px; --gf-spread: 7px; --gf-fan: 1.2deg; --gf-stack: 10px; }
}
.gf-root[data-open] { --gf-hinge: -24deg; --gf-lift: -88px; --gf-spread: 26px; --gf-fan: 4deg; --gf-stack: 34px; }

.gf-stage {
  position: absolute;
  left: 0;
  top: 0;
  width: 340px;
  height: 272px;
  transform-origin: 0 0;
}
.gf-tilt {
  position: absolute;
  inset: 0;
  transform: perspective(1400px) rotateX(calc(var(--gf-py) * -3deg)) rotateY(calc(var(--gf-px) * 4deg));
  transition: transform .9s var(--gf-ease);
}

.gf-halo {
  position: absolute;
  inset: -12px -10px -14px -10px;
  border-radius: 36px;
  pointer-events: none;
  opacity: 0;
  transform: scale(.93);
  background:
    radial-gradient(65% 60% at 24% 35%, rgba(139, 92, 246, .52), transparent 72%),
    radial-gradient(65% 60% at 78% 72%, rgba(59, 130, 246, .44), transparent 74%);
  filter: blur(26px);
  transition: opacity .36s var(--gf-ease), transform .45s var(--gf-ease);
}
.gf-root[data-tone="dark"]:active .gf-halo {
  opacity: .68;
  transform: scale(.99);
}
.gf-root[data-tone="dark"][data-open] .gf-halo,
.gf-root[data-tone="dark"][data-menu-open] .gf-halo {
  opacity: 1;
  transform: scale(1.04);
}
.gf-shadow {
  position: absolute;
  left: 18px;
  right: 18px;
  bottom: -6px;
  height: 54px;
  border-radius: 40px;
  background: rgba(16, 18, 24, .34);
  filter: blur(22px);
  transform: translateX(calc(var(--gf-px) * -8px));
  transition: transform .9s var(--gf-ease), opacity .9s var(--gf-ease), background .4s var(--gf-ease);
}
.gf-root[data-tone="dark"] .gf-shadow { background: rgba(0, 0, 0, .68); }
.gf-root[data-tone="dark"][data-open] .gf-shadow,
.gf-root[data-tone="dark"][data-menu-open] .gf-shadow {
  background: rgba(91, 61, 240, .42);
}

.gf-back {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: linear-gradient(180deg, #f3f3f4 0%, #e3e3e6 100%);
}
.gf-root[data-tone="dark"] .gf-back { background: linear-gradient(180deg, #1b1738 0%, #070716 100%); }
.gf-art {
  position: absolute;
  left: -12px;
  top: -12px;
  max-width: none;
  object-fit: cover;
  transform: translate(calc(var(--gf-px) * -7px), calc(var(--gf-py) * -6px)) scale(1.02);
  transition: transform 1.1s var(--gf-ease), opacity 1.1s var(--gf-ease), filter 1.1s var(--gf-ease);
}
canvas.gf-art { opacity: 0; filter: blur(12px) saturate(.7); }
canvas.gf-art[data-ready] { opacity: 1; filter: none; }
.gf-back-sheen {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(5, 5, 16, .42) 0%, rgba(5, 5, 16, .08) 28%, rgba(5, 5, 16, 0) 55%),
    radial-gradient(120% 80% at 80% 0%, rgba(255, 255, 255, .14), rgba(255, 255, 255, 0) 60%);
  pointer-events: none;
}
.gf-back-tab {
  position: absolute;
  top: 5px;
  right: 16px;
  width: 152px;
  height: 26px;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  pointer-events: none;
}

.gf-rim {
  position: absolute;
  left: 0;
  top: 0;
  max-width: none;
  overflow: visible;
  pointer-events: none;
  fill: none;
}
.gf-back-rim { width: 340px; height: 272px; transition: filter .35s var(--gf-ease), opacity .35s var(--gf-ease); }
.gf-back-rim path { stroke: rgba(255, 255, 255, .45); stroke-width: 1; transition: stroke .35s var(--gf-ease), stroke-width .35s var(--gf-ease); }
.gf-root[data-tone="dark"] .gf-back-rim path { stroke: rgba(196, 181, 253, .24); }
.gf-root[data-tone="dark"]:active .gf-back-rim,
.gf-root[data-tone="dark"][data-open] .gf-back-rim,
.gf-root[data-tone="dark"][data-menu-open] .gf-back-rim {
  filter: drop-shadow(0 0 8px rgba(139, 92, 246, .68)) drop-shadow(0 0 16px rgba(59, 130, 246, .38));
}
.gf-root[data-tone="dark"]:active .gf-back-rim path,
.gf-root[data-tone="dark"][data-open] .gf-back-rim path,
.gf-root[data-tone="dark"][data-menu-open] .gf-back-rim path {
  stroke: rgba(196, 181, 253, .82);
  stroke-width: 1.8;
}

/* ---- files ---------------------------------------------------------------- */
.gf-files {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
  clip-path: inset(-400px -400px 10px -400px);
}
.gf-sheet-slot { display: contents; }
.gf-sheet {
  all: unset;
  box-sizing: border-box;
  position: absolute;
  left: 34px;
  top: 96px;
  width: 272px;
  height: 184px;
  border-radius: 16px;
  overflow: hidden;
  cursor: pointer;
  pointer-events: auto;
  background: linear-gradient(180deg, #ffffff 0%, #f2f2f0 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, .9),
    0 0 0 .5px rgba(0, 0, 0, .1),
    0 10px 26px -8px rgba(10, 12, 20, .28);
  transform-origin: 50% 100%;
  transform:
    translate(calc(var(--gf-jx) + var(--gf-slot) * var(--gf-spread)), calc(var(--gf-lift) + var(--gf-depth) * var(--gf-stack) * -1))
    rotate(calc(var(--gf-jr) + var(--gf-slot) * var(--gf-fan)));
  transition:
    transform .7s var(--gf-spring) calc(var(--gf-depth) * 35ms),
    box-shadow .35s var(--gf-ease),
    translate .8s var(--gf-ease),
    opacity .8s var(--gf-ease);
}
.gf-root[data-tone="dark"] .gf-sheet {
  background: linear-gradient(180deg, #191634 0%, #0d0c20 100%);
  box-shadow: inset 0 1px 0 rgba(196, 181, 253, .2), 0 0 0 .5px rgba(167, 139, 250, .18), 0 12px 28px -8px rgba(0, 0, 0, .78);
}
.gf-sheet--art { background: #100e24; }
.gf-sheet--disabled { opacity: .65; cursor: not-allowed; }
.gf-root[data-open] .gf-sheet:not(.gf-sheet--disabled):hover,
.gf-root[data-open] .gf-sheet:not(.gf-sheet--disabled):focus-visible {
  transform:
    translate(calc(var(--gf-jx) + var(--gf-slot) * var(--gf-spread)), calc(var(--gf-lift) + var(--gf-depth) * var(--gf-stack) * -1 - 14px))
    rotate(calc(var(--gf-slot) * var(--gf-fan) * .5));
  box-shadow: inset 0 1px 0 rgba(221, 214, 254, .38), 0 0 0 1px rgba(139, 92, 246, .58), 0 20px 36px -12px rgba(9, 6, 28, .82);
  transition-delay: 0s;
}
.gf-sheet:focus-visible { outline: 2px solid #8b5cf6; outline-offset: 2px; }
.gf-sheet-art {
  position: absolute;
  left: 0;
  top: 0;
  width: 272px;
  height: 184px;
  max-width: none;
  object-fit: cover;
  transition: opacity .8s var(--gf-ease), filter .8s var(--gf-ease);
}
canvas.gf-sheet-art { opacity: 0; filter: blur(10px); }
canvas.gf-sheet-art[data-ready] { opacity: 1; filter: none; }
.gf-sheet--art::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(180deg, rgba(5, 5, 16, .68) 0%, rgba(5, 5, 16, .18) 48%, rgba(5, 5, 16, .35) 100%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .22);
  pointer-events: none;
}
.gf-sheet-head {
  position: absolute;
  left: 13px;
  right: 13px;
  top: 10px;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  white-space: nowrap;
}
.gf-sheet-name {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: -.01em;
  color: #18181b;
}
.gf-sheet-meta {
  flex: none;
  font-family: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: .03em;
  color: rgba(24, 24, 27, .55);
}
.gf-root[data-tone="dark"] .gf-sheet-name, .gf-sheet--art .gf-sheet-name { color: #fafafa; }
.gf-root[data-tone="dark"] .gf-sheet-meta, .gf-sheet--art .gf-sheet-meta { color: rgba(226, 232, 240, .78); }
.gf-sheet-summary {
  position: absolute;
  left: 13px;
  right: 13px;
  top: 34px;
  z-index: 1;
  font-size: 11px;
  line-height: 1.45;
  color: #475569;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.gf-root[data-tone="dark"] .gf-sheet-summary, .gf-sheet--art .gf-sheet-summary { color: rgba(226, 232, 240, .78); }
.gf-lines {
  position: absolute;
  left: 14px;
  right: 14px;
  top: 40px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.gf-lines i {
  display: block;
  height: 5px;
  border-radius: 3px;
  background: rgba(24, 24, 27, .08);
}
.gf-lines i:first-child { height: 9px; margin-bottom: 4px; background: rgba(24, 24, 27, .14); }
.gf-root[data-tone="dark"] .gf-lines i { background: rgba(255, 255, 255, .08); }
.gf-root[data-tone="dark"] .gf-lines i:first-child { background: rgba(255, 255, 255, .16); }

.gf-sheet--drop { animation: gf-drop .85s var(--gf-ease) both; }
@keyframes gf-drop {
  0% { translate: 0 -190px; rotate: -9deg; opacity: 0; }
  35% { opacity: 1; }
  72% { translate: 0 10px; rotate: 1deg; }
  100% { translate: 0 0; rotate: 0deg; opacity: 1; }
}

/* ---- front glass ----------------------------------------------------------- */
.gf-front {
  position: absolute;
  left: 0;
  top: 72px;
  width: 340px;
  height: 200px;
  z-index: 10;
  -webkit-backdrop-filter: blur(22px) saturate(1.45);
  backdrop-filter: blur(22px) saturate(1.45);
  transform-origin: 50% 100%;
  transform: perspective(760px) rotateX(var(--gf-hinge));
  transition: transform .75s var(--gf-spring), translate .9s var(--gf-ease), opacity .9s var(--gf-ease);
}
.gf-front--bump { animation: gf-bump .7s var(--gf-ease) .38s both; }
@keyframes gf-bump {
  0% { scale: 1; }
  35% { scale: 1.018 .975; }
  70% { scale: .996 1.006; }
  100% { scale: 1; }
}
.gf-tint {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(255, 255, 255, .72) 0%, rgba(255, 255, 255, .88) 42%, rgba(255, 255, 255, .98) 100%);
}
.gf-root[data-tone="dark"] .gf-tint {
  background: linear-gradient(180deg, rgba(18, 15, 40, .44) 0%, rgba(10, 10, 26, .78) 44%, rgba(5, 5, 16, .96) 100%);
}
.gf-spec {
  position: absolute;
  inset: 0;
  background: radial-gradient(260px 200px at calc(50% + var(--gf-px) * 46%) calc(30% + var(--gf-py) * 40%), rgba(255, 255, 255, .5), rgba(255, 255, 255, 0) 70%);
  mix-blend-mode: soft-light;
  opacity: .9;
  transition: background-position .6s var(--gf-ease);
  pointer-events: none;
}
.gf-root[data-tone="dark"] .gf-spec { mix-blend-mode: screen; opacity: .16; transition: opacity .35s var(--gf-ease); }
.gf-root[data-tone="dark"]:active .gf-spec,
.gf-root[data-tone="dark"][data-open] .gf-spec { opacity: .28; }
.gf-front-rim { width: 340px; height: 200px; transition: opacity .35s var(--gf-ease), filter .35s var(--gf-ease); }
.gf-front-rim path { stroke-width: 2.2; transition: stroke-width .3s var(--gf-ease); }
.gf-root[data-tone="light"] .gf-front-rim path { stroke: rgba(15, 23, 42, .16); stroke-width: 1.8; }
.gf-root[data-tone="dark"] .gf-front-rim { opacity: .55; }
.gf-root[data-tone="dark"]:active .gf-front-rim,
.gf-root[data-tone="dark"][data-open] .gf-front-rim,
.gf-root[data-tone="dark"][data-menu-open] .gf-front-rim {
  opacity: 1;
  filter: drop-shadow(0 0 9px rgba(139, 92, 246, .75)) drop-shadow(0 0 18px rgba(59, 130, 246, .45));
}
.gf-root[data-tone="dark"]:active .gf-front-rim path,
.gf-root[data-tone="dark"][data-open] .gf-front-rim path,
.gf-root[data-tone="dark"][data-menu-open] .gf-front-rim path {
  stroke-width: 3;
}
.gf-front-glow-rim {
  top: 72px;
  width: 340px;
  height: 200px;
  z-index: 11;
  opacity: 0;
  transform-origin: 50% 100%;
  transform: perspective(760px) rotateX(var(--gf-hinge));
  transition:
    transform .75s var(--gf-spring),
    opacity .35s var(--gf-ease),
    filter .35s var(--gf-ease);
}
.gf-front-glow-rim path {
  stroke-width: 1.8;
}
.gf-root[data-tone="dark"]:active .gf-front-glow-rim {
  opacity: .75;
  filter: drop-shadow(0 0 8px rgba(139, 92, 246, .82)) drop-shadow(0 0 18px rgba(59, 130, 246, .48));
}
.gf-root[data-tone="dark"][data-open] .gf-front-glow-rim,
.gf-root[data-tone="dark"][data-menu-open] .gf-front-glow-rim {
  opacity: 1;
  filter: drop-shadow(0 0 10px rgba(139, 92, 246, .88)) drop-shadow(0 0 22px rgba(59, 130, 246, .55));
}

.gf-hit {
  all: unset;
  position: absolute;
  inset: 0;
  z-index: 1;
  cursor: pointer;
}
.gf-hit:focus-visible ~ .gf-label .gf-title { text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 4px; }
.gf-front:has(.gf-hit:focus-visible) .gf-front-rim path { stroke-width: 4.5; }

.gf-front-tab {
  position: absolute;
  left: 18px;
  top: 7px;
  width: 126px;
  height: 26px;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 7px;
  pointer-events: none;
}
.gf-front-top-right {
  position: absolute;
  right: 12px;
  top: 34px;
  z-index: 4;
}
.gf-custom-body {
  position: absolute;
  left: 20px;
  right: 86px;
  top: 42px;
  bottom: 18px;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;
  color: var(--gf-ink);
}

.gf-label {
  position: absolute;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-width: 200px;
  pointer-events: none;
  color: var(--gf-ink);
}
.gf-root[data-place="bottom-left"] .gf-label { left: 28px; bottom: 32px; }
.gf-root[data-place="top-left"] .gf-label { left: 28px; top: 34px; }
.gf-root[data-place="top-right"] .gf-label { right: 32px; top: 52px; align-items: flex-start; }
.gf-title {
  font-size: 18px;
  font-weight: 500;
  line-height: 1.15;
  letter-spacing: -.012em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gf-meta {
  font-family: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  letter-spacing: .03em;
  color: var(--gf-ink-soft);
  white-space: nowrap;
  animation: gf-roll .5s var(--gf-ease) both;
}
@keyframes gf-roll {
  from { opacity: 0; translate: 0 7px; filter: blur(3px); }
  to { opacity: 1; translate: 0 0; filter: blur(0); }
}

/* ---- the key: + or ··· ------------------------------------------------------ */
.gf-key {
  all: unset;
  box-sizing: border-box;
  position: absolute;
  right: 20px;
  bottom: 18px;
  z-index: 12;
  width: 54px;
  height: 54px;
  border-radius: 16px;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: transform .35s var(--gf-spring), box-shadow .35s var(--gf-ease), background .35s var(--gf-ease);
}
.gf-key:hover { transform: translateY(-2px); }
.gf-key:active { transform: translateY(0) scale(.93); transition-duration: .12s; }
.gf-key:focus-visible { outline: 2px solid #8b5cf6; outline-offset: 3px; }
.gf-key--add {
  color: #fff;
  background: radial-gradient(120% 90% at 50% 0%, #3a3a3f 0%, #121214 55%, #050506 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, .22),
    inset 0 -3px 8px rgba(0, 0, 0, .7),
    0 0 0 1px rgba(0, 0, 0, .75),
    0 14px 22px -8px rgba(0, 0, 0, .55),
    0 3px 6px -2px rgba(0, 0, 0, .35);
}
.gf-root[data-tone="dark"] .gf-key--add {
  color: #111113;
  background: radial-gradient(120% 90% at 50% 0%, #ffffff 0%, #ececee 55%, #d2d2d6 100%);
  box-shadow: inset 0 1px 0 #fff, inset 0 -3px 8px rgba(0, 0, 0, .14), 0 0 0 1px rgba(0, 0, 0, .4), 0 14px 22px -8px rgba(0, 0, 0, .7);
}
.gf-key--more {
  color: #111113;
  background: linear-gradient(180deg, rgba(255, 255, 255, .92) 0%, rgba(226, 226, 230, .82) 100%);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  box-shadow:
    inset 0 1px 0 #fff,
    inset 0 -2px 4px rgba(0, 0, 0, .06),
    0 0 0 1px rgba(0, 0, 0, .16),
    0 10px 18px -8px rgba(0, 0, 0, .3);
}
.gf-root[data-tone="dark"] .gf-key--more {
  color: #ede9fe;
  background: linear-gradient(180deg, rgba(139, 92, 246, .2) 0%, rgba(59, 130, 246, .08) 100%);
  box-shadow: inset 0 1px 0 rgba(221, 214, 254, .28), 0 0 0 1px rgba(167, 139, 250, .2), 0 10px 18px -8px rgba(0, 0, 0, .7);
}
.gf-key--more[aria-expanded="true"] { transform: scale(.96); }
.gf-glyph { display: block; max-width: none; fill: none; stroke: currentColor; stroke-linecap: round; }
.gf-glyph--plus { width: 24px; height: 24px; stroke-width: 1.6; animation: gf-turn .6s var(--gf-spring); }
.gf-glyph--more { width: 26px; height: 11px; stroke-width: 1.7; }
@keyframes gf-turn { from { rotate: -90deg; } to { rotate: 0deg; } }

/* ---- menu ------------------------------------------------------------------- */
.gf-menu {
  position: absolute;
  right: 16px;
  bottom: 82px;
  z-index: 30;
  min-width: 196px;
  max-width: 244px;
  max-height: 290px;
  overflow-y: auto;
  padding: 6px;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  background: rgba(252, 252, 253, .88);
  -webkit-backdrop-filter: blur(24px) saturate(1.6);
  backdrop-filter: blur(24px) saturate(1.6);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .9), 0 0 0 .5px rgba(0, 0, 0, .14), 0 24px 48px -16px rgba(10, 12, 20, .4);
  transform-origin: 100% 100%;
  opacity: 0;
  visibility: hidden;
  transform: translateY(6px) scale(.94);
  transition: opacity .2s var(--gf-ease), transform .32s var(--gf-spring), visibility 0s .32s;
}
.gf-menu[data-open] { opacity: 1; visibility: visible; transform: none; transition-delay: 0s; }
.gf-root[data-tone="dark"] .gf-menu {
  background: rgba(11, 10, 26, .96);
  box-shadow: inset 0 1px 0 rgba(196, 181, 253, .2), 0 0 0 1px rgba(139, 92, 246, .22), 0 24px 48px -16px rgba(0, 0, 0, .92);
}
.gf-menu-item {
  all: unset;
  box-sizing: border-box;
  padding: 9px 12px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 560;
  color: #18181b;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gf-root[data-tone="dark"] .gf-menu-item { color: #f4f4f5; }
.gf-menu-item:hover, .gf-menu-item:focus-visible { background: rgba(24, 24, 27, .07); }
.gf-root[data-tone="dark"] .gf-menu-item:hover, .gf-root[data-tone="dark"] .gf-menu-item:focus-visible { background: rgba(139, 92, 246, .18); }
.gf-menu-item--danger { color: #d92d20; }
.gf-root[data-tone="dark"] .gf-menu-item--danger { color: #ff6b5e; }
.gf-menu-item--disabled { opacity: .45; cursor: not-allowed; }

/* ---- entrance: the folder assembles itself ---------------------------------- */
.gf-root:not([data-entered]) .gf-back,
.gf-root:not([data-entered]) .gf-back-rim { translate: 0 14px; opacity: 0; }
.gf-root:not([data-entered]) .gf-sheet { translate: 0 -32px; opacity: 0; }
.gf-root:not([data-entered]) .gf-front { translate: 0 22px; opacity: 0; }
.gf-root:not([data-entered]) .gf-key { opacity: 0; scale: .75; }
.gf-root:not([data-entered]) .gf-shadow { opacity: 0; }
.gf-back, .gf-back-rim { transition: translate .55s var(--gf-ease), opacity .5s var(--gf-ease); }
.gf-root[data-entered] .gf-sheet { transition-delay: calc(var(--gf-depth) * 28ms), 0s, calc(.08s + var(--gf-depth) * 45ms), calc(.08s + var(--gf-depth) * 45ms); }
.gf-root[data-entered] .gf-front { transition-delay: 0s, .18s, .18s; }
.gf-key { transition: transform .35s var(--gf-spring), box-shadow .35s var(--gf-ease), opacity .4s var(--gf-ease) .3s, scale .45s var(--gf-spring) .3s; }

@media (prefers-reduced-motion: reduce) {
  .gf-root *, .gf-root *::before, .gf-root *::after {
    transition-duration: 0s !important;
    transition-delay: 0s !important;
    animation: none !important;
  }
  .gf-tilt { transform: none; }
}
`
