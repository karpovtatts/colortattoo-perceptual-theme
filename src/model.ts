export interface Pixel {
  r: number
  g: number
  b: number
  /** Pixel contribution, normally alpha / 255. */
  weight?: number
}

export interface Lab {
  l: number
  a: number
  b: number
}

export interface ThemeColor {
  hex: string
  rgb: Pixel
  population: number
  share: number
}

export interface ExtractOptions {
  colors?: number
  maxIterations?: number
  convergenceDeltaE?: number
}

const clampByte = (value: number): number => Math.max(0, Math.min(255, Math.round(value)))
const pixelWeight = (pixel: Pixel): number => Math.max(0, pixel.weight ?? 1)

export function rgbToHex(pixel: Pixel): string {
  return `#${[pixel.r, pixel.g, pixel.b]
    .map((value) => clampByte(value).toString(16).padStart(2, '0'))
    .join('')}`.toUpperCase()
}

export function rgbToLab(pixel: Pixel): Lab {
  const linearize = (channel: number): number => {
    const value = clampByte(channel) / 255
    return value > 0.04045
      ? Math.pow((value + 0.055) / 1.055, 2.4)
      : value / 12.92
  }

  const r = linearize(pixel.r)
  const g = linearize(pixel.g)
  const b = linearize(pixel.b)
  let x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047
  let y = r * 0.2126 + g * 0.7152 + b * 0.0722
  let z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883
  const pivot = (value: number): number =>
    value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116

  x = pivot(x)
  y = pivot(y)
  z = pivot(z)
  return { l: 116 * y - 16, a: 500 * (x - y), b: 200 * (y - z) }
}

export function deltaE76(left: Lab, right: Lab): number {
  return Math.hypot(left.l - right.l, left.a - right.a, left.b - right.b)
}

function uniquePixels(pixels: Pixel[]): Array<{ pixel: Pixel; weight: number; lab: Lab }> {
  const map = new Map<string, { pixel: Pixel; weight: number; lab: Lab }>()
  for (const source of pixels) {
    const pixel = { r: clampByte(source.r), g: clampByte(source.g), b: clampByte(source.b) }
    const key = `${pixel.r},${pixel.g},${pixel.b}`
    const existing = map.get(key)
    if (existing) existing.weight += pixelWeight(source)
    else map.set(key, { pixel, weight: pixelWeight(source), lab: rgbToLab(pixel) })
  }
  return [...map.values()].filter((entry) => entry.weight > 0)
}

function initialize(entries: ReturnType<typeof uniquePixels>, count: number): Pixel[] {
  const totalWeight = entries.reduce((sum, entry) => sum + entry.weight, 0)
  const mean = entries.reduce(
    (sum, entry) => ({
      l: sum.l + entry.lab.l * entry.weight,
      a: sum.a + entry.lab.a * entry.weight,
      b: sum.b + entry.lab.b * entry.weight,
    }),
    { l: 0, a: 0, b: 0 }
  )
  mean.l /= totalWeight
  mean.a /= totalWeight
  mean.b /= totalWeight

  let first = entries[0]
  let farthest = -1
  for (const entry of entries) {
    const distance = deltaE76(entry.lab, mean)
    if (distance > farthest) {
      first = entry
      farthest = distance
    }
  }
  const centers = [first.pixel]

  while (centers.length < count) {
    let best = entries[0]
    let bestScore = -1
    for (const entry of entries) {
      if (centers.some((center) => rgbToHex(center) === rgbToHex(entry.pixel))) continue
      const nearest = Math.min(...centers.map((center) => deltaE76(entry.lab, rgbToLab(center))))
      const score = nearest
      if (score > bestScore) {
        best = entry
        bestScore = score
      }
    }
    centers.push(best.pixel)
  }
  return centers
}

function assign(entries: ReturnType<typeof uniquePixels>, centers: Pixel[]): number[] {
  const centerLabs = centers.map(rgbToLab)
  return entries.map((entry) => {
    let selected = 0
    let distance = Number.POSITIVE_INFINITY
    for (let index = 0; index < centerLabs.length; index++) {
      const candidate = deltaE76(entry.lab, centerLabs[index])
      if (candidate < distance) {
        selected = index
        distance = candidate
      }
    }
    return selected
  })
}

function update(
  entries: ReturnType<typeof uniquePixels>,
  assignments: number[],
  previous: Pixel[]
): Pixel[] {
  return previous.map((fallback, cluster) => {
    const members = entries.filter((_, index) => assignments[index] === cluster)
    if (members.length === 0) return fallback
    const total = members.reduce((sum, member) => sum + member.weight, 0)
    const center = members.reduce(
      (sum, member) => ({
        l: sum.l + member.lab.l * member.weight,
        a: sum.a + member.lab.a * member.weight,
        b: sum.b + member.lab.b * member.weight,
      }),
      { l: 0, a: 0, b: 0 }
    )
    center.l /= total
    center.a /= total
    center.b /= total
    let medoid = members[0]
    let medoidDistance = deltaE76(medoid.lab, center)
    for (let index = 1; index < members.length; index++) {
      const distance = deltaE76(members[index].lab, center)
      if (distance < medoidDistance) {
        medoid = members[index]
        medoidDistance = distance
      }
    }
    return medoid.pixel
  })
}

/**
 * Extracts a compact perceptual theme. Every returned RGB value is a medoid:
 * a color that occurs in the supplied pixels.
 */
export function extractPerceptualTheme(
  pixels: Pixel[],
  options: ExtractOptions = {}
): ThemeColor[] {
  const requested = Math.max(1, Math.floor(options.colors ?? 5))
  const maxIterations = Math.max(1, Math.floor(options.maxIterations ?? 20))
  const threshold = Math.max(0, options.convergenceDeltaE ?? 0.25)
  const entries = uniquePixels(pixels)
  if (entries.length === 0) throw new Error('At least one visible pixel is required')
  const count = Math.min(requested, entries.length)
  let centers = initialize(entries, count)

  for (let iteration = 0; iteration < maxIterations; iteration++) {
    const next = update(entries, assign(entries, centers), centers)
    const movement = Math.max(...centers.map((center, index) => deltaE76(rgbToLab(center), rgbToLab(next[index]))))
    centers = next
    if (movement <= threshold) break
  }

  const finalAssignments = assign(entries, centers)
  const populations = centers.map((_, cluster) =>
    entries.reduce((sum, entry, index) => sum + (finalAssignments[index] === cluster ? entry.weight : 0), 0)
  )
  const total = populations.reduce((sum, value) => sum + value, 0)

  return centers
    .map((rgb, index) => ({
      hex: rgbToHex(rgb),
      rgb,
      population: populations[index],
      share: populations[index] / total,
    }))
    .sort((left, right) => right.population - left.population || left.hex.localeCompare(right.hex))
}
