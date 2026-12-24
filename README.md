# FHM Church

The live website is [fhmapp.netlify.app](https://fhmapp.netlify.app/). The source code is in [savankajo/FHM](https://github.com/savankajo/FHM). The latest working files are on the `codex/professional-app-redesign` branch.

## Open the project on another PC

Install [Git](https://git-scm.com/downloads) and [Node.js](https://nodejs.org/), then run:

```powershell
git clone --branch codex/professional-app-redesign https://github.com/savankajo/FHM.git
cd FHM
npm ci
Copy-Item .env.example .env
npm run dev
```

Open <http://localhost:3000> to view the local development server. Edit `.env` with your own database and service credentials before using features that need them. Obtain those credentials from your secure records or the service dashboards; do not copy them into GitHub. `.env` is ignored by Git.

On later visits, run `git pull` in the project folder to get new commits. After changing code, commit and push it so the other PC can pull it:

```powershell
git add <files-you-changed>
git commit -m "Describe your change"
git push
```

The Netlify site serves the published app online. Its hosting and environment settings are managed at [Netlify](https://app.netlify.com/projects/fhmapp). The iOS app source is in `ios/` and requires a Mac with Xcode to build.
