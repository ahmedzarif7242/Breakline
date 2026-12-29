# Breakline

A single-player 3D surfing game built with React, TypeScript, Vite, React Three Fiber, Drei, Rapier, GSAP and Web Audio.

Play it at https://ahmedzarif7242.github.io/Breakline/. Every push to `main` that passes the tests is published there by .github/workflows/publish.yml.

## Play locally

Double-click Breakline.html for the standalone version. To rebuild it from source, run npm ci followed by npm run offline. Run node check.mjs --offline to verify the standalone game. Browser saves for the standalone copy may be separate from the localhost version.

Use Node 22 and a current browser with WebGL 2. In a fresh copy run `npm ci`, then `npm run dev` and open the local URL Vite prints. The installed workspace already has dependencies. Use `npm run build` for a production bundle in dist. Serve it over HTTP.

Pick Free Surf for practice. Play lists all five modes. Press Space or tap the stand prompt once to pop up. The wave breaks on the left. Use short steering inputs to move between the fast face and the shoulder. Ride just inside the falling lip for barrel points. Holding a turn too long, stalling, or landing across the face can cause a wipeout. In survival, steer actively through heavy breaking sections.

| Input | Action |
|---|---|
| W/S or up/down | Accelerate and slow down. Hold down while paddling to dive. |
| A/D or left/right | Turn toward the lip or the shore |
| Shift | Dig in for a carve |
| Space | Stand, then jump when moving faster than 4 m/s |
| Q/E | Snap or cutback. Press just after jumping for a spin. |
| C | Cycle chase, close and side views |
| R / Esc | Restart / pause |

Touch uses a stick, a carve modifier, two trick buttons, an up arrow and a camera button. Pause and choose End session to bank points in Free Surf. Restart discards the current run. XP, records, achievements and preferences are stored in localStorage. Locations unlock at 1,000 and 4,000 XP. Weather is illustrative.

## Testing

`npm test` exercises all five modes and board dynamics. For browser smoke tests run Vite on 127.0.0.1 port 5192, then run `node check.mjs` and `node touch.mjs` with Chrome installed. Captures go to output.

## Implementation

- src/game/session.ts runs a 90 Hz simulation in a wave-relative reference frame. Rapier integrates translation and gravity. Custom buoyancy, planing, steering and drag forces use the local water gradient. Pitch and roll follow sampled slopes. Board control is assisted.
- src/ocean/wave.ts and Sea.tsx share the surface equations. A double-sided parametric breaker rolls forward from the wave face, folds back onto the offshore slope and falls into the trough. Foam, spray, directional highlights and wake displacement are visual approximations. Contact with breaking water is estimated from lip position and curl.
- src/character/Rider.tsx uses a procedural skinned skeleton, anchored feet and analytic knee positions. The optional model URL loads a board-local GLB and its first embedded clip. A replacement model needs matching action clips and mapping for gameplay animation.
- Scene.tsx coordinates rendering, camera and adaptive resolution. Coast.tsx combines instanced beach scenery and a generated panoramic sky. The locations share assets with different wave settings and scenery seeds. The menu and sky images are original generated artwork. Fonts include their licenses.
- Web Audio synthesizes filtered noise for water, movement and wind. No music or external audio service is needed.

The character and shoreline are stylized. The water is an analytic model, without volumetric fluid simulation. The renderer uses shader lighting and a contact shadow. Full HDR image-based lighting, scene reflections, ambient occlusion and cinematic postprocessing are outside this build.
Head model and skin maps from Infinite, 3D Head Scan by Lee Perry-Smith via the Three.js examples. See public/head-license.txt for CC BY 3.0 attribution and changes.

