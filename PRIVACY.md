# Privacy and publication safety

This directory was assembled as a clean publication boundary. It intentionally contains no production deployment data, customer photographs, tattoo references, local application state or repository history.

## Never publish

- credentials, tokens, private keys, cookies or environment files;
- server configuration or the contents of private infrastructure notes;
- client photographs, tattoos or reference images without explicit permission;
- raw browser storage, saved recipes or personal ink palettes;
- raw Stanford participant rows: they include participant IDs, display properties and interaction logs;
- filesystem paths containing workstation usernames;
- image metadata that can contain names, locations, device identifiers or timestamps.

## Safe release procedure

1. Publish `model/` as a new repository, not as a filtered copy of the product repository.
2. Run `npm run privacy:check` from this directory.
3. Inspect staged files with `git diff --cached --name-only`.
4. Run a dedicated secret scanner such as Gitleaks on the new repository.
5. Strip EXIF from every original example image and review it visually.
6. Verify licenses and attribution for every non-code asset.
7. Make the first public commit only after these checks pass.

The automated scanner is a guardrail, not proof that disclosure is impossible. Human review remains mandatory.
