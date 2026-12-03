# `agent/jarvis/ui/` — Mission Control & Showcase Frontend Modules

## Scope & Responsibility
Modular ES modules and stylesheets powering the K.R.Y.Z.E.N Mission Control HUD (`/`), shared 3D Brain Connectome geometry & GLSL shaders (`brain3d.js`), 3D Neural Core & Spatial Mesh (`mesh3d.js`), and the Awwwards 3D Scroll Showcase (`/showcase`).

## Belongs Here
- Feature ES modules (`app.js`, `core.js`, `dashboard.js`, `bots.js`, `trace.js`, `palette.js`, `projects.js`, `review.js`, `runstatus.js`, `media.js`, `chatcompact.js`, `install.js`, `brain3d.js`, `mesh3d.js`, `showcase.js`).
- Design tokens and layout stylesheets (`base.css`, `modernist.css`, `mesh.css`, `workspace.css`, `crimson-obsidian.css`, `showcase.css`).

## Architectural Rules
- Vanilla ES modules only (zero Node bundler required at runtime).
- Import third-party graphics/motion engines exclusively from `/assets/vendor/`.
- Every CSS surface and state token must conform to `DESIGN_SYSTEM.md` (Obsidian Black & Crimson Red).
