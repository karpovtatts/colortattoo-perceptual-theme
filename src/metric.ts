import { deltaE76, rgbToLab, type Pixel } from './model'

function permutations(values: number[]): number[][] {
  if (values.length <= 1) return [values]
  return values.flatMap((value, index) =>
    permutations([...values.slice(0, index), ...values.slice(index + 1)]).map((rest) => [value, ...rest])
  )
}

/** Exact minimum bipartite matching for equally sized small palettes. */
export function matchedPaletteDistance(left: Pixel[], right: Pixel[]): number {
  if (left.length === 0 || left.length !== right.length) {
    throw new Error('Palettes must be non-empty and have equal length')
  }
  if (left.length > 8) throw new Error('Exact permutation matching is limited to 8 colors')
  const leftLab = left.map(rgbToLab)
  const rightLab = right.map(rgbToLab)
  let best = Number.POSITIVE_INFINITY
  for (const permutation of permutations(left.map((_, index) => index))) {
    const score = leftLab.reduce(
      (sum, color, index) => sum + deltaE76(color, rightLab[permutation[index]]),
      0
    )
    best = Math.min(best, score)
  }
  return best / left.length
}
