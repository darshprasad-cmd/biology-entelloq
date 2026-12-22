# Biology delivery and launch release — 22 December 2026

The public app previously downloaded a 44,687,552-byte HTML document (33,661,525 bytes transferred with compression in the audit). The new hosted build uses the existing document scopes and router with content-addressed assets fetched on demand. Its main document is 6,763,455 bytes (4,939,381 bytes with local gzip), approximately 85% smaller. These are document sizes, not a claim of an equivalent improvement in field loading time or total session traffic.

The complete offline application remains available as `dist/index.html` and as the web launch footer's separate download. The two offline outputs are byte-identical. Models, camera handling, scientific calculations and stored-progress formats are unchanged. Hosted download failures and stalls are bounded and retryable; one cancelled view does not cancel a shared transfer.

Quant product links, the unused embedded logo and the founder reference have been removed from all current launch/workspace switchers and About copy. Historical Git and test fixtures remain untouched or explicitly labelled. Immutable dissection/Universe checks reconstruct only the authorized retired switcher entries and founder wording before comparing the original fingerprints; all other protected bytes remain guarded.

The launch page now includes the verified CEO Magazine profile (29 September 2026) and South Asian Herald article (20 December 2026), plus the supplied 17–23 December print clipping, page 10. The print image is fetched only when opened in the hosted version. The previous public `bioq-og.jpg` URL returned 404; the hosted build now publishes the inspected Biology image and exposes social metadata in the outer document.

The CI validation job builds and tests both outputs before uploading `web-dist`. The main-only deployment consumes that exact successful artifact, with a current-main guard. The former independent deployment workflow is removed.

## Validation

- All 14 fast validation groups passed, including 672 JavaScript tests, 36 Python tests, scientific and dissection boundaries, source/build parity and syntax.
- Learning-tool source tests: 14 passed; sketch core tests: 6 passed.
- All 14 existing browser groups passed: isolated portable HTTP and copied-file flows (33 checks each), opening, exam answers, AI formatting, source/portable learning tools, source/portable visuals, source/portable host quality, real protein rendering, saved model state, and product workspace HTTP/file workflows at 1440/768/390/320 CSS px.
- The final hosted-artifact check passed at 1440/390px: press layout and links, offline-download equality, catalogue bench, chromatography measurement, 327-atom protein, embedded microscopy and prepared frog dissection. No initial specimen/WASM/Mol* downloads, same-origin HTTP failures or uncaught errors were recorded.
- Both final output drift checks passed. Final delivery/CBSE regression subset: 17 passed. Final copy removal retained original dissection and Universe fingerprints.
- Independent runtime review identified a stalled-download retry issue; the shared transport now has its own deadline and cancellation, with a never-settling-transport regression.
- Two initial product-browser runs failed because native `window.print()` and Playwright `page.pdf()` ran concurrently in Edge. The test now records and verifies the actual print request before invoking PDF rendering once. Both full product HTTP/file suites then passed; product print behavior was not changed.

## Reproducible local artifacts

Built with CPython 3.12.14 and zlib 1.3.2.

| Artifact | Bytes | SHA-256 |
| --- | ---: | --- |
| `dist/index.html` | 46,180,521 | `974a8faacba28732ff473b66269fa037d3403c75fe664acc422f40cdf9d0aa04` |
| `web-dist/index.html` | 6,763,455 | `e2480801c56fc7ab30f040617b54103b1ac7ae2ff59da456d62e7d2490ce761a` |

Local browser checks used installed Edge/Chromium with software WebGL because the default Playwright executable was absent. Hosted CI runs its pinned Chromium. Generated screenshots, logs and reports are kept outside the source commit in `C:/Users/darsh/entelloq-health-check-2026-12-22/biology/`, including `candidate-web-verified/report.json` and `regression-artifacts/`. Initial failures remain in their separate logs.

This validates software behavior in the tested flows. It does not establish physical-phone performance, webcam accuracy, educator approval, complete curriculum coverage or real laboratory calibration. No account, live AI, camera, or production configuration interaction was part of the browser tests. Publishing and exact public artifact verification remain separate release gates.
