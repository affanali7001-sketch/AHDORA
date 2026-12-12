# Embedded images (generated)

The 10 redesign images live here as base64 data-URI TypeScript modules
because the GitHub push tool for the `native-app` branch is **text-only**:
`push-files` rejects binary PNGs ("snapshot file is not UTF-8"), so the
PNGs in `native/assets/images/` can never reach the branch that way — and
Metro fails the CI build with `Unable to resolve module
../../assets/images/welcome-mosque.png` when they are missing (Run #63,
2026-12-12).

Regenerate after changing any source image:

```sh
python3 tools/embed-images.py
```

Heroes are re-encoded as JPEG quality 82, max 1200 px wide (they render in
~200 px tall cards, so this is visually identical on a phone); avatars stay
PNG. Originals are untouched in `native/assets/images/`.

Use as `{ uri: WELCOME_MOSQUE_URI }` — a valid `ImageSourcePropType` for
`<Image>` / `<ImageBackground>` / `HeroImageCard`.

To go back to file-based assets once the PNGs are on the branch (e.g.
uploaded via the GitHub web UI), restore the `require()` calls at the 9
usage sites and delete this folder.
