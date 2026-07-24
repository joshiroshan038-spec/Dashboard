# Deployment Guide — Your Own Domain, Frontend + Backend

Two separate pieces to deploy:
- **Frontend** (`index.html`, `css/`, `js/`) — static files, deploy anywhere
  that serves static sites.
- **Backend** (`backend/`) — a Node process that needs to stay running,
  deploy somewhere that runs Node (not a static host).

You'll point your domain at the frontend, and the frontend talks to the
backend over its own subdomain (e.g. `api.yourdomain.com`).

---

## Option A — Easiest path (recommended to start): Vercel/Netlify + Render

### A1. Frontend → Vercel or Netlify (both free tiers work)

**Vercel:**
1. https://vercel.com → New Project → Import your GitHub repo
2. Framework preset: **Other** (it's plain static HTML/JS, no build step)
3. Root directory: leave as repo root (where `index.html` lives)
4. Deploy. You'll get a URL like `ai-dashboard-builder-pro.vercel.app`

**Netlify (equivalent alternative):**
1. https://app.netlify.com → Add new site → Import from GitHub
2. Build command: leave empty · Publish directory: `.` (repo root)
3. Deploy.

### A2. Backend → Render (free/low-cost tier, keeps Node running)

1. https://render.com → New → Web Service → connect your GitHub repo
2. Root directory: `backend`
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variables (from `backend/.env.example`): `JWT_SECRET`,
   `JWT_EXPIRES_IN`, `CORS_ORIGIN` (set this to your frontend's URL from A1),
   `DB_PATH` (e.g. `/data/app.db` — see note below on persistence)
6. Deploy. You get a URL like `ai-dashboard-builder-api.onrender.com`

> **Persistence note:** Render's free tier filesystem is ephemeral (resets on
> redeploy). For a real deployment, add a Render **Disk** (paid, a few
> dollars/month) mounted at `/data`, and set `DB_PATH=/data/app.db`. For a
> hobby/demo deployment this is optional — you'll just lose data on redeploys.

### A3. Point your domain at both

At your domain registrar (GoDaddy, Namecheap, Google Domains, etc.) or your
DNS provider (Cloudflare is free and recommended):

| Record type | Host           | Points to                              |
|--------------|----------------|------------------------------------------|
| CNAME        | `www`          | `cname.vercel-dns.com` (or Netlify's target) |
| A / ALIAS    | `@` (root)     | Vercel/Netlify's provided IP/target       |
| CNAME        | `api`          | `ai-dashboard-builder-api.onrender.com`   |

Then in Vercel/Netlify's dashboard, add `yourdomain.com` and `www.yourdomain.com`
as custom domains — they'll auto-provision free HTTPS certificates.
In Render, add `api.yourdomain.com` as a custom domain on the service.

### A4. Wire the frontend to the real API URL

Right now the frontend is a pure client-side app that doesn't call the
backend yet (Track A works fully standalone). To connect them, add a small
config and swap the hardcoded `currentRole` in `js/app.js` for a real login
flow — this is the next coding session's task; flag it to me and I'll wire
`js/app.js` to call `POST /api/auth/login` and store the JWT, replacing the
`TRACK_B_TODO` marker.

---

## Option B — Single VPS (more control, more setup: DigitalOcean/Linode/EC2)

1. Spin up a small Ubuntu droplet/instance.
2. Install Node.js (via `nvm`), Nginx, and `certbot` (for free HTTPS via
   Let's Encrypt).
3. `git clone` your repo onto the server.
4. Run the backend with a process manager so it survives reboots/crashes:
   ```bash
   cd backend && npm install
   npm install -g pm2
   pm2 start server.js --name dashboard-api
   pm2 save && pm2 startup
   ```
5. Nginx config sketch (two server blocks — adjust paths/domains):
   ```nginx
   server {
     server_name yourdomain.com www.yourdomain.com;
     root /var/www/ai-dashboard-builder-pro;   # the frontend static files
     index index.html;
     location / { try_files $uri $uri/ /index.html; }
   }
   server {
     server_name api.yourdomain.com;
     location / {
       proxy_pass http://localhost:4000;
       proxy_set_header Host $host;
     }
   }
   ```
6. `sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com -d api.yourdomain.com`
   — issues and auto-renews free HTTPS certs for all three.
7. Point your domain's DNS **A record** at the server's IP address.

This option gives you full control (and is what you'd want once traffic/data
size grows past what Vercel/Render's free tiers comfortably handle), at the
cost of you owning server maintenance/security patching.

---

## Option C — GitHub Pages (frontend only, simplest, free forever)

Only works for the frontend (GitHub Pages can't run Node for the backend —
pair it with Option A's backend step if you want auth/sharing to work).

1. Repo → Settings → Pages → Source: `main` branch, root folder
2. GitHub gives you `https://<username>.github.io/ai-dashboard-builder-pro/`
3. Custom domain: Settings → Pages → Custom domain → enter `yourdomain.com`
   → GitHub creates a `CNAME` file in your repo automatically
4. At your DNS provider, add:
   - `A` records for `@` pointing to GitHub Pages' 4 IPs (listed in GitHub's
     own docs — search "GitHub Pages custom domain A records" for the
     current IPs, they occasionally change)
   - `CNAME` record for `www` → `<username>.github.io`
5. Check "Enforce HTTPS" once DNS propagates (can take up to 24h)

---

## Which option should you actually pick?

- **Just want it live fast, low cost, low maintenance** → Option A
- **Frontend only, don't need login/sharing yet** → Option C, add backend later
- **Want full control / expect meaningful traffic or data volume** → Option B

## Next step

→ `docs/APK_BUILD_GUIDE.md` — wrapping the deployed frontend as an installable
Android APK via Capacitor.
