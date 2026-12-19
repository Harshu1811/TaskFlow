# TaskFlow

TaskFlow is a team project management app built with React, Express, and MongoDB. It brings workspaces, projects, tasks, team collaboration, and progress insights into a single responsive workspace.

## Features

- Email and password registration/login with bcrypt password hashing and JWT-protected API routes.
- Workspace creation and membership management for Admin users.
- Project creation, updates, deletion, search, and status/priority filters.
- Task assignment, due dates, status and priority updates, comments, and task activity.
- Kanban board with pointer and keyboard drag-and-drop.
- Dashboard and analytics backed by project/task API data.
- Responsive layouts, loading and empty states, and API error feedback.

## Technology

**Client:** React, Vite, React Router, Tailwind CSS, Axios, Lucide React, Recharts, dnd-kit  
**Server:** Node.js, Express, MongoDB Atlas, Mongoose, JWT, bcryptjs

## Architecture

```text
TaskFlow/
├── client/                 # React single-page app
│   └── src/
│       ├── components/     # Shared app shell and dialogs
│       ├── context/        # Authentication and workspace state
│       ├── pages/          # Login, dashboard, projects, tasks, board, team, analytics, settings
│       └── services/       # Axios client and API functions
└── server/
    ├── config/             # MongoDB connection
    ├── controllers/        # Request handlers and authorization checks
    ├── middleware/         # JWT and role authorization
    ├── models/              # User, Workspace, Project, Task schemas
    ├── routes/              # Express API routes
    └── scripts/             # One-time administrator bootstrap
```

Routes pass requests to controllers; controllers enforce permissions and use Mongoose models to read or update MongoDB. The client calls those APIs through one Axios instance, which attaches the current JWT and clears an expired session.

## Requirements

- Node.js 20.19+ or 22.12+ (required by the installed Vite 8 toolchain).
- npm.
- A MongoDB Atlas cluster or a reachable MongoDB instance.

## Configure the environment

1. Copy `server/.env.example` to `server/.env`.
2. Set `MONGO_URI` to your MongoDB connection string and replace `JWT_SECRET` with a long, random secret. Set `CLIENT_URL` to the exact browser origin that serves the client.
3. Optionally set `PORT` (defaults to `5000`) and `JWT_EXPIRES_IN` (defaults to `1d`).
4. To point the browser client at a non-local API, copy `client/.env.example` to `client/.env` and set `VITE_API_BASE_URL`, for example `https://api.example.com/api`.

Never commit `.env` files or put database/JWT secrets in frontend variables. Anything prefixed `VITE_` is included in browser code.

## First Admin account

Public registration always creates a Member. To provision the initial Admin, start with a MongoDB database that has no existing Admin account, then run the bootstrap command once from the server directory with temporary environment values:

```powershell
$env:ADMIN_NAME = "TaskFlow Admin"
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "use-a-unique-password-of-at-least-12-characters"
npm run bootstrap:admin
Remove-Item Env:ADMIN_NAME, Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
```

The script also needs `MONGO_URI` from the server environment. It refuses to run if an Admin already exists. Keep the bootstrap password private and do not save it in source control.

## Run locally

In one terminal:

```powershell
cd server
npm install
npm run dev
```

In a second terminal:

```powershell
cd client
npm install
npm run dev
```

Open the Vite URL shown in the client terminal (usually `http://localhost:5173`). The server health endpoint is `http://localhost:5000/api/health`; it returns `503` when MongoDB is not connected.

## API overview

All protected routes require `Authorization: Bearer <JWT>`.

| Area | Methods and routes | Notes |
| --- | --- | --- |
| Health | `GET /api/health` | Reports service and database readiness. |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Registration creates Member accounts only. |
| Workspaces | `POST /api/workspaces`, `GET /api/workspaces`, `GET /api/workspaces/:id` | Creation is Admin-only. |
| Workspace members | `POST /api/workspaces/:id/members`, `DELETE /api/workspaces/:id/members/:memberId` | Admin-only; add an existing account by email. |
| Projects | `POST /api/projects`, `GET /api/projects`, `GET /api/projects/:id`, `PUT /api/projects/:id`, `DELETE /api/projects/:id` | Scoped to accessible workspaces/projects. |
| Tasks | `POST /api/tasks`, `GET /api/tasks`, `GET /api/tasks/:id`, `PUT /api/tasks/:id`, `DELETE /api/tasks/:id` | List filters include `workspaceId`, `projectId`, `status`, `priority`, and `assignee`. |
| Task comments/activity | `GET/POST /api/tasks/:id/comments`, `GET /api/tasks/:id/activity` | Visible only to project members. |

Task statuses are `todo`, `in-progress`, `review`, and `completed`. Priorities are `low`, `medium`, `high`, and `urgent`. API authorization is enforced server-side; hiding client controls is not a security boundary.

## Checks

From the repository root:

```powershell
npm --prefix client run lint
npm --prefix client run build
npm --prefix server test
Get-ChildItem -Path server -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }
```

The API behavior depends on a configured and reachable MongoDB database. When testing with a real database, cover registration/login, protected requests, workspace/project/task operations, and cross-workspace access denial.

## Screenshots

Add current application screenshots to `screenshots/` and link them here before submission.

## Future improvements

- Add password change/reset flows and email verification.
- Add pagination and server-side search for large workspaces.
- Expand automated API tests and browser-level end-to-end coverage.
- Add task comments to the UI and richer activity-feed views.
- Add CI checks and production deployment configuration.
