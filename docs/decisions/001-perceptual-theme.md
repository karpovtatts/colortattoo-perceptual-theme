# ADR-001: Separate the perceptual theme from the detailed shade map

## Status

Accepted

## Date

2026-08-20

## Context

The application can expose 8–120 detailed shades, while a professional first reading needs a compact answer. Selecting the five largest or first classified colors from a 16-cluster map produced a mean distance of 24.8320 to Stanford human themes. The detailed partition optimizes a different question and can spend several centers on one large tonal region.

## Decision

Compute a separate five-cluster CIELAB medoid theme. Use it for the professional summary and embed its colors into the detailed result by replacing the closest detailed representatives. Keep the total number of displayed cards stable.

## Alternatives considered

### Take the five most populous detailed clusters

Rejected: measured 28.7901 against Turk themes and systematically lost small salient colors.

### Classify roles directly from 16 clusters

Rejected as the summary source: measured 24.8320 and made the result dependent on a detail setting.

### Use CIEDE2000 for every assignment

Rejected for the hot loop: a browser experiment exceeded 30 seconds. ΔE76 is used iteratively; CIEDE2000 remains appropriate for small final comparisons.

### Train on Stanford human themes

Deferred: it would introduce a larger model, training pipeline and leakage concerns. The compact medoid change provides a measured product improvement without training on the evaluation rows.

## Consequences

- The summary has a stable meaning independent of detail count.
- Processing performs one additional five-cluster pass.
- Theme colors are real source pixels.
- The method is still not semantic and can miss a small meaningful object.
- Future changes must report both human and artist results and preserve the detailed-map contract.
