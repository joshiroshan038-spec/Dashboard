# GitHub Setup Guide

Exact steps to get this project into a GitHub repo, from zero.

## 1. Create the repo

1. Go to https://github.com/new
2. Repository name: `ai-dashboard-builder-pro` (or whatever you want)
3. Keep it **Public** if you want free static hosting via GitHub Pages later,
   or **Private** if not — both work with everything else in this guide.
4. Do **not** check "Add a README" (you already have one) — leave it empty.
5. Click **Create repository**. GitHub will show you a remote URL like
   `https://github.com/<your-username>/ai-dashboard-builder-pro.git`.

## 2. Push this project

From the folder containing `index.html`, `backend/`, `docs/`, etc.:

```bash
git init
git add .
git commit -m "Initial commit: AI Analytics Dashboard Builder Pro"
git branch -M main
git remote add origin https://github.com/<your-username>/ai-dashboard-builder-pro.git
git push -u origin main
```

If prompted for a password, GitHub no longer accepts your account password —
use a **Personal Access Token** instead:
- GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token
- Give it `Contents: Read and write` on this one repo
- Paste the token when git asks for a password (username = your GitHub username)

Or skip tokens entirely and use the **GitHub CLI**:
```bash
gh auth login
gh repo create ai-dashboard-builder-pro --public --source=. --push
```

## 3. .gitignore (already included in this project)

Make sure these never get committed:
```
node_modules/
backend/.env
backend/data/*.db
backend/data/*.db-*
.DS_Store
```

## 4. Repo structure once pushed

```
ai-dashboard-builder-pro/
  index.html, manifest.json, sw.js     <- the PWA frontend (Track A)
  css/, js/                             <- frontend source
  backend/                              <- Express+JWT+SQLite API (Track B)
  docs/                                 <- this guide + deployment/APK guides
```

## 5. Keep building via Claude Code (optional but recommended)

Once this is on GitHub, `git clone` it locally and open it with **Claude
Code** (terminal, VS Code, or JetBrains) to keep extending it with full
repo/version-control context — better suited to an ongoing multi-file
codebase than a single chat thread.

## 6. Branching convention (suggested, not required)

- `main` — always deployable
- `dev` — active work
- feature branches off `dev`, PR into `dev`, merge `dev` → `main` when stable

## Next step

→ `docs/DEPLOYMENT_GUIDE.md` — deploying the frontend to a custom domain and
the backend to a real server.
