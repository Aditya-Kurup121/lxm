# Luxarde Advanced Materials website

Single-page site built with Astro, React and Three.js.

```
npm install
npm run dev      # local preview at http://localhost:4321
npm run build    # type check and build to dist/
npm test         # browser tests against the build
npm run stills   # re-shoot the fallback pictures from the 3D scenes
```

- All copy is in `src/content.ts`.
- Before launch: set `enquiryEndpoint` and `readyToLaunch` in `src/content.ts`, and `SITE_URL` when building.
- 3D models are illustrative and built in code (`src/components/three/`).
