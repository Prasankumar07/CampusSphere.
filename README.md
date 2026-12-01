# CampusSphere

CampusSphere is a JavaScript full-stack student productivity mini-project built with React, Express, and MongoDB for task tracking and campus event sharing.

## Completed phases

### Phase 1 — Foundation and visual experience

- Responsive React + Vite frontend with Tailwind CSS
- JavaScript source across the frontend and backend
- Animated landing page and interactive Three.js campus hero
- Dark/light theme, mobile navigation, and reduced-motion support
- Express and Socket.IO server foundation

### Phase 2 — Backend and authentication

- MongoDB connection through Mongoose
- Student registration and login with bcrypt password hashing
- JWT authentication in HTTP-only cookies
- Protected current-user and student profile endpoints
- Profile editing and sign-out
- Student avatar choices and editable dashboard customization
- Student portrait assets are served locally from the frontend and are not stored in MongoDB
- Dashboard title, cover image, accent color and visible widget preferences
- Personal task tracking with date-and-time deadlines, priorities, submission status, and 24-hour/at-deadline reminders while the student workspace is open
- Optional browser notifications for submission reminders; in-app alerts work without notification permission
- Shared campus events board with event details and organizer attribution
- Separate protected student workspace at `/workspace`, linked from the signed-in home page
- Authentication rate limiting, Helmet, and credentialed CORS

## Project structure

```text
CampusSphere/
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── services/
│       ├── three/
│       ├── App.jsx
│       └── main.jsx
├── backend/
│   └── src/
│       ├── controllers/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       └── server.js
├── README.md
└── .gitignore
```

## Setup

Create local environment files from the examples:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Set `MONGODB_URI` to your MongoDB Atlas connection string and replace `JWT_SECRET` with a random secret of at least 32 characters in `backend\.env`. Never commit `.env` files. For Atlas, ensure the database user and network access rules are configured.

Install dependencies and run the backend:

```powershell
cd backend
npm install
npm run dev
```

Run the frontend in a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

- Frontend: http://localhost:5173
- API health: http://localhost:5000/api/health (also available at `/healthz`)

## Deployment

The repository includes a Render Blueprint for the API (`render.yaml`) and a Vercel SPA rewrite configuration (`frontend/vercel.json`).

1. Import the repository in Render as a Blueprint. Set `MONGODB_URI` to the production MongoDB connection string and `FRONTEND_URL` to the deployed Vercel origin. Render generates `JWT_SECRET`.
2. Import the repository in Vercel with `frontend` as the project root. Do not set `VITE_API_URL` in Vercel: production API calls use the same-origin rewrites in `frontend/vercel.json`; local development can continue to use `http://localhost:5000`.
3. Keep the Render `FRONTEND_URL` set to the deployed Vercel origin. The API also allows the Render origin so same-origin API and Socket.IO requests continue working when the frontend is proxied there. Production auth cookies use `HttpOnly`, `Secure`, `SameSite=None`, and `Path=/`; local development retains `SameSite=Lax`.
4. The Render root URL reverse-proxies Vercel pages and static assets without redirecting. `/api/*` and Socket.IO requests remain on Render. Verify a direct React Router route and refresh, then check `<render-origin>/api/health` and test registration, login, current-user loading, and logout.

Keep production secrets in the hosting providers' environment-variable settings; never commit them. For the practical submission, add the final frontend and API URLs and screenshots captured from the working deployed app.

## Linting and production builds

Run the frontend lint and production build, then syntax-check and start the backend from each package directory:

```powershell
cd frontend
npm run lint
npm run build

cd ..\backend
npm run check
npm start
```

## Authentication API

- `POST /api/auth/register` — create a student account
- `POST /api/auth/login` — authenticate and set the HTTP-only session cookie
- `POST /api/auth/logout` — clear the session cookie
- `GET /api/auth/me` — return the authenticated user's profile
- `PATCH /api/auth/profile` — update the authenticated user's profile
- `GET /api/tasks` — list the signed-in student's tasks
- `POST /api/tasks` — create a task
- `PATCH /api/tasks/:id` — mark a task open or submitted
- `DELETE /api/tasks/:id` — delete one of the signed-in student's tasks
- `GET /api/events` — list upcoming campus events
- `POST /api/events` — post a campus event
- `DELETE /api/events/:id` — delete an event posted by the signed-in student

The public registration endpoint always creates a student; it does not accept a role from the client. Admin account provisioning is reserved for a later phase.
