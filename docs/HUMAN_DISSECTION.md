# Human studies in the Dissection Lab

Open **Human dissection** on the landing page, Explore or Virtual Labs. The
hosted Biology route `/#lab/human` loads the desk in the immersive frame
without preparing a frog first. Search supports the six study routes, with
`/cage`, `/cavity`, `/heart`, `/kidney`, `/brain` and `/abdomen` appended
to `/#lab/human`. Choosing another illustration updates that address.

The original `/#lab` still opens on the frog. Its **Human anatomy** shortcut
and the specimen picker both preserve the current attempt underneath.
The standalone desk remains at `/dissection/`. Open Layers for the six
illustrations or all 24 preparations. The step number opens a three-step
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
`node tests/human-routes.cjs http://127.0.0.1:8742/` and
`node tests/human-site.cjs http://127.0.0.1:8742/`, substituting the server
port. This exercises the nested lab with a clean profile on desktop and phone
viewports, including the 3D heart, the native dissection and return to the frog.

## Model limits and attribution

These are teaching approximations. The artwork, projected flow paths, registered
surfaces and simplified organs have different levels of detail. Distances are
in local display units. The flow illustration advances enlarged tracers in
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
