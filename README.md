# Play EyesR Studio website

Official static website for Play EyesR Studio. Built with HTML, CSS, and vanilla JavaScript for GitHub Pages.

## Local preview
Open `index.html` directly, or serve this directory with any static HTTP server.

## Deployment
The workflow in `.github/workflows/pages.yml` deploys the repository root to GitHub Pages after pushes to `main` and on manual dispatch. In repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**.

## Game media
Peculiar Turtle Rooms textures and Mismatch Sniper’s official gameplay thumbnail, logo, and trailer are copied into `assets/` from the separate game projects. The trailer only loads after a visitor opens the player. Public contact links come from the studio’s Linktree. Restricted demo buttons open an email access request; private itch.io access tokens are not stored in this repository or published by the site.
