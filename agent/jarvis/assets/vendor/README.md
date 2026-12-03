# `agent/jarvis/assets/vendor/` — Vendored Browser Libraries

## Scope & Responsibility
Pinned, self-contained browser distributions for:
- `three.module.js`, `three.core.js`, `OrbitControls.js` (`three@0.187.0`, MIT)
- `gsap.min.js`, `ScrollTrigger.min.js` (`gsap@3.15.1`)
- `lenis.min.js`, `lenis.module.js`, `lenis.css` (`lenis@1.3.28`, MIT)

## Architectural Rules
- Do not modify minified vendor files manually except fixing relative module specifiers (`'three'` -> `'./three.module.js'`).
- Never introduce external CDN dependencies at runtime.
