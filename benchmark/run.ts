import { readFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import sharp from 'sharp'
import { extractPerceptualTheme, type Pixel } from '../src/model'
import { matchedPaletteDistance } from '../src/metric'

type Themes = Map<string, Pixel[][]>

function parseColors(value: string): Pixel[] {
  return value.trim().split(' ').map((triplet) => {
    const [r, g, b] = triplet.split(',').map(Number)
    return { r, g, b }
  })
}

async function parseHumanFile(path: string): Promise<Themes> {
  const rows = (await readFile(path, 'utf8')).trim().split(/\r?\n/).slice(1)
  const result: Themes = new Map()
  for (const row of rows) {
    const columns = row.split('\t').map((value) => value.replace(/^"|"$/g, ''))
    const image = columns[2]
    const themes = result.get(image) ?? []
    themes.push(parseColors(columns[3]))
    result.set(image, themes)
  }
  return result
}

async function parseMachineFile(path: string): Promise<Map<string, Pixel[]>> {
  const rows = (await readFile(path, 'utf8')).trim().split(/\r?\n/).slice(1)
  return new Map(rows.map((row) => {
    const columns = row.split('\t')
    return [columns[2], parseColors(columns[3])]
  }))
}

async function imagePixels(path: string): Promise<Pixel[]> {
  const { data, info } = await sharp(path)
    .resize({ width: 320, height: 320, fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const pixels: Pixel[] = []
  for (let index = 0; index < data.length; index += info.channels) {
    const alpha = data[index + 3]
    if (alpha < 10) continue
    pixels.push({ r: data[index], g: data[index + 1], b: data[index + 2], weight: alpha / 255 })
  }
  return pixels
}

function evaluate(predictions: Map<string, Pixel[]>, references: Themes) {
  const imageScores: number[] = []
  let referenceCount = 0
  for (const [image, themes] of references) {
    const prediction = predictions.get(image)
    if (!prediction || prediction.length !== 5) continue
    referenceCount += themes.length
    imageScores.push(themes.reduce(
      (sum, theme) => sum + matchedPaletteDistance(prediction, theme), 0
    ) / themes.length)
  }
  return {
    images: imageScores.length,
    references: referenceCount,
    meanDeltaE76: imageScores.reduce((sum, score) => sum + score, 0) / imageScores.length,
  }
}

async function main() {
  const argument = process.argv[2]
  if (!argument) throw new Error('Pass the absolute path to the extracted eval/set1 directory')
  const dataset = resolve(argument)
  const turk = await parseHumanFile(join(dataset, 'turk.tsv'))
  const artist = await parseHumanFile(join(dataset, 'art.tsv'))
  const predictions = new Map<string, Pixel[]>()
  const images = [...turk.keys()].sort()

  for (const image of images) {
    const theme = extractPerceptualTheme(await imagePixels(join(dataset, image)))
    predictions.set(image, theme.map((color) => color.rgb))
    process.stderr.write(`processed ${basename(image)}\n`)
  }

  const baselines: Record<string, unknown> = {}
  for (const file of ['kmeans.tsv', 'cmeans.tsv', 'optimized.tsv']) {
    try {
      const prediction = await parseMachineFile(join(dataset, file))
      baselines[file] = { turk: evaluate(prediction, turk), artist: evaluate(prediction, artist) }
    } catch (error) {
      if (file !== 'optimized.tsv') throw error
    }
  }

  console.log(JSON.stringify({
    schemaVersion: 1,
    metric: 'mean minimum-bipartite-matched CIELAB DeltaE76; lower is better',
    model: { turk: evaluate(predictions, turk), artist: evaluate(predictions, artist) },
    baselines,
  }, null, 2))
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
