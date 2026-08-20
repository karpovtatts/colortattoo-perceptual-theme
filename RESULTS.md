# Results and interpretation

## Aggregate scores

Lower mean matched ΔE76 is better.

| Method | Images | Turk themes | Turk score | Artist themes | Artist score |
|---|---:|---:|---:|---:|---:|
| Previous ColorTattoo role summary | 40 | 1600 | 24.8320 | — | — |
| ColorTattoo compact LAB-medoid | 40 | 1600 | 20.4993 | 110 / 10 images | 21.9135 |
| Stanford K-means | 40 | 1600 | 20.8468 | 110 / 10 images | 22.1020 |
| Stanford C-means | 40 | 1600 | 21.7859 | 110 / 10 images | 22.2004 |
| Stanford trained model | 10 | subset | 19.5489 | 110 / 10 images | 19.8796 |

## Supported conclusions

- Separating the five-color theme from the detailed 16-cluster map improved ColorTattoo’s human-theme distance by approximately 17.4%.
- The resulting compact model is competitive with the published clustering baselines on this corpus.
- The measured advantage over K-means is small (`0.1396 ΔE`) and should not be described as decisive without uncertainty analysis or replication on another human-labelled corpus.
- The Stanford trained model remains the strongest reported method on its own test subset.

## Unsupported conclusions

These results do not establish that:

- ColorTattoo is the best color extractor in the world;
- the model understands image semantics;
- screen-color similarity predicts pigment mixing or healed tattoo appearance;
- the same ranking holds on other datasets;
- a 12-year practitioner background replaces controlled user research.

## Runtime observation

In the ColorTattoo mobile production path, a 320-pixel Stanford photograph completed detailed extraction plus the compact theme in approximately `0.99 s` in headless Chrome at a 390×844 viewport, with no console errors or horizontal overflow. Runtime depends on hardware and browser; this number is a smoke measurement, not a universal benchmark.
