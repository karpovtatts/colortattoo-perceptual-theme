# Benchmark data

Do not place dataset contents under version control. The `.gitignore` excludes `benchmark/data/`.

Download the archive from the author, verify size and MD5 from `NOTICE.md`, extract it outside the repository, and pass the absolute `eval/set1` path to the runner.

Required files:

- 40 source `.png` images;
- `turk.tsv`;
- `art.tsv`;
- `kmeans.tsv`;
- `cmeans.tsv`;
- optionally `optimized.tsv`.

The runner parses only image names and five selected RGB colors. Participant IDs, screen properties and interaction logs are never included in output.
