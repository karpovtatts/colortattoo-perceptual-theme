# ColorTattoo Perceptual Theme Model

An open, tattoo-practice-informed color-theme extractor evaluated against human- and artist-selected themes from the Stanford Color Themes Dataset.

The practical problem was formulated by **Alexey Karpov, a tattoo artist with 12 years of professional experience (Tomsk, Russia)**. In studio work, a useful theme is not merely the five largest pixel populations. A small contrasting accent can define an image, while an RGB average can produce a color that never existed in the reference.

The model therefore:

- clusters in perceptual CIELAB space;
- returns source-image medoids instead of synthetic RGB averages;
- creates a separate compact five-color theme;
- preserves meaningful accents without promoting isolated noise;
- weights partially transparent pixels;
- keeps the compact professional summary separate from the detailed shade map.

## Human-grounded evaluation

The complete Stanford corpus was used: 40 images, 1,600 Mechanical Turk themes and 110 artist themes. Scores use permutation-invariant minimum bipartite matching with mean CIELAB ΔE76; lower is better.

| Method | Turk | Artist |
|---|---:|---:|
| Previous product summary | 24.8320 | — |
| **ColorTattoo compact LAB-medoid theme** | **20.4993** | **21.9135** |
| Stanford K-means | 20.8468 | 22.1020 |
| Stanford C-means | 21.7859 | 22.2004 |

The Stanford trained regression model remains stronger on its own 10-image test subset (`19.5489` Turk, `19.8796` artist). We do not claim to outperform it. The measured improvement over the previous ColorTattoo production summary is approximately 17.4%.

## Run

```bash
npm install
npm test
npm run privacy:check
npm run benchmark -- "/path/to/colorThemes-dataset/eval/set1"
```

The Stanford dataset is not bundled or downloaded automatically. See [`NOTICE.md`](NOTICE.md), [`METHODOLOGY.md`](METHODOLOGY.md), and [`PRIVACY.md`](PRIVACY.md).

Code and documentation: BSD-3-Clause-Attribution © 2026 Alexey Karpov — free to use and modify, but any redistribution in any form must retain the author acknowledgment (clause 4 in [`LICENSE`](LICENSE)).
