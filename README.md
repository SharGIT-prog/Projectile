# Projectile Motion Simulator & Optimization Game

This project is an educational physics simulator and an optimization-based timed game built with React + TypeScript.

Features
- Accurate projectile physics for multiple modes (Normal, Horizontal, From Height, Inclined Plane)
- Optimization-based game mode with continuous scoring
- Educational mode with step-by-step equations
- Smooth canvas-based visualization, skins, and controls

Run locally

1. npm install
2. npm run dev
3. npm test

Project structure

- src/components — UI components for simulator, game, educational
- src/physics — physics and scoring implementations
- src/tests — unit tests (Vitest)

License: MIT

---

## Visual polish & skins added ✅
- Canvas trail and particle puff on launch
- Multiple skin SVGs included (metal, tennis, cannon)

## Testing
- Unit tests: run `npm test` (Vitest). Current tests cover physics formulas, edge cases, and scoring; all tests pass.
- E2E smoke test (optional): start dev server (`npm run dev`) and run the smoke script:
  1. Install puppeteer: `npm i puppeteer`
  2. Run `node scripts/smoke-test.js` to launch a headless browser and check for console errors.
- CI: a GitHub workflow is included to run `npm test` on push/PR.

## Deployment
- Quick deploy (Vercel / Netlify): push to GitHub and connect the repo. Use `npm run build` as the build command and `dist` as the output folder (Vite default). 
- Docker: optionally build a static server image by serving the `dist` folder with a simple Nginx container.

## Next steps
- Add audio feedback and more skins
- Add persistent leaderboards (Firebase)
- Implement drag/wind with RK4 integrator for advanced levels
