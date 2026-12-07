<<<<<<< HEAD
# AI_VAT Monorepo (FastAPI + Next.js)

AI-powered VAT Management System built with a **FastAPI** backend (Python) and a **Next.js** frontend (TypeScript + Tailwind CSS).

## Project Structure

```text
AI_VAT/
├── backend/              # FastAPI API, SQLAlchemy 2.0, Alembic, PostgreSQL
├── frontend/             # Next.js App Router, TypeScript, Tailwind CSS
├── legacy_django/        # Archived initial Django prototype
└── docker-compose.yml    # Optional local Docker setup
```

## Quick Start (Local)

### 1. Backend (FastAPI)
```powershell
cd d:\Others\AI_VAT\backend
..\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```
- API Docs (Swagger): `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health`

### 2. Frontend (Next.js)
```powershell
cd d:\Others\AI_VAT\frontend
npm run dev
```
- Web App: `http://localhost:3000`
=======
# AI_VAT
>>>>>>> 41eb3b28ec733e814cf9f7cbb39cd8b1ba1fd5ff
