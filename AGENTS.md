# Visual Baselines

Rules for people and coding agents changing anything the app renders. See `README.md` for commands and setup.

## Accepting changes

- When a change alters rendered output, accept the affected baselines in the same change. Run `bin/visual update` for the affected spec files, review each changed PNG with `git diff`, and commit them with the code. Never leave accepted UI changes for a later change to discover: drift is far harder to attribute once unrelated commits land on top of it.
- Update mode rewrites only baselines that fail comparison and creates missing ones, so every changed PNG is a real change in appearance. Be able to explain each one before committing it.
- A new test that reaches a screenshot needs its baseline generated and committed alongside it. A missing baseline fails the next run.
- Only write baselines with `bin/visual`. Screenshots taken on the host render differently from the pinned container and will not match.

## Coverage

- The suite captures the state each test ends on, plus named `visual.checkpoint()` calls. If a UI change moves no baseline, treat that as a gap, not a pass: add a checkpoint or a test that ends on the changed state.

## Determinism

- A spec file must produce the same screenshots when it runs alone against freshly seeded data. A spec that changes shared state must restore it or use its own fixture data, so other specs never render its writes.
- A retried test must capture exactly what its first attempt did. Set explicit target values rather than toggling whatever is current, and reset state an earlier attempt left behind.
- Mask values that change between runs (generated IDs, relative times, live data) with `data-visual-mask` or the `mask` option. A mask paints over the element's box, so masked content needs a fixed size, or the box itself drifts.
- Prefer fixed fixture values to masks where you control the data; a mask hides regressions inside it.

## Reading failures

- Read a cluster of failures for a shared cause before attributing them one by one. Identical diff pixel counts across unrelated specs, or a uniform page-height change, usually means one change, not many.
- Tell a changed appearance from changed data. A diff that only alters a rendered value points at seeded or shared test state, not styling; updating the baseline would bake in the wrong value.
- In a serial spec file, the first failure skips the rest of the file. Fix it first; later failures may be consequences.
