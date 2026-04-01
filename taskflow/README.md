# 🚀 TaskFlow AI — Smart Employee Work Tracking System

A full-stack project & task management platform with AI assistant, role-based access control, and performance reports.

---

## 🗂️ Project Structure

```
taskflow/
├── backend/          ← FastAPI Python backend
│   ├── app/
│   │   ├── main.py           ← Entry point
│   │   ├── database.py       ← PostgreSQL + SQLAlchemy
│   │   ├── models.py         ← DB tables
│   │   ├── schemas.py        ← Pydantic schemas
│   │   ├── auth/             ← Login, Signup, Forgot/Reset Password
│   │   ├── projects/         ← Project CRUD + members
│   │   ├── tasks/            ← Task CRUD + comments + self-assign
│   │   ├── performance/      ← Performance reports
│   │   └── ai/               ← Claude AI chatbot
│   ├── requirements.txt
│   └── .env.example
│
└── frontend/         ← React (Vite) frontend
    ├── src/
    │   ├── api/              ← Axios instance
    │   ├── context/          ← Auth context
    │   ├── components/       ← Layout, Sidebar
    │   └── pages/
    │       ├── Login.jsx
    │       ├── Signup.jsx
    │       ├── ForgotPassword.jsx
    │       ├── ResetPassword.jsx
    │       ├── Dashboard.jsx
    │       ├── Projects.jsx
    │       ├── ProjectDetail.jsx
    │       ├── Tasks.jsx
    │       ├── Performance.jsx
    │       ├── AIAssistant.jsx
    │       └── Team.jsx
    └── package.json
```

---

## ⚙️ Setup Instructions

### 1. Database (PostgreSQL)
```sql
CREATE DATABASE taskflow;
```

### 2. Backend
```bash
cd backend
cp .env.example .env
# Fill in your .env values (DB, secret key, Anthropic API key, SMTP)

pip install -r requirements.txt
uvicorn app.main:app --reload
# API runs at http://localhost:8000
# Swagger docs at http://localhost:8000/docs
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
# App runs at http://localhost:5173
```

---

## 👥 User Roles

| Role | Permissions |
|---|---|
| **Manager** | Create projects, assign members, view all reports, manage team |
| **Team Lead** | Create & assign tasks, view team performance |
| **Employee** | View & update own tasks, self-assign from pool |

---

## 🔑 Auth Endpoints

| Endpoint | Method | Description |
|---|---|---|
| `/api/auth/signup` | POST | Register new user |
| `/api/auth/login` | POST | Login, get JWT token |
| `/api/auth/forgot-password` | POST | Send reset email |
| `/api/auth/reset-password` | POST | Reset with token |
| `/api/auth/me` | GET | Get current user |
| `/api/auth/users` | GET | List all users |

---

## 📋 Pages

- **Login** — Email + password login
- **Signup** — Register with role selection
- **Forgot Password** — Send reset email
- **Reset Password** — Set new password via token link
- **Dashboard** — Stats overview + recent projects/tasks
- **Projects** — Create/manage projects, assign teams
- **Project Detail** — Tasks + members per project
- **Tasks** — All tasks with filters, status updates
- **Performance** — Per-employee stats and charts
- **AI Assistant** — Chat with Claude about your live data
- **Team** — View all team members by role

---

## 🤖 AI Features

The AI assistant (Claude API) reads your live database and answers:
- *"Which tasks are overdue?"*
- *"Summarize today's team progress"*
- *"Who is the top performer this month?"*
- *"Generate a standup report"*

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Backend | FastAPI + Python |
| Database | PostgreSQL + SQLAlchemy |
| Auth | JWT (python-jose) + bcrypt |
| AI | Anthropic Claude API |
| Frontend | React + Vite (no TypeScript) |
| Routing | React Router v6 |
| HTTP | Axios |
| Notifications | react-hot-toast |
| Fonts | Outfit + JetBrains Mono (Google Fonts) |
