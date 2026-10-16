# Local 3D renderer

`volume3d.js` is the generated VayuSim renderer, including **Three.js 0.186.1**
and its OrbitControls addon. All runtime code is local; no CDN or API key is used.
Three.js is MIT licensed: see `three-LICENSE.txt` and the linked bundle notices.

Source: `frontend/vayusim3d/scene.js`. Build configuration and exact dependencies
are committed beside it. From the project root:

```powershell
npm.cmd --prefix frontend/vayusim3d ci --ignore-scripts
npm.cmd --prefix frontend/vayusim3d run build
```

Edit the source and rebuild rather than editing the generated bundle. This
renderer contains no plume coefficients or trained model. The server evaluates
the existing engine at supplementary grid heights and retains those artifacts.
