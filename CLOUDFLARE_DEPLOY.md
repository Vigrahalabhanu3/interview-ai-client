# Cloudflare frontend deployment

This is a Vite/React frontend. Its API client reads `VITE_API_URL` when the site is built. The committed `.env.production` supplies the current public Render API URL. A Cloudflare build variable with the same name overrides that file, so the backend can be changed without another code commit.

| Setting | Value |
| --- | --- |
| Repository | `Vigrahalabhanu3/interview-ai-client` |
| Test branch | `feature/cloudflare-render-api` |
| Root directory | repository root (leave blank) |
| Build command | `npm run build` |
| Build output directory (Pages) | `dist` |

## API build variable

Set the **name** to `VITE_API_URL` and the **value** to `https://interview-ai-server-ac2k.onrender.com/api` for the production build, then redeploy. Use plain text: this URL is public, not a secret.

- **Cloudflare Pages:** Workers & Pages → your Pages project → Settings → Variables and Secrets → Add. Add the variable for Production (and Preview if testing a preview branch).
- **Cloudflare Workers with Git Builds:** Workers & Pages → your Worker → Settings → Build → Build variables and secrets. Add the variable for Production (and Preview if needed). A runtime Worker variable is not a Vite build variable.

Keep the existing Workers asset deployment settings if the frontend is deployed as a Worker. The `dist` output directory above is the Pages setting.

The local frontend uses `.env.local` to point to Render. That file is ignored by Git. `.env.example` retains the local Vite `/api` proxy as an alternative for a locally running backend.

After redeploying, open the actual Cloudflare site and test login and interview history. The backend must allow that site's exact origin via its `CLIENT_URL` environment variable, with no path or trailing slash. The backend health endpoint is `https://interview-ai-server-ac2k.onrender.com/api/health`. A `localhost` URL cannot be used as the API URL for a public Cloudflare site.
