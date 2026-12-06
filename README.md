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
