# The 3D laptop

The laptop in "Sample client sites" on the homepage. The body is modelled by hand in Blender,
measured from the published size and photos of the ASUS TUF Gaming A16 (2025). No ASUS photo or
3D file is used on the site.

| File | What it is |
| --- | --- |
| `notebook.blend.py` | Builds the whole body in Blender: ports, vents, keys, hinges, lettering |
| `keys.json` | Place and size of all 103 keys in centimetres. Blender and the key pictures both read it |
| `keys.py` | Draws the letters and symbols on the keys, and their glow |
| `studio.src.js`, `studio.py` | The studio light, saved as one picture |
| `laptop3d.src.js` | Light, colours, RGB keys and the screen (Three.js, MIT licence) |
| `../../js/laptop.js` | Scroll, drag, tap to close, buttons. Loads the rest when a visitor is near |
| `../../js/laptop3d.js` | Built file, do not edit |
| `../../assets/laptop/` | Model, soft shadows, site screenshots, still pictures |

## Build again

Needs Node and Blender 5.x.

```
npm install
blender -b --factory-startup -P notebook.blend.py -- build
npm run model
npm run viewer
```

Blender also writes `build/notebook-ao.png` (soft shadows). Save it as
`assets/laptop/notebook-ao.webp`, after a 5 px median and a 1 px blur to remove the noise.
Add `--fast` after `build` for a quick low-detail version.

After a change in `keys.json` or `keys.py`, run `python keys.py ../../assets/laptop`.
After a change in `studio.src.js`, run `npm run studio` and `python studio.py 128`.
