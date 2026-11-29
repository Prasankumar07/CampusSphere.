# CampusSphere frontend

The React + TypeScript frontend uses Vite and connects to the Express API.

## Local development

Install dependencies, copy `.env.example` to `.env.local`, and set `VITE_API_URL` to the backend origin (the example uses `http://localhost:5000`).

```powershell
npm install
npm run dev
```

## Validation and production build

```powershell
npm run typecheck
npm run lint
npm run build
```

For Vercel, use `frontend` as the project root and set `VITE_API_URL` to the deployed backend origin.
