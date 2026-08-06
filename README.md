# Pitch Flight 3D

Upload one or more Trackman CSV exports, browse pitcher outings, and view any
individual pitch as a reconstructed 3D flight path (release point → plate,
with movement and spin) in the browser.

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL, drag in a Trackman CSV export (or several),
pick a pitcher/outing from the sidebar, and click any pitch in the list to
open its 3D flight.

## What's here

- `src/lib/csvParser.js` — tolerant Trackman header parsing, pitch-type
  normalization, session grouping
- `src/lib/pitchTypes.js` — canonical pitch-type colors/labels
- `src/lib/trajectory.js` — reconstructs a flight path from release point,
  plate location, and movement (does not rely on Trackman's trajectory-fit
  coefficients)
- `src/lib/pitch3dEngine.js` — Three.js scene: field, camera, seam-spinning
  ball, trail
- `src/lib/stats.js` — per-pitch-type averages (velo, spin, movement, tilt)
- `src/lib/exportCsv.js` — re-exports the original CSV(s) with any corrected
  pitch tags written back in
- `src/components/` — upload screen, session sidebar, pitch list, 3D detail
  modal

## Notes

- `three` is pinned to `0.128.0` — the scene code targets that API surface.
- CSV column names are matched against common Trackman header variants; see
  `HEADER_MAP` in `csvParser.js` if your export uses different names.
