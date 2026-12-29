# Human studies in the Dissection Lab

Open **Human dissection** on the landing page, Explore or Virtual Labs. The
hosted Biology route `/#lab/human` opens the thorax on the instrument tray.
It loads the selected 3D preparation without loading a frog or a full
illustration first. Probe the lungs to start. The task then uses the
scalpel and forceps on the model's pericardium. Locate marks a visible
point on the mesh. Undo reverses actions. Models opens all 24 preparations.
In Chest wall, Neck, Back and the four limbs, **Focus** brings the current
structure closer without leaving the working tray. **Fit** restores the whole
specimen. Focus is omitted on very short screens. While a prepared muscle is
held, the forceps raise the local surface and the ends trail the grip. A short
pull returns it to the preparation. A full transfer places it on the tray.
Search supports the six study routes, with
`/cage`, `/cavity`, `/heart`, `/kidney`, `/brain` and `/abdomen` appended
to `/#lab/human`. Each opens its matching 3D preparation.

The original `/#lab` still opens on the frog. Its **Human anatomy** shortcut
and the specimen picker both preserve the current attempt underneath.
The standalone tray is at `/dissection/`. Atlas pauses the scene and opens
the corresponding illustration where available. Back to lab restores the
same attempt, even after browsing other illustrations. Dissect on a different
study starts its preparation. Use Atlas during startup or if WebGL fails
to open the illustrated guide, also available at `/dissection/?mode=atlas`.
Layers opens all six illustrations. The step number opens a three-step
sequence for the current region. The pointer guides printed on the six supplied
illustrations are visual cues. Only the 3D controls operate on meshes.

## Build boundary

`scripts/stage-web.py` uses a closed asset list, adds the hosted marker and
inserts `src/human/host-hook.js` at the single page-renderer lookup in the tested
web document. It preserves the original lab source and the general offline
download. The small picker adapter suspends the existing renderer and stops
tracking before mounting the new desk. Returning requires an origin- and
source-checked message and restores the original picker.

`src/human/index.html` and its local CSS and scripts implement the study desk.
Small local 3D previews in `thumbs.js` keep the other five full illustrations
off the network until selected. An incomplete image cannot accept an answer.
`table.html` is the self-contained instrument source with vendored dependencies
in its import map. Model packs and the two optional animal scans in `atlas/`
are fetched on demand, from the same origin with digest verification.
Serve the .bin files unchanged over HTTPS or localhost. The model packs
are gzip files and must reach the application as binary data.

Run the normal web build and staging checks, then serve `web-dist` over
localhost. With Chrome and Playwright installed run
`node tests/human-routes.cjs http://127.0.0.1:8742/`,
`node tests/human-site.cjs http://127.0.0.1:8742/`,
`node tests/human-tools.cjs http://127.0.0.1:8742/` and
`node tests/human-muscle.cjs http://127.0.0.1:8742/`, substituting the server
port. The tests use clean profiles at desktop and phone sizes. They check the
native instruments with pointer and touch input, undo, pauses, the 3D heart,
the specimen picker and restoring the original frog or fish.

## Model limits and attribution

These are teaching approximations. The artwork, projected flow paths, registered
surfaces and simplified organs have different levels of detail. Distances are
in local display units. Certain soft surfaces respond to probe and forceps
contact with a temporary depression of at most 0.08 model units. Static
geometry is restored on release. The response has no calibrated force or
stiffness. A separate bounded displacement follows the forceps during a
muscle transfer. Release, interruption and Undo clear this deformation.
The fibre, tendon, lobular and surface patterns are illustrative. Curvature
shading uses neighbouring triangles on each mesh and leaves the original
coordinates intact. The flow illustration advances enlarged tracers in
artwork coordinates at a nominal pulse of 1.2 cycles per second. The table
uses separate gravity, surface adhesion, drag, coalescence and timed surface
film effects on qualifying cuts. Its fluid level is a display preference.
No blood-loss measurement or clinical inference is supported.

Adapted [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html)
meshes © The Database Center for Life Science,
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modifications
include grouping, positioning, colouring, scale conversion and shading.
The thorax has illustrative lungs and coverings. The brain hides a hemisphere
for the medial view. The 3D kidney shows its exterior. The interactive
renal section and ventricular section belong to the illustrated studies.
Animal asset notes and Three.js licence text are embedded in the table.
