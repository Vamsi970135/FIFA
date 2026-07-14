# ==============================================================================
# FIFA 2026™ Stadium Operations - BUILD AND DEPLOYMENT MANIFEST
# ==============================================================================

This file contains instructions, scripts, and commands to compile and build the 
FIFA 2026™ Stadium Operations & Fan Hub application for full-stack production environments 
(e.g., Render, Cloud Run, Heroku, or AWS).

---

## 📋 Build Sequence
The build process compiles both the client-side single-page application (using Vite) 
and bundles the server-side entry point (using esbuild) into an optimized, self-contained bundle.

```bash
# 1. Install all production and development dependencies
npm install

# 2. Trigger the production compilation build process
npm run build
```

---

## 📦 Build Artifacts
Running the build step will generate the following folders and files in the project root:

1. `dist/` - Contains compiled client-side static assets (HTML, JS, CSS, images).
2. `dist/server.cjs` - The self-contained, compiled CommonJS production server.
3. `dist/server.cjs.map` - Sourcemaps for runtime stack-trace debugging.

---

## 🏃‍♂️ Production Start Command
Start the production Node server by launching the compiled backend:

```bash
# Production start
npm start
```
This boots up the production express server binding to port `3000` on host `0.0.0.0` 
ready for ingress traffic routing.

---

## 🔒 Required Environment Secrets
Before running or deploying, ensure the following environment variables are declared 
in your hosting console (e.g. Render Dashboard):

| Variable Name    | Type   | Description                                                           |
|------------------|--------|-----------------------------------------------------------------------|
| `GEMINI_API_KEY` | Secret | Required. Your Google AI Studio Gemini API Key for Copilot and SOPs.   |
| `NODE_ENV`       | Config | Set to `production` to serve static assets directly from `dist/`.     |
| `PORT`           | Config | Defaults to `3000`. Port used by express to accept HTTP requests.     |

---

## ⚙️ CI/CD Deployment Verification
To guarantee code sanity prior to deploying, run the TypeScript validation linter:

```bash
# Run syntax, type and import verification
npm run lint
```
A successful exit code `0` confirms the codebase is safe for compilation and cloud delivery.
