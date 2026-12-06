# Transparency Order

Keeps objects visible inside glass, liquid and other transparent cubes by drawing contents before the transparent
cubes around them.

## Usage

- Toggle with **View > Transparency Order** (on by default, remembered between sessions).
- Transparent cubes are detected from their texture (semi-transparent pixels) or from names such as `glass`,
  `window`, `transparent`, `crystal`, `ice` and `water`.
- Cubes named `liquid`, `glow`, `inner`, `potion`, `contents` or `fill`, and cubes that lie completely inside a
  transparent cube, are drawn first.
- Cubes with a manual render order ("in front" / "behind") are never changed.

## AI usage

This plugin was developed with an AI coding assistant (Claude). It does not use AI at runtime and contains no
AI-generated images. See the repository README for details.
