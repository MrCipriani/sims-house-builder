# Sims House Builder 3D

A browser-based 3D architectural house builder inspired by **The Sims 4 Build & Buy Mode**, built with React, TypeScript, Three.js / React Three Fiber, Zustand, and Tailwind CSS.

**Live Demo:** [https://MrCipriani.github.io/sims-house-builder/](https://MrCipriani.github.io/sims-house-builder/)

---

## Features

- **Multi-Story Architecture** — Draw walls, enclosed rooms, fences, floors, and staircases (`Straight` & `L-Shaped`) across up to 3 floors with true ceiling cutouts.
- **Real 3D Openings** — Place single doors, double French doors, archways, casement windows, full-height glazing, bay windows, and round accent windows carved directly into walls with zero z-fighting.
- **Dynamic Roof System** — Build gabled, hipped, shed, and flat roofs with live pitch (`15°–55°`), eave overhang, rotation, and shingle/tile/metal materials.
- **Composite Recessed Pools** — Merge overlapping rectangular pool zones into seamless L-shaped or custom pools with animated caustic water, mosaic tiles, stone coping, ladders, diving boards, and underwater lights.
- **Terrain Sculpting & Painting** — Raise, lower, smooth, flatten, and paint grass, cobblestone, gravel, sand, soil, clover, and mulch with protected foundations under rooms and pools.
- **Rich Build & Buy Catalog** — 65+ stylized 3D furnishings, appliances, lighting, framed procedural gallery artworks, plants, landscaping, patio decor, and pool accessories — each with curated color swatches and SVG preview thumbnails.
- **Sims 4 Wall Cutaway & Time-of-Day Lighting** — Switch between Walls Up / Cutaway / Walls Down and Morning / Afternoon / Sunset / Night lighting with glowing lamps, windows, firepit embers, and underwater pool lights.
- **Undo/Redo, Autosave & JSON Import/Export** — 60-step immutable history, automatic `localStorage` persistence, PNG screenshots, and shareable JSON lot files.
- **Starter Lot Presets** — Launch straight into the furnished **Modern Glass Villa with Pool**, switch to the **Cozy Suburban Cottage with Garden**, or start fresh on the **Empty Meadow Lot**.

---

## Controls & Shortcuts

| Action | Control |
| --- | --- |
| Orbit camera | Right-click drag |
| Pan camera | Middle-click drag / Shift + drag / `WASD` / Arrow keys |
| Zoom | Mouse wheel |
| Snap-rotate camera 45° | `Q` / `Shift+Q` |
| Select / Move tool | `V` |
| Eyedropper (clone item or finish) | `E` / `I` |
| Sledgehammer (demolish) | `K` |
| Rotate placement | `R` / `,` / `.` |
| Free move (ignore grid snap) | Hold `Alt` |
| Toggle build grid | `G` |
| Switch floor up / down | `PageUp` / `PageDown` |
| Delete selected entity | `Delete` / `Backspace` |
| Undo / Redo | `Ctrl+Z` / `Ctrl+Y` (`Ctrl+Shift+Z`) |
| Cancel active tool / selection | `Esc` |
| Controls cheat sheet | `?` |

---

## Local Development

```bash
npm install
npm run dev
```

Build and verify:

```bash
npm run typecheck
npm test
npm run build
```

## Tech Stack

- **UI:** React 18, TypeScript, Tailwind CSS, Lucide Icons
- **3D Engine:** Three.js, React Three Fiber, Drei
- **State:** Zustand (60-step Undo/Redo + debounced autosave)
- **Testing & Build:** Vitest, Vite 6, GitHub Pages Actions
