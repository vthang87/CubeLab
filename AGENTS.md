# CubeLab — handoff for coding agents

## Goal
Maintain a browser-only Rubik 3x3 CFOP application. Preserve the Vietnamese UI, camera scanner, correction workflow, solver, and 3D teaching/playback functionality.

## Workflow
- Run npm test before and after any change.
- npm run dev serves dist at localhost:8080; no dependencies or build needed.
- Keep all runtime files in dist. Use plain JS/CSS/HTML unless the user explicitly approves a framework change.
- Never commit credentials, real camera images, or user-specific local data. The scanner processes images locally.
- The export is detached from the hosting repository. Deploy to an explicitly selected host; do not create or overwrite the existing Site without user authorization.

## Architecture / invariants
- cube.js defines canonical state in sticker-array order and turn permutations; U/D/R/L/F/B denote face positions, not always physical colors.
- scan.js converts received physical colors to the canonical scheme and checks two red/orange orientations plus face-grid rotations. Preserve ambiguity handling; never silently pick a candidate when several remain.
- solver.js computes Cross, four F2L slots, OLL, and PLL. All solutions must be verified against the exact initial state and finish at solved.
- animation.js must use the same axis and rotation sign as cube.js for all 18 moves. Commit model state only after a completed turn. Cancellation must not advance a step.
- app.js handles library playback; scan.js handles solver playback with independent animation state.
- Preserve manual correction and imported scan via the URL parameter scan (54 symbols in F,R,B,L,U,D capture order).
- Camera getUserMedia must start only through user action and stop when the scan is finished or the page is left.

## Known limits / next improvements
- Check live camera under real-world lighting, colors and iOS Safari.
- Improve cube recognition for tilted/misaligned faces and optional color schemes beyond the two current chirality conventions.
- Improve formula efficiency and use standard CFOP naming where possible.
- Test Canvas renderer visually, especially internal faces during 90/180-degree turns.
- Add automated browser tests when a supported browser environment is available.

## Verification
npm test exercises exact 18 move geometry (972 sticker mappings), solver, animation and simulated playback. It does not verify actual camera video or mobile visuals.
