# Divyanshu Pandey · Robotics portfolio

Static website with interactive 3D CAD models (three.js). No build step: open `index.html` through any static server, or host on GitHub Pages.

- `index.html`, `app.js`: page and 3D viewer. Project text lives in the `PROJECTS`, `EXP`, `ACH` arrays in `app.js`.
- `models/*.glb`: CAD converted from STEP (meshopt compressed).
- `tools/convert.mjs`: STEP → GLB with colours. `tools/slim.mjs`: shrink a GLB.
