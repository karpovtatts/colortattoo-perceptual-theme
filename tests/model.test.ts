import { describe, expect, it } from 'vitest'
import { deltaE76, extractPerceptualTheme, rgbToHex, rgbToLab, type Pixel } from '../src/model'
import { matchedPaletteDistance } from '../src/metric'

describe('perceptual theme model', () => {
  it('returns real source colors and is deterministic', () => {
    const bases: Pixel[] = [
      { r: 210, g: 30, b: 25 },
      { r: 25, g: 170, b: 70 },
      { r: 30, g: 65, b: 210 },
      { r: 225, g: 190, b: 35 },
      { r: 115, g: 110, b: 105 },
      { r: 220, g: 90, b: 180 },
    ]
    const pixels = bases.flatMap((pixel, index) =>
      Array.from({ length: 40 - index * 3 }, () => pixel)
    )
    const source = new Set(pixels.map(rgbToHex))
    const first = extractPerceptualTheme(pixels)
    const second = extractPerceptualTheme(pixels)
    expect(first).toEqual(second)
    expect(first).toHaveLength(5)
    expect(first.every((color) => source.has(color.hex))).toBe(true)
  })

  it('uses alpha as population weight', () => {
    const theme = extractPerceptualTheme([
      { r: 255, g: 0, b: 0, weight: 1 },
      { r: 0, g: 0, b: 255, weight: 0.25 },
    ], { colors: 2 })
    expect(theme[0].share).toBeCloseTo(0.8)
    expect(theme[1].share).toBeCloseTo(0.2)
  })

  it('uses perceptual LAB distance', () => {
    expect(deltaE76(rgbToLab({ r: 255, g: 0, b: 255 }), rgbToLab({ r: 0, g: 0, b: 255 })))
      .toBeLessThan(deltaE76(rgbToLab({ r: 255, g: 0, b: 255 }), rgbToLab({ r: 255, g: 0, b: 0 })))
  })

  it('matches palettes independently of order', () => {
    const palette: Pixel[] = [
      { r: 255, g: 0, b: 0 }, { r: 0, g: 255, b: 0 }, { r: 0, g: 0, b: 255 },
    ]
    expect(matchedPaletteDistance(palette, [palette[2], palette[0], palette[1]])).toBeCloseTo(0)
  })
})
