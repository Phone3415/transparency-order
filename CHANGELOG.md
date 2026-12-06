# Changelog

## 1.0.0
- First release.
- Detects transparent cubes by texture alpha (cached per texture) or by name.
- Exact containment test for rotated cubes.
- Single debounced update for all triggers; restores original render orders when toggled off or unloaded.
- Skips cubes with a manual render order.
