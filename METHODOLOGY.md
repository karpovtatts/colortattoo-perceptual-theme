# Methodology

## Research question

Can a compact theme based on perceptual clustering and real source-image medoids match human-selected image themes more closely than the previous ColorTattoo summary and standard clustering baselines?

## Dataset

Stanford Color Themes Dataset, set 1:

- 40 images: 20 paintings and 20 photographs;
- 1,600 five-color Mechanical Turk themes;
- 110 five-color artist themes covering the 10-image test subset;
- published K-means, C-means and regression-model outputs.

The archive is external and must not be committed. See `NOTICE.md`.

## Image processing

1. Decode sRGB pixels.
2. Resize so the longest edge is at most 320 pixels.
3. Exclude pixels with alpha below 10/255.
4. Weight remaining pixels by alpha/255.
5. Convert sRGB to CIELAB using D65 reference white.
6. Initialize centers deterministically: start with the source color farthest from the weighted LAB image mean, then repeatedly select the color farthest from its nearest existing center.
7. Assign pixels by ΔE76.
8. Compute a weighted LAB center for every cluster.
9. Replace that center with the nearest source pixel (medoid).
10. Iterate until center movement is below the convergence threshold or the iteration limit is reached.
11. Reassign all pixels to final medoids before calculating population.

The five-color theme is calculated independently from the detailed shade map. This prevents a detailed 16+ cluster partition from determining the professional summary by accident.

## Evaluation metric

Both predicted and reference themes contain five colors. For every possible one-to-one assignment, calculate:

```text
distance(A, B) = min_permutation(Σ ΔE76(Aᵢ, Bπ(i))) / 5
```

This is the five-element form of minimum bipartite matching used by the Stanford evaluation code. The score is invariant to color order. Each predicted image theme is compared to every human theme for that image; distances are averaged per image and then across images, so images with more rows cannot dominate the corpus result.

## Baselines and fairness

- Stanford K-means and C-means are read from their published TSV files.
- The trained regression model is reported only on the 10-image subset for which `optimized.tsv` contains predictions.
- Training and test scores are not silently mixed.
- Aggregate metrics are reported even when they weaken the narrative.
- No Stanford image or human row is included in this repository.

## Product-specific post-processing

The application additionally:

- excludes almost-white and almost-black output colors;
- groups close shades using complete-link clustering;
- classifies dominant, accent and neutral roles;
- inserts compact-theme medoids by replacing their nearest detailed representatives, keeping the UI result count stable.

The standalone core focuses on the benchmarkable five-color extraction. Product post-processing is documented because it affects what a user sees, but the reported five-color metric is calculated before tattoo-specific display exclusions.

## Reproduction

```bash
npm install
npm test
npm run benchmark -- "/absolute/path/to/colorThemes-dataset/eval/set1"
```

The runner validates required files and writes only aggregate JSON to stdout. It does not export participant IDs or logs.
