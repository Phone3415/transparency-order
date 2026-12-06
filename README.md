# Transparency Order

A [Blockbench](https://www.blockbench.net) plugin that keeps objects visible inside glass, liquid and other
transparent cubes.

Blockbench draws transparent faces in the order the cubes were created, so anything placed inside a see-through
cube can disappear behind it. Transparency Order gives cubes a render order so that contents are drawn before the
transparent shell around them.

## Install

1. Download `transparency_order.js` from this repository.
2. In Blockbench open **File > Plugins**, choose **Load Plugin from File** and select the file.

## Use

Toggle it with **View > Transparency Order**. It is on by default and the setting is remembered.

## How it decides

- A cube is a **transparent shell** if one of its textures has semi-transparent pixels, or its name contains
  `glass`, `window`, `transparent`, `crystal`, `ice` or `water`.
- A cube is **inner** if its name contains `liquid`, `glow`, `inner`, `potion`, `contents` or `fill`, or if it lies
  completely inside a transparent shell (rotated shells are handled).
- Inner cubes are drawn first, shells last. Cubes with a manual render order ("in front" / "behind") are left alone.

Texture scans are cached per texture, and all triggers are merged into a single update that runs once the editor has
gone idle, so large models do not stall.

## License

MIT, see [LICENSE](LICENSE).

## AI usage

This plugin was written with the help of an AI coding assistant (Claude, via Claude Code), not by hand.

- **Code:** the assistant wrote the plugin source from a description of the desired behaviour.
- **Origin:** it was made as an independent replacement for the existing *Transparency Fix* plugin by Larsonix,
  after that plugin caused very long freezes on a large model. The goal and the naming hints (`glass`, `liquid`, ...)
  follow the same idea, but the implementation is separate: different caching, an exact rotated-box containment test
  and a single debounced update. The assistant had read the older plugin's source while working, so this is not a
  strict clean-room rewrite.
- **Testing:** it was run inside a real Blockbench (Electron) build against a synthetic scene (glass, inner, outside,
  liquid and rotated-shell cases, toggling, manual render order, unloading) and against a 390-cube model, where the
  resulting render order matched the old plugin's and opening the file no longer froze the app.
- **No AI art or runtime AI:** the plugin uses no generative AI at runtime and ships no AI-generated images.
- **Responsibility:** the maintainer reviews and is responsible for this code. Bug reports and pull requests are
  welcome.

Because of the AI-assisted origin, this plugin is distributed from this repository only and is not submitted to the
official Blockbench plugin list, whose rules require authors to fully understand AI-assisted code.

## Credits

Inspired by *Transparency Fix* by Larsonix. No code was copied from it.
