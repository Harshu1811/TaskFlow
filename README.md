# TaskFlow – Team Project Management System

TaskFlow is a full-stack team project management application built using the MERN stack. It provides a centralized workspace where teams can organize projects, manage tasks, assign responsibilities, track progress, and collaborate efficiently.

The application includes role-based access control, project and task management, an interactive Kanban board, team management, and analytics through a responsive interface.

## 1. Project Overview

Managing multiple projects and team responsibilities can become difficult when tasks, deadlines, and progress updates are scattered across different platforms.

TaskFlow addresses this problem by providing a single platform for managing workspaces, projects, tasks, and team collaboration.

The application supports two user roles:

- **Admin:** Creates workspaces, manages team members, and oversees projects and tasks.
- **Member:** Accesses assigned workspaces, views projects, manages tasks, and tracks progress according to permissions.

## 2. Features and Functionality

### Authentication and Authorization
- User registration and login using email and password.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- Protected frontend routes and backend APIs.
- Role-based access control for Admin and Member accounts.
- Public registration creates Member accounts only.

### Workspace Management
- Create and manage workspaces.
- Add existing registered users to a workspace.
- Remove workspace members.
- Workspace-based access control.

### Project Management
- Create, view, update, and delete projects.
- Organize projects within workspaces.
- Manage project details and priorities.
- Search and filter projects.

### Task Management
- Create, update, and delete tasks.
- Assign tasks to team members.
- Set task descriptions and due dates.
- Manage task priorities.
- Filter tasks by project, workspace, status, priority, and assignee.
- Add task comments and track activity through the backend APIs.

### Kanban Board
- Interactive drag-and-drop task management.
- Keyboard- and pointer-accessible interactions using dnd-kit.
- Organize tasks into four workflow stages:
  - To Do
  - In Progress
  - Review
  - Completed

### Dashboard and Analytics
- Workspace and project overview.
- Task progress and status summaries.
- Project and task statistics.
- Visual analytics using charts.

### Team Management
- View workspace members.
- Manage team membership.
- Assign tasks to available team members.

### Settings
- User profile and account-related settings.
- Responsive application layout.

## 3. Technologies Used

### Frontend

- React
- Vite
- JavaScript
- Tailwind CSS
- React Router DOM
- Axios
- Lucide React
- Recharts
- dnd-kit

### Backend

- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Token (JWT)
- bcryptjs

### Development and Testing Tools

- Visual Studio Code
- Git and GitHub
- Code0 – AI-assisted development
- Thunder Client
- Chrome Developer Tools
- Node.js testing tools

## 4. Application Architecture

TaskFlow follows a client-server architecture using the MERN stack.

The React frontend communicates with the Express backend through REST APIs. The backend handles authentication, authorization, application logic, and database operations using Mongoose.

### Architecture Overview

```text
                    TASKFLOW APPLICATION
                            |
                +-----------+-----------+
                |                       |
          React Frontend           Express Backend
                |                       |
          React Router             REST API Routes
                |                       |
          React Context             Middleware
                |                       |
          Axios Services           Controllers
                |                       |
                |                    Mongoose
                |                       |
                |                  MongoDB Atlas
                |                       |
                +-----------------------+
```

### Project Directory Structure

```text
TaskFlow/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── services/
│   │
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── test/
│   ├── utils/
│   │
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── screenshots/
│   ├── analytics.png
│   ├── dashboard.png
│   ├── kanban.png
│   ├── projects.png
│   ├── tasks.png
│   └── team.png
│
├── .gitignore
└── README.md
```

### Architecture Components

| Component | Responsibility |
|---|---|
| React | User interface and frontend rendering |
| React Router | Application navigation and protected routes |
| Context API | Authentication and workspace state |
| Axios | Communication with backend APIs |
| Express.js | Backend API and request handling |
| Middleware | Authentication and authorization |
| Controllers | Application business logic |
| Mongoose | MongoDB data modeling and database operations |
| MongoDB Atlas | Persistent application data |

## 5. Requirements

Before running TaskFlow locally, install the following:

- Node.js 20.19+ or 22.12+
- npm
- MongoDB Atlas account or a reachable MongoDB instance
- Git
- Visual Studio Code (recommended)

## 6. Installation and Setup

### Step 1: Clone the Repository

```bash
git clone https://github.com/Harshu1811/TaskFlow.git
```

Navigate to the project directory:

```bash
cd TaskFlow
```

### Step 2: Configure the Backend

Navigate to the server folder:

```bash
cd server
```

Install backend dependencies:

```bash
npm install
```

Create a `.env` file by copying the example configuration.

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

Configure the following variables in `server/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
CLIENT_URL=http://localhost:5173
JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=1d
```

Replace the MongoDB connection string and JWT secret with your own values.

### Step 3: Configure the Frontend

Open another terminal and navigate to the client directory:

```bash
cd client
```

Install frontend dependencies:

```bash
npm install
```

The frontend uses the configured default backend API URL for local development.

If a custom API URL is required, create a `.env` file using the provided example:

```powershell
Copy-Item .env.example .env
```

Configure:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Do not put database credentials or private secrets in frontend environment variables.

## 7. Initial Admin Account Setup

Public registration creates Member accounts only.

To create the first Admin account, use the one-time bootstrap script.

First, make sure MongoDB is configured and the database does not already contain an Admin account.

From the `server` directory, run:

```powershell
$env:ADMIN_NAME = "TaskFlow Admin"
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "YourUniquePassword123!"

npm run bootstrap:admin
```

Use a unique password containing at least 12 characters.

After successful execution, remove the temporary environment variables:

```powershell
Remove-Item Env:ADMIN_NAME, Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
```

The bootstrap process refuses to run if an Admin already exists.

Keep the Admin credentials private and never commit them to GitHub.

## 8. Running the Application

TaskFlow requires both the frontend and backend servers to run.

### Start the Backend

Open a terminal:

```bash
cd server
npm run dev
```

The backend runs at:

```text
http://localhost:5000
```

Health check endpoint:

```text
http://localhost:5000/api/health
```

### Start the Frontend

Open another terminal:

```bash
cd client
npm run dev
```

The frontend runs at:

```text
http://localhost:5173
```

Open the frontend URL in your browser to access TaskFlow.

## 9. API Overview

All protected API routes require a valid JWT:

```http
Authorization: Bearer <JWT>
```

| Module | HTTP Methods | Endpoint |
|---|---|---|
| Health | GET | `/api/health` |
| Register | POST | `/api/auth/register` |
| Login | POST | `/api/auth/login` |
| Current User | GET | `/api/auth/me` |
| Workspaces | GET, POST | `/api/workspaces` |
| Workspace Details | GET | `/api/workspaces/:id` |
| Workspace Members | POST, DELETE | `/api/workspaces/:id/members` |
| Projects | GET, POST | `/api/projects` |
| Project Details | GET, PUT, DELETE | `/api/projects/:id` |
| Tasks | GET, POST | `/api/tasks` |
| Task Details | GET, PUT, DELETE | `/api/tasks/:id` |
| Task Comments | GET, POST | `/api/tasks/:id/comments` |
| Task Activity | GET | `/api/tasks/:id/activity` |

### Task Statuses

- `todo`
- `in-progress`
- `review`
- `completed`

### Task Priorities

- `low`
- `medium`
- `high`
- `urgent`

The backend enforces authorization and workspace/project access rules.

## 10. Application Screenshots

The following screenshots demonstrate the main features of TaskFlow.

### Dashboard

![TaskFlow Dashboard](screenshots/dashboard.png)

### Project Management

![TaskFlow Projects](screenshots/projects.png)

### Task Management

![TaskFlow Tasks](screenshots/tasks.png)

### Kanban Board

![TaskFlow Kanban Board](screenshots/kanban.png)

### Team Management

![TaskFlow Team](screenshots/team.png)

### Analytics

![TaskFlow Analytics](screenshots/analytics.png)

## 11. AI Development Experience – Code0

Code0 was used as an AI-assisted development tool during the development of TaskFlow.

It helped with repository analysis, implementation planning, frontend and backend development, debugging, and testing.

The development process involved working with the existing project rather than generating a completely separate application. Existing authentication and backend functionality were reviewed and preserved while new features were implemented.

### Specific Tasks Completed Using Code0

**1. Repository Analysis and Implementation Planning**

- Analyzed the existing project structure and backend implementation.
- Identified incomplete frontend and backend functionality.
- Prepared a structured implementation plan.
- Reviewed existing project API configuration and identified routing issues.

**2. Backend API Development**

- Implemented project and task CRUD operations.
- Added task filtering, assignment, comments, and activity tracking.
- Implemented workspace member management.
- Added a one-time Admin bootstrap command.
- Improved database-aware health responses.

**3. Frontend Development**

- Implemented authentication pages and protected routes.
- Developed the responsive dashboard.
- Created project and task management pages.
- Implemented the interactive Kanban board using dnd-kit.
- Added team management, analytics, and settings pages.

**4. Testing and Code Quality**

- Added backend schema tests.
- Added frontend task-service regression tests.
- Performed frontend linting and production builds.
- Checked backend JavaScript syntax.
- Reviewed application errors and improved code reliability.

**5. Debugging and Bug Fixing**

- Investigated a task creation failure using Chrome Developer Tools.
- Identified an incorrect API request to `/api/tasks/undefined`.
- Traced the issue to the Kanban board using the update function when creating a new task.
- Corrected the frontend flow to use POST for task creation and PUT for task updates.
- Added regression tests to prevent the issue from recurring.

### Testing and Verification

The project was checked using:

- Frontend ESLint.
- Frontend production build.
- Backend automated schema tests.
- Frontend task-service regression tests.
- JavaScript syntax checks.
- Local MongoDB Atlas connectivity.
- Manual browser testing of the main application workflows.

Code0 supported the development and debugging process, while the application was also tested manually in the local environment.

## 12. Future Improvements

Potential future enhancements include:

- Password reset and email verification.
- Real-time notifications.
- Advanced task filtering and pagination.
- Expanded automated API and end-to-end testing.
- Production deployment.
- More detailed activity tracking and reporting.
- Improved collaboration features.

## 13. Project Links

**GitHub Repository:**  
https://github.com/Harshu1811/TaskFlow

**Live Application:**  
Not deployed yet. Run the application locally using the instructions above.

**Video Demonstration:**  
Add the shareable demonstration video link here after uploading it.

---

## Author

**Developed by:** Harshada Chavan

**Project:** TaskFlow – Team Project Management System

**Technology:** MERN Stack

**AI Development Assistant:** Code0

---

*TaskFlow – Plan, collaborate, deliver.*