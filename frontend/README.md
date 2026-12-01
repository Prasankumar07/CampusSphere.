# CampusSphere frontend

The React frontend uses JavaScript, Vite, and connects to the Express API.

## Local development

Install dependencies and copy `.env.example` to `.env.local` for local development. The default API origin is `http://localhost:5000`; set `VITE_API_URL` only if your local backend uses another origin.

```powershell
npm install
npm run dev
```

## Validation and production build

```powershell
npm run lint
npm run build
```

For Vercel, use `frontend` as the project root. Production API requests use the same-origin rewrites in `vercel.json`; do not set `VITE_API_URL` to the Render origin. Socket.IO, if used by the frontend, should continue connecting directly to the Render backend.
