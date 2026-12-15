# Leen Bajunaid — Portfolio

Live site: https://leenbajunaid.github.io (English) · https://leenbajunaid.github.io/ar/ (Arabic)

A cybersecurity-themed portfolio with a scroll-driven 3D scene (Three.js): the camera starts behind a
hooded figure at a terminal, dives through the monitor, and travels a "cyberspace" corridor, one firewall
gate per section. It is a static site and runs on GitHub Pages with no server.

- `index.html` — the English page (all CV content)
- `assets/css/site.css` — styles for the English page
- `assets/js/app.js` — **built file**, do not edit by hand; it is generated from `src/`
- `src/main.js` — page behaviour (scroll → camera, HUD, menu, effects)
- `src/scene.js` — the 3D world (room, figure, corridor, camera path)
- `src/textures.js` — live terminal, SOC dashboard and other drawn textures
- `src/character.js` — the girl at the desk (hoodie, hair), sculpted with marching cubes
- `src/terminal.js` — the interactive terminal (press ` on the site): help, whoami, projects, neofetch, sudo hire-leen…
- `og-cover.jpg` — the link-preview image for LinkedIn, WhatsApp and others
- `ar/index.html` — the Arabic page (right-to-left), same design and 3D scene
- `Leen_Bajunaid_CV.pdf` — one-page CV
- `fonts/` — self-hosted fonts (SIL Open Font License 1.1): IBM Plex Sans, Sans Arabic and Mono

## Editing

```sh
npm install        # once
npm run build      # after changing anything in src/
npm run serve      # preview at http://localhost:8000
```

Text content (experience, projects, certifications…) lives directly in `index.html`; no build is needed for those edits.
