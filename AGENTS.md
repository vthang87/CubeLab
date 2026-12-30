# CubeLab — handoff for coding agents

## Goal
Maintain a browser-only Rubik 3x3 CFOP application. Preserve the Vietnamese UI, camera scanner, correction workflow, solver, and 3D teaching/playback functionality.

## Workflow
- Run `npm test` before and after any change.
- `npm run dev` starts Vite at localhost:8080. `npm run build` writes the static app to `dist/`.
- Runtime source lives in `src/`. Use the existing Vite + React + TypeScript + shadcn/ui stack unless the user explicitly approves another change.
- Never commit credentials, real camera images, or user-specific local data. The scanner processes images locally.
- The export is detached from the hosting repository. Deploy to an explicitly selected host; do not create or overwrite the existing Site without user authorization.
- Do not commit `node_modules/` or the `dist/` build artifact.

## Architecture / invariants
- `src/core/cube.ts` defines canonical state in sticker-array order and turn permutations; U/D/R/L/F/B denote face positions, not always physical colors.
- Scanner logic converts received physical colors to the canonical scheme and checks two red/orange orientations plus face-grid rotations. Preserve ambiguity handling; never silently pick a candidate when several remain.
- `src/core/solver.ts` computes Cross, four F2L slots, OLL, and PLL. All solutions must be verified against the exact initial state and finish at solved.
- `src/core/animation.ts` must use the same axis and rotation sign as `cube.ts` for all 18 moves. Commit model state only after a completed turn. Cancellation must not advance a step.
- Library playback and solver playback keep independent animation state.
- Preserve manual correction and imported scan via the URL parameter `scan` (54 symbols in F,R,B,L,U,D capture order, or a version-1 base64url codec of those symbols). Legacy 54-symbol values keep the original parser; other values decode through `scanCodec.ts` and then the same downstream path. Invalid values show a Vietnamese error and load nothing.
- Persist in-progress scans in localStorage key `cubelab-scan-v1` as JSON `{version:1, scanColors, savedFaces, scanFace, manualEdits, scanRaw}` with RGB numbers only. Never store images, frames, canvas data, or data URLs. Ignore corrupt or wrong-version payloads. A `?scan=` value overrides stored state and then rewrites it. Do not persist solver candidates; recompute from restored colors and never auto-pick when several remain.
- Camera `getUserMedia` must start only through user action and stop when the scan is finished, on unmount, or when the page is left/hidden.
- Keep the Canvas 2D renderer. Do not replace it with Three.js/WebGL.
- Keep all UI text in Vietnamese.
- The production build is an installable PWA (`vite-plugin-pwa`, `registerType: 'prompt'`). Precache built html/js/css/svg/png/webmanifest only; do not add runtime caching of external URLs. The service worker must stay disabled in `npm run dev`. When a new worker is waiting, show “Có phiên bản mới” and reload only after the user presses “Tải lại”; do not reload while the camera is on or a solution is playing.

## Known limits / next improvements
- Check live camera under real-world lighting, colors and iOS Safari.
- Improve cube recognition for tilted/misaligned faces and optional color schemes beyond the two current chirality conventions.
- Improve formula efficiency and use standard CFOP naming where possible.
- Test Canvas renderer visually, especially internal faces during 90/180-degree turns.
- Add automated browser tests when a supported browser environment is available.

## Verification
`npm test` exercises exact 18 move geometry (972 sticker mappings), solver, animation and simulated playback. It does not verify actual camera video or mobile visuals.
`npm run typecheck` and `npm run build` must succeed with zero errors.
