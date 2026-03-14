## Task Manager App (React + Node.js + Express + MongoDB)

This is a full-stack task management application demonstrating:

- **User authentication** (JWT-based)
- **CRUD operations** for tasks
- **Filtering & sorting** on tasks
- **Real-time updates** using Socket.IO
- **RESTful APIs**, **MongoDB data modeling**, and a **responsive React UI**

### Backend

- **Location**: `backend`
- **Tech**: Node.js, Express, MongoDB (Mongoose), JWT, Socket.IO

#### Run backend

1. Create a `.env` file in `backend` with:

   ```env
   MONGO_URI=mongodb://localhost:27017/task_manager_app
   JWT_SECRET=your_jwt_secret_here
   PORT=5000
   ```

2. Install dependencies (already done if you followed setup):

   ```bash
   cd backend
   npm install
   ```

3. Start the server:

   ```bash
   npm run dev
   ```

   The API will be available at `http://localhost:3000/api`.

### Frontend

- **Location**: `frontend`
- **Tech**: React (Vite + TypeScript), Axios, Socket.IO client

#### Run frontend

1. Install dependencies (already done if you followed setup):

   ```bash
   cd frontend
   npm install
   ```

2. Start the dev server:

   ```bash
   npm run dev
   ```

3. Open the URL that Vite prints (typically `http://localhost:5173`).

### Features Walkthrough

- **Register/Login**: Create an account or log in with email/password.
- **Tasks dashboard**:
  - Create, edit, and delete tasks.
  - Set status (`todo`, `in-progress`, `done`) and priority (`low`, `medium`, `high`).
  - Optional due date.
  - Filter by status and priority, search by title, and sort by created/updated/due date or priority.
- **Real-time updates**: Task changes are broadcast over Socket.IO per user and reflected in the UI.

